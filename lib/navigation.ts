export type BackNavigationDecision =
  | { mode: 'history_back' }
  | { mode: 'push'; href: string };

export function normalizeFallbackHref(fallbackHref?: string): string {
  if (
    typeof fallbackHref === 'string' &&
    fallbackHref.startsWith('/') &&
    !fallbackHref.startsWith('//')
  ) {
    return fallbackHref;
  }
  return '/cars';
}

/**
 * Determines whether the "Back" button on a car detail page should pop
 * browser history back to the exact previous in-app screen (preserving
 * filters/dealer page/scroll position) or fall back cleanly to /cars.
 */
export function resolveBackNavigationAction(input: {
  referrer: string;
  currentOrigin: string;
  currentHref?: string;
  internalNavCount: number;
  hasSoftNavState: boolean;
  fallbackHref?: string;
}): BackNavigationDecision {
  const fallback = normalizeFallbackHref(input.fallbackHref);

  const trimmedReferrer = input.referrer.trim();
  if (trimmedReferrer) {
    try {
      const refUrl = new URL(trimmedReferrer);
      if (refUrl.origin !== input.currentOrigin) {
        return { mode: 'push', href: fallback };
      }

      if (input.currentHref) {
        try {
          const curUrl = new URL(input.currentHref);
          if (refUrl.href !== curUrl.href) {
            return { mode: 'history_back' };
          }
        } catch {
          // Ignore malformed currentHref and continue evaluating navigation signals
        }
      } else {
        return { mode: 'history_back' };
      }
    } catch {
      return { mode: 'push', href: fallback };
    }
  }

  if (input.internalNavCount > 1 || input.hasSoftNavState) {
    return { mode: 'history_back' };
  }

  return { mode: 'push', href: fallback };
}

export function isNavItemActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === '/') return pathname === '/';
  if (href === '/dealers') {
    return pathname === '/dealers' || pathname.startsWith('/d/');
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
