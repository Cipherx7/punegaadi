import { redirect } from 'next/navigation';
import { getDealerSession } from '@/lib/session';
import {
  getDealerByUserId,
  getDealerVerificationLogs,
  mapDealerRowToFullProfile,
} from '@/lib/dealer-queries';
import {
  DEALER_PROFILE_SECTIONS,
  type DealerProfileSectionId,
} from '@/lib/dealer-profile';
import { DealerProfileManager } from '@/components/dealer/DealerProfileManager';

export const dynamic = 'force-dynamic';

const VALID_SECTIONS = new Set<string>(
  DEALER_PROFILE_SECTIONS.map((s) => s.id)
);

export default async function DealerProfilePage({
  searchParams,
}: {
  searchParams?: Promise<{ section?: string; focus?: string }>;
}) {
  const session = await getDealerSession();
  if (!session) {
    redirect('/dealer/login');
  }

  const dealer = await getDealerByUserId(session.userId);
  if (!dealer) {
    redirect('/dealer/onboarding');
  }

  const resolvedSearch = searchParams ? await searchParams : {};
  const initialSection =
    resolvedSearch.section && VALID_SECTIONS.has(resolvedSearch.section)
      ? (resolvedSearch.section as DealerProfileSectionId)
      : null;
  const initialFocusId =
    typeof resolvedSearch.focus === 'string' && resolvedSearch.focus.trim()
      ? resolvedSearch.focus.trim()
      : null;

  const mapsApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
    process.env.GOOGLE_MAPS_API_KEY ??
    '';

  const initialVerificationLogs = await getDealerVerificationLogs(dealer.id);

  return (
    <DealerProfileManager
      mapsApiKey={mapsApiKey}
      initialDealer={mapDealerRowToFullProfile(dealer, session.identifier)}
      initialVerificationLogs={initialVerificationLogs}
      initialSection={initialSection}
      initialFocusId={initialFocusId}
    />
  );
}
