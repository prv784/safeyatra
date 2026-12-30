import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import AuthShell from './AuthShell.jsx';
import LoginForm from './LoginForm.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (email, password) => {
    const user = await login(email, password);
    navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
  };

  return (
    <AuthShell
      title="Log in"
      subtitle="Welcome back. Enter your details to continue."
      footer={
        <div className="space-y-2">
          <p>
            New to SafeYatra?{' '}
            <Link to="/register" className="font-medium text-navy-700 hover:underline">Create an account</Link>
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
