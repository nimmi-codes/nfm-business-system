import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { isManager, useAuth } from '../auth.jsx';
import { CONTACT } from '../contact.js';
import Icon from './Icon.jsx';
import PageTransition from './PageTransition.jsx';

// Tabs are added here as each step is built.
const ADMIN_TABS = [
  { to: '/admin/jobs', label: 'Jobs' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/money', label: 'Money' },
  { to: '/admin/logins', label: 'Logins', ownerOnly: true },
];

export const Brand = () => (
  <Link className="brand" to="/">
    NFM
  </Link>
);

export function Footer({ full }) {
  return (
    <footer className={full ? 'glass footer' : 'footer footer-small'}>
      <strong className="brand">NFM</strong>
      <p>{CONTACT.address}</p>
      {full && CONTACT.phone && (
        <p>
          Phone: <a href={`tel:${CONTACT.phone}`}>{CONTACT.phone}</a>
        </p>
      )}
      {full && CONTACT.email && (
        <p>
          Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
        </p>
      )}
    </footer>
  );
}

// The pill-shaped nav, used on the public pages and the Staff Portal.
export function TopNav({ children }) {
  return (
    <header className="topnav">
      <div className="glass pill">
        <Brand />
        <nav aria-label="Main">{children}</nav>
      </div>
    </header>
  );
}

function PortalLinks({ portal }) {
  const { user, logout } = useAuth();
  const tabs = portal === 'admin' ? ADMIN_TABS.filter((t) => !t.ownerOnly || user.role === 'owner') : [];
  return (
    <>
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} className="nav-link">
          {t.label}
        </NavLink>
      ))}
      {portal === 'admin' && (
        <Link to="/app" className="nav-link">
          Staff Portal
        </Link>
      )}
      {portal === 'app' && isManager(user) && (
        <Link to="/admin" className="nav-link">
          Management
        </Link>
      )}
      <button type="button" className="nav-link" onClick={logout}>
        Logout
      </button>
    </>
  );
}

export function StaffLayout() {
  return (
    <div className="shell">
      <TopNav>
        <PortalLinks portal="app" />
      </TopNav>
      <main className="page">
        <PageTransition />
      </main>
      <Footer />
    </div>
  );
}

// A sidebar on a computer, a Menu button on a phone.
export function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="shell shell-side">
      <aside className={`glass sidebar${open ? ' is-open' : ''}`}>
        <div className="sidebar-head">
          <Brand />
          <button
            type="button"
            className="icon-btn menu-button"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls="admin-nav"
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
        <nav id="admin-nav" aria-label="Management">
          <PortalLinks portal="admin" />
        </nav>
      </aside>
      <div className="shell-main">
        <main className="page">
          <PageTransition />
        </main>
        <Footer />
      </div>
    </div>
  );
}
