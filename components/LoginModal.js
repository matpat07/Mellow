'use client';

import { useState } from 'react';
import { signInWithGoogle, sendEmailOtp, verifyEmailOtp } from '@/lib/auth';
import styles from '@/components/AppShell.module.css';

export default function LoginModal({ isOpen, onClose, onSuccess }) {
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle(window.location.pathname);
    } catch (err) {
      setError(err?.message || 'Could not start Google login. Please try again.');
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setLoading(true);

    const { error: otpError } = await sendEmailOtp(email.trim());
    setLoading(false);

    if (otpError) {
      setError(otpError.message || 'Failed to send code. Check your email.');
      return;
    }

    setStep('otp');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.trim().length < 6) {
      setError('Please enter the 6-digit code from your email.');
      return;
    }
    setError('');
    setLoading(true);

    const { data, error: verifyError } = await verifyEmailOtp(email.trim(), otp.trim());
    setLoading(false);

    if (verifyError) {
      setError(verifyError.message || 'Invalid or expired code.');
      return;
    }

    if (data?.session) {
      onSuccess?.(data.session.user);
      onClose?.();
    }
  };

  const resetModal = () => {
    setStep('email');
    setOtp('');
    setError('');
    onClose?.();
  };

  return (
    <div data-modal-overlay className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4 backdrop-blur-md">
      <div role="dialog" aria-modal="true" aria-labelledby="login-title" className={`mx-auto max-h-[calc(100svh-2rem)] w-full max-w-[380px] overflow-y-auto rounded-3xl border-0 px-6 py-6 text-app-ink shadow-2xl ${styles.modalDoodle}`}>
        <div className="relative z-10">
        {/* Close Button */}
        <button
          type="button"
          onClick={resetModal}
          aria-label="Close login"
          className="absolute right-0 top-0 flex h-9 w-9 items-center justify-center rounded-full bg-soft-lavender/50 font-bold text-deep-violet transition hover:bg-soft-lavender/70"
        >
          ✕
        </button>

        {/* Header */}
        <div className="mb-6">
          <p className="mb-6 text-center text-lg font-extrabold tracking-tight text-deep-violet">Mellow<span className="text-grey-brown">.</span></p>
          <h2 id="login-title" className="text-2xl font-extrabold tracking-tight text-deep-violet">
            Login
          </h2>
          <p className="mt-1 text-sm text-app-muted">
            Quick sign-in to pre-order your bowl. No password needed.
          </p>
        </div>

        {/* Google Login Button */}
        <button
          onClick={handleGoogleLogin}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-deep-violet px-3 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </button>

        {/* Divider */}
        <div className="my-5 flex items-center">
          <div className="h-px flex-1 bg-app-border" />
          <span className="px-3 text-xs font-bold uppercase tracking-wide text-app-muted">
            OR
          </span>
          <div className="h-px flex-1 bg-app-border" />
        </div>

        {/* Email OTP Form */}
        {step === 'email' ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wide text-app-muted">Login with Email</p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu or gmail.com"
              className="w-full rounded-xl border border-app-border bg-app-bg px-4 py-3 text-app-ink outline-none placeholder:text-app-muted/70 focus:ring-2 focus:ring-soft-lavender"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-deep-violet py-3 font-semibold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? 'Sending code...' : 'Send 6-Digit Login Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            <p className="text-sm text-app-muted">
              We sent a 6-digit code to <span className="font-semibold">{email}</span>.
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full rounded-xl border border-app-border bg-app-bg px-4 py-3 text-center text-2xl font-bold tracking-[0.5em] text-app-ink outline-none focus:ring-2 focus:ring-soft-lavender"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-deep-violet py-3 font-semibold text-white transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? 'Verifying...' : 'Verify & Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setOtp('');
                setError('');
              }}
              className="w-full py-1 text-xs font-semibold text-deep-violet hover:underline"
            >
              Change email address
            </button>
          </form>
        )}

        {/* Error Message */}
        {error && (
          <p role="alert" className="mt-3 text-center text-sm font-medium text-grey-brown">
            {error}
          </p>
        )}
        </div>
      </div>
    </div>
  );
}