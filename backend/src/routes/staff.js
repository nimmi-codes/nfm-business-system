import { Router } from 'express';
import { Staff } from '../models.js';
import { reader } from '../lib/validate.js';

// Only what step 1 needs. The Staff tab comes in step 5.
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
  res.json(await Staff.find().sort({ name: 1 }));
});

router.post('/', async (req, res) => {
  res.status(201).json(await Staff.create(readStaff(req.body)));
});

export default router;
