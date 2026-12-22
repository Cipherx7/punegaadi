'use client';

import { useEffect } from 'react';
import {
  detectEventSource,
  stripWhatsappSourceParam,
  type AnalyticsEventSource,
} from '@/lib/analytics';
import { trackCarEvent } from '@/lib/client-tracker';

const sourceByCarId = new Map<string, AnalyticsEventSource>();

export function getRecordedCarSource(carId: string): AnalyticsEventSource {
  return sourceByCarId.get(carId) ?? 'direct';
}

/**
 * Fires an anonymous car page view ONLY in the browser after the page has
 * loaded and is idle (never during SSR), attributes ?s=w / site / direct,
 * and cleans ?s=w from the address bar via history.replaceState.
 */
export function CarAnalyticsTracker({
  carId,
  isActive,
}: {
  carId: string;
  isActive: boolean;
}) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const source = detectEventSource(
      window.location.search,
      document.referrer,
      window.location.origin
    );
    sourceByCarId.set(carId, source);

    // Strip ?s=w cleanly so copied URLs stay canonical
    const currentPathWithQuery = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const cleanedPath = stripWhatsappSourceParam(currentPathWithQuery);
    if (cleanedPath !== currentPathWithQuery) {
      try {
        window.history.replaceState(window.history.state, '', cleanedPath);
      } catch {
        // Ignore restricted history API errors
      }
    }

    if (!isActive) return;

    let cancelled = false;
    const fireView = () => {
      if (cancelled) return;
      trackCarEvent({
        carId,
        type: 'view',
        source,
      });
    };

    const win = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(fireView, { timeout: 1500 });
      return () => {
        cancelled = true;
        win.cancelIdleCallback?.(idleId);
      };
    }

    const timerId = window.setTimeout(fireView, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [carId, isActive]);

  return null;
}
