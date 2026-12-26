import { useState } from 'react';
import { api } from '../api.js';
import { fromCents, toCents, today } from '../format.js';
import Combobox from './Combobox.jsx';
import CustomerForm from './CustomerForm.jsx';
import { Field, FormBody, useForm } from './Form.jsx';
import Modal from './Modal.jsx';
import { Loaded } from './States.jsx';
import useLoad from './useLoad.js';

export const JOB_TYPES = ['Repair', 'Installation', 'Service'];

function Fields({ job, next, customers: saved, onSaved, onCancel }) {
  const form = useForm({
    taskDate: job?.taskDate ?? next?.date ?? today(),
    customerId: job?.customerId?._id ?? '',
    type: job?.type ?? '',
    details: job?.details ?? '',
    quotation: fromCents(job?.quotationCents),
    invoice: fromCents(job?.invoiceCents),
    warrantyUntil: job?.warrantyUntil ?? '',
  });
  const { values, errors } = form;
  const [customers, setCustomers] = useState(saved);
  // The name typed in the drop-down, while "Add new customer" is open.
  const [newName, setNewName] = useState(null);

  const save = async ({ quotation, invoice, ...rest }) => {
    const body = {
      ...rest,
      quotationCents: toCents(quotation),
      invoiceCents: toCents(invoice),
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
        <Field label="Warranty until" type="date" {...form.bind('warrantyUntil')} />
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
  const Inner = props.job ? Fields : NewJobForm;
  return <Loaded load={customers}>{(c) => <Inner {...props} customers={c} />}</Loaded>;
}
