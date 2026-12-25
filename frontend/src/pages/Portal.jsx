import { useAuth } from '../auth.jsx';

export default function Portal() {
  const { user, refresh } = useAuth();

  if (!user.approved) {
    return (
      <div className="card center">
        <h1>Your account is waiting for the owner's approval.</h1>
        <button type="button" className="btn" onClick={refresh}>
          Check again
        </button>
      </div>
    );
  }

  return (
    <div className="card center">
      <h1>Hello, {user.name}</h1>
      <p>Your account is ready. Your attendance, jobs and things will appear here soon.</p>
    </div>
  );
}
