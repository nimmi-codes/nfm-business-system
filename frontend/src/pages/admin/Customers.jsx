import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CustomerForm from '../../components/CustomerForm.jsx';
import { Loaded } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import useLoad from '../../components/useLoad.js';

export default function Customers() {
  const customers = useLoad('/customers');
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const matches = (c) =>
    `${c.name} ${c.contactPerson} ${c.phone} ${c.address}`.toLowerCase().includes(search.toLowerCase());

  return (
    <>
      <div className="page-head">
        <h1>Customers</h1>
        {!adding && (
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            Add Customer
          </button>
        )}
      </div>

      {adding && (
        <CustomerForm onCancel={() => setAdding(false)} onSaved={(c) => navigate(`/admin/customers/${c._id}`)} />
      )}

      <Loaded load={customers}>
        {(data) => (
          <>
            {data.length > 0 && (
              <input
                className="search"
                type="search"
                placeholder="Search customers"
                aria-label="Search customers"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            )}
            <Table
              empty={data.length ? 'No customers match' : 'No customers yet'}
              rows={data.filter(matches)}
              onRowClick={(c) => navigate(`/admin/customers/${c._id}`)}
              columns={[
                {
                  label: 'Name',
                  render: (c) => (
                    <Link to={`/admin/customers/${c._id}`} onClick={(e) => e.stopPropagation()}>
                      {c.name}
                    </Link>
                  ),
                },
                { label: 'Contact person', render: (c) => c.contactPerson || '—' },
                { label: 'Phone', render: (c) => c.phone || '—' },
                { label: 'Address', render: (c) => c.address || '—' },
              ]}
            />
          </>
        )}
      </Loaded>
    </>
  );
}
