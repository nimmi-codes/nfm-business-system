import { Link, useNavigate } from 'react-router-dom';
import { balanceText, rupees, showDate } from '../format.js';
import Badge from './Badge.jsx';
import Table from './Table.jsx';

export default function JobTable({ jobs, empty, showCustomer = true }) {
  const navigate = useNavigate();
  return (
    <Table
      empty={empty}
      rows={jobs}
      onRowClick={(job) => navigate(`/admin/tasks/${job._id}`)}
      columns={[
        {
          label: 'Task ID',
          render: (j) => (
            <Link className="nowrap" to={`/admin/tasks/${j._id}`} onClick={(e) => e.stopPropagation()}>
              {j.taskCode}
            </Link>
          ),
        },
        { label: 'Date', render: (j) => showDate(j.taskDate) },
        { label: 'Task', render: (j) => [j.type, j.details].filter(Boolean).join(' – ') },
        ...(showCustomer ? [{ label: 'Customer', render: (j) => j.customerId?.name ?? '—' }] : []),
        { label: 'Current step', render: (j) => <Badge value={j.currentStep} /> },
        { label: 'Price', num: true, render: (j) => rupees(j.priceCents) },
        { label: 'Balance', num: true, render: (j) => balanceText(j.balanceCents) },
      ]}
    />
  );
}
