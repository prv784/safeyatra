import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { errorMessage } from '../../api/client.js';
import { ErrorMessage, Field } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';

export default function Register() {
  const { register, sendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const nextPath = location.state?.from;
  const [form, setForm] = useState({ name: '', email: '', otp: '', phone: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const set = (key) => (e) => {
    const val = e.target.value;
    if (key === 'email') {
      setForm((prev) => ({ ...prev, email: val, otp: '' }));
      setOtpMessage('');
      setCooldown(0);
    } else {
      setForm((prev) => ({ ...prev, [key]: val }));
    }
  };

  const requestOtp = async () => {
    setError('');
    setOtpMessage('');
    const email = form.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setErrors((prev) => ({ ...prev, email: 'Enter a valid email address first.' }));
      return;
    }
    setErrors((prev) => ({ ...prev, email: '' }));
    setSendingOtp(true);
    try {
      const data = await sendOtp(email);
      setOtpMessage(data.message || 'Verification OTP sent to your email.');
      setCooldown(30);
    } catch (err) {
      setError(errorMessage(err, 'Could not send verification OTP.'));
    } finally {
      setSendingOtp(false);
    }
  };

  // Quick checks in the browser; the server validates everything again.
  const check = () => {
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) found.email = 'Enter a valid email address.';
    if (!/^\d{6}$/.test(form.otp.trim())) found.otp = 'Enter the 6-digit OTP sent to your email.';
    if (!/^\+?[0-9\s-]{8,15}$/.test(form.phone)) found.phone = 'Enter a valid phone number, e.g. +91 98765 43210.';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) found.password = 'Use at least 8 characters with a letter and a number.';
    if (form.confirmPassword !== form.password) found.confirmPassword = 'Passwords do not match.';
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!check()) return;
    setBusy(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
        otp: form.otp.trim(),
      });
      const target =
        typeof nextPath === 'string' && nextPath.startsWith('/') && !nextPath.startsWith('/admin')
          ? nextPath
          : '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Could not create your account.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Verify your email with an OTP to get started." footer={<>Already registered? <Link to="/login" state={location.state} className="font-medium text-navy-700 hover:underline">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorMessage message={error} />
        {otpMessage && (
          <div className="rounded-md border border-leaf-200 bg-leaf-50 px-3 py-2 text-sm text-leaf-700">{otpMessage}</div>
        )}
        <Field label="Full name" error={errors.name}><input className="input" autoComplete="name" value={form.name} onChange={set('name')} /></Field>
        <Field label="Email" error={errors.email}>
          <div className="flex gap-2">
            <input className="input" type="email" autoComplete="email" value={form.email} onChange={set('email')} />
            <button
              type="button"
              onClick={requestOtp}
              disabled={sendingOtp || cooldown > 0}
              className="btn-outline shrink-0 whitespace-nowrap"
            >
              {sendingOtp ? 'Sending...' : cooldown > 0 ? `Resend (${cooldown}s)` : 'Send OTP'}
            </button>
          </div>
        </Field>
        <Field label="Email OTP" error={errors.otp} hint="Required 6-digit code sent to your email address.">
          <input
            className="input tracking-widest"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder="6-digit OTP"
            value={form.otp}
            onChange={(e) => setForm((prev) => ({ ...prev, otp: e.target.value.replace(/\D/g, '').slice(0, 6) }))}
          />
        </Field>
        <Field label="Phone number" error={errors.phone}><input className="input" type="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} /></Field>
        <Field label="Password" error={errors.password} hint="At least 8 characters, with a letter and a number."><input className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field>
        <Field label="Confirm password" error={errors.confirmPassword}><input className="input" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}
