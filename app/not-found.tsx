import Link from 'next/link';
import { SiteFooter } from '@/components/SiteFooter';

export default function NotFoundPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#FAFAF9] text-zinc-950">
      <header className="h-14 bg-white border-b border-zinc-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center text-lg font-bold tracking-tight text-zinc-950"
          >
            PuneGaadi
          </Link>
          <span className="text-sm font-medium text-zinc-600">Pune</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8 text-center space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            404 · Not found
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-950">
            We couldn&apos;t find that page
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed">
            The car listing may have been removed or the web address may be
            mistyped.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              href="/cars"
              className="h-12 px-5 inline-flex items-center justify-center rounded-xl bg-zinc-950 text-sm font-semibold text-white hover:bg-zinc-800 whitespace-nowrap"
            >
              Browse Pune cars
            </Link>
            <Link
              href="/"
              className="h-12 px-5 inline-flex items-center justify-center rounded-xl border border-zinc-300 bg-white text-sm font-semibold text-zinc-950 hover:bg-zinc-50 whitespace-nowrap"
            >
              Back to home
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
