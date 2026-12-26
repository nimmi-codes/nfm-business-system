import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../auth.jsx';
import Badge from '../../components/Badge.jsx';
import { useConfirm } from '../../components/Confirm.jsx';
import EntryForm, { entryTitle } from '../../components/EntryForm.jsx';
import EntryTable from '../../components/EntryTable.jsx';
import { Field, FormBody, useForm } from '../../components/Form.jsx';
import JobForm from '../../components/JobForm.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader, Progress, Section, StatCard } from '../../components/Page.jsx';
import Road from '../../components/Road.jsx';
import { Loaded } from '../../components/States.jsx';
import { useToast } from '../../components/Toast.jsx';
import useDelete from '../../components/useDelete.js';
import useLoad from '../../components/useLoad.js';
import { balanceText, rupees, showDate, toCents, today } from '../../format.js';

const MARKED = {
  quotation: 'Quotation marked as sent',
  approval: 'Approval marked as received',
  advance: 'Advance saved',
  work: 'Work started',
  finished: 'Task finished',
};

function AdvanceForm({ jobId, onSaved, onCancel }) {
  const form = useForm({ amount: '' });
  return (
    <FormBody
      form={form}
      saveLabel="Save Advance"
      onCancel={onCancel}
      onSubmit={async ({ amount }) => {
        try {
          await api(`/jobs/${jobId}/steps/advance`, {
            method: 'POST',
            body: { type: 'got', amountCents: toCents(amount) },
          });
        } catch (err) {
          if (err.errors) err.errors.amount = err.errors.amountCents;
          throw err;
        }
        onSaved();
      }}
    >
      <Field label="Amount (Rs.)" inputMode="decimal" hint={`Date: ${showDate(today())}`} {...form.bind('amount')} />
    </FormBody>
  );
}

function DateForm({ jobId, step, onSaved, onCancel }) {
  const form = useForm({ date: step.date ?? today() });
  return (
    <FormBody
      form={form}
      saveLabel="Save Date"
      onCancel={onCancel}
      onSubmit={async (values) => {
        await api(`/jobs/${jobId}/steps/${step.key}`, { method: 'PATCH', body: values });
        onSaved();
      }}
    >
      <Field label="Date" type="date" max={today()} {...form.bind('date')} />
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
  const ask = useConfirm();
  // What is open: null, 'edit', 'advance', { step } to change a date, or { kind, entry }
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const close = () => setOpen(null);
  const entryOpen = open?.kind ? open : null;
  const dateOpen = open?.step ?? null;

  const done = (message) => {
    close();
    if (message) toast(message);
    load.reload();
  };

  const send = async (path, options, message) => {
    setBusy(true);
    try {
      await api(path, options);
      done(message);
    } catch (err) {
      toast(err.message, true);
      load.reload();
    } finally {
      setBusy(false);
    }
  };

  const mark = async (step) => {
    if (step.key === 'advance') return setOpen('advance');
    if (step.key === 'finished' && !(await ask({ message: 'Mark this task as finished?', yes: 'Mark as Finished' }))) {
      return;
    }
    send(`/jobs/${id}/steps/${step.key}`, { method: 'POST', body: {} }, MARKED[step.key]);
  };

  const noAdvance = async () => {
    const message = 'No advance needed for this task? Nothing is added to Finance.';
    if (!(await ask({ message, yes: 'No Advance Needed' }))) return;
    send(`/jobs/${id}/steps/advance`, { method: 'POST', body: { type: 'none' } }, 'No advance needed');
  };

  const unmark = async (step) => {
    const money = step.state === 'got' ? ' The advance money is also removed from Finance.' : '';
    if (!(await ask({ message: `Unmark "${step.label}"?${money}`, yes: 'Unmark', danger: true }))) return;
    send(`/jobs/${id}/steps/${step.key}`, { method: 'DELETE' }, 'Step unmarked');
  };

  const setCancelled = async (cancelled) => {
    if (cancelled && !(await ask({ message: 'Cancel this task?', yes: 'Cancel Task', danger: true }))) return;
    send(`/jobs/${id}/cancel`, { method: 'PATCH', body: { cancelled } }, cancelled ? 'Task cancelled' : 'Task reopened');
  };

  return (
    <Loaded load={load}>
      {({ job, entries }) => (
        <>
          <p className="back">
            <Link to="/admin/tasks">← All tasks</Link>
          </p>
          <PageHeader
            chip={`Task ${job.taskCode}`}
            title={[job.type, job.details].filter(Boolean).join(' – ')}
            actions={
              <>
                <button type="button" className="btn" onClick={() => setOpen('edit')}>
                  Edit
                </button>
                <button type="button" className="btn" onClick={() => setCancelled(job.status !== 'Cancelled')}>
                  {job.status === 'Cancelled' ? 'Reopen Task' : 'Cancel Task'}
                </button>
                {user.role === 'owner' && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => remove(`/jobs/${id}`, () => navigate('/admin/tasks'))}
                  >
                    Delete
                  </button>
                )}
              </>
            }
          />

          <Modal open={open === 'edit'} title="Edit task" full onClose={close}>
            <JobForm job={job} onCancel={close} onSaved={() => done('Task saved')} />
          </Modal>
          <Modal open={open === 'advance'} title="Advance money received" onClose={close}>
            <AdvanceForm jobId={id} onCancel={close} onSaved={() => done(MARKED.advance)} />
          </Modal>
          <Modal open={Boolean(dateOpen)} title={dateOpen ? `Date: ${dateOpen.label}` : ''} onClose={close}>
            {dateOpen && <DateForm jobId={id} step={dateOpen} onCancel={close} onSaved={() => done('Date saved')} />}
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

          <Section title="Road">
            <Road
              job={job}
              isOwner={user.role === 'owner'}
              busy={busy}
              onMark={mark}
              onNoAdvance={noAdvance}
              onDate={(step) => setOpen({ step })}
              onUnmark={unmark}
            />
          </Section>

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
          {job.priceCents > 0 && <Progress label="Money received" value={job.receivedCents} max={job.priceCents} />}

          <div className="glass glass-dark card">
            <dl className="details">
              <dt>Task ID</dt>
              <dd>{job.taskCode}</dd>
              <dt>Date</dt>
              <dd>{showDate(job.taskDate)}</dd>
              <dt>Customer</dt>
              <dd>
                <Link to={`/admin/customers/${job.customerId?._id}`}>{job.customerId?.name}</Link>
              </dd>
              <dt>Current step</dt>
              <dd>
                <Badge value={job.currentStep} />
              </dd>
              <dt>Staff</dt>
              <dd>{job.staffIds.map((s) => s.name).join(', ') || '—'}</dd>
              <dt>Quotation</dt>
              <dd>{rupees(job.quotationCents)}</dd>
              <dt>Invoice</dt>
              <dd>{rupees(job.invoiceCents)}</dd>
              <dt>Hours spent</dt>
              <dd>{job.hoursSpent ?? '—'}</dd>
              <dt>Warranty until</dt>
              <dd>{showDate(job.warrantyUntil)}</dd>
            </dl>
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
