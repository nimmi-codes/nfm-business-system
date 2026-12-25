import jwt from 'jsonwebtoken';
import { User } from '../models.js';
import { HttpError } from '../lib/validate.js';

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id) }, process.env.ADMIN_PASSWORD, { expiresIn: '7d' });

// The role is read from the database each time, so a change takes effect at once.
export async function requireLogin(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  let payload;
  try {
    payload = jwt.verify(token, process.env.ADMIN_PASSWORD, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Please sign in again');
  }
  req.user = await User.findById(payload.sub);
  if (!req.user) throw new HttpError(401, 'Please sign in again');
  next();
}

const notAllowed = () => new HttpError(403, 'You are not allowed to do this');

export function requireManager(req, res, next) {
  const { role, approved } = req.user;
  if (!approved || !['owner', 'office_staff'].includes(role)) throw notAllowed();
  next();
}

export function requireOwner(req, res, next) {
  if (req.user.role !== 'owner') throw notAllowed();
  next();
}
