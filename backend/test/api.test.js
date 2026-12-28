// Runs against a temporary database on this computer. It never touches your real records.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.ADMIN_PASSWORD = 'test-only-owner-code';

const { createApp } = await import('../src/app.js');
const { resetLimiters } = await import('../src/routes/auth.js');
const { User } = await import('../src/models.js');
const { today } = await import('../src/lib/dates.js');
const { migrateJobs } = await import('../src/lib/migrate.js');
const { backup, restore } = await import('../src/lib/backup.js');

let mongo;
let server;
let base;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri(), { dbName: 'nfm' });
  await User.init();
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

async function call(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, text, data: text ? JSON.parse(text) : null };
}

const signup = (name, extra = {}) =>
  call('POST', '/auth/signup', {
    body: { name, email: `${name}@test.lk`, password: 'password123', ...extra },
  });

const ids = {};
let owner;
let office;
let worker;

test('sign up: owner code decides the account', async () => {
  const wrong = await signup('wrong', { ownerCode: 'nope' });
  assert.equal(wrong.status, 403);
  assert.equal(await User.countDocuments(), 0, 'no account after a wrong owner code');

  const o = await signup('owner', { ownerCode: process.env.ADMIN_PASSWORD });
  assert.equal(o.data.user.role, 'owner');
  assert.ok(!o.text.includes('passwordHash'));
  owner = o.data.token;

  const s = await signup('nimal');
  assert.equal(s.data.user.role, 'staff');
  assert.equal(s.data.user.approved, false);
  office = s.data.token;
  ids.office = s.data.user.id;

  const w = await signup('kamal');
  worker = w.data.token;
  ids.worker = w.data.user.id;

  assert.equal((await signup('nimal')).data.errors.email, 'This email already has an account');
});

test('passwords are hashed and the token lasts 7 days', async () => {
  const user = await User.findOne({ email: 'owner@test.lk' }).select('+passwordHash');
  assert.match(user.passwordHash, /^\$2/);
  const { iat, exp } = jwt.verify(owner, process.env.ADMIN_PASSWORD);
  assert.equal(exp - iat, 7 * 24 * 3600);
});

test('sign in', async () => {
  const ok = await call('POST', '/auth/login', { body: { email: 'OWNER@test.lk', password: 'password123' } });
  assert.equal(ok.status, 200);
  const bad = await call('POST', '/auth/login', { body: { email: 'owner@test.lk', password: 'x' } });
  assert.equal(bad.data.message, 'Email or password is wrong');
});

test('staff and waiting accounts cannot call management APIs', async () => {
  for (const path of ['/customers', '/jobs', '/money', '/staff', '/users']) {
    assert.equal((await call('GET', path)).status, 401, path);
    assert.equal((await call('GET', path, { token: worker })).status, 403, path);
  }
});

test('owner approves and changes roles', async () => {
  const body = { newStaff: { name: 'Nimal', phone: '0771234567', startDate: '2025-01-01' } };
  const a = await call('POST', `/users/${ids.office}/approve`, { token: owner, body });
  assert.equal(a.status, 200);
  ids.staff = a.data.staffId;

  const same = await call('POST', `/users/${ids.worker}/approve`, { token: owner, body: { staffId: ids.staff } });
  assert.equal(same.status, 400, 'one staff record, one account');
  await call('POST', `/users/${ids.worker}/approve`, { token: owner, body: { newStaff: { name: 'Kamal' } } });
  assert.equal((await call('GET', '/jobs', { token: worker })).status, 403, 'approved staff still blocked');

  await call('PATCH', `/users/${ids.office}/role`, { token: owner, body: { role: 'office_staff' } });
  assert.equal((await call('GET', '/jobs', { token: office })).status, 200);
  assert.equal((await call('GET', '/users', { token: office })).status, 403, 'Logins is owner only');
});

