import { Router } from 'express';
import { Customer, Job, Entry } from '../models.js';
import { reader, findOr404, HttpError } from '../lib/validate.js';
import { withTotals } from '../lib/money.js';
import { allCustomers, customerStats } from '../lib/customerStats.js';
import { requireOwner } from '../middleware/auth.js';

const router = Router();

function readCustomer(body) {
  const read = reader(body);
  const data = {
    name: read.text('name', { label: 'the customer name', required: true, max: 120 }),
    contactPerson: read.text('contactPerson', { max: 80 }),
    phone: read.text('phone', { max: 30 }),
    address: read.text('address', { max: 300 }),
  };
  if (data.phone && !/^[0-9+()\-\s/]{7,}$/.test(data.phone)) read.fail('phone', 'Enter a correct phone number');
  read.check();
  return data;
}

router.get('/', async (req, res) => {
  res.json(await Customer.find().sort({ name: 1 }).collation({ locale: 'en' }));
});

router.post('/', async (req, res) => {
  res.status(201).json(await Customer.create(readCustomer(req.body)));
});

// Must come before "/:id".
router.get('/analysis', async (req, res) => {
  const [customers, jobs] = await Promise.all([Customer.find().sort({ name: 1 }), Job.find()]);
  const tasks = await withTotals(jobs);
  res.json(allCustomers(customers, tasks));
});

router.get('/:id', async (req, res) => {
  const customer = await findOr404(Customer, req.params.id, 'Customer');
  const jobs = await Job.find({ customerId: customer._id }).sort({ taskNo: -1, createdAt: -1 });
  // Both at the same time.
  const [withMoney, payments] = await Promise.all([
    withTotals(jobs),
    Entry.find({ kind: 'income', jobId: { $in: jobs.map((j) => j._id) } })
      .sort({ date: -1, createdAt: -1 })
      .populate('jobId', 'type details'),
  ]);
  res.json({ customer, jobs: withMoney, payments, stats: customerStats(withMoney) });
});

router.put('/:id', async (req, res) => {
  const customer = await findOr404(Customer, req.params.id, 'Customer');
  customer.set(readCustomer(req.body));
  await customer.save();
  res.json(customer);
});

router.delete('/:id', requireOwner, async (req, res) => {
  const customer = await findOr404(Customer, req.params.id, 'Customer');
  if (await Job.exists({ customerId: customer._id })) {
    throw new HttpError(409, 'This customer has tasks, so it cannot be deleted');
  }
  await customer.deleteOne();
  res.status(204).end();
});

export default router;
