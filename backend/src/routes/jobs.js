import { Router } from 'express';
import { Customer, Job, Entry, JOB_TYPES } from '../models.js';
import { reader, findOr404, isId, HttpError } from '../lib/validate.js';
import { withTotals } from '../lib/money.js';
import { statusOf, taskCode } from '../lib/road.js';
import { nextTaskNo, peekTaskNo } from '../lib/taskNo.js';
import { today } from '../lib/dates.js';
import { requireOwner } from '../middleware/auth.js';
import workDayRoutes from './workDays.js';

const router = Router();

async function readJob(body = {}) {
  const read = reader(body);
  const data = {
    customerId: read.id('customerId', { label: 'a customer', required: true }),
    type: read.choice('type', JOB_TYPES, { label: 'a task type' }),
    details: read.text('details', { max: 500 }),
    quotationCents: read.cents('quotationCents'),
    invoiceCents: read.cents('invoiceCents'),
    warrantyUntil: read.date('warrantyUntil'),
    taskDate: read.date('taskDate', { label: 'the date', required: true }),
  };
  if (data.taskDate && data.taskDate > today()) read.fail('taskDate', 'This date is in the future');

  if (data.customerId && isId(data.customerId) && !(await Customer.exists({ _id: data.customerId }))) {
    read.fail('customerId', 'Choose a customer');
  }
  read.check();
  return data;
}

const fill = (query) =>
  query.populate('customerId', 'name').populate('staffIds', 'name').populate('workDays.people.staffId', 'name');

router.get('/', async (req, res) => {
  const jobs = await fill(Job.find().sort({ taskNo: -1, createdAt: -1 }));
  res.json(await withTotals(jobs));
});

// The ID the next task is expected to get. It is only fixed when the task is saved.
router.get('/next-id', async (req, res) => {
  res.json({ taskCode: taskCode(await peekTaskNo()), date: today() });
});

router.post('/', async (req, res) => {
  const data = await readJob(req.body);
  const job = await Job.create({ ...data, taskNo: await nextTaskNo() });
  res.status(201).json(job);
});

async function view(id) {
  const job = await fill(Job.findById(id));
  if (!job) throw new HttpError(404, 'Task not found');
  const [withMoney] = await withTotals([job]);
  withMoney.workDays.sort((a, b) => a.date.localeCompare(b.date));
  return withMoney;
}

router.get('/:id', async (req, res) => {
  if (!isId(req.params.id)) throw new HttpError(404, 'Task not found');
  const [job, entries] = await Promise.all([
    view(req.params.id),
    Entry.find({ jobId: req.params.id }).sort({ date: -1, createdAt: -1 }),
  ]);
  res.json({ job, entries });
});

router.put('/:id', async (req, res) => {
  const job = await findOr404(Job, req.params.id, 'Task');
  job.set(await readJob(req.body));
  await job.save();
  res.json(job);
});

router.use('/:id/days', workDayRoutes(view));

// ---- The road ----

const STEPS = ['quotation', 'approval', 'advance', 'work', 'finished'];
const LABELS = {
  quotation: 'Quotation sent',
  approval: 'Approval received',
  advance: 'Advance',
  work: 'Work started',
  finished: 'Work finished',
};
const isDone = (job, step) =>
  step === 'advance'
    ? Boolean(job.road?.advance?.state)
    : step === 'work' || step === 'finished'
      ? Boolean(job.road?.[step])
      : Boolean(job.road?.[step]?.done);

async function findStep(req) {
  const job = await findOr404(Job, req.params.id, 'Task');
  const { step } = req.params;
  if (![...STEPS, 'balance'].includes(step)) throw new HttpError(404, 'Not found');
  if (job.status === 'Cancelled') throw new HttpError(409, 'This task is cancelled. Reopen it first.');
  return { job, step };
}

// The status follows the road.
async function saveStatus(id) {
  const job = await Job.findById(id);
  job.status = statusOf(job);
  await job.save();
}

const balanceOf = (job) => ({ jobId: job._id, kind: 'income', category: 'Balance' });

