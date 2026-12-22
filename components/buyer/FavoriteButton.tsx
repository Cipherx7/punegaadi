'use client';

import { Heart } from 'lucide-react';
import type { FavoriteCarInput } from '@/lib/favorites';
import { useBuyerAccount } from './BuyerAccountProvider';

export function FavoriteButton({
  car,
  variant = 'icon',
}: {
  car: FavoriteCarInput;
  variant?: 'icon' | 'labeled';
}) {
  const { isFavorite, requestToggleFavorite } = useBuyerAccount();
  const identifier = car.publicSlug || car.regNumber;
  const saved = isFavorite(identifier);
  const label = saved
    ? `Remove ${car.year} ${car.make} ${car.model} from favorites`
    : `Save ${car.year} ${car.make} ${car.model} to favorites`;

  if (variant === 'labeled') {
    return (
      <button
        type="button"
        onClick={() => requestToggleFavorite(car)}
        aria-pressed={saved}
        aria-label={label}
        data-testid={`favorite-btn-${identifier}`}
        className={`min-h-[44px] px-3.5 inline-flex items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 ${
          saved
            ? 'border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950'
            : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800'
        }`}
      >
        <Heart
          className={`h-4 w-4 shrink-0 transition-transform ${
            saved
              ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400 scale-105'
              : 'text-zinc-600 dark:text-zinc-400'
          }`}
          aria-hidden="true"
        />
        <span>{saved ? 'Saved' : 'Favorite'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        requestToggleFavorite(car);
      }}
      aria-pressed={saved}
      aria-label={label}
      data-testid={`favorite-btn-${identifier}`}
      className={`h-9 w-9 inline-flex items-center justify-center rounded-full border shadow-xs backdrop-blur-xs transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 ${
        saved
          ? 'border-rose-200 dark:border-rose-800 bg-white/95 dark:bg-zinc-900/95 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-zinc-800'
          : 'border-zinc-200/90 dark:border-zinc-700/90 bg-white/90 dark:bg-zinc-900/90 text-zinc-700 dark:text-zinc-200 hover:bg-white dark:hover:bg-zinc-800 hover:text-rose-600 dark:hover:text-rose-400'
      }`}
    >
      <Heart
        className={`h-4 w-4 transition-transform ${
          saved
            ? 'fill-rose-600 text-rose-600 dark:fill-rose-400 dark:text-rose-400 scale-105'
            : ''
        }`}
        aria-hidden="true"
      />
    </button>
  );
}
