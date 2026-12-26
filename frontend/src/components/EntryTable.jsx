import { useAuth } from '../auth.jsx';
import { categoryName, rupees, showDate } from '../format.js';
import { jobLabel } from './EntryForm.jsx';
import Table from './Table.jsx';
import useDelete from './useDelete.js';

export default function EntryTable({ entries, empty, showJob = false, showKind = true, onEdit, onChanged }) {
  const { user } = useAuth();
  const remove = useDelete();

  return (
    <Table
      empty={empty}
      rows={entries}
      columns={[
        { label: 'Date', render: (e) => showDate(e.date) },
        ...(showKind ? [{ label: 'In or out', render: (e) => (e.kind === 'income' ? 'Income' : 'Expense') }] : []),
        { label: 'Type', render: (e) => categoryName(e.category) },
        ...(showJob ? [{ label: 'Task', render: (e) => (e.jobId ? jobLabel(e.jobId) : '—') }] : []),
        { label: 'Note', render: (e) => e.note || '—' },
        { label: 'Amount', num: true, render: (e) => rupees(e.amountCents) },
        {
          label: 'Change',
          render: (e) => (
            <span className="row-actions">
              <button type="button" className="btn btn-small" onClick={() => onEdit(e)}>
                Edit
              </button>
              {user.role === 'owner' && (
                <button type="button" className="btn btn-small btn-danger" onClick={() => remove(`/money/${e._id}`, onChanged)}>
                  Delete
                </button>
              )}
            </span>
          ),
        },
      ]}
    />
  );
}
