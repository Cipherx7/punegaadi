'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

type Channel = 'phone' | 'email';

export function DealerLoginForm({
  initialError,
}: {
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
      const res = await fetch('/api/dealer/auth/request', {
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
        setError(data.error ?? 'Could not send OTP. Check the number.');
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
      const res = await fetch('/api/dealer/auth/verify', {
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

      router.replace(data.redirectTo ?? '/dealer');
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
      const res = await fetch('/api/dealer/auth/request', {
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
        setError(data.error ?? 'Could not send sign-in link.');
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
    <div className="w-full">
      <div className="space-y-1.5">
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
          Dealer sign in
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Continue with a one-time SMS code or email sign-in link.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Sign-in method"
        className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
      >
        <button
          type="button"
          role="tab"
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
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {channel === 'phone' && !challengeId && (
        <form onSubmit={handleRequestPhoneOtp} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="dealer-phone"
              className="block text-sm font-medium text-slate-900"
            >
              Mobile number
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 bg-white focus-within:border-slate-950 focus-within:ring-2 focus-within:ring-slate-950/10 transition-colors">
              <span className="pl-3.5 pr-2.5 text-sm font-semibold text-slate-500 border-r border-slate-200 select-none">
                +91
              </span>
              <input
                id="dealer-phone"
                name="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="9822012345"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="h-12 w-full bg-transparent px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] px-5 text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition disabled:opacity-60 whitespace-nowrap"
          >
            <span>{submitting ? 'Sending OTP…' : 'Send OTP'}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </form>
      )}

      {channel === 'phone' && challengeId && (
        <form onSubmit={handleVerifyPhoneOtp} className="mt-6 space-y-4">
          <p className="text-sm text-slate-700">
            Enter the 6-digit OTP sent to{' '}
            <span className="font-mono font-semibold text-slate-950">
              {sentTo}
            </span>
          </p>

          {previewCode && (
            <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
              Your OTP code:{' '}
              <span
                data-testid="otp-preview-code"
                className="font-mono font-semibold text-slate-950 tracking-wider"
              >
                {previewCode}
              </span>
            </p>
          )}

          <div>
            <label
              htmlFor="dealer-otp"
              className="block text-sm font-medium text-slate-900"
            >
              6-digit OTP
            </label>
            <input
              id="dealer-otp"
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
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] px-5 text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition disabled:opacity-50 whitespace-nowrap"
          >
            <span>{submitting ? 'Verifying…' : 'Verify & sign in'}</span>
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
        <form onSubmit={handleRequestMagicLink} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="dealer-email"
              className="block text-sm font-medium text-slate-900"
            >
              Email address
            </label>
            <input
              id="dealer-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="dealer@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] px-5 text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition disabled:opacity-60 whitespace-nowrap"
          >
            <span>{submitting ? 'Sending link…' : 'Send sign-in link'}</span>
            {!submitting && (
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </form>
      )}

      {channel === 'email' && magicLinkSent && (
        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <p className="text-sm text-slate-800 leading-relaxed">
              Sign-in link sent to{' '}
              <span className="font-semibold text-slate-950">{sentTo}</span>.
              Open the link to continue.
            </p>
            {previewMagicPath && (
              <Link
                href={previewMagicPath}
                className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] px-5 text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] transition whitespace-nowrap"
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
