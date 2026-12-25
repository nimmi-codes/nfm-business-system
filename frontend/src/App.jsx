import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { homeFor, isManager, useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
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
  if (loading) return <Loading />;
  if (error) {
    return (
      <div className="page">
        <ErrorBox message={error} onRetry={refresh} />
      </div>
    );
  }
  if (allow === 'guest') return user ? <Navigate to={homeFor(user)} replace /> : <Outlet />;
  if (!user) return <Navigate to="/login" replace />;
  if (allow === 'manager' && !isManager(user)) return <Navigate to="/app" replace />;
  if (allow === 'owner' && user.role !== 'owner') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<Guard allow="guest" />}>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
      </Route>
      <Route element={<Guard allow="user" />}>
        <Route path="/app" element={<Layout portal="app" />}>
          <Route index element={<Portal />} />
        </Route>
      </Route>
      <Route element={<Guard allow="manager" />}>
        <Route path="/admin" element={<Layout portal="admin" />}>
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
  );
}
