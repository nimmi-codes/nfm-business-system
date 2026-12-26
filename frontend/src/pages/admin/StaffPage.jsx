import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Badge from '../../components/Badge.jsx';
import { buckets } from '../../components/buckets.js';
import { BarList, Columns } from '../../components/Charts.jsx';
import { PageHeader, Section, StatCard } from '../../components/Page.jsx';
import PeriodPicker from '../../components/PeriodPicker.jsx';
import { usePeriod } from '../../components/period.js';
import { Loaded } from '../../components/States.jsx';
import Table from '../../components/Table.jsx';
import useLoad from '../../components/useLoad.js';
import { days, duration, showDate, taskCodeOf } from '../../format.js';

const BY = [
  ['day', 'By day'],
  ['week', 'By week'],
  ['month', 'By month'],
];

function Trend({ trend }) {
  const text = {
    up: `Tasks now take ${trend.percent}% less time than before, compared with the team.`,
    down: `Tasks now take ${trend.percent}% more time than before, compared with the team.`,
    same: 'About the same as before, compared with the team.',
    none: 'Needs at least 3 finished tasks in the last 90 days and 3 in the 90 days before that.',
  }[trend.state];
  const word = { up: 'Going up', down: 'Going down', same: 'Steady', none: 'Not enough data yet' }[trend.state];
  return (
    <div className="glass glass-dark card">
      <h3>
        Productivity <Badge value={word} />
      </h3>
      <p className="trend-text">{text}</p>
    </div>
  );
}

function Report({ id, from, to }) {
  const load = useLoad(`/staff/${id}/analysis?from=${from}&to=${to}`);
  const [by, setBy] = useState('day');
  const navigate = useNavigate();
  const orNone = (minutes) => (minutes === null ? 'Not enough data yet' : duration(minutes));

  return (
    <Loaded load={load}>
      {({ person }) => (
        <>
          <PageHeader chip="Productivity" title={person.name} />
          <div className="stats">
            <StatCard label="Total time worked" value={duration(person.minutes)} />
            <StatCard label="Tasks worked on" value={person.tasksWorked} />
            <StatCard label="Tasks finished" value={person.tasksFinished} />
            <StatCard label="Days worked" value={person.daysWorked} />
            <StatCard label="Average hours in a day" value={orNone(person.minutesPerDay)} />
            <StatCard label="Average time per task" value={orNone(person.averageMinutes)} />
          </div>
          <Trend trend={person.trend} />

          <Section
            title="Time worked"
            actions={BY.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`btn btn-small${by === value ? ' btn-primary' : ''}`}
                aria-pressed={by === value}
                onClick={() => setBy(value)}
              >
                {label}
              </button>
            ))}
          >
            <div className="glass glass-dark card">
              <Columns key={by} data={buckets(person.timeline, from, to, by)} />
            </div>
          </Section>

          <Section title="Compared with the team">
            {person.byType.length === 0 ? (
              <div className="glass glass-dark card chart-empty">Not enough data yet</div>
            ) : (
              <div className="chart-grid">
                {person.byType.map((t) => (
                  <BarList
                    key={t.type}
                    title={`${t.type} tasks`}
                    note={`Average time to complete. ${t.count} finished.`}
                    rows={[
                      { key: 'me', label: person.name, value: t.minutes, text: duration(t.minutes) },
                      {
                        key: 'team',
                        label: 'Team average',
                        value: t.team?.minutes ?? null,
                        text: duration(t.team?.minutes),
                        muted: true,
                      },
                    ]}
                  />
                ))}
              </div>
            )}
          </Section>

          <Section title="Time for each finished task">
            <BarList
              title="Own time"
              rows={person.tasks
                .filter((t) => t.finishDate)
                .map((t) => ({
                  key: t.jobId,
                  label: `${taskCodeOf(t)} ${t.details || t.type}`,
                  value: t.myMinutes,
                  text: duration(t.myMinutes),
                }))}
            />
          </Section>

          <Section title="Tasks">
            <Table
              rowKey="jobId"
              empty="No tasks in this period"
              rows={person.tasks}
              onRowClick={(t) => navigate(`/admin/tasks/${t.jobId}`)}
              columns={[
                {
                  label: 'Task ID',
                  render: (t) => (
                    <Link className="nowrap" to={`/admin/tasks/${t.jobId}`} onClick={(e) => e.stopPropagation()}>
                      {taskCodeOf(t)}
                    </Link>
                  ),
                },
                { label: 'Task', render: (t) => [t.type, t.details].filter(Boolean).join(' – ') },
                { label: 'Customer', render: (t) => t.customer || '—' },
                {
                  label: 'Dates',
                  render: (t) =>
                    t.firstDate === t.lastDate
                      ? showDate(t.firstDate)
                      : `${showDate(t.firstDate)} to ${showDate(t.lastDate)}`,
                },
                { label: 'Days', num: true, render: (t) => days(t.days) },
                { label: 'Own time', num: true, render: (t) => duration(t.myMinutes) },
                { label: 'Task total', num: true, render: (t) => duration(t.taskMinutes) },
                { label: 'Finished', render: (t) => (t.finishDate ? showDate(t.finishDate) : 'Not yet') },
              ]}
            />
          </Section>
        </>
      )}
    </Loaded>
  );
}

export default function StaffPage() {
  const { id } = useParams();
  const period = usePeriod();
  return (
    <>
      <p className="back">
        <Link to={`/admin/staff${period.search}`}>← All staff</Link>
      </p>
      <PeriodPicker period={period} />
      {period.valid && <Report id={id} from={period.from} to={period.to} />}
    </>
  );
}
