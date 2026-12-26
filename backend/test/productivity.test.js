import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse } from '../src/lib/productivity.js';

const job = (id, type, finishDate, ...days) => ({
  _id: id,
  type,
  status: finishDate ? 'Finished' : 'In Progress',
  finishDate,
  road: { finished: Boolean(finishDate) },
  workDays: days.map(([date, ...people]) => ({ date, people: people.map(([staffId, minutes]) => ({ staffId, minutes })) })),
});
const period = { from: '2025-03-01', to: '2025-03-31', today: '2025-03-31' };

test('shared tasks count each person’s own time', () => {
  const jobs = [
    job('1', 'Repair', '2025-03-03', ['2025-03-02', ['a', 120], ['b', 60]], ['2025-03-03', ['a', 60], ['office', 500]]),
    job('2', 'Repair', '2025-03-10', ['2025-03-10', ['b', 180]]),
    job('3', 'Service', null, ['2025-03-12', ['a', 30]], ['2025-02-01', ['a', 999]]),
  ];
  const [a, b, c] = analyse(jobs, ['a', 'b', 'c'], period);

  assert.equal(a.minutes, 210, 'February is outside the period');
  assert.equal(a.daysWorked, 3);
  assert.equal(a.minutesPerDay, 70);
  assert.equal(a.tasksWorked, 2);
  assert.equal(a.tasksFinished, 1);
  assert.equal(a.averageMinutes, 180);
  assert.equal(a.tasks.find((t) => t.jobId === '1').taskMinutes, 740, 'task total includes everyone');
  assert.equal(b.averageMinutes, 120);
  assert.deepEqual(a.byType, [{ type: 'Repair', minutes: 180, count: 1, team: { minutes: 140, count: 3 } }]);
  assert.deepEqual(a.trend, { state: 'none' });

  assert.equal(c.minutes, 0);
  assert.equal(c.averageMinutes, null, 'no number without data');
  assert.equal(c.minutesPerDay, null);
});

test('no team average when nobody else did that type', () => {
  const jobs = [job('1', 'Repair', '2025-03-03', ['2025-03-03', ['a', 60]])];
  const [a] = analyse(jobs, ['a'], period);
  assert.equal(a.byType[0].team, null);
});

test('going up means taking less time than before', () => {
  const made = (n, date, mine) => job(n, 'Repair', date, [date, ['a', mine], ['b', 100]]);
  const earlier = ['2024-10-10', '2024-11-10', '2024-12-10'].map((d, i) => made(`e${i}`, d, 200));
  const recent = ['2025-01-10', '2025-02-10', '2025-03-10'].map((d, i) => made(`r${i}`, d, 100));
  const [a] = analyse([...earlier, ...recent], ['a', 'b'], period);
  assert.equal(a.trend.state, 'up');
  assert.equal(a.trend.percent, 50);
  const [few] = analyse([...earlier, ...recent.slice(1)], ['a', 'b'], period);
  assert.equal(few.trend.state, 'none', 'needs three tasks in each half');
});
