import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth.jsx';
import CustomerForm from '../../components/CustomerForm.jsx';
import JobTable from '../../components/JobTable.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader, Section } from '../../components/Page.jsx';
import { Loaded } from '../../components/States.jsx';
import Timeline from '../../components/Timeline.jsx';
import useDelete from '../../components/useDelete.js';
import useLoad from '../../components/useLoad.js';
import CustomerFigures from './CustomerFigures.jsx';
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
      {({ customer, jobs, payments, stats }) => (
        <>
          <p className="back">
            <Link to="/admin/customers">← All customers</Link>
          </p>
          <PageHeader
            chip="Customer"
            title={customer.name}
            actions={
              <>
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
              </>
            }
          />

          <Modal open={editing} title="Edit customer" onClose={() => setEditing(false)}>
            <CustomerForm
              customer={customer}
              onCancel={() => setEditing(false)}
              onSaved={() => {
                setEditing(false);
                load.reload();
              }}
            />
          </Modal>

          <div className="glass glass-dark card">
            <dl className="details">
              <dt>Contact person</dt>
              <dd>{customer.contactPerson || '—'}</dd>
              <dt>Phone</dt>
              <dd>{customer.phone ? <a href={`tel:${customer.phone}`}>{customer.phone}</a> : '—'}</dd>
              <dt>Address</dt>
              <dd>{customer.address || '—'}</dd>
            </dl>
          </div>

          <CustomerFigures stats={stats} />

          <Section title="Tasks">
            <JobTable jobs={jobs} empty="No tasks yet" showCustomer={false} />
          </Section>

          <Section title="Payment history">
            <Timeline
              empty="No payments yet"
              items={payments.map((p) => ({
                key: p._id,
                date: showDate(p.date),
                title: p.category,
                detail: (
                  <>
                    {p.jobId && (
                      <Link to={`/admin/tasks/${p.jobId._id}`}>
                        {[p.jobId.type, p.jobId.details].filter(Boolean).join(' – ')}
                      </Link>
                    )}
                    {p.note && ` ${p.note}`}
                  </>
                ),
                value: rupees(p.amountCents),
              }))}
            />
          </Section>
        </>
      )}
    </Loaded>
  );
}
