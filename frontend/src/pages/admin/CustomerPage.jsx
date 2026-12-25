import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth.jsx';
import CustomerForm from '../../components/CustomerForm.jsx';
import JobTable from '../../components/JobTable.jsx';
import { Loaded } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import useDelete from '../../components/useDelete.js';
import useLoad from '../../components/useLoad.js';
import { rupees, showDate } from '../../format.js';

export default function CustomerPage() {
  const { id } = useParams();
  const load = useLoad(`/customers/${id}`);
  const { user } = useAuth();
  const navigate = useNavigate();
  const remove = useDelete();
  const [editing, setEditing] = useState(false);

  return (
    <Loaded load={load}>
      {({ customer, jobs, payments }) => (
        <>
          <p>
            <Link to="/admin/customers">← All customers</Link>
          </p>
          <div className="page-head">
            <h1>{customer.name}</h1>
            <span className="row-actions">
              <button type="button" className="btn" onClick={() => setEditing(true)}>
                Edit
              </button>
              {user.role === 'owner' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => remove(`/customers/${id}`, () => navigate('/admin/customers'))}
                >
                  Delete
                </button>
              )}
            </span>
          </div>

          {editing && (
            <CustomerForm
              customer={customer}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                load.reload();
              }}
            />
          )}

          <div className="card">
            <dl className="details">
              <dt>Contact person</dt>
              <dd>{customer.contactPerson || '—'}</dd>
              <dt>Phone</dt>
              <dd>{customer.phone ? <a href={`tel:${customer.phone}`}>{customer.phone}</a> : '—'}</dd>
              <dt>Address</dt>
              <dd>{customer.address || '—'}</dd>
            </dl>
          </div>

          <h2>Jobs</h2>
          <JobTable jobs={jobs} empty="No jobs yet" showCustomer={false} />

          <h2>Payment history</h2>
          <Table
            empty="No payments yet"
            rows={payments}
            columns={[
              { label: 'Date', render: (p) => showDate(p.date) },
              { label: 'Type', render: (p) => p.category },
              {
                label: 'Job',
                render: (p) =>
                  p.jobId ? (
                    <Link to={`/admin/jobs/${p.jobId._id}`}>
                      {[p.jobId.type, p.jobId.details].filter(Boolean).join(' – ')}
                    </Link>
                  ) : (
                    '—'
                  ),
              },
              { label: 'Note', render: (p) => p.note || '—' },
              { label: 'Amount', num: true, render: (p) => rupees(p.amountCents) },
            ]}
          />
        </>
      )}
    </Loaded>
  );
}
