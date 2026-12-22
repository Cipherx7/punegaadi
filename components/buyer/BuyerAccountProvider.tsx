'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ArrowRight, Heart, X } from 'lucide-react';
import {
  addFavoriteCar,
  getFavoritesStorageKey,
  isCarFavorited,
  parseFavoritesJson,
  removeFavoriteCar,
  toggleFavoriteCar,
  type FavoriteCar,
  type FavoriteCarInput,
} from '@/lib/favorites';

export interface BuyerUser {
  phone: string;
  name: string;
}

interface BuyerAccountContextValue {
  user: BuyerUser | null;
  authLoaded: boolean;
  favorites: FavoriteCar[];
  isFavorite: (regNumber: string) => boolean;
  requestToggleFavorite: (car: FavoriteCarInput) => void;
  removeFavorite: (regNumber: string) => void;
  clearFavorites: () => void;
  openAuthModal: (reason?: string) => void;
  signOut: () => Promise<void>;
}

const BuyerAccountContext = createContext<BuyerAccountContextValue | null>(
  null
);

function readFavoritesForPhone(phone: string): FavoriteCar[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseFavoritesJson(
      window.localStorage.getItem(getFavoritesStorageKey(phone))
    );
  } catch {
    return [];
  }
}

function writeFavoritesForPhone(phone: string, list: FavoriteCar[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getFavoritesStorageKey(phone),
      JSON.stringify(list)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function clearFavoritesForPhone(phone: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getFavoritesStorageKey(phone));
  } catch {
    // Ignore storage errors
  }
}

