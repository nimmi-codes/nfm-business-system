import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { categoryName, rupees, showDate, taskCodeOf } from '../format.js';
import Table from './Table.jsx';
import useDelete from './useDelete.js';

export default function EntryTable({ entries, empty, showJob = false, showKind = true, onEdit, onChanged }) {
  const { user } = useAuth();
  const remove = useDelete();
  const navigate = useNavigate();

  return (
    <Table
      empty={empty}
      rows={entries}
      // In Finance, clicking a payment opens its task.
      onRowClick={showJob ? (e) => e.jobId && navigate(`/admin/tasks/${e.jobId._id}`) : undefined}
      columns={[
        { label: 'Date', render: (e) => showDate(e.date) },
        ...(showKind ? [{ label: 'In or out', render: (e) => (e.kind === 'income' ? 'Income' : 'Expense') }] : []),
        { label: 'Type', render: (e) => categoryName(e.category) },
        ...(showJob
          ? [
              {
                label: 'Task ID',
                render: (e) =>
                  e.jobId ? (
                    <Link className="nowrap" to={`/admin/tasks/${e.jobId._id}`} onClick={(event) => event.stopPropagation()}>
                      {taskCodeOf(e.jobId)}
                    </Link>
                  ) : (
                    '—'
                  ),
              },
              { label: 'Customer', render: (e) => e.jobId?.customerId?.name ?? '—' },
            ]
          : []),
        { label: 'Note', render: (e) => e.note || '—' },
        { label: 'Amount', num: true, render: (e) => rupees(e.amountCents) },
        {
          label: 'Change',
          render: (e) => (
            <span className="row-actions" onClick={(event) => event.stopPropagation()}>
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
