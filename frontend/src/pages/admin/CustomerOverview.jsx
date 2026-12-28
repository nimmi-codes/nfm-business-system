import { Link, useNavigate } from 'react-router-dom';
import { BarList } from '../../components/Charts.jsx';
import { daysText, tasksText } from '../../components/customerCharts.js';
import { Section, StatCard } from '../../components/Page.jsx';
import { Loaded } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import useLoad from '../../components/useLoad.js';
import { days, rupees, taskCodeOf } from '../../format.js';

export default function CustomerOverview() {
  const load = useLoad('/customers/analysis', { keep: true });
  const navigate = useNavigate();

  return (
    <Section title="How customers are doing">
      <Loaded load={load}>
        {(data) => {
          const link = (c) => <Link to={`/admin/customers/${c.customerId}`}>{c.name}</Link>;
          const most = data.customers
            .filter((c) => c.tasks > 0)
            .sort((a, b) => b.tasks - a.tasks)
            .slice(0, 10);
          // Fastest payer first, slowest last.
          const payers = data.customers
            .filter((c) => c.averageDays !== null)
            .sort((a, b) => a.averageDays - b.averageDays);
          // With only one customer, or all the same, there is no fastest or slowest.
          const compare = payers.length > 1 && payers[0].averageDays !== payers.at(-1).averageDays;

          return (
            <>
              <div className="stats">
                <StatCard label="Balance due from all customers" value={rupees(data.dueCents)} />
                <StatCard label="Average days to pay" value={daysText(data.averageDays)} />
                <StatCard label="Pays fastest" value={compare ? payers[0].name : 'Not enough data yet'} />
                <StatCard label="Pays slowest" value={compare ? payers.at(-1).name : 'Not enough data yet'} />
              </div>
              {data.noPrice > 0 && (
                <p className="due" role="status">
                  Finished tasks without a price: {data.noPrice}. Add their price to see what is owed.
                </p>
              )}

              <div className="chart-grid">
                <BarList
                  title="Most tasks"
                  rows={most.map((c) => ({ key: c.customerId, label: link(c), value: c.tasks, text: tasksText(c.tasks) }))}
                />
                <BarList
                  title="Average days to pay the balance"
                  note="Fastest first. Only tasks paid in full are counted."
                  zeroIsData
                  rows={payers.map((c) => ({
                    key: c.customerId,
                    label: link(c),
                    value: c.averageDays,
                    text: days(c.averageDays),
                  }))}
                />
              </div>

              <h3>Unpaid, oldest first</h3>
              <Table
                rowKey="jobId"
                empty="Nothing is waiting to be paid"
                rows={data.unpaid}
                onRowClick={(u) => navigate(`/admin/tasks/${u.jobId}`)}
                columns={[
                  {
                    label: 'Task ID',
                    render: (u) => (
                      <Link className="nowrap" to={`/admin/tasks/${u.jobId}`} onClick={(e) => e.stopPropagation()}>
                        {taskCodeOf(u)}
                      </Link>
                    ),
                  },
                  { label: 'Task', render: (u) => u.title },
                  { label: 'Customer', render: (u) => u.name },
                  { label: 'Waiting', num: true, render: (u) => (u.days === null ? 'Date not known' : days(u.days)) },
                  { label: 'Balance', num: true, render: (u) => rupees(u.balanceCents) },
                ]}
              />
            </>
          );
        }}
      </Loaded>
    </Section>
  );
}
