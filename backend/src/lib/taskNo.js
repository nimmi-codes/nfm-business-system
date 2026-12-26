import { Counter } from '../models.js';

// A counter that only goes up, so a Task ID is never used twice, even after a delete.
export async function nextTaskNo() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'task' },
    { $inc: { seq: 1 } },
    { upsert: true, new: true },
  );
  return counter.seq;
}

export const peekTaskNo = async () => ((await Counter.findById('task'))?.seq ?? 0) + 1;
