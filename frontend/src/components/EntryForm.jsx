import { api } from '../api.js';
import { categoryName, fromCents, toCents, today } from '../format.js';
import { Field, FormBody, useForm } from './Form.jsx';
import { useToast } from './Toast.jsx';
import useLoad from './useLoad.js';
import { ErrorBox } from './States.jsx';

const CATEGORIES = {
  // Advance and balance payments are added from the task's road, not typed here.
  income: ['Other'],
  expense: ['Fuel', 'Salaries', 'Vehicle leasing', 'Parts for a job', 'Vehicle repairs', 'Other'],
};

export const jobLabel = (job) =>
  [job.taskCode !== '—' && job.taskCode, job.customerId?.name, job.type, job.details].filter(Boolean).join(' – ');

export const entryTitle = (open) =>
  open ? `${open.entry ? 'Edit' : 'Add'} ${open.kind}` : '';

// The form for Add Income, Add Expense and Edit.
export default function EntryForm({ kind, entry, fixedJobId, onSaved, onCancel }) {
  const toast = useToast();
  const jobs = useLoad('/jobs');
  const income = kind === 'income';
  const name = income ? 'Income' : 'Expense';
  const fromTask = ['Advance', 'Balance'].includes(entry?.category);
  const categories = fromTask ? [entry.category] : CATEGORIES[kind];
  const form = useForm({
    amount: fromCents(entry?.amountCents),
    date: entry?.date ?? today(),
    category: entry?.category ?? '',
    jobId: entry?.jobId?._id ?? entry?.jobId ?? fixedJobId ?? '',
    note: entry?.note ?? '',
  });

  const save = async ({ amount, ...rest }) => {
    try {
      await api(entry ? `/money/${entry._id}` : '/money', {
        method: entry ? 'PUT' : 'POST',
        body: { ...rest, kind, amountCents: toCents(amount) },
      });
    } catch (err) {
      if (err.errors) err.errors.amount = err.errors.amountCents;
      throw err;
    }
    toast(`${name} saved`);
    onSaved(rest);
  };

  if (jobs.error) return <ErrorBox message={jobs.error} onRetry={jobs.reload} />;

  return (
    <FormBody
      form={form}
      saveLabel={`Save ${name}`}
      onSubmit={save}
      onCancel={onCancel}
    >
      <Field label="Amount (Rs.)" inputMode="decimal" {...form.bind('amount')} />
      <Field label="Date" type="date" max={today()} {...form.bind('date')} />
      <Field
        label={income ? 'Type' : 'Category'}
        as="select"
        placeholder="Choose one"
        options={categories.map((c) => [c, categoryName(c)])}
        {...form.bind('category')}
      />
      <Field
        // Drawn again once the jobs arrive, so the chosen job shows.
        key={jobs.data ? 'ready' : 'loading'}
        label="Task"
        as="select"
        placeholder={jobs.data ? 'No task' : 'Loading tasks…'}
        options={(jobs.data ?? []).map((j) => [j._id, jobLabel(j)])}
        disabled={Boolean(fixedJobId) || fromTask}
        {...form.bind('jobId')}
      />
      <Field label="Note" {...form.bind('note')} />
    </FormBody>
  );
}