test('customers, jobs and money add up', async () => {
  const c = await call('POST', '/customers', { token: office, body: { name: 'Sea View Hotel' } });
  assert.equal(c.status, 201);
  ids.customer = c.data._id;

  const job = {
    customerId: ids.customer,
    type: 'Repair',
    taskDate: '2025-03-01',
    quotationCents: 5000000,
    staffIds: [ids.staff],
  };
  const j = await call('POST', '/jobs', { token: office, body: job });
  assert.equal(j.status, 201);
  ids.job = j.data._id;

  const add = (body) => call('POST', '/money', { token: office, body: { date: '2025-03-10', ...body } });
  for (const [kind, category] of [['expense', 'Parts for a job']]) {
    const res = await add({ kind, category, amountCents: 100 });
    assert.equal(res.data.errors.jobId, 'Choose the task this is for', category);
  }
  assert.ok((await add({ kind: 'expense', category: 'Fuel', amountCents: 10.5 })).data.errors.amountCents);
  assert.ok((await add({ kind: 'income', category: 'Other', amountCents: 100, date: '2999-01-01' })).data.errors.date);

  for (const [name, body] of [['quotation'], ['approval'], ['advance', { type: 'got', amountCents: 2000000 }]]) {
    assert.equal((await call('POST', `/jobs/${ids.job}/steps/${name}`, { token: office, body: body ?? {} })).status, 200, name);
  }
  const { entries: [advance] } = (await call('GET', `/jobs/${ids.job}`, { token: office })).data;
  await call('PUT', `/money/${advance._id}`, {
    token: office,
    body: { category: 'Advance', amountCents: 2000000, date: '2025-03-10', jobId: ids.job },
  });
  await add({ kind: 'expense', category: 'Parts for a job', amountCents: 750050, jobId: ids.job });
  await add({ kind: 'expense', category: 'Fuel', amountCents: 250000 });

  let view = (await call('GET', `/jobs/${ids.job}`, { token: office })).data.job;
  assert.equal(view.priceCents, 5000000);
  assert.equal(view.balanceCents, 3000000);
  assert.equal(view.profitCents, 1249950);

  await call('PUT', `/jobs/${ids.job}`, { token: office, body: { ...job, invoiceCents: 6000000 } });
  view = (await call('GET', `/jobs/${ids.job}`, { token: office })).data.job;
  assert.equal(view.priceCents, 6000000, 'invoice replaces quotation');
  assert.equal(view.balanceCents, 4000000);

  const month = (await call('GET', '/money?month=2025-03', { token: office })).data;
  assert.equal(month.incomeCents, 2000000);
  assert.equal(month.expenseCents, 1000050);
  assert.equal(month.profitCents, 999950);
  assert.equal(month.biggestExpenses[0].amountCents, 750050);

  const history = (await call('GET', `/customers/${ids.customer}`, { token: office })).data;
  assert.equal(history.jobs.length, 1);
  assert.equal(history.payments.length, 1);
});

