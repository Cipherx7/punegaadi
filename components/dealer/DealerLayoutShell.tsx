'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { DealerNavLinks } from './DealerNavLinks';

export function DealerLayoutShell({
  dealerName,
  hasProfile,
  footer,
  children,
}: {
  dealerName: string;
  hasProfile: boolean;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isFocusFlow =
    pathname === '/dealer/cars/new' || pathname === '/dealer/onboarding';
  if (isFocusFlow) {
    return (
      <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-950">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-950">
      <header className="sticky top-0 z-30 h-16 bg-[#0B1120] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
          <Link
            href="/dealer"
            className="min-h-[44px] inline-flex items-center text-base font-bold tracking-tight text-white truncate max-w-[180px] sm:max-w-[260px] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-sm"
          >
            {dealerName}
          </Link>

          {hasProfile ? <DealerNavLinks /> : <div aria-hidden="true" />}
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {footer}
    </div>
  );
}
