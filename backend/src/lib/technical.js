import { User } from '../models.js';

// Technical staff = anyone on the staff list who is not office staff or the owner,
// with or without a login. Returns the staff ids that are NOT technical.
export async function officeStaffIds() {
  const users = await User.find({ role: { $in: ['office_staff', 'owner'] }, staffId: { $ne: null } }, 'staffId');
  return new Set(users.map((u) => String(u.staffId)));
}