test('the road opens in order and saves each date', async () => {
  const step = (name, body, token = office, id = ids.job) => call('POST', `/jobs/${id}/steps/${name}`, { token, body: body ?? {} });
  const now = (res) => res.data.currentStep;
  // The task already has an advance entered from earlier, so use a new one.
  const made = await call('POST', '/jobs', {
    token: office,
    body: { customerId: ids.customer, type: 'Service', taskDate: '2025-03-01', quotationCents: 1000000 },
  });
  const id = made.data._id;
  assert.equal(made.data.taskNo, 2, 'IDs go up');
  assert.equal((await step('approval', {}, office, id)).status, 409, 'approval before quotation');
  assert.equal((await step('quotation', {}, worker, id)).status, 403, 'technical staff cannot mark');

  let res = await step('quotation', {}, office, id);
  assert.equal(res.data.taskCode, 'T-0002');
  assert.equal(now(res), 'Approval waiting');
  assert.match(res.data.steps[1].date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(now(await step('approval', {}, office, id)), 'Advance waiting');
  assert.equal((await step('work', {}, office, id)).status, 409, 'no work before the advance step');

  assert.ok((await step('advance', { type: 'got' }, office, id)).data.errors.amountCents);
  assert.ok((await step('advance', { type: 'got', amountCents: 2000000 }, office, id)).data.errors.amountCents);
  res = await step('advance', { type: 'got', amountCents: 300000 }, office, id);
  assert.equal(now(res), 'Ready to start work');
  assert.equal(res.data.balanceCents, 700000);
  assert.equal((await step('advance', { type: 'got', amountCents: 1 }, office, id)).status, 409, 'not counted twice');

  const one = await call('GET', `/jobs/${id}`, { token: office });
  assert.equal(one.data.entries.length, 1);
  assert.equal(one.data.entries[0].category, 'Advance');
  const typed = await call('POST', '/money', {
    token: office,
    body: { kind: 'income', category: 'Advance', amountCents: 5, date: '2025-03-02', jobId: id },
  });
  assert.equal(typed.status, 400, 'an advance cannot be typed again in Finance');

  res = await call('PATCH', `/jobs/${id}/steps/advance`, { token: office, body: { date: '2025-03-05' } });
  assert.equal(res.data.steps[3].date, '2025-03-05');
  assert.equal((await call('GET', `/jobs/${id}`, { token: office })).data.entries[0].date, '2025-03-05');

  assert.equal((await step('work', {}, office, id)).status, 409, 'work starts with a work day');
  assert.equal((await step('finished', {}, office, id)).status, 409, 'no work days yet');

  // ids.staff belongs to the office account, so it is not technical.
  const tech = async (name) => (await call('POST', '/staff', { token: office, body: { name } })).data._id;
  const [sunil, ruwan] = [await tech('Sunil'), await tech('Ruwan')];
  const listed = (await call('GET', '/staff', { token: office })).data;
  assert.equal(listed.find((s) => s._id === ids.staff).technical, false);
  assert.equal(listed.find((s) => s._id === sunil).technical, true);

  const days = `/jobs/${id}/days`;
  const addDay = (body, token = office) => call('POST', days, { token, body });
  assert.equal((await addDay({ date: '2025-03-06', staffIds: [sunil] }, worker)).status, 403);
  assert.ok((await addDay({ date: '2025-03-06', staffIds: [ids.staff] })).data.errors.staffIds, 'office staff');
  assert.ok((await addDay({ date: '2025-03-06', staffIds: [] })).data.errors.staffIds);
  assert.ok((await addDay({ date: '2999-01-01', staffIds: [sunil] })).data.errors.date);
  await addDay({ date: '2025-03-08', staffIds: [sunil] });
  res = await addDay({ date: '2025-03-06', staffIds: [sunil, ruwan] });
  assert.equal(now(res), 'Work in progress');
  assert.equal(res.data.startDate, '2025-03-06', 'start date is the first work day');
  assert.deepEqual(res.data.workDays.map((d) => d.date), ['2025-03-06', '2025-03-08']);
  assert.ok((await addDay({ date: '2025-03-06', staffIds: [sunil] })).data.errors.date, 'one day per date');

  const [first, second] = res.data.workDays.map((d) => d._id);
  const time = (day, times) => call('PUT', `${days}/${day}/time`, { token: office, body: { times } });
  assert.ok((await time(first, [{ staffId: sunil, minutes: 1500 }])).data.errors[sunil]);
  await time(first, [{ staffId: sunil, minutes: 210 }, { staffId: ruwan, minutes: 180 }]);
  res = await step('finished', {}, office, id);
  assert.equal(res.data.message, 'Enter the time for Day 2 first');
  await time(second, [{ staffId: sunil, minutes: 60 }]);
  res = await step('finished', {}, office, id);
  assert.equal(now(res), 'Balance waiting');
  assert.equal(res.data.status, 'Finished');

  assert.equal((await time(second, [])).status, 400, 'a finished task keeps its times');
  assert.equal((await addDay({ date: today(), staffIds: [sunil] })).status, 201);
  const extra = (await call('GET', `/jobs/${id}`, { token: office })).data.job.workDays.at(-1)._id;
  assert.equal((await call('DELETE', `${days}/${extra}`, { token: office })).status, 200, 'an empty day');
  assert.equal((await call('DELETE', `${days}/${second}`, { token: office })).status, 403);

  const unmark = (name, token) => call('DELETE', `/jobs/${id}/steps/${name}`, { token });
  assert.equal((await unmark('work', office)).status, 409, 'latest step first');
  assert.equal((await unmark('finished', office)).status, 200);
  assert.equal((await unmark('work', office)).status, 409, 'remove the work days first');
  assert.equal((await call('DELETE', `${days}/${second}`, { token: owner })).status, 200);
  res = await call('DELETE', `${days}/${first}`, { token: owner });
  assert.equal(res.data.startDate, null);
  assert.equal(now(res), 'Ready to start work');
  assert.equal((await unmark('advance', office)).status, 403, 'removing money is owner only');
  res = await unmark('advance', owner);
  assert.equal(res.data.receivedCents, 0);
  assert.equal(now(res), 'Advance waiting');

  res = await step('advance', { type: 'none' }, office, id);
  assert.equal(now(res), 'Ready to start work');
  assert.equal((await call('GET', `/jobs/${id}`, { token: office })).data.entries.length, 0);

  res = await call('PATCH', `/jobs/${id}/cancel`, { token: office, body: { cancelled: true } });
  assert.equal(now(res), 'Cancelled');
  assert.equal((await step('work', {}, office, id)).status, 409);
  res = await call('PATCH', `/jobs/${id}/cancel`, { token: office, body: { cancelled: false } });
  assert.equal(now(res), 'Ready to start work');

  assert.equal((await call('DELETE', `/jobs/${id}`, { token: owner })).status, 204);
  const next = await call('GET', '/jobs/next-id', { token: office });
  assert.equal(next.data.taskCode, 'T-0003', 'a deleted ID is not used again');
});

test('the balance is paid in parts, counted once, and linked to Finance', async () => {
  const made = await call('POST', '/jobs', { token: office, body: { customerId: ids.customer, type: 'Repair', taskDate: today() } });
  const id = made.data._id;
  const sunil = (await call('POST', '/staff', { token: office, body: { name: 'Kasun' } })).data._id;
  const post = (path, body = {}, token = office) => call('POST', `/jobs/${id}${path}`, { token, body });
  const pay = (amountCents, token) => post('/steps/balance', { amountCents }, token);

  assert.equal((await pay(100)).status, 409, 'not finished yet');
  for (const step of ['quotation', 'approval']) await post(`/steps/${step}`);
  await post('/steps/advance', { type: 'none' });
  const day = (await post('/days', { date: today(), staffIds: [sunil] })).data.workDays[0]._id;
  await call('PUT', `/jobs/${id}/days/${day}/time`, { token: office, body: { times: [{ staffId: sunil, minutes: 60 }] } });
  await post('/steps/finished');
  assert.equal((await pay(100)).data.message, 'Enter the price of this task first');
  await call('PUT', `/jobs/${id}`, {
    token: office,
    body: { customerId: ids.customer, type: 'Repair', taskDate: today(), quotationCents: 1000 },
  });

  // Pretend the work finished ten days ago.
  const tenDaysAgo = new Date(Date.parse(today()) - 10 * 86400000).toISOString().slice(0, 10);
  await mongoose.connection.db
    .collection('jobs')
    .updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $set: { finishDate: tenDaysAgo, 'workDays.0.date': tenDaysAgo } });
  const read = async () => (await call('GET', `/jobs/${id}`, { token: office })).data;
  assert.equal((await read()).job.waitingDays, 10);

  assert.equal((await pay(400, worker)).status, 403, 'technical staff cannot');
  assert.ok((await pay(1001)).data.errors.amountCents);
  let res = await pay(400);
  assert.equal(res.data.balanceCents, 600);
  assert.equal(res.data.currentStep, 'Balance waiting');
  assert.equal(res.data.daysToPay, null);

  // Two clicks at the same moment save one payment.
  const both = await Promise.all([pay(600), pay(600)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409]);
  let now = await read();
  assert.equal(now.job.balanceCents, 0);
  assert.equal(now.job.currentStep, 'Finished');
  assert.deepEqual(now.job.steps.slice(6).map((s) => [s.label, s.done]), [['Balance received', true], ['Finished', true]]);
  assert.equal(now.job.daysToPay, 10);
  assert.equal(now.entries.length, 2);
  assert.equal((await pay(1)).data.message, 'The balance is already paid');

  const month = (await call('GET', '/money', { token: office })).data;
  const inFinance = month.entries.filter((e) => e.jobId?._id === id);
  assert.equal(inFinance.length, 2, 'each payment is in Finance once');
  assert.ok(inFinance[0].jobId.taskNo);
  assert.equal(inFinance[0].jobId.customerId.name, 'Sea View Hotel');

  const typed = await call('POST', '/money', {
    token: office,
    body: { kind: 'income', category: 'Balance', amountCents: 5, date: today(), jobId: id },
  });
  assert.equal(typed.status, 400, 'balance cannot be typed in Finance');

  const [first] = now.entries;
  const change = (amountCents) =>
    call('PUT', `/money/${first._id}`, { token: office, body: { category: 'Balance', amountCents, date: today(), jobId: id } });
  assert.equal((await change(first.amountCents + 1)).status, 400, 'not above the price');
  assert.equal((await change(first.amountCents - 100)).status, 200);
  assert.equal((await read()).job.balanceCents, 100, 'the task follows the change');

  assert.equal((await call('DELETE', `/jobs/${id}/steps/finished`, { token: office })).status, 409);
  assert.equal((await call('DELETE', `/jobs/${id}/steps/balance`, { token: office })).status, 403);
  res = await call('DELETE', `/jobs/${id}/steps/balance`, { token: owner });
  assert.equal(res.data.balanceCents, 1000);
  assert.equal((await read()).entries.length, 0);
  assert.equal((await call('DELETE', `/jobs/${id}`, { token: owner })).status, 204);
});

