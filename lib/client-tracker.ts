'use client';

import type { AnalyticsEventSource, AnalyticsEventType } from './analytics';

const STORAGE_KEY = 'pg_vid';
let memoryVisitorId: string | null = null;

function generateRandomId(): string {
  try {
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.randomUUID === 'function'
    ) {
      return crypto.randomUUID();
    }
    if (
      typeof crypto !== 'undefined' &&
      typeof crypto.getRandomValues === 'function'
    ) {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fallback below
  }
  return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

/**
 * Returns a random first-party visitor ID kept in browser storage.
 * Never stores names, phones, IP addresses, or device fingerprints.
 */
export function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') {
    return generateRandomId();
  }

  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      memoryVisitorId = existing;
      return existing;
    }
    const created = generateRandomId();
    window.localStorage.setItem(STORAGE_KEY, created);
    memoryVisitorId = created;
    return created;
  } catch {
    try {
      const sessionExisting = window.sessionStorage.getItem(STORAGE_KEY);
      if (sessionExisting && /^[a-zA-Z0-9_-]{12,64}$/.test(sessionExisting)) {
        memoryVisitorId = sessionExisting;
        return sessionExisting;
      }
      const created = memoryVisitorId ?? generateRandomId();
      window.sessionStorage.setItem(STORAGE_KEY, created);
      memoryVisitorId = created;
      return created;
    } catch {
      if (!memoryVisitorId) {
        memoryVisitorId = generateRandomId();
      }
      return memoryVisitorId;
    }
  }
}

function sendBeaconOrKeepalive(payload: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    const body = JSON.stringify(payload);
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.sendBeacon === 'function'
    ) {
      const blob = new Blob([body], { type: 'application/json' });
      const queued = navigator.sendBeacon('/api/track', blob);
      if (queued) return;
    }

    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'same-origin',
    }).catch(() => {
      // Fail silently — tracking never interferes with UX
    });
  } catch {
    // Fail silently
  }
}

export function trackCarEvent(input: {
  carId: string;
  type: AnalyticsEventType;
  source: AnalyticsEventSource;
}): void {
  sendBeaconOrKeepalive({
    kind: 'car_event',
    carId: input.carId,
    type: input.type,
    source: input.source,
    visitorId: getOrCreateVisitorId(),
  });
}

export function trackSearchEvent(input: {
  bodyType?: string | null;
  make?: string | null;
  model?: string | null;
  budgetBand?: string | null;
  resultCount?: number;
}): void {
  if (!input.bodyType && !input.make && !input.model && !input.budgetBand) {
    return;
  }
  sendBeaconOrKeepalive({
    kind: 'search_event',
    visitorId: getOrCreateVisitorId(),
    bodyType: input.bodyType || null,
    make: input.make || null,
    model: input.model || null,
    budgetBand: input.budgetBand || null,
    resultCount: input.resultCount ?? 0,
  });
}
