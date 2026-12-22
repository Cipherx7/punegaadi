'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  normalizeFallbackHref,
  resolveBackNavigationAction,
} from '@/lib/navigation';

export function CarDetailBackButton({
  fallbackHref = '/cars',
}: {
  fallbackHref?: string;
}) {
  const router = useRouter();

  function handleBack() {
    let internalNavCount = 0;
    try {
      const stored = Number(window.sessionStorage.getItem('pg_nav_count') || '0');
      internalNavCount = Number.isFinite(stored) ? stored : 0;
    } catch {
      internalNavCount = 0;
    }

    const historyState = window.history.state as { idx?: unknown } | null;
    const hasSoftNavState = Boolean(
      historyState && typeof historyState.idx === 'number' && historyState.idx > 0
    );

    const decision = resolveBackNavigationAction({
      referrer: document.referrer,
      currentOrigin: window.location.origin,
      currentHref: window.location.href,
      internalNavCount,
      hasSoftNavState,
      fallbackHref,
    });

    if (decision.mode === 'history_back' && window.history.length > 1) {
      router.back();
    } else {
      router.push(normalizeFallbackHref(fallbackHref));
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      data-testid="car-detail-back-btn"
      className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.99] transition inline-flex items-center gap-1.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
    >
      <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Back</span>
    </button>
  );
}
