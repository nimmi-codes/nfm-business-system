// The small glass chip and serif heading at the top of a page.
export function PageHeader({ chip, title, actions }) {
  return (
    <header className="page-head">
      <div>
        {chip && <p className="chip">{chip}</p>}
        <h1>{title}</h1>
      </div>
      {actions && <span className="row-actions">{actions}</span>}
    </header>
  );
}

export function Section({ title, actions, children }) {
  return (
    <section>
      <div className="section-head">
        <h2>{title}</h2>
        {actions && <span className="row-actions">{actions}</span>}
      </div>
      {children}
    </section>
  );
}

export function StatCard({ label, value, tone, big }) {
  return (
    <div className={`glass glass-dark card stat${tone ? ` stat-${tone}` : ''}${big ? ' stat-big' : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function Progress({ label, value, max }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, Math.round((value / max) * 100))) : 0;
  return (
    <div className="glass glass-dark card progress-card">
      <div className="progress-text">
        <span>{label}</span>
        <strong>{percent}%</strong>
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
