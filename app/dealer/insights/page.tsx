import { redirect } from 'next/navigation';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import {
  formatViewingSlotLabel,
  normalizeShareLanguage,
  normalizeViewingSlot,
} from '@/lib/dealer-profile';
import {
  getDealerInsightsData,
  parseInsightsRangeDays,
} from '@/lib/dealer-analytics-queries';
import { DealerInsightsClient } from '@/components/dealer/insights/DealerInsightsClient';

export const dynamic = 'force-dynamic';

export default async function DealerInsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const session = await getDealerSession();
  if (!session) {
    redirect('/dealer/login');
  }

  const dealer = await getDealerByUserId(session.userId);
  if (!dealer) {
    redirect('/dealer/onboarding');
  }

  const resolvedParams = await searchParams;
  const rangeDays = parseInsightsRangeDays(resolvedParams.range);
  const initialData = await getDealerInsightsData(dealer.id, rangeDays);

  const shareProfile = {
    contactName: dealer.contactName || dealer.name,
    phone: dealer.phone,
    showPhonePublicly: dealer.showPhonePublicly ?? true,
    viewingSlotLabel: formatViewingSlotLabel(
      normalizeViewingSlot(dealer.viewingSlot)
    ),
    shareLanguage: normalizeShareLanguage(dealer.shareLanguage),
  };

  return (
    <DealerInsightsClient
      initialData={initialData}
      dealerSlug={dealer.slug}
      shareProfile={shareProfile}
    />
  );
}
