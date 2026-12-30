import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { NotificationProvider } from './context/NotificationContext.jsx';
import Layout from './components/Layout.jsx';
import { Spinner } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/auth/Login.jsx';
import AdminLogin from './pages/auth/AdminLogin.jsx';
import Register from './pages/auth/Register.jsx';
import ForgotPassword from './pages/auth/ForgotPassword.jsx';
import ResetPassword from './pages/auth/ResetPassword.jsx';
import ChangePasswordPage from './pages/ChangePasswordPage.jsx';
import Dashboard from './pages/tourist/Dashboard.jsx';
import ReportIncident from './pages/tourist/ReportIncident.jsx';
import MyIncidents from './pages/tourist/MyIncidents.jsx';
import TouristMap from './pages/tourist/TouristMap.jsx';
import Assistant from './pages/tourist/Assistant.jsx';
import Profile from './pages/tourist/Profile.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import Incidents from './pages/admin/Incidents.jsx';
import SosAlerts from './pages/admin/SosAlerts.jsx';
import AdminMap from './pages/admin/AdminMap.jsx';
import Surveillance from './pages/admin/Surveillance.jsx';
import Teams from './pages/admin/Teams.jsx';
import Analytics from './pages/admin/Analytics.jsx';
import Users from './pages/admin/Users.jsx';

const home = (user) => (user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/');

function RoleRoute({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Checking your session..." />;
  if (!user) {
    return (
      <Navigate
        to={role === 'admin' ? '/admin/login' : '/login'}
        state={{ from: location.pathname }}
        replace
      />
    );
  }
  if (user.role !== role) return <Navigate to={home(user)} replace />;
  return <Layout role={role} />;
}

function GuestRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Navigate to={home(user)} replace /> : children;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <Toaster position="top-right" toastOptions={{ style: { fontSize: '14px' } }} />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
          <Route path="/admin/login" element={<GuestRoute><AdminLogin /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
          <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />
          <Route path="/reset-password" element={<GuestRoute><ResetPassword /></GuestRoute>} />

          <Route element={<RoleRoute role="tourist" />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/report" element={<ReportIncident />} />
            <Route path="/incidents" element={<MyIncidents />} />
            <Route path="/map" element={<TouristMap />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/change-password" element={<ChangePasswordPage />} />
          </Route>

          <Route element={<RoleRoute role="admin" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/incidents" element={<Incidents />} />
            <Route path="/admin/sos" element={<SosAlerts />} />
            <Route path="/admin/map" element={<AdminMap />} />
            <Route path="/admin/surveillance" element={<Surveillance />} />
            <Route path="/admin/teams" element={<Teams />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="/admin/users" element={<Users />} />
            <Route path="/admin/change-password" element={<ChangePasswordPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </NotificationProvider>
    </AuthProvider>
  );
}
