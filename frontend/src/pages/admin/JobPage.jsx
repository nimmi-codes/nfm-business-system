import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import Badge from '../../components/Badge.jsx';
import EntryForm, { entryTitle } from '../../components/EntryForm.jsx';
import EntryTable from '../../components/EntryTable.jsx';
import { Field, FormBody, useForm } from '../../components/Form.jsx';
import JobForm, { JOB_STATUSES } from '../../components/JobForm.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader, Progress, Section, StatCard } from '../../components/Page.jsx';
import { Loaded } from '../../components/States.jsx';
import { useToast } from '../../components/Toast.jsx';
import useDelete from '../../components/useDelete.js';
import useLoad from '../../components/useLoad.js';
import { balanceText, rupees, showDate, today, toNumber } from '../../format.js';

// "Finished" asks for the finish date and hours spent first.
function FinishForm({ job, onSaved, onCancel }) {
  const form = useForm({ finishDate: today(), hoursSpent: job.hoursSpent ?? '' });
  return (
    <FormBody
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
    </FormBody>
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
  const close = () => setOpen(null);
  const entryOpen = open?.kind ? open : null;

  const done = (message) => {
    close();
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
          <p className="back">
            <Link to="/admin/jobs">← All jobs</Link>
          </p>
          <PageHeader
            chip="Job"
            title={[job.type, job.details].filter(Boolean).join(' – ')}
            actions={
              <>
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
              </>
            }
          />

          <Modal open={open === 'edit'} title="Edit job" full onClose={close}>
            <JobForm job={job} onCancel={close} onSaved={() => done('Job saved')} />
          </Modal>
          <Modal open={open === 'finish'} title="Finish this job" onClose={close}>
            <FinishForm job={job} onCancel={close} onSaved={() => done('Status updated')} />
          </Modal>
          <Modal open={Boolean(entryOpen)} title={entryTitle(entryOpen)} onClose={close}>
            {entryOpen && (
              <EntryForm
                kind={entryOpen.kind}
                entry={entryOpen.entry}
                fixedJobId={id}
                onCancel={close}
                onSaved={() => done()}
              />
            )}
          </Modal>

          <div className="stats">
            <StatCard label="Price" value={rupees(job.priceCents)} />
            <StatCard label="Received" value={rupees(job.receivedCents)} />
            <StatCard label="Balance" value={balanceText(job.balanceCents)} />
            <StatCard label="Spent" value={rupees(job.spentCents)} />
            <StatCard
              label="Profit so far"
              value={rupees(job.profitCents)}
              tone={job.profitCents < 0 ? 'bad' : 'good'}
            />
          </div>
          {job.priceCents > 0 && (
            <Progress label="Money received" value={job.receivedCents} max={job.priceCents} />
          )}

          <div className="glass glass-dark card">
            <dl className="details">
              <dt>Customer</dt>
              <dd>
                <Link to={`/admin/customers/${job.customerId?._id}`}>{job.customerId?.name}</Link>
              </dd>
              <dt>Status</dt>
              <dd>
                <Badge value={job.status} />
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
              className="field-narrow"
              label="Change status"
              as="select"
              options={JOB_STATUSES}
              value={open === 'finish' ? 'Finished' : job.status}
              onChange={(e) => changeStatus(e.target.value)}
            />
          </div>

          <Section
            title="Income and expenses"
            actions={
              <>
                <button type="button" className="btn btn-primary" onClick={() => setOpen({ kind: 'income' })}>
                  Add Income
                </button>
                <button type="button" className="btn" onClick={() => setOpen({ kind: 'expense' })}>
                  Add Expense
                </button>
              </>
            }
          >
            <EntryTable
              entries={entries}
              empty="No income or expenses yet"
              onEdit={(entry) => setOpen({ kind: entry.kind, entry })}
              onChanged={load.reload}
            />
          </Section>
        </>
      )}
    </Loaded>
  );
}
