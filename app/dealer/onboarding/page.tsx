import { eq } from 'drizzle-orm';
import { db } from '@/src/db';
import { dealerOnboardingDrafts as drafts } from '@/src/db/schema';
import { isOnboardingDraft, type OnboardingDraft } from '@/lib/dealer-onboarding-flow';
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

  const userId = session.userId;
  const [saved] = await db.select().from(drafts).where(eq(drafts.userId, userId));

  async function saveDraft(draft: OnboardingDraft) {
    'use server';
    const current = await getDealerSession();
    if (current?.userId !== userId || !isOnboardingDraft(draft)) return false;
    if (await getDealerByUserId(userId)) return false;
    await db.insert(drafts).values({ userId, draft })
      .onConflictDoUpdate({ target: drafts.userId, set: { draft } });
    return true;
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
      draft={isOnboardingDraft(saved?.draft) ? saved.draft : undefined}
      saveDraftAction={saveDraft}
      initialPhone={initialPhone}
      mapsApiKey={mapsApiKey}
    />
  );
}
