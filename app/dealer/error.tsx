'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function DealerErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dealer area error:', error);
  }, [error]);

  return (
    <div className="max-w-md mx-auto py-12 text-center space-y-4">
      <h1 className="text-xl font-bold text-slate-950">
        Something went wrong
      </h1>
      <p className="text-sm text-slate-600 leading-relaxed">
        We couldn&apos;t load your dealer workspace right now. Please try again.
      </p>
      <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
        <button
          type="button"
          onClick={reset}
          className="h-12 px-5 inline-flex items-center justify-center rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Try again
        </button>
        <Link
          href="/dealer"
          className="h-12 px-5 inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50"
        >
          Back to inventory
        </Link>
      </div>
    </div>
  );
}
