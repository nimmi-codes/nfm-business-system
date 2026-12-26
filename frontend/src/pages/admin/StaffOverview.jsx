import { BarList } from '../../components/Charts.jsx';
import { Section } from '../../components/Page.jsx';
import PeriodPicker from '../../components/PeriodPicker.jsx';
import { usePeriod } from '../../components/period.js';
import { Empty, Loaded } from '../../components/States.jsx';
import useLoad from '../../components/useLoad.js';
import { duration } from '../../format.js';

function Charts({ from, to }) {
  const load = useLoad(`/staff/analysis?from=${from}&to=${to}`);
  return (
    <Loaded load={load}>
      {({ staff }) => {
        if (!staff.length) return <Empty>No technical staff yet</Empty>;
        const rows = (value, text) =>
          staff.map((s) => ({ key: s.staffId, label: s.name, value: value(s), text: text(s) }));
        return (
          <div className="chart-grid">
            <BarList title="Hours worked" rows={rows((s) => s.minutes, (s) => duration(s.minutes))} />
            <BarList title="Tasks finished" rows={rows((s) => s.tasksFinished, (s) => String(s.tasksFinished))} />
            <BarList
              title="Average time to complete a task"
              note="Each person's own hours. Some kinds of task take longer, so open a person to compare by type."
              rows={rows((s) => s.averageMinutes, (s) => duration(s.averageMinutes))}
            />
          </div>
        );
      }}
    </Loaded>
  );
}

export default function StaffOverview() {
  const period = usePeriod();
  return (
    <Section title="How technical staff are doing">
      <PeriodPicker period={period} />
      {period.valid && <Charts from={period.from} to={period.to} />}
    </Section>
  );
}
