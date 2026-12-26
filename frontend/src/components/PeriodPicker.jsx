import { showDate, today } from '../format.js';
import { Field } from './Form.jsx';
import { PRESETS } from './period.js';

export default function PeriodPicker({ period }) {
  const { preset, from, to, valid, set } = period;
  return (
    <div className="glass glass-dark card period">
      <Field label="Period" as="select" options={PRESETS} value={preset} onChange={(e) => set({ period: e.target.value })} />
      {preset === 'custom' ? (
        <>
          <Field label="From" type="date" max={today()} value={from} onChange={(e) => set({ from: e.target.value })} />
          <Field label="To" type="date" max={today()} value={to} onChange={(e) => set({ to: e.target.value })} />
        </>
      ) : (
        <p>
          {showDate(from)} to {showDate(to)}
        </p>
      )}
      {!valid && <p className="field-error">The first date must be before the second.</p>}
    </div>
  );
}
