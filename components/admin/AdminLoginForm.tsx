'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ShieldCheck } from 'lucide-react';

type Channel = 'phone' | 'email';

export function AdminLoginForm({
  authConfigured,
  initialError,
}: {
  authConfigured: boolean;
  initialError?: string | null;
}) {
  const router = useRouter();
  const [channel, setChannel] = useState<Channel>('phone');

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [magicLinkSent, setMagicLinkSent] = useState(false);
  const [previewMagicPath, setPreviewMagicPath] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);

  function switchChannel(next: Channel) {
    setChannel(next);
    setError(null);
    setChallengeId(null);
    setOtp('');
    setPreviewCode(null);
    setMagicLinkSent(false);
    setPreviewMagicPath(null);
  }

  async function handleRequestPhoneOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/auth/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({ channel: 'phone', phone }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        challengeId?: string;
        identifier?: string;
        previewCode?: string;
        error?: string;
      };

      if (!res.ok || !data.challengeId) {
        setError(data.error ?? 'Could not send admin OTP.');
        return;
      }

      setChallengeId(data.challengeId);
      setSentTo(data.identifier ?? phone);
      setPreviewCode(data.previewCode ?? null);
      setOtp('');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyPhoneOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!challengeId) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({ challengeId, code: otp }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not verify OTP.');
        return;
      }

      router.replace(data.redirectTo ?? '/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/admin/auth/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({ channel: 'email', email }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        identifier?: string;
        previewMagicPath?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not send admin sign-in link.');
        return;
      }

      setSentTo(data.identifier ?? email);
      setMagicLinkSent(true);
      setPreviewMagicPath(data.previewMagicPath ?? null);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full space-y-5">
      <div className="flex items-start gap-3">
        <span className="h-10 w-10 rounded-xl bg-[#0B1120] text-white inline-flex items-center justify-center shrink-0">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Admin verification sign in
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Use an allowlisted mobile number or email address to review dealer
            verification requests.
          </p>
        </div>
      </div>

      {!authConfigured && (
        <div
          role="alert"
          data-testid="admin-not-configured-alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 space-y-1"
        >
          <p className="font-semibold">Admin allowlist not configured</p>
          <p className="text-xs sm:text-sm text-amber-900">
            Add authorized reviewers via <code className="font-mono">ADMIN_EMAILS</code> or{' '}
            <code className="font-mono">ADMIN_PHONES</code> environment variables to enable login.
          </p>
        </div>
      )}

      <div
        role="tablist"
        aria-label="Admin sign-in method"
        className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
          data-testid="admin-tab-phone"
          aria-selected={channel === 'phone'}
          onClick={() => switchChannel('phone')}
          className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            channel === 'phone'
              ? 'bg-white text-slate-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          Phone OTP
        </button>
        <button
          type="button"
          role="tab"
          data-testid="admin-tab-email"
          aria-selected={channel === 'email'}
          onClick={() => switchChannel('email')}
          className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
            channel === 'email'
              ? 'bg-white text-slate-950 shadow-xs'
              : 'text-slate-600 hover:text-slate-950'
          }`}
        >
          Email link
        </button>
      </div>

      {error && (
        <p
          role="alert"
          data-testid="admin-login-error"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {channel === 'phone' && !challengeId && (
        <form onSubmit={handleRequestPhoneOtp} className="space-y-4">
          <div>
            <label
              htmlFor="admin-phone"
              className="block text-sm font-medium text-slate-900"
            >
              Allowlisted mobile number
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/10 transition-colors">
              <span className="pl-3.5 pr-2.5 text-sm font-semibold text-slate-500 border-r border-slate-200 select-none">
                +91
              </span>
              <input
                id="admin-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="9999900000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="h-12 w-full bg-transparent px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !authConfigured}
            data-testid="admin-send-otp-btn"
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] px-5 text-white text-sm sm:text-base font-semibold hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50 whitespace-nowrap"
          >
            <span>{submitting ? 'Sending OTP…' : 'Send admin OTP'}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </form>
      )}

      {channel === 'phone' && challengeId && (
        <form onSubmit={handleVerifyPhoneOtp} className="space-y-4">
          <p className="text-sm text-slate-700">
            Enter the 6-digit OTP sent to{' '}
            <span className="font-mono font-semibold text-slate-950">
              {sentTo}
            </span>
          </p>

          {previewCode && (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
              Your admin OTP:{' '}
              <span
                data-testid="admin-otp-preview-code"
                className="font-mono font-semibold text-slate-950 tracking-wider"
              >
                {previewCode}
              </span>
            </p>
          )}

          <div>
            <label
              htmlFor="admin-otp"
              className="block text-sm font-medium text-slate-900"
            >
              6-digit OTP
            </label>
            <input
              id="admin-otp"
              name="otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              value={otp}
              onChange={(e) =>
                setOtp(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
              }
              required
              className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-lg tracking-widest text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10 tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || otp.length !== 6}
            data-testid="admin-verify-otp-btn"
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] px-5 text-white text-sm sm:text-base font-semibold hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50 whitespace-nowrap"
          >
            <span>{submitting ? 'Verifying…' : 'Verify & enter console'}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setChallengeId(null);
              setOtp('');
              setPreviewCode(null);
              setError(null);
            }}
            className="min-h-[44px] w-full text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
          >
            Change mobile number
          </button>
        </form>
      )}

      {channel === 'email' && !magicLinkSent && (
        <form onSubmit={handleRequestMagicLink} className="space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-slate-900"
            >
              Allowlisted email address
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="admin@punegaadi.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !authConfigured}
            data-testid="admin-send-email-btn"
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] px-5 text-white text-sm sm:text-base font-semibold hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-50 whitespace-nowrap"
          >
            <span>{submitting ? 'Sending link…' : 'Send sign-in link'}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </form>
      )}

      {channel === 'email' && magicLinkSent && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <p className="text-sm text-slate-800 leading-relaxed">
              Sign-in link sent to{' '}
              <span className="font-semibold text-slate-950">{sentTo}</span>.
              Open the link to enter the admin console.
            </p>
            {previewMagicPath && (
              <Link
                href={previewMagicPath}
                data-testid="admin-magic-preview-link"
                className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1120] px-5 text-white text-sm sm:text-base font-semibold hover:bg-slate-800 transition whitespace-nowrap"
              >
                <span>Open sign-in link</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setMagicLinkSent(false);
              setPreviewMagicPath(null);
              setError(null);
            }}
            className="min-h-[44px] w-full text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
          >
            Use a different email
          </button>
        </div>
      )}
    </div>
  );
}
