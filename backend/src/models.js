import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });

export const ROLES = ['staff', 'office_staff', 'owner'];
export const JOB_TYPES = ['Repair', 'Installation', 'Service'];
export const JOB_STATUSES = ['Waiting', 'In Progress', 'Finished', 'Cancelled'];
export const INCOME_CATEGORIES = ['Advance', 'Balance', 'Other'];
export const EXPENSE_CATEGORIES = [
  'Fuel',
  'Salaries',
  'Vehicle leasing',
  'Parts for a job',
  'Vehicle repairs',
  'Other',
];

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'staff' },
    approved: { type: Boolean, default: false },
    staffId: { ...ref('Staff'), default: null },
  },
  { timestamps: true },
);

const staffSchema = new Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, default: '' },
    startDate: { type: String, default: null }, // YYYY-MM-DD
  },
  { timestamps: true },
);

const customerSchema = new Schema(
  {
    name: { type: String, required: true },
    contactPerson: { type: String, default: '' },
    phone: { type: String, default: '' },
    address: { type: String, default: '' },
  },
  { timestamps: true },
);

// A step that was marked, and the day it happened.
const mark = { done: Boolean, date: String };

// One day of work on a task, and how long each person worked (minutes; null = not entered yet).
const workDaySchema = new Schema({
  date: { type: String, required: true },
  people: [{ _id: false, staffId: ref('Staff'), minutes: { type: Number, default: null } }],
});

const jobSchema = new Schema(
  {
    workDays: [workDaySchema],
    payLock: Date, // only set while a balance payment is being saved
    taskNo: { type: Number },
    taskDate: { type: String, default: null }, // YYYY-MM-DD
    road: {
      quotation: mark,
      approval: mark,
      // 'got' (the date comes from the Finance record) or 'none' (no advance needed).
      advance: { state: String, date: String },
      work: Boolean,
      finished: Boolean,
    },
    customerId: { ...ref('Customer'), required: true, index: true },
    type: { type: String, enum: JOB_TYPES, required: true },
    details: { type: String, default: '' },
    quotationCents: { type: Number, default: null },
    invoiceCents: { type: Number, default: null },
    staffIds: [ref('Staff')],
    startDate: { type: String, default: null },
    finishDate: { type: String, default: null },
    hoursSpent: { type: Number, default: null },
    warrantyUntil: { type: String, default: null },
    status: { type: String, enum: JOB_STATUSES, default: 'Waiting' },
  },
  { timestamps: true },
);

// Old jobs have no number until "npm run migrate" gives them one.
jobSchema.index({ taskNo: 1 }, { unique: true, partialFilterExpression: { taskNo: { $type: 'number' } } });

const counterSchema = new Schema({ _id: String, seq: Number }, { versionKey: false });

// One record of money coming in (income) or going out (expense).
const entrySchema = new Schema(
  {
    kind: { type: String, enum: ['income', 'expense'], required: true },
    amountCents: { type: Number, required: true },
    date: { type: String, required: true, index: true },
    category: { type: String, required: true },
    jobId: { ...ref('Job'), default: null, index: true },
    note: { type: String, default: '' },
    createdBy: ref('User'),
  },
  { timestamps: true },
);

export const User = model('User', userSchema);
export const Staff = model('Staff', staffSchema);
export const Customer = model('Customer', customerSchema);
export const Job = model('Job', jobSchema);
export const Counter = model('Counter', counterSchema);
export const Entry = model('Entry', entrySchema);
