import Icon from './Icon.jsx';

// Grey shimmering shapes while data is on the way.
export const Loading = () => (
  <div className="skeleton-box" role="status">
    <span className="sr-only">Loading…</span>
    <div className="glass skeleton skeleton-title" />
    <div className="glass skeleton" />
    <div className="glass skeleton" />
    <div className="glass skeleton" />
  </div>
);

export const Empty = ({ children }) => (
  <div className="glass glass-dark state">
    <Icon name="empty" />
    <p>{children}</p>
  </div>
);

// A search that found nothing.
export const NoResults = ({ children, onClear }) => (
  <div className="glass glass-dark state">
    <Icon name="search" />
    <p>{children}</p>
    <button type="button" className="btn btn-small" onClick={onClear}>
      Clear search
    </button>
  </div>
);

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="glass alert alert-error" role="alert">
      <span>
        <Icon name="alert" /> {message}
      </span>
      {onRetry && (
        <button type="button" className="btn btn-small" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

// Shows loading or an error until the data is ready.
export function Loaded({ load, children }) {
  if (load.data) return children(load.data);
  if (load.error) return <ErrorBox message={load.error} onRetry={load.reload} />;
  return <Loading />;
}
