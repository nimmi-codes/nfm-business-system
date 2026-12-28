import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CustomerForm from '../../components/CustomerForm.jsx';
import Icon from '../../components/Icon.jsx';
import Modal from '../../components/Modal.jsx';
import { PageHeader } from '../../components/Page.jsx';
import { Loaded, NoResults } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import useLoad from '../../components/useLoad.js';
import CustomerOverview from './CustomerOverview.jsx';

export default function Customers() {
  const customers = useLoad('/customers', { keep: true });
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const matches = (c) =>
    `${c.name} ${c.contactPerson} ${c.phone} ${c.address}`.toLowerCase().includes(search.toLowerCase());

  return (
    <>
      <PageHeader
        chip="Management"
        title={
          <>
            Your <em>customers</em>
          </>
        }
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
            Add Customer
          </button>
        }
      />

      <Modal open={adding} title="New customer" onClose={() => setAdding(false)}>
        <CustomerForm
          onCancel={() => setAdding(false)}
          onSaved={(c) => {
            setAdding(false);
            navigate(`/admin/customers/${c._id}`);
          }}
        />
      </Modal>

      <Loaded load={customers}>
        {(data) => {
          const found = data.filter(matches);
          return (
            <>
              {data.length > 0 && (
                <div className="glass searchbar" role="search">
                  <Icon name="search" />
                  <input
                    type="search"
                    placeholder="Search customers"
                    aria-label="Search customers"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              )}
              {data.length > 0 && !found.length ? (
                <NoResults onClear={() => setSearch('')}>No customers match</NoResults>
              ) : (
                <Table
                  empty="No customers yet"
                  rows={found}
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
              )}
            </>
          );
        }}
      </Loaded>

      {customers.data && <CustomerOverview />}
    </>
  );
}
