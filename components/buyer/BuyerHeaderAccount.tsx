'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Heart, LogOut, User } from 'lucide-react';
import {
  formatBuyerPhoneDisplay,
  getBuyerInitials,
} from '@/lib/favorites';
import { useBuyerAccount } from './BuyerAccountProvider';

export function BuyerHeaderAccount() {
  const { user, authLoaded, favorites, openAuthModal, signOut } =
    useBuyerAccount();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  if (!authLoaded) {
    return (
      <div
        className="h-9 w-20 rounded-lg bg-zinc-100 dark:bg-zinc-800 shrink-0"
        aria-hidden="true"
      />
    );
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal()}
        data-testid="buyer-signin-trigger"
        className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
      >
        <User
          className="h-4 w-4 text-zinc-600 dark:text-zinc-400 shrink-0"
          aria-hidden="true"
        />
        <span>Sign in</span>
      </button>
    );
  }

  const displayName = user.name || formatBuyerPhoneDisplay(user.phone);
  const initials = getBuyerInitials(user.name, user.phone);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      setMenuOpen(false);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div ref={menuRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((v) => !v)}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
        data-testid="buyer-profile-trigger"
        className="min-h-[40px] pl-1.5 pr-2.5 py-1 inline-flex items-center gap-2 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
      >
        <span className="h-7 w-7 rounded-full bg-slate-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-bold inline-flex items-center justify-center shrink-0">
          {initials}
        </span>
        <span className="hidden sm:inline max-w-[130px] truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
          {displayName}
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400 shrink-0"
          aria-hidden="true"
        />
      </button>

      {menuOpen && (
        <div
          role="menu"
          data-testid="buyer-profile-menu"
          className="absolute right-0 mt-2 w-60 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-2 shadow-lg z-40"
        >
          <div className="px-3 py-2.5 border-b border-zinc-100 dark:border-zinc-800">
            <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
              {user.name || 'Buyer account'}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
              {formatBuyerPhoneDisplay(user.phone)}
            </p>
          </div>

          <div className="py-1">
            <Link
              href="/favorites"
              role="menuitem"
              onClick={() => setMenuOpen(false)}
              data-testid="profile-favorites-link"
              className="min-h-[40px] px-3 rounded-xl flex items-center justify-between gap-2 text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5">
                <Heart
                  className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0"
                  aria-hidden="true"
                />
                <span>My Favorites</span>
              </span>
              <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 tabular-nums">
                {favorites.length}
              </span>
            </Link>

            <button
              type="button"
              role="menuitem"
              disabled={signingOut}
              onClick={handleSignOut}
              data-testid="buyer-signout-btn"
              className="min-h-[40px] w-full px-3 rounded-xl flex items-center gap-2.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 hover:text-red-700 dark:hover:text-red-400 transition-colors disabled:opacity-60"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
