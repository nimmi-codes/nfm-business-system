import { useState } from 'react';
import { api } from '../api.js';
import { fromCents, toCents, toNumber, today } from '../format.js';
import Combobox from './Combobox.jsx';
import CustomerForm from './CustomerForm.jsx';
import { Field, FormBody, useForm } from './Form.jsx';
import Modal from './Modal.jsx';
import { Loaded } from './States.jsx';
import useLoad from './useLoad.js';

export const JOB_TYPES = ['Repair', 'Installation', 'Service'];

function Fields({ job, next, customers: saved, staff, onSaved, onCancel }) {
  const form = useForm({
    taskDate: job?.taskDate ?? next?.date ?? today(),
    customerId: job?.customerId?._id ?? '',
    type: job?.type ?? '',
    details: job?.details ?? '',
    quotation: fromCents(job?.quotationCents),
    invoice: fromCents(job?.invoiceCents),
    staffIds: job?.staffIds.map((s) => s._id) ?? [],
    hoursSpent: job?.hoursSpent ?? '',
    warrantyUntil: job?.warrantyUntil ?? '',
  });
  const { values, errors } = form;
  const [customers, setCustomers] = useState(saved);
  // The name typed in the drop-down, while "Add new customer" is open.
  const [newName, setNewName] = useState(null);

  const save = async ({ quotation, invoice, hoursSpent, ...rest }) => {
    const body = {
      ...rest,
      quotationCents: toCents(quotation),
      invoiceCents: toCents(invoice),
      hoursSpent: toNumber(hoursSpent),
    };
    try {
      const result = await api(job ? `/jobs/${job._id}` : '/jobs', { method: job ? 'PUT' : 'POST', body });
      onSaved(result);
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
    <>
      <FormBody form={form} saveLabel="Save Task" onSubmit={save} onCancel={onCancel}>
        <Field label="Task ID" value={job?.taskCode ?? next?.taskCode ?? ''} readOnly />
        <Field label="Date" type="date" max={today()} {...form.bind('taskDate')} />
        <Combobox
          label="Customer"
          placeholder="Search customers"
          value={values.customerId}
          error={errors.customerId}
          options={customers.map((c) => [c._id, c.name])}
          onChange={(id) => form.set('customerId', id)}
          addLabel="Add new customer"
          onAdd={setNewName}
        />
        <Field label="Task type" as="select" placeholder="Choose a type" options={JOB_TYPES} {...form.bind('type')} />
        <Field label="Title (what is the work?)" {...form.bind('details')} />
        <Field label="Quotation total (Rs.)" inputMode="decimal" {...form.bind('quotation')} />
        <Field label="Invoice total (Rs.)" inputMode="decimal" {...form.bind('invoice')} />
        <Field label="Hours spent" inputMode="decimal" {...form.bind('hoursSpent')} />
        <Field label="Warranty until" type="date" {...form.bind('warrantyUntil')} />
        <fieldset className="field wide">
          <legend>Staff on this task</legend>
          {staff.length === 0 && <small>No staff yet. Add staff on the Staff tab.</small>}
          {staff.map((s) => (
            <label key={s._id} className="check">
              <input type="checkbox" checked={values.staffIds.includes(s._id)} onChange={() => toggleStaff(s._id)} />
              {s.name}
            </label>
          ))}
          {errors.staffIds && <p className="field-error">{errors.staffIds}</p>}
        </fieldset>
      </FormBody>

      {/* Outside the task form, so saving a customer does not also save the task. */}
      <Modal open={newName !== null} title="New customer" onClose={() => setNewName(null)}>
        <CustomerForm
          startName={newName ?? ''}
          onCancel={() => setNewName(null)}
          onSaved={(customer) => {
            setCustomers((list) => [...list, customer]);
            form.set('customerId', customer._id);
            setNewName(null);
          }}
        />
      </Modal>
    </>
  );
}

function NewJobForm(props) {
  const next = useLoad('/jobs/next-id');
  return <Loaded load={next}>{(n) => <Fields {...props} next={n} />}</Loaded>;
}

export default function JobForm(props) {
  const customers = useLoad('/customers');
  const staff = useLoad('/staff');
  const Inner = props.job ? Fields : NewJobForm;
  return (
    <Loaded load={customers}>
      {(c) => <Loaded load={staff}>{(s) => <Inner {...props} customers={c} staff={s} />}</Loaded>}
    </Loaded>
  );
}
