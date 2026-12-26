// The road of a task: eight steps from "Task added" to "Finished".
import { today } from './dates.js';

const daysBetween = (from, to) => Math.max(0, Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000));

export const taskCode = (n) => (n ? `T-${String(n).padStart(4, '0')}` : '—');

// What the task is doing now. Also used to filter the Tasks list.
export const CURRENT_STEPS = [
  'Quotation to send',
  'Approval waiting',
  'Advance waiting',
  'Ready to start work',
  'Work in progress',
  'Balance waiting',
  'Finished',
  'Cancelled',
];

// Saved status, worked out from the road.
export function statusOf(job) {
  if (job.status === 'Cancelled') return 'Cancelled';
  if (job.road?.finished) return 'Finished';
  if (job.road?.work) return 'In Progress';
  return 'Waiting';
}

// money: { received, advanceDate, lastPaidDate }, all taken from the Finance records.
export function roadOf(job, price, money) {
  const road = job.road ?? {};
  const advance = road.advance?.state ?? null;
  const paid = Boolean(road.finished) && price !== null && price - money.received <= 0;
  // Paid on the day of the last payment, but never before the work was finished.
  const paidDate = paid ? [money.lastPaidDate, job.finishDate].filter(Boolean).sort().at(-1) ?? null : null;
  // Days from finishing the work to being paid in full, or waiting until today.
  const counts = Boolean(road.finished) && Boolean(job.finishDate) && price !== null && job.status !== 'Cancelled';
  const daysToPay = counts && paid ? daysBetween(job.finishDate, paidDate) : null;
  const waitingDays = counts && !paid ? daysBetween(job.finishDate, today()) : null;

  const steps = [
    { key: 'added', label: 'Task added', done: true, date: job.taskDate ?? null },
    { key: 'quotation', label: 'Quotation sent', done: Boolean(road.quotation?.done), date: road.quotation?.date ?? null },
    { key: 'approval', label: 'Approval received', done: Boolean(road.approval?.done), date: road.approval?.date ?? null },
    {
      key: 'advance',
      label: advance === 'none' ? 'No advance needed' : 'Advance money received',
      done: Boolean(advance),
      date: advance === 'got' ? money.advanceDate : (road.advance?.date ?? null),
      state: advance,
    },
    { key: 'work', label: 'Work in progress', done: Boolean(road.work), date: job.startDate ?? null },
    { key: 'finished', label: 'Work finished', done: Boolean(road.finished), date: job.finishDate ?? null },
    { key: 'balance', label: 'Balance received', done: paid, date: paidDate },
    // Ticks by itself as soon as the balance is received.
    { key: 'complete', label: 'Finished', done: paid, date: paidDate },
  ];

  let furthest = 0;
  steps.forEach((step, i) => {
    if (step.done) furthest = i;
  });
  // "Now" is the step right after the furthest one done. Work stays "now" until it is finished.
  const now = furthest === 4 ? 4 : furthest + 1;
  steps.forEach((step, i) => {
    step.current = job.status !== 'Cancelled' && i === now;
  });

  const names = ['', ...CURRENT_STEPS.slice(0, 7)];
  const currentStep = job.status === 'Cancelled' ? 'Cancelled' : names[Math.min(furthest + 1, 7)];
  return { steps, currentStep, daysToPay, waitingDays };
}
