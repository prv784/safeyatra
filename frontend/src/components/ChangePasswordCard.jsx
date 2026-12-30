import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client.js';
import { ErrorMessage, Field } from './ui.jsx';

export default function ChangePasswordCard() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const check = () => {
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password.';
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
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setErrors({});
      toast.success('Password changed successfully.');
    } catch (err) {
      setError(errorMessage(err, 'Could not change password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card max-w-xl space-y-4 p-5" noValidate>
      <div>
        <h2 className="font-semibold">Change password</h2>
        <p className="text-sm text-slate-500">Enter your current password to set a new one.</p>
      </div>
      <ErrorMessage message={error} />
      <Field label="Current password" error={errors.currentPassword}>
        <input className="input" type="password" autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password" error={errors.newPassword} hint="8+ characters, letter and number.">
          <input className="input" type="password" autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} />
        </Field>
        <Field label="Confirm new password" error={errors.confirmPassword}>
          <input className="input" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} />
        </Field>
      </div>
      <div className="flex justify-end">
        <button className="btn-primary" disabled={busy}>{busy ? 'Updating...' : 'Update password'}</button>
      </div>
    </form>
  );
}
