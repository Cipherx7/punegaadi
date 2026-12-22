import { redirect } from 'next/navigation';
import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { stripIndianCountryCode } from '@/lib/dealer-utils';
import { DealerOnboardingForm } from '@/components/dealer/DealerOnboardingForm';

export default async function DealerOnboardingPage() {
  const session = await getDealerSession();
  if (!session) {
    redirect('/dealer/login');
  }

  const existingDealer = await getDealerByUserId(session.userId);
  if (existingDealer) {
    redirect('/dealer');
  }

  const initialPhone =
    session.channel === 'phone'
      ? stripIndianCountryCode(session.identifier)
      : '';
  const mapsApiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
    process.env.GOOGLE_MAPS_API_KEY ??
    '';

  return (
    <DealerOnboardingForm
      initialPhone={initialPhone}
      mapsApiKey={mapsApiKey}
    />
  );
}
