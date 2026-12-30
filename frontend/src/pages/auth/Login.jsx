import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import AuthShell from './AuthShell.jsx';
import LoginForm from './LoginForm.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nextPath = location.state?.from;

  const handleLogin = async (email, password) => {
    const user = await login(email, password);
    if (user.role === 'admin') {
      navigate('/admin', { replace: true });
      return;
    }
    const target =
      typeof nextPath === 'string' && nextPath.startsWith('/') && !nextPath.startsWith('/admin')
        ? nextPath
        : '/dashboard';
    navigate(target, { replace: true });
  };

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back. Enter your details to continue."
      footer={
        <div className="space-y-2">
          <p>
            New to SafeYatra?{' '}
            <Link to="/register" state={location.state} className="font-medium text-navy-700 hover:underline">Create an account</Link>
          </p>
          <p>
            Administrator?{' '}
            <Link to="/admin/login" className="font-medium text-navy-700 hover:underline">Sign in to Admin Portal</Link>
          </p>
        </div>
      }
    >
      <LoginForm onSubmit={handleLogin} />
    </AuthShell>
  );
}
