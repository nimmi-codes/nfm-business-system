import { Entry } from '../models.js';

// Price = invoice total, or the quotation total if there is no invoice yet.
export const priceOf = (job) => job.invoiceCents ?? job.quotationCents ?? null;

// Adds price, received, balance, spent and profit to each job.
export async function withTotals(jobs) {
  const rows = await Entry.aggregate([
    { $match: { jobId: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: { jobId: '$jobId', kind: '$kind' }, total: { $sum: '$amountCents' } } },
  ]);
  const totals = new Map(rows.map((r) => [`${r._id.jobId}:${r._id.kind}`, r.total]));

  return jobs.map((job) => {
    const price = priceOf(job);
    const received = totals.get(`${job._id}:income`) ?? 0;
    const spent = totals.get(`${job._id}:expense`) ?? 0;
    return {
      ...job.toJSON(),
      priceCents: price,
      receivedCents: received,
      balanceCents: price === null ? null : price - received,
      spentCents: spent,
      profitCents: received - spent,
    };
  });
}
