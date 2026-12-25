import { Router } from 'express';
import { Entry, Job, INCOME_CATEGORIES, EXPENSE_CATEGORIES } from '../models.js';
import { reader, findOr404, isId, HttpError } from '../lib/validate.js';
import { today, isMonth } from '../lib/dates.js';
import { requireOwner } from '../middleware/auth.js';

const router = Router();

const NEEDS_JOB = ['Advance', 'Balance', 'Parts for a job'];

async function readEntry(body = {}, kind) {
  const read = reader(body);
  const categories = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const data = {
    amountCents: read.cents('amountCents', { label: 'the amount', required: true, min: 1 }),
    date: read.date('date', { label: 'the date', required: true }),
    category: read.choice('category', categories, { label: kind === 'income' ? 'a type' : 'a category' }),
    jobId: read.id('jobId', { label: 'a job' }),
    note: read.text('note', { max: 300 }),
  };
  if (data.date && data.date > today()) read.fail('date', 'This date is in the future');
  if (NEEDS_JOB.includes(data.category) && !data.jobId) read.fail('jobId', 'Choose the job this is for');
  if (data.jobId && isId(data.jobId) && !(await Job.exists({ _id: data.jobId }))) {
    read.fail('jobId', 'Choose a job');
  }
  read.check();
  return data;
}

const fill = (query) =>
  query.populate({ path: 'jobId', select: 'type details customerId', populate: { path: 'customerId', select: 'name' } });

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
  entry.set(await readEntry(req.body, entry.kind));
  await entry.save();
  res.json(entry);
});

router.delete('/:id', requireOwner, async (req, res) => {
  const entry = await findOr404(Entry, req.params.id, 'Record');
  await entry.deleteOne();
  res.status(204).end();
});

export default router;
