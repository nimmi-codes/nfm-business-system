import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { homeFor, isManager, useAuth } from './auth.jsx';
import Background from './components/Background.jsx';
import { AdminLayout, StaffLayout } from './components/Layout.jsx';
import { scrollTop, usePageMotion } from './components/motion.js';
import { ErrorBox, Loading } from './components/States.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Portal from './pages/Portal.jsx';
import Jobs from './pages/admin/Jobs.jsx';
import JobPage from './pages/admin/JobPage.jsx';
import Customers from './pages/admin/Customers.jsx';
import CustomerPage from './pages/admin/CustomerPage.jsx';
import Money from './pages/admin/Money.jsx';
import Logins from './pages/admin/Logins.jsx';

// Decides who may see a page. The backend checks the role again on every request.
function Guard({ allow }) {
  const { user, loading, error, refresh } = useAuth();
  // False while this page is fading out. A page that is leaving must not redirect again.
  const present = useIsPresent();
  const redirect = (to) => (present ? <Navigate to={to} replace /> : null);

  if (loading) {
    return (
      <div className="page">
        <Loading />
      </div>
    );
  }
  if (error) {
    return (
      <div className="page">
        <ErrorBox message={error} onRetry={refresh} />
      </div>
    );
  }
  if (allow === 'guest') return user && present ? <Navigate to={homeFor(user)} replace /> : <Outlet />;
  if (!user) return redirect('/login');
  if (allow === 'manager' && !isManager(user)) return redirect('/app');
  if (allow === 'owner' && user.role !== 'owner') return redirect('/admin');
  return <Outlet />;
}

export default function App() {
  const location = useLocation();
  const motionProps = usePageMotion();
  // Inside a portal the nav stays put, so the whole screen only fades when leaving it.
  const section = location.pathname.match(/^\/(admin|app)(\/|$)/)?.[1] ?? location.pathname;

  return (
    <>
      <Background />
      <AnimatePresence mode="wait" initial={false} onExitComplete={scrollTop}>
        <motion.div key={section} {...motionProps}>
          <Routes location={location}>
            <Route path="/" element={<Landing />} />
            <Route element={<Guard allow="guest" />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </Route>
            <Route element={<Guard allow="user" />}>
              <Route path="/app" element={<StaffLayout />}>
                <Route index element={<Portal />} />
              </Route>
            </Route>
            <Route element={<Guard allow="manager" />}>
              <Route path="/admin" element={<AdminLayout />}>
                {/* The Dashboard comes in step 3. Until then the portal opens on Jobs. */}
                <Route index element={<Navigate to="jobs" replace />} />
                <Route path="jobs" element={<Jobs />} />
                <Route path="jobs/:id" element={<JobPage />} />
                <Route path="customers" element={<Customers />} />
                <Route path="customers/:id" element={<CustomerPage />} />
                <Route path="money" element={<Money />} />
                <Route element={<Guard allow="owner" />}>
                  <Route path="logins" element={<Logins />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
