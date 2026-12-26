import { Router } from 'express';
import { Staff } from '../models.js';
import { reader } from '../lib/validate.js';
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

export default router;
