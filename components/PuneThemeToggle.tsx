'use client';

import { Moon, Sun } from 'lucide-react';
import { PUNE_THEME_META } from '@/lib/theme';
import { usePuneTheme } from './ThemeProvider';

export function PuneThemeToggle({
  variant = 'default',
  className = '',
}: {
  variant?: 'default' | 'icon' | 'responsive';
  className?: string;
}) {
  const { theme, mounted, toggleTheme } = usePuneTheme();
  const activeTheme = mounted ? theme : 'day';
  const meta = PUNE_THEME_META[activeTheme];
  const isNight = activeTheme === 'night';

  const sizeClass =
    variant === 'icon'
      ? 'h-10 w-10 p-0'
      : variant === 'responsive'
        ? 'h-10 w-10 md:w-auto md:px-3 md:gap-2'
        : 'min-h-[40px] h-11 px-3 gap-2';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={isNight}
      aria-label={meta.switchAriaLabel}
      title={meta.switchLabel}
      data-testid="pune-theme-toggle"
      className={`${sizeClass} inline-flex items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.99] transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 ${className}`}
    >
      {isNight ? (
        <Sun
          className="h-4 w-4 text-amber-400 shrink-0"
          aria-hidden="true"
        />
      ) : (
        <Moon
          className="h-4 w-4 text-zinc-700 dark:text-zinc-300 shrink-0"
          aria-hidden="true"
        />
      )}
      {variant === 'default' && <span>{meta.switchLabel}</span>}
      {variant === 'responsive' && (
        <span className="hidden md:inline">{meta.switchLabel}</span>
      )}
    </button>
  );
}
