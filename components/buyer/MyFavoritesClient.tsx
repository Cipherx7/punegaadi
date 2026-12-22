'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Heart, Trash2 } from 'lucide-react';
import { formatBuyerPhoneDisplay } from '@/lib/favorites';
import { useBuyerAccount } from './BuyerAccountProvider';
import { CarSilhouetteCard } from './CarSilhouetteCard';

export function MyFavoritesClient() {
  const { user, authLoaded, favorites, openAuthModal, clearFavorites } =
    useBuyerAccount();
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (!confirmOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setConfirmOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmOpen]);

  if (!authLoaded) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-44 rounded-lg bg-zinc-200/70 dark:bg-zinc-800" />
        <div className="h-44 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900" />
      </div>
    );
  }

  if (!user) {
    return (
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 sm:p-12 text-center max-w-xl mx-auto space-y-4">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 inline-flex items-center justify-center">
          <Heart className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          My Favorites
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
          Sign in with your mobile number and a 6-digit OTP to save and revisit
          your favourite cars in Pune.
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => openAuthModal()}
            className="h-12 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] transition whitespace-nowrap"
          >
            <span>Sign in with mobile number</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>
    );
  }

  function handleConfirmClearAll() {
    clearFavorites();
    setConfirmOpen(false);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            My Favorites
          </h1>
          <p
            data-testid="favorites-count"
            className="mt-1 text-sm text-zinc-600 dark:text-zinc-400 tabular-nums"
          >
            {favorites.length}{' '}
            {favorites.length === 1 ? 'saved car' : 'saved cars'} ·{' '}
            {user.name || formatBuyerPhoneDisplay(user.phone)}
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          {favorites.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              data-testid="clear-all-favorites-btn"
              className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 dark:border-red-900/70 bg-white dark:bg-zinc-900 text-sm font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700"
            >
              <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Clear All</span>
            </button>
          )}

          <Link
            href="/cars"
            className="min-h-[44px] px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition whitespace-nowrap"
          >
            <span>Browse more cars</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {favorites.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-12 text-center space-y-3">
          <p className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
            No favorite cars saved yet
          </p>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Tap the heart icon on any car while browsing to save it here.
          </p>
          <div className="pt-2">
            <Link
              href="/cars"
              className="min-h-[44px] px-5 inline-flex items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition"
            >
              Browse Pune cars
            </Link>
          </div>
        </div>
      ) : (
        <div
          data-testid="favorites-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          {favorites.map((car) => (
            <CarSilhouetteCard key={car.regNumber} car={car} />
          ))}
        </div>
      )}

      {confirmOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="clear-favorites-dialog-title"
          aria-describedby="clear-favorites-dialog-desc"
          data-testid="clear-favorites-dialog"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmOpen(false);
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 shadow-xl space-y-4">
            <div>
              <h2
                id="clear-favorites-dialog-title"
                className="text-lg font-bold text-slate-950 dark:text-zinc-50"
              >
                Clear all favorites?
              </h2>
              <p
                id="clear-favorites-dialog-desc"
                className="mt-1.5 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed"
              >
                This will remove all{' '}
                <span className="font-semibold text-slate-950 dark:text-zinc-50 tabular-nums">
                  {favorites.length}{' '}
                  {favorites.length === 1 ? 'saved car' : 'saved cars'}
                </span>{' '}
                from your My Favorites list on this browser.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                data-testid="cancel-clear-favorites-btn"
                className="h-11 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm font-semibold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                data-testid="confirm-clear-favorites-btn"
                className="h-11 rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
              >
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
