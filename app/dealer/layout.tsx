import { getDealerSession } from '@/lib/session';
import { getDealerByUserId } from '@/lib/dealer-queries';
import { SiteFooter } from '@/components/SiteFooter';
import { DealerLayoutShell } from '@/components/dealer/DealerLayoutShell';

export default async function DealerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getDealerSession();

  if (!session) {
    return (
      <div className="min-h-dvh flex flex-col bg-slate-50 text-slate-950">
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </div>
    );
  }

  let dealerName = 'Dealer setup';
  let hasProfile = false;
  try {
    const dealer = await getDealerByUserId(session.userId);
    if (dealer?.name) {
      dealerName = dealer.name;
      hasProfile = true;
    }
  } catch (error) {
    console.error('Dealer layout could not resolve dealer profile:', error);
  }

  return (
    <DealerLayoutShell
      dealerName={dealerName}
      hasProfile={hasProfile}
      footer={<SiteFooter />}
    >
      {children}
    </DealerLayoutShell>
  );
}