// Saves one payment of the balance. The task is locked while saving, so a double click
// cannot save the same money twice.
async function payBalance(job, body, userId) {
  if (!job.road?.finished) throw new HttpError(409, 'Mark the task as finished first');
  const old = new Date(Date.now() - 30_000);
  const lock = await Job.updateOne(
    { _id: job._id, $or: [{ payLock: null }, { payLock: { $lt: old } }] },
    { $set: { payLock: new Date() } },
    { timestamps: false },
  );
  if (!lock.modifiedCount) throw new HttpError(409, 'A payment is being saved. Try again in a moment.');
  try {
    const [now] = await withTotals([job]);
    if (now.balanceCents === null) throw new HttpError(409, 'Enter the price of this task first');
    if (now.balanceCents <= 0) throw new HttpError(409, 'The balance is already paid');
    const read = reader(body);
    const amountCents = read.cents('amountCents', { label: 'the amount', required: true, min: 1 });
    if (amountCents > now.balanceCents) read.fail('amountCents', 'This is more than the balance');
    read.check();
    await Entry.create({ ...balanceOf(job), amountCents, date: today(), createdBy: userId });
  } finally {
    await Job.updateOne({ _id: job._id }, { $unset: { payLock: 1 } }, { timestamps: false });
  }
}

router.post('/:id/steps/:step', async (req, res) => {
  const { job, step } = await findStep(req);
  const body = req.body ?? {};
  if (step === 'balance') {
    await payBalance(job, body, req.user._id);
    return res.json(await view(job._id));
  }
  const before = STEPS[STEPS.indexOf(step) - 1];
  if (before && !isDone(job, before)) throw new HttpError(409, `Mark "${LABELS[before]}" first`);

  const already = new HttpError(409, 'This step is already marked');
  // Each update only happens if the step is still empty, so two clicks cannot count twice.
  const set = async (field, value) => {
    const done = await Job.updateOne({ _id: job._id, [field]: { $in: [null, false] } }, { $set: { [field]: value } });
    if (!done.modifiedCount) throw already;
  };

  if (step === 'quotation' || step === 'approval') {
    if (isDone(job, step)) throw already;
    await Job.updateOne({ _id: job._id }, { $set: { [`road.${step}`]: { done: true, date: today() } } });
  } else if (step === 'advance' && body.type === 'none') {
    await set('road.advance.state', 'none');
    await Job.updateOne({ _id: job._id }, { $set: { 'road.advance.date': today() } });
  } else if (step === 'advance') {
    const read = reader(body);
    const amountCents = read.cents('amountCents', { label: 'the amount', required: true, min: 1 });
    const [now] = await withTotals([job]);
    if (now.balanceCents !== null && amountCents > now.balanceCents) {
      read.fail('amountCents', 'This is more than the price of the task');
    }
    read.check();
    await set('road.advance.state', 'got');
    try {
      await Entry.create({
        kind: 'income',
        category: 'Advance',
        amountCents,
        date: today(),
        jobId: job._id,
        createdBy: req.user._id,
      });
    } catch (err) {
      await Job.updateOne({ _id: job._id }, { $unset: { 'road.advance': 1 } });
      throw err;
    }
  } else if (step === 'work') {
    throw new HttpError(409, 'Add a work day to start the work');
  } else {
    if (!job.workDays.length) throw new HttpError(409, 'Add a work day first');
    const missing = job.workDays
      .map((day) => day)
      .sort((a, b) => a.date.localeCompare(b.date))
      .findIndex((day) => !day.people.length || day.people.some((p) => !p.minutes));
    if (missing >= 0) throw new HttpError(409, `Enter the time for Day ${missing + 1} first`);
    await set('road.finished', true);
    await Job.updateOne({ _id: job._id }, { $set: { finishDate: today() } });
  }

  await saveStatus(job._id);
  res.json(await view(job._id));
});

