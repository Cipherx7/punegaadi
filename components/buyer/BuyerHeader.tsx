'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowRight,
  Building2,
  Car,
  ChevronRight,
  Heart,
  Home,
  LogOut,
  Menu,
  Store,
  User,
  X,
} from 'lucide-react';
import { formatBuyerPhoneDisplay, getBuyerInitials } from '@/lib/favorites';
import { isNavItemActive } from '@/lib/navigation';
import { PuneThemeToggle } from '@/components/PuneThemeToggle';
import { useBuyerAccount } from './BuyerAccountProvider';
import { BuyerHeaderAccount } from './BuyerHeaderAccount';

const MOBILE_NAV_LINKS = [
  {
    href: '/',
    label: 'Home',
    subtitle: 'Featured cars & search',
    testId: 'mobile-nav-home',
    Icon: Home,
  },
  {
    href: '/cars',
    label: 'Cars',
    subtitle: 'Verified Pune inventory',
    testId: 'mobile-nav-cars',
    Icon: Car,
  },
  {
    href: '/dealers',
    label: 'Dealers',
    subtitle: 'Trusted Pune showrooms',
    testId: 'mobile-nav-dealers',
    Icon: Store,
  },
] as const;

export function BuyerHeader({
  brandName,
}: {
  brandName: string;
  city?: string;
}) {
  const pathname = usePathname();
  const { user, authLoaded, favorites, openAuthModal, signOut } =
    useBuyerAccount();
  const [openedForPath, setOpenedForPath] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const lastTrackedPathRef = useRef<string | null>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  const mobileMenuOpen =
    openedForPath !== null && openedForPath === (pathname ?? '');

  function closeMobileMenu() {
    setOpenedForPath(null);
  }

  function handleNavLinkClick(href: string) {
    if (pathname === href) {
      closeMobileMenu();
    }
  }

  function toggleMobileMenu() {
    const current = pathname ?? '';
    setOpenedForPath((prev) => (prev === current ? null : current));
  }

  useEffect(() => {
    if (!pathname) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    try {
      const prev = Number(window.sessionStorage.getItem('pg_nav_count') || '0');
      const next = Number.isFinite(prev) && prev > 0 ? prev + 1 : 1;
      window.sessionStorage.setItem('pg_nav_count', String(next));
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenedForPath(null);
        toggleButtonRef.current?.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  async function handleMobileSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      closeMobileMenu();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-6xl mx-auto h-14 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-6">
          {/* Left: Brand + Desktop nav links */}
          <div className="flex items-center gap-3 sm:gap-6 min-w-0">
            <Link
              href="/"
              onClick={() => handleNavLinkClick('/')}
              className="min-h-[44px] inline-flex items-center text-base sm:text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 rounded-sm"
            >
              {brandName}
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-3"
            >
              <Link
                href="/cars"
                className={`min-h-[44px] px-2 inline-flex items-center text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 rounded-sm ${
                  isNavItemActive(pathname, '/cars')
                    ? 'text-zinc-950 dark:text-zinc-50'
                    : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50'
                }`}
              >
                Cars
              </Link>
              <Link
                href="/dealers"
                className={`min-h-[44px] px-2 inline-flex items-center text-sm font-semibold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 rounded-sm ${
                  isNavItemActive(pathname, '/dealers')
                    ? 'text-zinc-950 dark:text-zinc-50'
                    : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-zinc-50'
                }`}
              >
                Dealers
              </Link>
            </nav>
          </div>

          {/* Right: Dark mode toggle + Account (desktop) / Hamburger (mobile) */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <PuneThemeToggle variant="responsive" />

            <div className="hidden md:block">
              <BuyerHeaderAccount />
            </div>

            <button
              ref={toggleButtonRef}
              type="button"
              onClick={toggleMobileMenu}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              data-testid="mobile-menu-toggle"
              className="md:hidden h-11 w-11 inline-flex items-center justify-center rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.98] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile slide-over navigation drawer rendered outside sticky backdrop-blur header */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          <div
            aria-hidden="true"
            onClick={closeMobileMenu}
            className="motion-scrim-enter fixed inset-0 bg-zinc-950/55 backdrop-blur-[2px] animate-[drawerFadeIn_180ms_ease-out_both]"
          />

          <aside
            id="mobile-nav-menu"
            data-testid="mobile-nav-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="motion-drawer-enter relative z-10 w-[min(86vw,340px)] h-full bg-white dark:bg-zinc-950 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col justify-between overflow-y-auto overscroll-contain animate-[drawerSlideInRight_200ms_cubic-bezier(0.16,1,0.3,1)_both]"
          >
            <div>
              {/* Drawer top bar */}
              <div className="h-14 px-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50 truncate">
                    {brandName}
                  </p>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    Pune verified used cars
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeMobileMenu}
                  aria-label="Close navigation menu"
                  data-testid="mobile-nav-close"
                  className="h-11 w-11 -mr-1.5 inline-flex items-center justify-center rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-[0.98] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 shrink-0"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              {/* Primary navigation links */}
              <div className="px-4 py-4 space-y-5">
                <div>
                  <p className="px-1.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Browse
                  </p>
                  <nav aria-label="Mobile navigation" className="space-y-1.5">
                    {MOBILE_NAV_LINKS.map((item) => {
                      const active = isNavItemActive(pathname, item.href);
                      const Icon = item.Icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => handleNavLinkClick(item.href)}
                          data-testid={item.testId}
                          aria-current={active ? 'page' : undefined}
                          className={`min-h-[54px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400 ${
                            active
                              ? 'bg-zinc-950 text-white dark:bg-zinc-100 dark:text-zinc-950'
                              : 'text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900'
                          }`}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <span
                              className={`h-9 w-9 rounded-lg inline-flex items-center justify-center shrink-0 ${
                                active
                                  ? 'bg-white/15 text-white dark:bg-zinc-950/10 dark:text-zinc-950'
                                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300'
                              }`}
                            >
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold leading-tight">
                                {item.label}
                              </span>
                              <span
                                className={`block text-xs mt-0.5 truncate ${
                                  active
                                    ? 'text-zinc-300 dark:text-zinc-600'
                                    : 'text-zinc-500 dark:text-zinc-400'
                                }`}
                              >
                                {item.subtitle}
                              </span>
                            </span>
                          </span>

                          <ChevronRight
                            className={`h-4 w-4 shrink-0 ${
                              active
                                ? 'text-zinc-300 dark:text-zinc-600'
                                : 'text-zinc-400 dark:text-zinc-500'
                            }`}
                            aria-hidden="true"
                          />
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                {/* Buyer account block */}
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <p className="px-1.5 pb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Account
                  </p>
                  {!authLoaded ? (
                    <div className="h-14 rounded-xl bg-zinc-100 dark:bg-zinc-900 animate-pulse" />
                  ) : !user ? (
                    <button
                      type="button"
                      onClick={() => {
                        closeMobileMenu();
                        openAuthModal();
                      }}
                      data-testid="mobile-nav-signin"
                      className="min-h-[54px] w-full px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 flex items-center justify-between gap-3 text-left hover:bg-zinc-100 dark:hover:bg-zinc-900 active:scale-[0.99] transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="h-9 w-9 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 inline-flex items-center justify-center shrink-0">
                          <User
                            className="h-4 w-4 text-zinc-700 dark:text-zinc-300"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                            Sign in with mobile
                          </span>
                          <span className="block text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            Save cars & sync favorites
                          </span>
                        </span>
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="px-3 py-2.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-zinc-800 flex items-center gap-3">
                        <span className="h-9 w-9 rounded-full bg-slate-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-bold inline-flex items-center justify-center shrink-0">
                          {getBuyerInitials(user.name, user.phone)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                            {user.name || 'Buyer account'}
                          </p>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
                            {formatBuyerPhoneDisplay(user.phone)}
                          </p>
                        </div>
                      </div>

                      <Link
                        href="/favorites"
                        onClick={() => handleNavLinkClick('/favorites')}
                        data-testid="mobile-nav-favorites"
                        className="min-h-[48px] px-3 rounded-xl flex items-center justify-between text-sm font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
                      >
                        <span className="inline-flex items-center gap-3">
                          <Heart
                            className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0"
                            aria-hidden="true"
                          />
                          <span>My Favorites</span>
                        </span>
                        <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 tabular-nums">
                          {favorites.length}
                        </span>
                      </Link>

                      <button
                        type="button"
                        disabled={signingOut}
                        onClick={handleMobileSignOut}
                        data-testid="mobile-nav-signout"
                        className="min-h-[48px] w-full px-3 rounded-xl flex items-center gap-3 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-red-700 dark:hover:text-red-400 transition-colors disabled:opacity-60"
                      >
                        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Drawer Footer: Theme toggle & Dealer portal */}
            <div className="border-t border-zinc-200 dark:border-zinc-800 px-4 py-4 space-y-3 bg-zinc-50/70 dark:bg-zinc-900/40">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Appearance
                </span>
                <PuneThemeToggle variant="default" />
              </div>

              <Link
                href="/dealer"
                onClick={() => handleNavLinkClick('/dealer')}
                data-testid="mobile-nav-dealer-portal"
                className="min-h-[44px] px-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Building2
                    className="h-4 w-4 text-zinc-600 dark:text-zinc-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Dealer portal</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
