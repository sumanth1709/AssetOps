import { Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';
import AuthPage from './pages/auth/AuthPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import AssetsPage from './pages/assets/AssetsPage';
import AssetFormPage from './pages/assets/AssetFormPage';
import AssetDetailsPage from './pages/assets/AssetDetailsPage';
import IncidentsPage from './pages/incidents/IncidentsPage';
import IncidentFormPage from './pages/incidents/IncidentFormPage';
import IncidentDetailsPage from './pages/incidents/IncidentDetailsPage';
import MaintenancePage from './pages/maintenance/MaintenancePage';
import MaintenanceFormPage from './pages/maintenance/MaintenanceFormPage';
import MaintenanceDetailsPage from './pages/maintenance/MaintenanceDetailsPage';
import UsersPage from './pages/users/UsersPage';
import ActivityPage from './pages/activity/ActivityPage';
import ProfilePage from './pages/profile/ProfilePage';
import { UnauthorizedPage, NotFoundPage } from './pages/errors/ErrorPages';
import { Loading } from './components/common/UI';

function Protected({ children, role, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading label="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if ((role && user.role !== role) || (roles && !roles.includes(user.role)))
    return <Navigate to="/unauthorized" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/assets" element={<AssetsPage />} />
        <Route
          path="/assets/new"
          element={
            <Protected role="administrator">
              <AssetFormPage />
            </Protected>
          }
        />
        <Route path="/assets/:id" element={<AssetDetailsPage />} />
        <Route
          path="/assets/:id/edit"
          element={
            <Protected role="administrator">
              <AssetFormPage />
            </Protected>
          }
        />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route
          path="/incidents/new"
          element={
            <Protected roles={['administrator', 'employee']}>
              <IncidentFormPage />
            </Protected>
          }
        />
        <Route path="/incidents/:id" element={<IncidentDetailsPage />} />
        <Route
          path="/maintenance"
          element={
            <Protected roles={['administrator', 'technician']}>
              <MaintenancePage />
            </Protected>
          }
        />
        <Route
          path="/maintenance/new"
          element={
            <Protected role="administrator">
              <MaintenanceFormPage />
            </Protected>
          }
        />
        <Route
          path="/maintenance/:id/edit"
          element={
            <Protected role="administrator">
              <MaintenanceFormPage />
            </Protected>
          }
        />
        <Route
          path="/maintenance/:id"
          element={
            <Protected roles={['administrator', 'technician']}>
              <MaintenanceDetailsPage />
            </Protected>
          }
        />
        <Route
          path="/users"
          element={
            <Protected role="administrator">
              <UsersPage />
            </Protected>
          }
        />
        <Route
          path="/activity"
          element={
            <Protected role="administrator">
              <ActivityPage />
            </Protected>
          }
        />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
      <Toaster position="top-right" />
    </AuthProvider>
  );
}
