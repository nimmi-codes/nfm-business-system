import { Entry } from '../models.js';
import { roadOf, taskCode } from './road.js';

// Price = invoice total, or the quotation total if there is no invoice yet.
export const priceOf = (job) => job.invoiceCents ?? job.quotationCents ?? null;

// Adds price, received, balance, spent, profit and the road to each task.
export async function withTotals(jobs) {
  const rows = await Entry.aggregate([
    { $match: { jobId: { $in: jobs.map((j) => j._id) } } },
    {
      $group: {
        _id: { jobId: '$jobId', kind: '$kind', category: '$category' },
        total: { $sum: '$amountCents' },
        first: { $min: '$date' },
        last: { $max: '$date' },
      },
    },
  ]);

  const byJob = new Map();
  for (const row of rows) {
    const key = String(row._id.jobId);
    const t = byJob.get(key) ?? { received: 0, spent: 0, advanceDate: null, lastPaidDate: null };
    if (row._id.kind === 'income') {
      t.received += row.total;
      if (row._id.category === 'Advance') t.advanceDate = row.first;
      if (!t.lastPaidDate || row.last > t.lastPaidDate) t.lastPaidDate = row.last;
    } else {
      t.spent += row.total;
    }
    byJob.set(key, t);
  }

  return jobs.map((job) => {
    const price = priceOf(job);
    const t = byJob.get(String(job._id)) ?? { received: 0, spent: 0, advanceDate: null, lastPaidDate: null };
    return {
      ...job.toJSON(),
      taskCode: taskCode(job.taskNo),
      ...roadOf(job, price, t),
      priceCents: price,
      receivedCents: t.received,
      balanceCents: price === null ? null : price - t.received,
      spentCents: t.spent,
      profitCents: t.received - t.spent,
    };
  });
}
