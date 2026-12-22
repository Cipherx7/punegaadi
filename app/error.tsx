'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled page error:', error);
  }, [error]);

  return (
    <div className="min-h-dvh flex items-center justify-center bg-[#FAFAF9] px-4 py-16 text-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          Something went wrong
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
          Unable to load this page right now
        </h1>
        <p className="text-sm text-zinc-600 leading-relaxed">
          Please try again in a moment, or return to browse used cars in Pune.
        </p>
        <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
          <button
            type="button"
            onClick={reset}
            className="h-12 px-5 inline-flex items-center justify-center rounded-xl bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 whitespace-nowrap"
          >
            Try again
          </button>
          <Link
            href="/"
            className="h-12 px-5 inline-flex items-center justify-center rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-zinc-950 hover:bg-zinc-50 whitespace-nowrap"
          >
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
