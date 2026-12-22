import { getDictionary } from '@/lib/i18n';
import { SiteFooter } from '@/components/SiteFooter';
import { BuyerAccountProvider } from '@/components/buyer/BuyerAccountProvider';
import { BuyerHeader } from '@/components/buyer/BuyerHeader';
import { DealerViewingStrip } from '@/components/buyer/DealerViewingStrip';

export default function BuyerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dict = getDictionary('en');

  return (
    <BuyerAccountProvider>
      <div className="min-h-dvh flex flex-col bg-[#FAFAF9] text-zinc-950 dark:bg-[#09090B] dark:text-zinc-50 transition-colors duration-200">
        <DealerViewingStrip />
        <BuyerHeader brandName={dict.brandName} city={dict.city} />

        <main className="flex-1 w-full">{children}</main>

        <SiteFooter />
      </div>
    </BuyerAccountProvider>
  );
}
