import { Counter, Entry, Job } from '../models.js';
import { nextTaskNo } from './taskNo.js';

const colomboDate = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(date);

// Gives old jobs a Task ID and a road, using only what was already saved.
// Nothing is deleted. A step that is not known stays "Not marked". Safe to run again.
export async function migrateJobs() {
  const old = await Job.find({ taskNo: null }).sort({ createdAt: 1 });
  for (const job of old) {
    const hasAdvance = await Entry.exists({ jobId: job._id, kind: 'income', category: 'Advance' });
    const road = {
      advance: hasAdvance ? { state: 'got' } : undefined,
      work: Boolean(job.startDate) || ['In Progress', 'Finished'].includes(job.status),
      finished: job.status === 'Finished',
    };
    await Job.updateOne(
      { _id: job._id, taskNo: null },
      { $set: { taskNo: await nextTaskNo(), taskDate: colomboDate(job.createdAt), road } },
      { timestamps: false },
    );
  }
  return { moved: old.length, lastTaskNo: (await Counter.findById('task'))?.seq ?? 0 };
}
