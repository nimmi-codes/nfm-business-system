import { api } from '../api.js';
import { fromCents, toCents, toNumber, today } from '../format.js';
import { Field, FormCard, useForm } from './Form.jsx';
import { Loaded } from './States.jsx';
import useLoad from './useLoad.js';

export const JOB_TYPES = ['Repair', 'Installation', 'Service'];
export const JOB_STATUSES = ['Waiting', 'In Progress', 'Finished', 'Cancelled'];

function Fields({ job, customers, staff, onSaved, onCancel }) {
  const form = useForm({
    customerId: job?.customerId?._id ?? '',
    type: job?.type ?? '',
    details: job?.details ?? '',
    quotation: fromCents(job?.quotationCents),
    invoice: fromCents(job?.invoiceCents),
    staffIds: job?.staffIds.map((s) => s._id) ?? [],
    startDate: job?.startDate ?? '',
    finishDate: job?.finishDate ?? today(),
    hoursSpent: job?.hoursSpent ?? '',
    warrantyUntil: job?.warrantyUntil ?? '',
    status: job?.status ?? 'Waiting',
  });
  const { values, errors } = form;

  const save = async ({ quotation, invoice, hoursSpent, ...rest }) => {
    const body = {
      ...rest,
      quotationCents: toCents(quotation),
      invoiceCents: toCents(invoice),
      hoursSpent: toNumber(hoursSpent),
    };
    try {
      const saved = await api(job ? `/jobs/${job._id}` : '/jobs', { method: job ? 'PUT' : 'POST', body });
      onSaved(saved);
    } catch (err) {
      // Show money errors beside the money boxes.
      if (err.errors) {
        err.errors.quotation = err.errors.quotationCents;
        err.errors.invoice = err.errors.invoiceCents;
      }
      throw err;
    }
  };

  const toggleStaff = (id) =>
    form.set(
      'staffIds',
      values.staffIds.includes(id) ? values.staffIds.filter((x) => x !== id) : [...values.staffIds, id],
    );

  return (
    <FormCard
      title={job ? 'Edit job' : 'New job'}
      form={form}
      saveLabel="Save Job"
      onSubmit={save}
      onCancel={onCancel}
    >
      <Field
        label="Customer"
        as="select"
        placeholder={customers.length ? 'Choose a customer' : 'Add a customer first'}
        options={customers.map((c) => [c._id, c.name])}
        {...form.bind('customerId')}
      />
      <Field label="Job type" as="select" placeholder="Choose a type" options={JOB_TYPES} {...form.bind('type')} />
      <Field label="What is the work?" {...form.bind('details')} />
      <Field label="Status" as="select" options={JOB_STATUSES} {...form.bind('status')} />
      <Field label="Quotation total (Rs.)" inputMode="decimal" {...form.bind('quotation')} />
      <Field label="Invoice total (Rs.)" inputMode="decimal" {...form.bind('invoice')} />
      <Field label="Start date" type="date" {...form.bind('startDate')} />
      {values.status === 'Finished' && <Field label="Finish date" type="date" {...form.bind('finishDate')} />}
      <Field label="Hours spent" inputMode="decimal" {...form.bind('hoursSpent')} />
      <Field label="Warranty until" type="date" {...form.bind('warrantyUntil')} />
      <fieldset className="field wide">
        <legend>Staff on this job</legend>
        {staff.length === 0 && <small>No staff yet. The owner adds staff on the Logins tab.</small>}
        {staff.map((s) => (
          <label key={s._id} className="check">
            <input type="checkbox" checked={values.staffIds.includes(s._id)} onChange={() => toggleStaff(s._id)} />
            {s.name}
          </label>
        ))}
        {errors.staffIds && <p className="field-error">{errors.staffIds}</p>}
      </fieldset>
    </FormCard>
  );
}

export default function JobForm(props) {
  const customers = useLoad('/customers');
  const staff = useLoad('/staff');
  return (
    <Loaded load={customers}>
      {(c) => <Loaded load={staff}>{(s) => <Fields {...props} customers={c} staff={s} />}</Loaded>}
    </Loaded>
  );
}
