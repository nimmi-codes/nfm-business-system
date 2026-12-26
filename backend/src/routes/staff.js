import { Router } from 'express';
import { Staff, Job } from '../models.js';
import { analyse } from '../lib/productivity.js';
import { today } from '../lib/dates.js';
import { reader, isDate, HttpError } from '../lib/validate.js';
import { officeStaffIds } from '../lib/technical.js';

const router = Router();

export function readStaff(body) {
  const read = reader(body);
  const data = {
    name: read.text('name', { label: 'the name', required: true, max: 80 }),
    phone: read.text('phone', { max: 30 }),
    startDate: read.date('startDate'),
  };
  read.check();
  return data;
}

router.get('/', async (req, res) => {
  const [staff, office] = await Promise.all([Staff.find().sort({ name: 1 }), officeStaffIds()]);
  res.json(staff.map((s) => ({ ...s.toJSON(), technical: !office.has(String(s._id)) })));
});

router.post('/', async (req, res) => {
  res.status(201).json(await Staff.create(readStaff(req.body)));
});

// The period to look at. Without one, this month.
function period(query) {
  const now = today();
  const from = query.from ?? `${now.slice(0, 7)}-01`;
  const to = query.to ?? now;
  if (!isDate(from) || !isDate(to) || from > to) throw new HttpError(400, 'Choose a correct period');
  return { from, to, today: now };
}

async function analysis(query) {
  const range = period(query);
  const [staff, office, jobs] = await Promise.all([
    Staff.find().sort({ name: 1 }),
    officeStaffIds(),
    Job.find({ 'workDays.0': { $exists: true } }).populate('customerId', 'name').lean(),
  ]);
  const technical = staff.filter((s) => !office.has(String(s._id)));
  const results = analyse(jobs, technical.map((s) => String(s._id)), range);
  return { ...range, staff: results.map((r, i) => ({ ...r, name: technical[i].name })) };
}

router.get('/analysis', async (req, res) => {
  const data = await analysis(req.query);
  // The overview does not need each person's days and task list.
  res.json({ ...data, staff: data.staff.map(({ timeline, tasks, byType, ...rest }) => rest) });
});

router.get('/:id/analysis', async (req, res) => {
  const data = await analysis(req.query);
  const person = data.staff.find((s) => s.staffId === req.params.id);
  if (!person) throw new HttpError(404, 'Technical staff member not found');
  res.json({ from: data.from, to: data.to, person });
});

export default router;
