import { Link, useNavigate } from 'react-router-dom';
import { balanceText, rupees } from '../format.js';
import Badge from './Badge.jsx';
import Table from './Table.jsx';

export default function JobTable({ jobs, empty, showCustomer = true }) {
  const navigate = useNavigate();
  return (
    <Table
      empty={empty}
      rows={jobs}
      onRowClick={(job) => navigate(`/admin/jobs/${job._id}`)}
      columns={[
        {
          label: 'Job',
          render: (j) => (
            <Link to={`/admin/jobs/${j._id}`} onClick={(e) => e.stopPropagation()}>
              {[j.type, j.details].filter(Boolean).join(' – ')}
            </Link>
          ),
        },
        ...(showCustomer ? [{ label: 'Customer', render: (j) => j.customerId?.name ?? '—' }] : []),
        { label: 'Status', render: (j) => <Badge value={j.status} /> },
        { label: 'Price', num: true, render: (j) => rupees(j.priceCents) },
        { label: 'Balance', num: true, render: (j) => balanceText(j.balanceCents) },
      ]}
    />
  );
}
