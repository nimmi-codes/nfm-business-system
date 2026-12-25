export const Loading = () => <p className="state">Loading…</p>;

export const Empty = ({ children }) => <p className="state">{children}</p>;

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="alert alert-error" role="alert">
      <span>{message}</span>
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
