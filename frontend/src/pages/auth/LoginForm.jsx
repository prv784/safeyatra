import { useState } from 'react';
import { Link } from 'react-router-dom';
import { errorMessage } from '../../api/client.js';
import { ErrorMessage, Field } from '../../components/ui.jsx';

export default function LoginForm({
  onSubmit,
  submitLabel = 'Log in',
  busyLabel = 'Logging in...',
  fallbackError = 'Could not log in.',
  forgotTo = '/forgot-password',
}) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onSubmit(form.email, form.password);
    } catch (err) {
      setError(errorMessage(err, fallbackError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <ErrorMessage message={error} />
      <Field label="Email">
        <input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </Field>
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label className="text-sm font-medium text-slate-700">Password</label>
          <Link to={forgotTo} className="text-xs font-medium text-navy-700 hover:underline">Forgot password?</Link>
        </div>
        <input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? busyLabel : submitLabel}</button>
    </form>
  );
}
