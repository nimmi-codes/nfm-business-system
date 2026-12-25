// Runs against a temporary database on this computer. It never touches your real records.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.ADMIN_PASSWORD = 'test-only-owner-code';

const { createApp } = await import('../src/app.js');
const { resetLimiters } = await import('../src/routes/auth.js');
const { User } = await import('../src/models.js');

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
    status: 'Waiting',
    quotationCents: 5000000,
    staffIds: [ids.staff],
  };
  const j = await call('POST', '/jobs', { token: office, body: job });
  assert.equal(j.status, 201);
  ids.job = j.data._id;

  const add = (body) => call('POST', '/money', { token: office, body: { date: '2025-03-10', ...body } });
  for (const [kind, category] of [['income', 'Advance'], ['income', 'Balance'], ['expense', 'Parts for a job']]) {
    const res = await add({ kind, category, amountCents: 100 });
    assert.equal(res.data.errors.jobId, 'Choose the job this is for', category);
  }
  assert.ok((await add({ kind: 'expense', category: 'Fuel', amountCents: 10.5 })).data.errors.amountCents);
  assert.ok((await add({ kind: 'income', category: 'Other', amountCents: 100, date: '2999-01-01' })).data.errors.date);

  await add({ kind: 'income', category: 'Advance', amountCents: 2000000, jobId: ids.job });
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

test('Finished needs a finish date and hours', async () => {
  const set = (body) => call('PATCH', `/jobs/${ids.job}/status`, { token: office, body });
  const missing = await set({ status: 'Finished' });
  assert.deepEqual(Object.keys(missing.data.errors).sort(), ['finishDate', 'hoursSpent']);
  const done = await set({ status: 'Finished', finishDate: '2025-03-12', hoursSpent: 5.5 });
  assert.equal(done.data.status, 'Finished');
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
