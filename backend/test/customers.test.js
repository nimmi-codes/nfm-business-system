import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCustomers, customerStats } from '../src/lib/customerStats.js';

const task = (id, customerId, more = {}) => ({
  _id: id,
  customerId,
  type: 'Repair',
  status: 'Finished',
  taskDate: '2025-03-01',
  priceCents: 1000,
  receivedCents: 1000,
  balanceCents: 0,
  daysToPay: null,
  waitingDays: null,
  steps: [
    { key: 'quotation', done: true },
    { key: 'approval', done: true },
    { key: 'advance', done: true, state: 'got' },
    { key: 'finished', done: true },
  ],
  ...more,
});

const tasks = [
  task('1', 'a', { daysToPay: 2 }),
  task('2', 'a', { daysToPay: 5, taskDate: '2025-04-09' }),
  task('3', 'a', { receivedCents: 300, balanceCents: 700, waitingDays: 40 }),
  task('4', 'b', { daysToPay: 0 }),
  task('5', 'b', { receivedCents: 0, balanceCents: 1000, waitingDays: 90 }),
  task('6', 'b', { status: 'Cancelled', balanceCents: 1000, receivedCents: 50 }),
  task('7', 'b', { priceCents: null, balanceCents: null, receivedCents: 0 }),
];

test('one customer: waiting tasks are kept out of the average', () => {
  const a = customerStats(tasks.filter((t) => t.customerId === 'a'));
  assert.equal(a.tasks, 3);
  assert.equal(a.averageDays, 3.5);
  assert.equal(a.paidCents, 2300);
  assert.equal(a.dueCents, 700);
  assert.deepEqual(a.unpaid.map((u) => u.days), [40]);
  assert.deepEqual(a.byMonth, [{ month: '2025-03', count: 2 }, { month: '2025-04', count: 1 }]);
});

test('all customers: oldest unpaid first, cancelled left out', () => {
  const all = allCustomers([{ _id: 'a', name: 'A' }, { _id: 'b', name: 'B' }, { _id: 'c', name: 'C' }], tasks);
  assert.equal(all.dueCents, 1700);
  assert.equal(all.averageDays, 2.3, 'each paid task counts once');
  assert.deepEqual(all.unpaid.map((u) => u.name), ['B', 'A']);
  assert.equal(all.noPrice, 1);
  const [a, b, c] = all.customers;
  assert.equal(a.tasks, 3);
  assert.equal(b.tasks, 3, 'the cancelled task is not counted');
  assert.equal(c.averageDays, null, 'no number without data');
});
