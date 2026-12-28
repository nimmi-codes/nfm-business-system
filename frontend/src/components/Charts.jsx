import { useCallback, useState } from 'react';
import { Empty } from './States.jsx';

// Sideways bars with the value written beside each one.
// rows: { key, label, value (a number, or null for "no data"), text, muted }
export function BarList({ title, note, rows, empty = 'Not enough data yet', zeroIsData = false }) {
  const max = Math.max(0, ...rows.map((r) => r.value ?? 0));
  return (
    <figure className="glass glass-dark card chart">
      <figcaption>
        <h3>{title}</h3>
        {note && <p>{note}</p>}
      </figcaption>
      {(zeroIsData ? rows.length === 0 : max === 0) ? (
        <p className="chart-empty">{empty}</p>
      ) : (
        <ul className="barlist">
          {rows.map((r) => (
            <li key={r.key}>
              <span className="barlist-label">{r.label}</span>
              <span className="barlist-track" aria-hidden="true">
                {r.value > 0 && (
                  <span className={r.muted ? 'bar bar-muted' : 'bar'} style={{ width: `${(r.value / max) * 100}%` }} />
                )}
              </span>
              <span className="barlist-value">{r.value === null ? 'Not enough data yet' : r.text}</span>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

// Upright bars over time. data: { key, label, value, text }
export function Columns({ data }) {
  const [active, setActive] = useState(null);
  // A long chart opens at its newest end.
  const toNewest = useCallback((box) => {
    if (box) box.scrollLeft = box.scrollWidth;
  }, []);
  const max = Math.max(0, ...data.map((d) => d.value));
  if (max === 0) return <Empty>Not enough data yet</Empty>;
  const shown = active ?? data.filter((d) => d.value > 0).at(-1);
  // Not every bar gets a label, or they would run into each other.
  const every = Math.ceil(data.length / 8);

  return (
    <>
      <p className="columns-readout" aria-live="polite">
        <strong>{shown.text}</strong> {shown.label}
      </p>
      <div className="columns-scroll" ref={toNewest}>
        <ol className="columns" style={{ minWidth: `${data.length * 14}px` }}>
          {data.map((d, i) => (
            <li
              key={d.key}
              tabIndex={d.value ? 0 : undefined}
              aria-label={`${d.label}: ${d.text}`}
              title={`${d.label}: ${d.text}`}
              className={shown.key === d.key ? 'is-active' : ''}
              onMouseEnter={() => setActive(d)}
              onFocus={() => setActive(d)}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
            >
              <span className="column-area">
                {d.value > 0 && <span className="column" style={{ height: `${(d.value / max) * 100}%` }} />}
              </span>
              <span className="column-label">{i % every === 0 ? d.short : ''}</span>
            </li>
          ))}
        </ol>
      </div>
      <details className="chart-table">
        <summary>Show as a table</summary>
        <ul>
          {data
            .filter((d) => d.value > 0)
            .map((d) => (
              <li key={d.key}>
                <span>{d.label}</span>
                <span>{d.text}</span>
              </li>
            ))}
        </ul>
      </details>
    </>
  );
}
