import { Router } from 'express';
import { Job, Staff } from '../models.js';
import { reader, findOr404, isId, HttpError } from '../lib/validate.js';
import { today } from '../lib/dates.js';
import { officeStaffIds } from '../lib/technical.js';
import { statusOf } from '../lib/road.js';

// Work days of a task. Mounted under /api/jobs/:id/days.
export default function workDayRoutes(view) {
  const router = Router({ mergeParams: true });

  async function findJob(req) {
    const job = await findOr404(Job, req.params.id, 'Task');
    if (job.status === 'Cancelled') throw new HttpError(409, 'This task is cancelled. Reopen it first.');
    return job;
  }

  function findDay(job, req) {
    const day = isId(req.params.dayId) ? job.workDays.id(req.params.dayId) : null;
    if (!day) throw new HttpError(404, 'Work day not found');
    return day;
  }

  // The date and the people of one day.
  async function readDay(body, job, day) {
    const read = reader(body);
    const date = read.date('date', { label: 'the date', required: true });
    if (date && date > today()) read.fail('date', 'This date is in the future');
    if (date && job.workDays.some((d) => d.date === date && String(d._id) !== String(day?._id))) {
      read.fail('date', 'There is already a work day on this date');
    }
    if (date && job.road?.finished && job.finishDate && date > job.finishDate) {
      read.fail('date', 'This is after the finish date');
    }

    const staffIds = Array.isArray(body?.staffIds) ? [...new Set(body.staffIds)] : [];
    const already = new Set((day?.people ?? []).map((p) => String(p.staffId)));
    const office = await officeStaffIds();
    if (!staffIds.length) read.fail('staffIds', 'Choose who worked');
    else if (
      !staffIds.every(isId) ||
      (await Staff.countDocuments({ _id: { $in: staffIds } })) !== staffIds.length ||
      // Someone already on the day stays, even if their login has changed since.
      staffIds.some((id) => office.has(id) && !already.has(id))
    ) {
      read.fail('staffIds', 'Choose technical staff from the list');
    }
    read.check();
    return { date, staffIds };
  }

  // The start date is the first work day, and the status follows the road.
  async function save(job, res, status = 200) {
    if (job.workDays.length) {
      job.road.work = true;
      job.startDate = job.workDays.map((d) => d.date).sort()[0];
    }
    job.status = statusOf(job);
    await job.save();
    res.status(status).json(await view(job._id));
  }

  router.post('/', async (req, res) => {
    const job = await findJob(req);
    if (!job.road?.advance?.state && !job.road?.work) {
      throw new HttpError(409, 'Mark the advance, or "No advance needed", first');
    }
    const { date, staffIds } = await readDay(req.body, job);
    job.workDays.push({ date, people: staffIds.map((staffId) => ({ staffId, minutes: null })) });
    await save(job, res, 201);
  });

  router.put('/:dayId', async (req, res) => {
    const job = await findJob(req);
    const day = findDay(job, req);
    const { date, staffIds } = await readDay(req.body, job, day);
    const times = new Map(day.people.map((p) => [String(p.staffId), p.minutes]));
    if (job.road.finished && staffIds.some((id) => !times.get(id))) {
      throw new HttpError(409, 'The task is finished. Unmark "Task finished" before adding a person.');
    }
    day.date = date;
    day.people = staffIds.map((staffId) => ({ staffId, minutes: times.get(staffId) ?? null }));
    await save(job, res);
  });

  // How long each person worked that day.
  router.put('/:dayId/time', async (req, res) => {
    const job = await findJob(req);
    const day = findDay(job, req);
    const times = Array.isArray(req.body?.times) ? req.body.times : [];
    const errors = {};
    for (const person of day.people) {
      const id = String(person.staffId);
      const minutes = times.find((t) => t?.staffId === id)?.minutes ?? null;
      if (minutes === null && !job.road.finished) person.minutes = null;
      else if (!Number.isInteger(minutes) || minutes < 1 || minutes > 24 * 60) {
        errors[id] = 'Enter a time between 1 minute and 24 hours';
      } else person.minutes = minutes;
    }
    if (Object.keys(errors).length) throw new HttpError(400, 'Please fix the marked fields', errors);
    await save(job, res);
  });

  // Days with recorded time are records, so only the owner removes them.
  router.delete('/:dayId', async (req, res) => {
    const job = await findJob(req);
    const day = findDay(job, req);
    if (req.user.role !== 'owner' && day.people.some((p) => p.minutes)) {
      throw new HttpError(403, 'Only the owner can remove a day that has time recorded');
    }
    if (job.road.finished && job.workDays.length === 1) {
      throw new HttpError(409, 'A finished task needs a work day. Unmark "Task finished" first.');
    }
    day.deleteOne();
    if (!job.workDays.length) {
      job.road.work = false;
      job.startDate = null;
    }
    await save(job, res);
  });

  return router;
}
