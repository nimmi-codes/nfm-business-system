import { Router } from 'express';
import { User, Staff } from '../models.js';
import { findOr404, isId, HttpError } from '../lib/validate.js';
import { publicUser } from './auth.js';
import { readStaff } from './staff.js';

const router = Router();

const view = (user) => ({
  ...publicUser(user),
  staffId: user.staffId?._id ?? user.staffId,
  staffName: user.staffId?.name ?? null,
});

router.get('/', async (req, res) => {
  const users = await User.find().sort({ approved: 1, createdAt: 1 }).populate('staffId', 'name');
  res.json(users.map(view));
});

// Approve: link the waiting account to a staff record (an existing one, or a new one).
router.post('/:id/approve', async (req, res) => {
  const user = await findOr404(User, req.params.id, 'Account');
  if (user.approved) throw new HttpError(409, 'This account is already approved');

  const { staffId, newStaff } = req.body ?? {};
  let staff;
  if (newStaff) {
    staff = await Staff.create(readStaff(newStaff));
  } else {
    staff = isId(staffId) ? await Staff.findById(staffId) : null;
    if (!staff) throw new HttpError(400, 'Please fix the marked fields', { staffId: 'Choose a staff record' });
    if (await User.exists({ staffId: staff._id })) {
      throw new HttpError(400, 'Please fix the marked fields', {
        staffId: 'This staff record already has an account',
      });
    }
  }
  user.approved = true;
  user.staffId = staff._id;
  await user.save();
  res.json(view(await user.populate('staffId', 'name')));
});

router.patch('/:id/role', async (req, res) => {
  const user = await findOr404(User, req.params.id, 'Account');
  const role = req.body?.role;
  if (!['staff', 'office_staff'].includes(role)) throw new HttpError(400, 'Choose staff or office staff');
  if (user.role === 'owner') throw new HttpError(409, "An owner account's role cannot be changed");
  if (!user.approved) throw new HttpError(409, 'Approve this account first');
  user.role = role;
  await user.save();
  res.json(view(await user.populate('staffId', 'name')));
});

router.delete('/:id', async (req, res) => {
  const user = await findOr404(User, req.params.id, 'Account');
  if (user.role === 'owner') throw new HttpError(409, 'An owner account cannot be deleted');
  await user.deleteOne();
  res.status(204).end();
});

export default router;
