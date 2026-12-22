import type { Metadata } from 'next';
import { MyFavoritesClient } from '@/components/buyer/MyFavoritesClient';

export const metadata: Metadata = {
  title: 'My Favorites · PuneGaadi',
  description: 'View and manage your saved used cars in Pune.',
  robots: { index: false, follow: false },
};

export default function FavoritesPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <MyFavoritesClient />
    </div>
  );
}
