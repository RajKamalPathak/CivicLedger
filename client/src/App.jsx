import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AppShell from './components/AppShell';
import MapLedgerPage from './pages/MapLedgerPage';
import ReportIssuePage from './pages/ReportIssuePage';
import IssueDetailPage from './pages/IssueDetailPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AdminConsolePage from './pages/AdminConsolePage';
import MyReportsPage from './pages/MyReportsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

function RequireRole({ allow, children }) {
  const { user, loading, isAuthenticated } = useAuth();
  if (loading) {
    return (
      <div className="panel">
        <p className="muted">Verifying session permissions...</p>
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (allow && !allow.includes(user.role)) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route element={<AppShell />}>
              <Route path="/" element={<MapLedgerPage />} />
              <Route
                path="/report"
                element={
                  <RequireRole allow={['reporter']}>
                    <ReportIssuePage />
                  </RequireRole>
                }
              />
              <Route path="/issues/:id" element={<IssueDetailPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route
                path="/admin"
                element={
                  <RequireRole allow={['admin']}>
                    <AdminConsolePage />
                  </RequireRole>
                }
              />
              <Route
                path="/my-reports"
                element={
                  <RequireRole allow={['reporter', 'admin']}>
                    <MyReportsPage />
                  </RequireRole>
                }
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
