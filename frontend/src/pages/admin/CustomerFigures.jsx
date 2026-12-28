import { BarList, Columns } from '../../components/Charts.jsx';
import { daysText, monthSeries, tasksText } from '../../components/customerCharts.js';
import { Section, StatCard } from '../../components/Page.jsx';
import { days, rupees, taskCodeOf } from '../../format.js';

// The figures and charts on one customer's page.
export default function CustomerFigures({ stats }) {
  const steps = [
    ['quotation', 'Quotations sent', stats.quotationsSent],
    ['approval', 'Approved', stats.approvals],
    ['advance', 'Advances received', stats.advances],
  ];
  const name = (t) => `${taskCodeOf(t)} ${t.title}`;

  return (
    <>
      <div className="stats">
        <StatCard label="Tasks given" value={stats.tasks} />
        <StatCard label="Total paid" value={rupees(stats.paidCents)} />
        <StatCard label="Balance due" value={rupees(stats.dueCents)} />
        <StatCard label="Average days to pay" value={daysText(stats.averageDays)} />
      </div>
      {stats.noPrice > 0 && (
        <p className="due" role="status">
          Finished tasks without a price: {stats.noPrice}. Add their price to see what is owed.
        </p>
      )}

      <Section title="Tasks by month">
        <div className="glass glass-dark card">
          <Columns data={monthSeries(stats.byMonth)} />
        </div>
      </Section>

      <div className="chart-grid">
        <BarList
          title="Quotations, approvals, advances"
          note={`Out of ${tasksText(stats.tasks)}. ${stats.noAdvance} needed no advance.`}
          rows={steps.map(([key, label, value]) => ({ key, label, value, text: String(value) }))}
        />
        <BarList
          title="Days taken to pay, each task"
          note="From the day the work was finished to the day it was paid in full."
          zeroIsData
          rows={stats.payTimes.map((t) => ({ key: t.jobId, label: name(t), value: t.days, text: days(t.days) }))}
        />
        <BarList
          title="Still waiting to be paid"
          note="Days up to today. These are not in the average."
          zeroIsData
          empty="Nothing is waiting to be paid"
          rows={stats.unpaid.map((t) => ({
            key: t.jobId,
            label: name(t),
            value: t.days ?? 0,
            text: `${t.days === null ? 'Date not known' : days(t.days)} · ${rupees(t.balanceCents)}`,
          }))}
        />
      </div>
    </>
  );
}
