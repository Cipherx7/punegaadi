import { redirect } from 'next/navigation';
import { getDealerSession } from '@/lib/session';
import {
  getDealerByUserId,
  getDealerCarsWithThumbnail,
} from '@/lib/dealer-queries';
import {
  evaluateDealerProfileCompleteness,
  formatViewingSlotLabel,
  normalizeShareLanguage,
  normalizeVerificationStatus,
  normalizeViewingSlot,
} from '@/lib/dealer-profile';
import { DealerDashboard } from '@/components/dealer/DealerDashboard';

export default async function DealerDashboardPage() {
  const session = await getDealerSession();
  if (!session) {
    redirect('/dealer/login');
  }

  const dealer = await getDealerByUserId(session.userId);
  if (!dealer) {
    redirect('/dealer/onboarding');
  }

  const initialCars = await getDealerCarsWithThumbnail(dealer.id);
  const profileCompleteness = evaluateDealerProfileCompleteness(dealer);
  const viewingSlotLabel = formatViewingSlotLabel(
    normalizeViewingSlot(dealer.viewingSlot)
  );

  return (
    <DealerDashboard
      initialCars={initialCars}
      dealerSlug={dealer.slug}
      dealerName={dealer.name}
      dealerArea={dealer.area}
      dealerSellerType={dealer.sellerType}
      verificationStatus={normalizeVerificationStatus(dealer.verificationStatus)}
      verificationNote={dealer.verificationNote ?? null}
      profileCompleteness={profileCompleteness}
      shareProfile={{
        contactName: dealer.contactName ?? '',
        phone: dealer.phone,
        showPhonePublicly: dealer.showPhonePublicly ?? true,
        viewingSlotLabel,
        shareLanguage: normalizeShareLanguage(dealer.shareLanguage),
      }}
    />
  );
}
