import { Router } from 'express';
import bcrypt from 'bcrypt';
import { createHash, timingSafeEqual } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { User } from '../models.js';
import { reader, HttpError } from '../lib/validate.js';
import { requireLogin, signToken } from '../middleware/auth.js';

const router = Router();

// Only wrong tries (401 and 403) count towards the limit.
const wrongTries = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    requestWasSuccessful: (req, res) => ![401, 403].includes(res.statusCode),
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many wrong tries. Please wait 15 minutes and try again.' },
    ...options,
  });

export const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  approved: user.approved,
  staffId: user.staffId,
});

const hash = (value) => createHash('sha256').update(value).digest();

router.post(
  '/signup',
  (req, res, next) => signupLimiter(req, res, next),
  async (req, res) => {
    const read = reader(req.body);
    const name = read.text('name', { label: 'your name', required: true, max: 80 });
    const email = read.text('email', { label: 'your email', required: true }).toLowerCase();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) read.fail('email', 'Enter a correct email');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8) read.fail('password', 'Use at least 8 letters or numbers');
    if (Buffer.byteLength(password) > 72) read.fail('password', 'This password is too long');
    read.check();

    const ownerCode = typeof req.body.ownerCode === 'string' ? req.body.ownerCode : '';
    let isOwner = false;
    if (ownerCode) {
      if (!timingSafeEqual(hash(ownerCode), hash(process.env.ADMIN_PASSWORD))) {
        throw new HttpError(403, 'Owner code is wrong', { ownerCode: 'Owner code is wrong' });
      }
      isOwner = true;
    }

    const taken = () =>
      new HttpError(400, 'Please fix the marked fields', { email: 'This email already has an account' });
    if (await User.exists({ email })) throw taken();

    let user;
    try {
      user = await User.create({
        name,
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role: isOwner ? 'owner' : 'staff',
        approved: isOwner,
      });
    } catch (err) {
      if (err.code === 11000) throw taken();
      throw err;
    }
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  },
);

router.post(
  '/login',
  (req, res, next) => loginLimiter(req, res, next),
  async (req, res) => {
    const read = reader(req.body);
    const email = read.text('email', { label: 'your email', required: true }).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) read.fail('password', 'Enter your password');
    read.check();

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new HttpError(401, 'Email or password is wrong');
    }
    res.json({ token: signToken(user), user: publicUser(user) });
  },
);

router.get('/me', requireLogin, (req, res) => res.json({ user: publicUser(req.user) }));

let loginLimiter;
let signupLimiter;
export function resetLimiters() {
  loginLimiter = wrongTries();
  signupLimiter = wrongTries({ skip: (req) => !req.body?.ownerCode });
}
resetLimiters();

export default router;