export function BuyerAccountProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<BuyerUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [favorites, setFavorites] = useState<FavoriteCar[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalReason, setModalReason] = useState<string | null>(null);
  const [pendingCar, setPendingCar] = useState<FavoriteCarInput | null>(null);

  // Hydrate authenticated buyer session from HttpOnly cookie via server API
  useEffect(() => {
    let active = true;
    fetch('/api/buyer/auth/me', {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (data: { authenticated?: boolean; user?: BuyerUser | null } | null) => {
          if (!active) return;
          if (data?.authenticated && data.user) {
            setUser(data.user);
            setFavorites(readFavoritesForPhone(data.user.phone));
          } else {
            setUser(null);
            setFavorites([]);
          }
        }
      )
      .catch(() => {
        if (!active) return;
        setUser(null);
        setFavorites([]);
      })
      .finally(() => {
        if (active) setAuthLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  // Cross-tab localStorage sync for the active user
  const userPhone = user?.phone ?? null;
  useEffect(() => {
    if (!userPhone) return;
    const expectedKey = getFavoritesStorageKey(userPhone);
    function handleStorage(event: StorageEvent) {
      if (event.key === expectedKey) {
        setFavorites(parseFavoritesJson(event.newValue));
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [userPhone]);

  const isFavorite = useCallback(
    (regNumber: string) => isCarFavorited(favorites, regNumber),
    [favorites]
  );

  const openAuthModal = useCallback((reason?: string) => {
    setModalReason(reason ?? null);
    setModalOpen(true);
  }, []);

  const requestToggleFavorite = useCallback(
    (car: FavoriteCarInput) => {
      if (!user) {
        setPendingCar(car);
        setModalReason(
          `Sign in with your mobile number to save ${car.year} ${car.make} ${car.model} to My Favorites.`
        );
        setModalOpen(true);
        return;
      }

      setFavorites((prev) => {
        const { next } = toggleFavoriteCar(prev, car);
        writeFavoritesForPhone(user.phone, next);
        return next;
      });
    },
    [user]
  );

  const removeFavorite = useCallback(
    (regNumber: string) => {
      if (!user) return;
      setFavorites((prev) => {
        const next = removeFavoriteCar(prev, regNumber);
        writeFavoritesForPhone(user.phone, next);
        return next;
      });
    },
    [user]
  );

  const clearFavorites = useCallback(() => {
    if (!user) return;
    clearFavoritesForPhone(user.phone);
    setFavorites([]);
  }, [user]);

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/buyer/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'X-Requested-With': 'fetch',
        },
      });
    } finally {
      setUser(null);
      setFavorites([]);
      setPendingCar(null);
    }
  }, []);

  const handleAuthSuccess = useCallback(
    (authenticatedUser: BuyerUser) => {
      setUser(authenticatedUser);
      const existing = readFavoritesForPhone(authenticatedUser.phone);
      const next = pendingCar
        ? addFavoriteCar(existing, pendingCar)
        : existing;
      if (pendingCar) {
        writeFavoritesForPhone(authenticatedUser.phone, next);
      }
      setFavorites(next);
      setPendingCar(null);
      setModalReason(null);
      setModalOpen(false);
    },
    [pendingCar]
  );

  const handleCloseModal = useCallback(() => {
    setModalOpen(false);
    setPendingCar(null);
    setModalReason(null);
  }, []);

  const value = useMemo<BuyerAccountContextValue>(
    () => ({
      user,
      authLoaded,
      favorites,
      isFavorite,
      requestToggleFavorite,
      removeFavorite,
      clearFavorites,
      openAuthModal,
      signOut,
    }),
    [
      user,
      authLoaded,
      favorites,
      isFavorite,
      requestToggleFavorite,
      removeFavorite,
      clearFavorites,
      openAuthModal,
      signOut,
    ]
  );

  return (
    <BuyerAccountContext.Provider value={value}>
      {children}
      {modalOpen && (
        <BuyerAuthModal
          reason={modalReason}
          onClose={handleCloseModal}
          onSuccess={handleAuthSuccess}
        />
      )}
    </BuyerAccountContext.Provider>
  );
}

export function useBuyerAccount(): BuyerAccountContextValue {
  const ctx = useContext(BuyerAccountContext);
  if (!ctx) {
    throw new Error(
      'useBuyerAccount must be used inside a BuyerAccountProvider'
    );
  }
  return ctx;
}

function BuyerAuthModal({
  reason,
  onClose,
  onSuccess,
}: {
  reason: string | null;
  onClose: () => void;
  onSuccess: (user: BuyerUser) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/buyer/auth/request', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({ phone }),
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

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!challengeId) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/buyer/auth/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify({
          challengeId,
          code: otp,
          name,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        user?: BuyerUser;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.user) {
        setError(data.error ?? 'Could not verify OTP.');
        return;
      }

      onSuccess(data.user);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="buyer-auth-modal-title"
      data-testid="buyer-auth-modal"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-400">
              <Heart
                className="h-3.5 w-3.5 fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400"
                aria-hidden="true"
              />
              <span>My Favorites</span>
            </div>
            <h2
              id="buyer-auth-modal-title"
              className="text-xl font-bold tracking-tight text-slate-950 dark:text-zinc-50"
            >
              {challengeId ? 'Verify 6-digit OTP' : 'Create your buyer account'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="h-10 w-10 -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
          {challengeId ? (
            <>
              Enter the 6-digit OTP sent to{' '}
              <span className="font-mono font-semibold text-slate-950 dark:text-zinc-50">
                {sentTo}
              </span>
              .
            </>
          ) : (
            reason ??
            'Sign in with your mobile number to save cars to My Favorites and access them from your profile.'
          )}
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/50 px-3.5 py-2.5 text-sm text-red-800 dark:text-red-300"
          >
            {error}
          </p>
        )}

        {!challengeId ? (
          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="buyer-name"
                className="block text-sm font-medium text-slate-900 dark:text-zinc-200"
              >
                Your name{' '}
                <span className="font-normal text-slate-500 dark:text-zinc-400">
                  (optional)
                </span>
              </label>
              <input
                id="buyer-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={60}
                placeholder="e.g. Rohan Kulkarni"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 text-sm text-slate-950 dark:text-zinc-50 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-slate-950 dark:focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-zinc-100/10"
              />
            </div>

            <div>
              <label
                htmlFor="buyer-phone"
                className="block text-sm font-medium text-slate-900 dark:text-zinc-200"
              >
                Mobile number
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 focus-within:border-slate-950 dark:focus-within:border-zinc-400 focus-within:ring-2 focus-within:ring-slate-950/10 dark:focus-within:ring-zinc-100/10 transition-colors">
                <span className="pl-3.5 pr-2.5 text-sm font-semibold text-slate-500 dark:text-zinc-400 border-r border-slate-200 dark:border-zinc-800 select-none">
                  +91
                </span>
                <input
                  id="buyer-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  placeholder="9822012345"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  className="h-12 w-full bg-transparent px-3.5 text-base text-slate-950 dark:text-zinc-50 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] px-5 text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition disabled:opacity-60 whitespace-nowrap"
            >
              <span>{submitting ? 'Sending OTP…' : 'Send 6-digit OTP'}</span>
              {!submitting && (
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            {previewCode && (
              <p className="rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800/80 px-3.5 py-2.5 text-sm text-slate-700 dark:text-zinc-300">
                Your OTP code:{' '}
                <span
                  data-testid="buyer-otp-preview"
                  className="font-mono font-semibold text-slate-950 dark:text-zinc-50 tracking-wider"
                >
                  {previewCode}
                </span>
              </p>
            )}

            <div>
              <label
                htmlFor="buyer-otp"
                className="block text-sm font-medium text-slate-900 dark:text-zinc-200"
              >
                6-digit OTP
              </label>
              <input
                id="buyer-otp"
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
                className="mt-1.5 h-12 w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3.5 font-mono text-lg tracking-widest text-slate-950 dark:text-zinc-50 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:border-slate-950 dark:focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-slate-950/10 dark:focus:ring-zinc-100/10 tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || otp.length !== 6}
              className="h-12 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] px-5 text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition disabled:opacity-50 whitespace-nowrap"
            >
              <span>{submitting ? 'Verifying…' : 'Verify & continue'}</span>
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
              className="min-h-[44px] w-full text-sm font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-zinc-100 transition-colors"
            >
              Change mobile number
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
