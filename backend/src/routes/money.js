import { Router } from 'express';
import { Entry, Job, INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../models.js';
import { reader, findOr404, isId, HttpError } from '../lib/validate.js';
import { today, isMonth } from '../lib/dates.js';
import { withTotals } from '../lib/money.js';
import { requireOwner } from '../middleware/auth.js';

const router = Router();

const NEEDS_JOB = ['Advance', 'Balance', 'Parts for a job'];
const FROM_TASK = ['Advance', 'Balance'];

async function readEntry(body = {}, kind, old) {
  const read = reader(body);
  const categories = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const data = {
    amountCents: read.cents('amountCents', { label: 'the amount', required: true, min: 1 }),
    date: read.date('date', { label: 'the date', required: true }),
    category: read.choice('category', categories, { label: kind === 'income' ? 'a type' : 'a category' }),
    jobId: read.id('jobId', { label: 'a task' }),
    note: read.text('note', { max: 300 }),
  };
  if (data.date && data.date > today()) read.fail('date', 'This date is in the future');
  if (kind === 'income') {
    const was = FROM_TASK.includes(old?.category) ? old.category : null;
    if (was && data.category !== was) read.fail('category', `This payment stays ${was}`);
    else if (!was && FROM_TASK.includes(data.category)) {
      read.fail('category', 'Add advance and balance payments from the task page');
    }
    if (was && data.jobId !== String(old.jobId)) read.fail('jobId', 'This payment stays with its task');
    // A changed payment cannot take the task above its price.
    else if (was && data.amountCents > old.amountCents) {
      const job = await Job.findById(old.jobId);
      const [now] = job ? await withTotals([job]) : [];
      if (now?.balanceCents != null && data.amountCents > old.amountCents + now.balanceCents) {
        read.fail('amountCents', 'This is more than the price of the task');
      }
    }
  }
  if (NEEDS_JOB.includes(data.category) && !data.jobId) read.fail('jobId', 'Choose the task this is for');
  if (data.jobId && isId(data.jobId) && !(await Job.exists({ _id: data.jobId }))) {
    read.fail('jobId', 'Choose a task');
  }
  read.check();
  return data;
}

const fill = (query) =>
  query.populate({ path: 'jobId', select: 'type details customerId taskNo', populate: { path: 'customerId', select: 'name' } });

const sum = (list) => list.reduce((total, e) => total + e.amountCents, 0);

// Everything for one month. Month profit = all income - all expenses.
router.get('/', async (req, res) => {
  const month = req.query.month ?? today().slice(0, 7);
  if (!isMonth(month)) throw new HttpError(400, 'Choose a month');

  const entries = await fill(
    Entry.find({ date: { $gte: `${month}-01`, $lte: `${month}-31` } }).sort({ date: -1, createdAt: -1 }),
  );
  const income = entries.filter((e) => e.kind === 'income');
  const expenses = entries.filter((e) => e.kind === 'expense');

  res.json({
    month,
    incomeCents: sum(income),
    expenseCents: sum(expenses),
    profitCents: sum(income) - sum(expenses),
    biggestExpenses: [...expenses].sort((a, b) => b.amountCents - a.amountCents).slice(0, 5),
    entries,
  });
});

router.post('/', async (req, res) => {
  const kind = req.body?.kind;
  if (!['income', 'expense'].includes(kind)) throw new HttpError(400, 'Choose income or expense');
  const data = await readEntry(req.body, kind);
  res.status(201).json(await Entry.create({ ...data, kind, createdBy: req.user._id }));
});

router.put('/:id', async (req, res) => {
  const entry = await findOr404(Entry, req.params.id, 'Record');
  entry.set(await readEntry(req.body, entry.kind, entry));
  await entry.save();
  res.json(entry);
});

router.delete('/:id', requireOwner, async (req, res) => {
  const entry = await findOr404(Entry, req.params.id, 'Record');
  await entry.deleteOne();
  // If the last advance of a task is removed, the Advance step is no longer done.
  if (entry.category === 'Advance' && !(await Entry.exists({ jobId: entry.jobId, category: 'Advance' }))) {
    const job = await Job.findById(entry.jobId);
    if (job) await job.set('road.advance', undefined).save();
  }
  res.status(204).end();
});

export default router;
