// Staff productivity, worked out only from the time entered on work days. Nothing is guessed.
// "Own time" is one person's time on one task. Shared tasks count each person's own hours.

const DAY = 86_400_000;
const TREND_DAYS = 90;
const TREND_TASKS = 3; // finished tasks needed in each half before saying up or down

const sum = (list) => list.reduce((total, n) => total + n, 0);
const average = (list) => (list.length ? Math.round(sum(list) / list.length) : null);
const shift = (date, days) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

// jobs: plain task records, with customerId filled in. staffIds: technical staff only.
export function analyse(jobs, staffIds, { from, to, today }) {
  const technical = new Set(staffIds.map(String));
  const inPeriod = (date) => Boolean(date) && date >= from && date <= to;

  // One record for each person on each task.
  const records = [];
  for (const job of jobs) {
    const taskMinutes = sum((job.workDays ?? []).flatMap((d) => d.people.map((p) => p.minutes ?? 0)));
    const people = new Map();
    for (const day of job.workDays ?? []) {
      for (const p of day.people) {
        const id = String(p.staffId);
        if (!p.minutes || !technical.has(id)) continue;
        if (!people.has(id)) people.set(id, []);
        people.get(id).push({ date: day.date, minutes: p.minutes });
      }
    }
    const finishDate = job.road?.finished && job.status !== 'Cancelled' ? (job.finishDate ?? null) : null;
    for (const [staffId, days] of people) {
      records.push({ staffId, job, days, taskMinutes, finishDate, minutes: sum(days.map((d) => d.minutes)) });
    }
  }

  // The team average for a type of task, only if someone else has done that type too.
  const teamAverage = (list, type, staffId) => {
    const same = list.filter((r) => r.job.type === type);
    if (!same.some((r) => r.staffId !== staffId)) return null;
    return { minutes: average(same.map((r) => r.minutes)), count: same.length };
  };

  const allFinished = records.filter((r) => r.finishDate);
  const finishedInPeriod = allFinished.filter((r) => inPeriod(r.finishDate));

  // Is this person taking less or more time than the team, lately compared with before?
  function trend(staffId) {
    const half = (start, end) =>
      allFinished
        .filter((r) => r.staffId === staffId && r.finishDate > start && r.finishDate <= end)
        .map((r) => {
          const team = teamAverage(allFinished, r.job.type, staffId);
          return team ? r.minutes / team.minutes : null;
        })
        .filter((ratio) => ratio !== null);
    const middle = shift(today, -TREND_DAYS);
    const recent = half(middle, today);
    const earlier = half(shift(middle, -TREND_DAYS), middle);
    if (recent.length < TREND_TASKS || earlier.length < TREND_TASKS) return { state: 'none' };
    const mean = (list) => sum(list) / list.length;
    const change = (mean(recent) - mean(earlier)) / mean(earlier);
    const state = change < -0.1 ? 'up' : change > 0.1 ? 'down' : 'same';
    return { state, percent: Math.round(Math.abs(change) * 100) };
  }

  return staffIds.map((id) => {
    const staffId = String(id);
    const mine = records.filter((r) => r.staffId === staffId);
    const time = mine.flatMap((r) => r.days.filter((d) => inPeriod(d.date)));
    const finished = finishedInPeriod.filter((r) => r.staffId === staffId);
    const minutes = sum(time.map((d) => d.minutes));
    const daysWorked = new Set(time.map((d) => d.date)).size;
    const types = [...new Set(finished.map((r) => r.job.type))].sort();

    const tasks = mine
      .filter((r) => r.days.some((d) => inPeriod(d.date)) || inPeriod(r.finishDate))
      .map((r) => {
        const dates = r.days.map((d) => d.date).sort();
        return {
          jobId: String(r.job._id),
          taskNo: r.job.taskNo ?? null,
          type: r.job.type,
          details: r.job.details ?? '',
          customer: r.job.customerId?.name ?? '',
          firstDate: dates[0],
          lastDate: dates.at(-1),
          days: dates.length,
          myMinutes: r.minutes,
          taskMinutes: r.taskMinutes,
          finishDate: r.finishDate,
        };
      })
      .sort((a, b) => b.lastDate.localeCompare(a.lastDate));

    return {
      staffId,
      minutes,
      daysWorked,
      minutesPerDay: daysWorked ? Math.round(minutes / daysWorked) : null,
      tasksWorked: mine.filter((r) => r.days.some((d) => inPeriod(d.date))).length,
      tasksFinished: finished.length,
      averageMinutes: average(finished.map((r) => r.minutes)),
      byType: types.map((type) => {
        const own = finished.filter((r) => r.job.type === type);
        return {
          type,
          minutes: average(own.map((r) => r.minutes)),
          count: own.length,
          team: teamAverage(finishedInPeriod, type, staffId),
        };
      }),
      trend: trend(staffId),
      timeline: time.sort((a, b) => a.date.localeCompare(b.date)),
      tasks,
    };
  });
}