// Correct the date of a marked step.
router.patch('/:id/steps/:step', async (req, res) => {
  const { job, step } = await findStep(req);
  if (step === 'balance') {
    // The date of this step is the date of the last balance payment.
    const last = await Entry.findOne(balanceOf(job)).sort({ date: -1, createdAt: -1 });
    if (!last) throw new HttpError(409, 'There is no balance payment to change');
    const check = reader(req.body);
    const day = check.date('date', { label: 'the date', required: true });
    if (day && day > today()) check.fail('date', 'This date is in the future');
    if (day && job.finishDate && day < job.finishDate) check.fail('date', 'This is before the task was finished');
    check.check();
    await last.set({ date: day }).save();
    return res.json(await view(job._id));
  }
  if (!isDone(job, step)) throw new HttpError(409, 'This step is not marked yet');
  const read = reader(req.body);
  const date = read.date('date', { label: 'the date', required: true });
  if (date && date > today()) read.fail('date', 'This date is in the future');
  if (date && step === 'finished' && job.startDate && date < job.startDate) {
    read.fail('date', 'This is before the start date');
  }
  if (date && step === 'work' && job.finishDate && date > job.finishDate) {
    read.fail('date', 'This is after the finish date');
  }
  if (step === 'work' && job.workDays.length) {
    throw new HttpError(409, 'Change the date of the first work day instead');
  }
  if (date && step === 'finished' && job.workDays.some((d) => d.date > date)) {
    read.fail('date', 'There is a work day after this date');
  }
  read.check();

  if (step === 'work') job.startDate = date;
  else if (step === 'finished') job.finishDate = date;
  else if (step === 'advance' && job.road.advance.state === 'got') {
    // The date of a received advance is the date of its Finance record.
    const first = await Entry.findOne({ jobId: job._id, kind: 'income', category: 'Advance' }).sort({ date: 1 });
    if (first) await first.set({ date }).save();
  } else job.set(`road.${step}.date`, date);

  await job.save();
  res.json(await view(job._id));
});

// Unmark a step that was marked by mistake. The latest step has to be unmarked first.
router.delete('/:id/steps/:step', async (req, res) => {
  const { job, step } = await findStep(req);
  if (step === 'balance') {
    if (req.user.role !== 'owner') {
      throw new HttpError(403, 'Only the owner can remove balance payments, because they are in Finance');
    }
    await Entry.deleteMany(balanceOf(job));
    return res.json(await view(job._id));
  }
  if (!isDone(job, step)) throw new HttpError(409, 'This step is not marked');
  if (step === 'finished' && (await Entry.exists(balanceOf(job)))) {
    throw new HttpError(409, 'Remove the balance payments first');
  }
  const later = STEPS.slice(STEPS.indexOf(step) + 1).find((s) => isDone(job, s));
  if (later) throw new HttpError(409, `Unmark "${LABELS[later]}" first`);
  if (step === 'work' && job.workDays.length) throw new HttpError(409, 'Remove the work days first');

  if (step === 'advance' && job.road.advance.state === 'got') {
    // Unmarking removes the money from Finance, and only the owner deletes records.
    if (req.user.role !== 'owner') {
      throw new HttpError(403, 'Only the owner can unmark an advance, because it removes money from Finance');
    }
    await Entry.deleteMany({ jobId: job._id, kind: 'income', category: 'Advance' });
  }

  if (step === 'work') job.set({ 'road.work': false, startDate: null });
  else if (step === 'finished') job.set({ 'road.finished': false, finishDate: null });
  else job.set(`road.${step}`, undefined);
  job.status = statusOf(job);
  await job.save();
  res.json(await view(job._id));
});

router.patch('/:id/cancel', async (req, res) => {
  const job = await findOr404(Job, req.params.id, 'Task');
  job.status = req.body?.cancelled ? 'Cancelled' : 'Waiting';
  job.status = statusOf(job);
  await job.save();
  res.json(await view(job._id));
});

router.delete('/:id', requireOwner, async (req, res) => {
  const job = await findOr404(Job, req.params.id, 'Task');
  if (await Entry.exists({ jobId: job._id })) {
    throw new HttpError(409, 'This task has income or expenses, so it cannot be deleted');
  }
  await job.deleteOne();
  res.status(204).end();
});

export default router;