test('staff analysis is for owner and office, technical staff only', async () => {
  assert.equal((await call('GET', '/staff/analysis', { token: worker })).status, 403);
  const res = await call('GET', '/staff/analysis?from=2025-01-01&to=2025-12-31', { token: office });
  assert.equal(res.status, 200);
  assert.ok(!res.data.staff.some((s) => s.staffId === ids.staff), 'office staff is left out');
  assert.equal((await call('GET', `/staff/${ids.staff}/analysis`, { token: owner })).status, 404);
  const one = await call('GET', `/staff/${res.data.staff[0].staffId}/analysis`, { token: owner });
  assert.ok(Array.isArray(one.data.person.tasks));
  assert.equal((await call('GET', '/staff/analysis?from=2025-02-01&to=2025-01-01', { token: owner })).status, 400);
});

test('customer analysis is for owner and office only', async () => {
  assert.equal((await call('GET', '/customers/analysis', { token: worker })).status, 403);
  const all = await call('GET', '/customers/analysis', { token: office });
  assert.equal(all.status, 200);
  const hotel = all.data.customers.find((c) => c.customerId === ids.customer);
  assert.equal(hotel.name, 'Sea View Hotel');
  const one = await call('GET', `/customers/${ids.customer}`, { token: office });
  assert.equal(one.data.stats.tasks, hotel.tasks);
  assert.equal(one.data.stats.paidCents, hotel.paidCents);
});

