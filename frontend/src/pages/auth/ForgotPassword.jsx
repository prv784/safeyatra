import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../../api/client.js';
import { ErrorMessage, Field } from '../../components/ui.jsx';
import AuthShell from './AuthShell.jsx';

export default function ForgotPassword() {
  const [params] = useSearchParams();
  const isAdmin = params.get('portal') === 'admin';
  const loginPath = isAdmin ? '/admin/login' : '/login';
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const sendOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setInfo('');
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) {
      setError('Enter a valid email address.');
      return;
    }
    setSending(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email: trimmed });
      setOtpSent(true);
      setInfo(data.message || 'Password reset OTP sent to your email.');
      setCooldown(30);
    } catch (err) {
      setError(errorMessage(err, 'Could not send reset OTP.'));
    } finally {
      setSending(false);
    }
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    const trimmedEmail = email.trim();
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit OTP sent to your email.');
      return;
    }
    setVerifying(true);
    try {
      const { data } = await api.post('/auth/verify-reset-otp', { email: trimmedEmail, otp: otp.trim() });
      navigate('/reset-password', {
        replace: true,
        state: { email: trimmedEmail, resetToken: data.resetToken, isAdmin },
      });
    } catch (err) {
      setError(errorMessage(err, 'Could not verify OTP.'));
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthShell
      isAdmin={isAdmin}
      title="Forgot password"
      subtitle={otpSent ? 'Enter the 6-digit OTP sent to your email to continue.' : 'Enter your registered email address and we will send a verification OTP.'}
      footer={
        <p>
          Remember your password?{' '}
          <Link to={loginPath} className="font-medium text-navy-700 hover:underline">Back to login</Link>
        </p>
      }
    >
      <div className="space-y-4">
        <ErrorMessage message={error} />
        {info && <div className="rounded-md border border-leaf-200 bg-leaf-50 px-3 py-2 text-sm text-leaf-700">{info}</div>}

        <form onSubmit={otpSent ? verifyOtp : sendOtp} className="space-y-4" noValidate>
          <Field label="Email">
            <div className="flex gap-2">
              <input
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setOtpSent(false);
                  setOtp('');
                  setInfo('');
                }}
              />
              {otpSent && (
                <button
                  type="button"
                  onClick={sendOtp}
                  disabled={sending || cooldown > 0}
                  className="btn-outline shrink-0 whitespace-nowrap"
                >
                  {sending ? 'Sending...' : cooldown > 0 ? `Resend (${cooldown}s)` : 'Resend'}
                </button>
              )}
            </div>
          </Field>

          {otpSent && (
            <Field label="Verification OTP" hint="Check your inbox for the 6-digit code.">
              <input
                className="input tracking-widest"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </Field>
          )}

          <button className="btn-primary w-full" disabled={sending || verifying}>
            {otpSent ? (verifying ? 'Verifying OTP...' : 'Verify OTP') : sending ? 'Sending OTP...' : 'Send OTP'}
          </button>
        </form>
      </div>
    </AuthShell>
  );
}
