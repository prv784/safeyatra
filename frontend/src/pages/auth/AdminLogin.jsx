import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import AuthShell from './AuthShell.jsx';
import LoginForm from './LoginForm.jsx';

export default function AdminLogin() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const handleAdminLogin = async (email, password) => {
    await adminLogin(email, password);
    navigate('/admin', { replace: true });
  };

  return (
    <AuthShell
      isAdmin
      title="Administrator sign in"
      subtitle="Sign in with an administrator account to access the control room."
      footer={
        <p>
          Travelling with SafeYatra?{' '}
          <Link to="/login" className="font-medium text-navy-700 hover:underline">Go to tourist login</Link>
        </p>
      }
    >
      <LoginForm
        onSubmit={handleAdminLogin}
        submitLabel="Sign in as administrator"
        busyLabel="Signing in..."
        fallbackError="Could not sign in as administrator."
        forgotTo="/forgot-password?portal=admin"
      />
    </AuthShell>
  );
}