test('old jobs move to the road without guessing, and a backup can be restored', async () => {
  const { insertedId } = await mongoose.connection.db.collection('jobs').insertOne({
    customerId: new mongoose.Types.ObjectId(ids.customer),
    type: 'Repair',
    status: 'Finished',
    quotationCents: 100,
    startDate: '2025-02-01',
    finishDate: '2025-02-03',
    staffIds: [],
    createdAt: new Date('2025-01-31T20:00:00Z'),
  });
  assert.equal((await migrateJobs()).moved, 1);
  assert.equal((await migrateJobs()).moved, 0, 'safe to run twice');

  const { job } = (await call('GET', `/jobs/${insertedId}`, { token: office })).data;
  assert.equal(job.taskDate, '2025-02-01', 'the day it was added, in Sri Lanka');
  assert.deepEqual(job.steps.map((s) => s.done), [true, false, false, false, true, true, false, false]);
  assert.equal(job.currentStep, 'Balance waiting');

  const folder = await mkdtemp(join(tmpdir(), 'nfm-'));
  const saved = await backup(mongoose.connection.db, folder);
  await mongoose.connection.db.collection('jobs').deleteMany({});
  assert.deepEqual(await restore(mongoose.connection.db, folder), saved);
  const back = await mongoose.connection.db.collection('jobs').findOne({ _id: insertedId });
  assert.equal(back.createdAt.toISOString(), '2025-01-31T20:00:00.000Z');
  await mongoose.connection.db.collection('jobs').deleteOne({ _id: insertedId });
  await rm(folder, { recursive: true });
});

test('only the owner deletes, and linked records are kept', async () => {
  assert.equal((await call('DELETE', `/customers/${ids.customer}`, { token: office })).status, 403);
  assert.equal((await call('DELETE', `/customers/${ids.customer}`, { token: owner })).status, 409);
  assert.equal((await call('DELETE', `/jobs/${ids.job}`, { token: owner })).status, 409);

  const { entries } = (await call('GET', `/jobs/${ids.job}`, { token: owner })).data;
  for (const e of entries) {
    assert.equal((await call('DELETE', `/money/${e._id}`, { token: office })).status, 403);
    assert.equal((await call('DELETE', `/money/${e._id}`, { token: owner })).status, 204);
  }
  assert.equal((await call('DELETE', `/jobs/${ids.job}`, { token: owner })).status, 204);
  assert.equal((await call('DELETE', `/customers/${ids.customer}`, { token: owner })).status, 204);
});

test('repeated wrong tries are blocked', async () => {
  resetLimiters();
  const attempt = () => call('POST', '/auth/login', { body: { email: 'owner@test.lk', password: 'bad' } });
  for (let i = 0; i < 10; i += 1) assert.equal((await attempt()).status, 401);
  assert.equal((await attempt()).status, 429);

  for (let i = 0; i < 10; i += 1) assert.equal((await signup('x', { ownerCode: 'bad' })).status, 403);
  assert.equal((await signup('x', { ownerCode: 'bad' })).status, 429);
  assert.equal((await signup('sunil')).status, 201, 'normal staff sign up still works');
});
