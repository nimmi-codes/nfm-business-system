import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { isManager, useAuth } from '../auth.jsx';
import { CONTACT } from '../contact.js';
import Icon from './Icon.jsx';
import PageTransition from './PageTransition.jsx';

// Tabs are added here as each step is built.
const MANAGER_TABS = [
  { to: '/admin/tasks', label: 'Tasks' },
  { to: '/admin/finance', label: 'Finance' },
  { to: '/admin/staff', label: 'Staff' },
  { to: '/admin/customers', label: 'Customers' },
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

// The pill-shaped nav, used on the public pages.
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

// Owner and office staff see all their tabs, in /admin and in /app.
// Technical staff have no extra pages yet, so they see only Logout.
function PortalLinks() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const tabs = isManager(user) ? MANAGER_TABS.filter((t) => !t.ownerOnly || user.role === 'owner') : [];
  // The Staff Portal is opened from the Staff tab, so that tab stays lit there.
  const inStaffPortal = pathname.startsWith('/app');

  return (
    <>
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          className={({ isActive }) =>
            `nav-link${isActive || (inStaffPortal && t.label === 'Staff') ? ' active' : ''}`
          }
        >
          {t.label}
        </NavLink>
      ))}
      <button type="button" className="nav-link" onClick={logout}>
        Logout
      </button>
    </>
  );
}

// The same left nav bar on every signed-in page. On a phone it is a Menu button.
export function PortalLayout() {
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
            aria-controls="portal-nav"
            onClick={() => setOpen(!open)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
        <nav id="portal-nav" aria-label="Main">
          <PortalLinks />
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
