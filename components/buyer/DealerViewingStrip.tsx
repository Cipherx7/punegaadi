'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, LayoutDashboard, Plus } from 'lucide-react';

interface DealerSessionState {
  isDealer: boolean;
  dealerName: string | null;
}

export function DealerViewingStrip() {
  const [session, setSession] = useState<DealerSessionState | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function checkDealerSession() {
      try {
        const res = await fetch('/api/dealer/session', {
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as DealerSessionState;
        if (!cancelled && data.isDealer) {
          setSession(data);
        }
      } catch {
        // Ignore transient errors on public pages
      }
    }

    void checkDealerSession();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!session?.isDealer) {
    return null;
  }

  return (
    <div
      role="status"
      data-testid="viewing-as-dealer-strip"
      className="bg-slate-950 text-white border-b border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 min-h-[38px] py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="inline-flex items-center gap-2 min-w-0">
          <Eye className="h-3.5 w-3.5 text-amber-300 shrink-0" aria-hidden="true" />
          <span className="font-semibold tracking-tight">Viewing as dealer</span>
          {session.dealerName && (
            <span className="text-slate-300 truncate hidden sm:inline">
              · {session.dealerName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/dealer"
            className="inline-flex items-center gap-1 font-semibold text-white hover:text-amber-200 transition-colors"
          >
            <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Dealer dashboard</span>
          </Link>
          <Link
            href="/dealer/cars/new"
            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add car</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
