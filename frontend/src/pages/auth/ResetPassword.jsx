import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../../api/client.js';
import { ErrorMessage, Field } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';

export default function ResetPassword() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!state?.resetToken || !state?.email) {
    return <Navigate to="/forgot-password" replace />;
  }

  const isAdmin = Boolean(state.isAdmin);
  const loginPath = isAdmin ? '/admin/login' : '/login';

  const check = () => {
    const found = {};
    if (form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/\d/.test(form.newPassword)) {
      found.newPassword = 'Use at least 8 characters with a letter and a number.';
    }
    if (form.confirmPassword !== form.newPassword) found.confirmPassword = 'Passwords do not match.';
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!check()) return;
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { resetToken: state.resetToken, newPassword: form.newPassword });
      toast.success('Password updated. You can now log in.');
      navigate(loginPath, { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Could not update password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      isAdmin={isAdmin}
      title="Change password"
      subtitle={`OTP verified for ${state.email}. Choose a new password below.`}
      footer={
        <p>
          <Link to={loginPath} className="font-medium text-navy-700 hover:underline">Back to login</Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorMessage message={error} />
        <Field label="New password" error={errors.newPassword} hint="At least 8 characters, with a letter and a number.">
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          />
        </Field>
        <Field label="Confirm new password" error={errors.confirmPassword}>
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          />
        </Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Updating password...' : 'Change password'}</button>
      </form>
    </AuthShell>
  );
}
