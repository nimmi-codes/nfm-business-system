import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import EntryForm from '../../components/EntryForm.jsx';
import EntryTable from '../../components/EntryTable.jsx';
import { Field, FormCard, useForm } from '../../components/Form.jsx';
import JobForm, { JOB_STATUSES } from '../../components/JobForm.jsx';
import { Status } from '../../components/JobTable.jsx';
import { Loaded } from '../../components/States.jsx';
import { useToast } from '../../components/Toast.jsx';
import useDelete from '../../components/useDelete.js';
import useLoad from '../../components/useLoad.js';
import { balanceText, rupees, showDate, today, toNumber } from '../../format.js';

// "Finished" asks for the finish date and hours spent first.
function FinishForm({ job, onSaved, onCancel }) {
  const form = useForm({ finishDate: today(), hoursSpent: job.hoursSpent ?? '' });
  return (
    <FormCard
      title="Finish this job"
      form={form}
      saveLabel="Save"
      onCancel={onCancel}
      onSubmit={async (values) => {
        await api(`/jobs/${job._id}/status`, {
          method: 'PATCH',
          body: { status: 'Finished', finishDate: values.finishDate, hoursSpent: toNumber(values.hoursSpent) },
        });
        onSaved();
      }}
    >
      <Field label="Finish date" type="date" {...form.bind('finishDate')} />
      <Field label="Hours spent" inputMode="decimal" {...form.bind('hoursSpent')} />
    </FormCard>
  );
}

export default function JobPage() {
  const { id } = useParams();
  const load = useLoad(`/jobs/${id}`);
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const remove = useDelete();
  // What is open: null, 'edit', 'finish', or { kind, entry }
  const [open, setOpen] = useState(null);

  const done = (message) => {
    setOpen(null);
    if (message) toast(message);
    load.reload();
  };

  const changeStatus = async (status) => {
    if (status === 'Finished') return setOpen('finish');
    try {
      await api(`/jobs/${id}/status`, { method: 'PATCH', body: { status } });
      done('Status updated');
    } catch (err) {
      toast(err.message, true);
    }
  };

  return (
    <Loaded load={load}>
      {({ job, entries }) => (
        <>
          <p>
            <Link to="/admin/jobs">← All jobs</Link>
          </p>
          <div className="page-head">
            <h1>{[job.type, job.details].filter(Boolean).join(' – ')}</h1>
            <span className="row-actions">
              <button type="button" className="btn" onClick={() => setOpen('edit')}>
                Edit
              </button>
              {user.role === 'owner' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => remove(`/jobs/${id}`, () => navigate('/admin/jobs'))}
                >
                  Delete
                </button>
              )}
            </span>
          </div>

          {open === 'edit' && <JobForm job={job} onCancel={() => setOpen(null)} onSaved={() => done('Job saved')} />}
          {open === 'finish' && (
            <FinishForm job={job} onCancel={() => setOpen(null)} onSaved={() => done('Status updated')} />
          )}

          <div className="stats">
            {[
              ['Price', rupees(job.priceCents)],
              ['Received', rupees(job.receivedCents)],
              ['Balance', balanceText(job.balanceCents)],
              ['Spent', rupees(job.spentCents)],
              ['Profit so far', rupees(job.profitCents)],
            ].map(([label, value]) => (
              <div className="card stat" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>

          <div className="card">
            <dl className="details">
              <dt>Customer</dt>
              <dd>
                <Link to={`/admin/customers/${job.customerId?._id}`}>{job.customerId?.name}</Link>
              </dd>
              <dt>Status</dt>
              <dd>
                <Status value={job.status} />
              </dd>
              <dt>Staff</dt>
              <dd>{job.staffIds.map((s) => s.name).join(', ') || '—'}</dd>
              <dt>Quotation</dt>
              <dd>{rupees(job.quotationCents)}</dd>
              <dt>Invoice</dt>
              <dd>{rupees(job.invoiceCents)}</dd>
              <dt>Start date</dt>
              <dd>{showDate(job.startDate)}</dd>
              <dt>Finish date</dt>
              <dd>{showDate(job.finishDate)}</dd>
              <dt>Hours spent</dt>
              <dd>{job.hoursSpent ?? '—'}</dd>
              <dt>Warranty until</dt>
              <dd>{showDate(job.warrantyUntil)}</dd>
            </dl>
            <Field
              label="Change status"
              as="select"
              options={JOB_STATUSES}
              value={open === 'finish' ? 'Finished' : job.status}
              onChange={(e) => changeStatus(e.target.value)}
            />
          </div>

          <div className="page-head">
            <h2>Income and expenses</h2>
            <span className="row-actions">
              <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: 'income' })}>
                Add Income
              </button>
              <button type="button" className="btn" onClick={() => setOpen({ kind: 'expense' })}>
                Add Expense
              </button>
            </span>
          </div>
          {open?.kind && (
            <EntryForm
              key={open.entry?._id ?? open.kind}
              kind={open.kind}
              entry={open.entry}
              fixedJobId={id}
              onCancel={() => setOpen(null)}
              onSaved={() => done()}
            />
          )}
          <EntryTable
            entries={entries}
            empty="No income or expenses yet"
            onEdit={(entry) => setOpen({ kind: entry.kind, entry })}
            onChanged={load.reload}
          />
        </>
      )}
    </Loaded>
  );
}
