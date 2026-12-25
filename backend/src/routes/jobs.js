import { Router } from 'express';
import { Customer, Job, Entry, Staff, JOB_TYPES, JOB_STATUSES } from '../models.js';
import { reader, findOr404, isId, HttpError } from '../lib/validate.js';
import { withTotals } from '../lib/money.js';
import { requireOwner } from '../middleware/auth.js';

const router = Router();

// "Finished" needs a finish date and the hours spent.
function readFinish(read, body, startDate) {
  const finishDate = read.date('finishDate', { label: 'the finish date', required: true });
  const hoursSpent = body.hoursSpent;
  if (typeof hoursSpent !== 'number' || !(hoursSpent > 0 && hoursSpent <= 10000)) {
    read.fail('hoursSpent', 'Enter the hours spent');
  }
  if (finishDate && startDate && finishDate < startDate) {
    read.fail('finishDate', 'Finish date is before the start date');
  }
  return { finishDate, hoursSpent };
}

async function readJob(body = {}) {
  const read = reader(body);
  const data = {
    customerId: read.id('customerId', { label: 'a customer', required: true }),
    type: read.choice('type', JOB_TYPES, { label: 'a job type' }),
    details: read.text('details', { max: 500 }),
    quotationCents: read.cents('quotationCents'),
    invoiceCents: read.cents('invoiceCents'),
    startDate: read.date('startDate'),
    warrantyUntil: read.date('warrantyUntil'),
    status: read.choice('status', JOB_STATUSES, { label: 'a status' }),
    finishDate: null,
    hoursSpent: null,
  };

  if (data.status === 'Finished') {
    Object.assign(data, readFinish(read, body, data.startDate));
  } else if (body.hoursSpent !== undefined && body.hoursSpent !== null && body.hoursSpent !== '') {
    if (typeof body.hoursSpent !== 'number' || !(body.hoursSpent >= 0 && body.hoursSpent <= 10000)) {
      read.fail('hoursSpent', 'Enter a correct number of hours');
    }
    data.hoursSpent = body.hoursSpent;
  }

  const staffIds = Array.isArray(body.staffIds) ? [...new Set(body.staffIds)] : [];
  if (!staffIds.every(isId) || (await Staff.countDocuments({ _id: { $in: staffIds } })) !== staffIds.length) {
    read.fail('staffIds', 'Choose staff from the list');
  }
  data.staffIds = staffIds;

  if (data.customerId && isId(data.customerId) && !(await Customer.exists({ _id: data.customerId }))) {
    read.fail('customerId', 'Choose a customer');
  }
  read.check();
  return data;
}

const fill = (query) => query.populate('customerId', 'name').populate('staffIds', 'name');

router.get('/', async (req, res) => {
  const jobs = await fill(Job.find().sort({ createdAt: -1 }));
  res.json(await withTotals(jobs));
});

router.post('/', async (req, res) => {
  const job = await Job.create(await readJob(req.body));
  res.status(201).json(job);
});

router.get('/:id', async (req, res) => {
  await findOr404(Job, req.params.id, 'Job');
  const job = await fill(Job.findById(req.params.id));
  const entries = await Entry.find({ jobId: job._id }).sort({ date: -1, createdAt: -1 });
  const [withMoney] = await withTotals([job]);
  res.json({ job: withMoney, entries });
});

router.put('/:id', async (req, res) => {
  const job = await findOr404(Job, req.params.id, 'Job');
  job.set(await readJob(req.body));
  await job.save();
  res.json(job);
});

router.patch('/:id/status', async (req, res) => {
  const job = await findOr404(Job, req.params.id, 'Job');
  const body = req.body ?? {};
  const read = reader(body);
  const status = read.choice('status', JOB_STATUSES, { label: 'a status' });
  if (status === 'Finished') Object.assign(job, readFinish(read, body, job.startDate));
  else job.finishDate = null;
  read.check();
  job.status = status;
  await job.save();
  res.json(job);
});

router.delete('/:id', requireOwner, async (req, res) => {
  const job = await findOr404(Job, req.params.id, 'Job');
  if (await Entry.exists({ jobId: job._id })) {
    throw new HttpError(409, 'This job has income or expenses, so it cannot be deleted');
  }
  await job.deleteOne();
  res.status(204).end();
});

export default router;
