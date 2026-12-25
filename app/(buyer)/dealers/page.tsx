import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getPublicDealersDirectory } from '@/lib/public-car-queries';
import { DealersDirectoryClient } from '@/components/buyer/DealersDirectoryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Used Car Dealers in Pune · PuneGaadi',
  description:
    'Browse verified used car dealers across Pune localities with live car counts.',
};

export default async function PuneDealersDirectoryPage() {
  const directory = await getPublicDealersDirectory();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Suspense
        fallback={
          <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 text-sm text-zinc-600 dark:text-zinc-400">
            Loading Pune dealers…
          </div>
        }
      >
        <DealersDirectoryClient
          dealers={directory.dealers}
          areas={directory.areas}
        />
      </Suspense>
    </div>
  );
}
