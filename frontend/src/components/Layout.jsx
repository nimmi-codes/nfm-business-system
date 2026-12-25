import { Link, NavLink, Outlet } from 'react-router-dom';
import { isManager, useAuth } from '../auth.jsx';

// Tabs are added here as each step is built.
const TABS = [
  { to: '/admin/jobs', label: 'Jobs' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/money', label: 'Money' },
  { to: '/admin/logins', label: 'Logins', ownerOnly: true },
];

export default function Layout({ portal }) {
  const { user, logout } = useAuth();
  const tabs = portal === 'admin' ? TABS.filter((t) => !t.ownerOnly || user.role === 'owner') : [];

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">NFM</span>
          <nav>
            {tabs.map((t) => (
              <NavLink key={t.to} to={t.to}>
                {t.label}
              </NavLink>
            ))}
            {portal === 'admin' && <Link to="/app">Staff Portal</Link>}
            {portal === 'app' && isManager(user) && <Link to="/admin">Management</Link>}
            <button type="button" className="link" onClick={logout}>
              Logout
            </button>
          </nav>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
