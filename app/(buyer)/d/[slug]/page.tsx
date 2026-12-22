import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from 'lucide-react';
import { resolveDealerSlugRedirect } from '@/lib/dealer-queries';
import { getPublicDealerLot } from '@/lib/public-car-queries';
import { getStaticSiteOrigin } from '@/lib/site-url';
import {
  DEALER_DAY_META,
  DEALER_PRICE_BAND_OPTIONS,
  formatTime12h,
  formatViewingSlotLabel,
} from '@/lib/dealer-profile';
import {
  buildDealerCatalogueWhatsappUrl,
  buildDealerLotOgTitle,
} from '@/lib/dealer-lot';
import { DealerLotInventory } from '@/components/buyer/DealerLotInventory';

export const revalidate = 60;
export const dynamicParams = true;

const PRICE_LABEL_MAP = new Map(
  DEALER_PRICE_BAND_OPTIONS.map((p) => [p.value, p.label])
);

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug).trim().toLowerCase();
  let lot = await getPublicDealerLot(decodedSlug);
  if (!lot) {
    const redirected = await resolveDealerSlugRedirect(decodedSlug);
    if (redirected) {
      lot = await getPublicDealerLot(redirected);
    }
  }

  if (!lot) {
    return { title: 'Dealer not found · PuneGaadi' };
  }

  const origin = getStaticSiteOrigin();
  const canonicalUrl = `${origin}/d/${lot.dealer.slug}`;
  const ogImageUrl = `${origin}/api/og/dealer/${lot.dealer.slug}`;
  const ogTitle = buildDealerLotOgTitle(
    lot.dealer.name,
    lot.cars.length,
    lot.dealer.area
  );
  const description =
    lot.dealer.about ||
    `Browse ${lot.cars.length} used ${lot.cars.length === 1 ? 'car' : 'cars'} from ${lot.dealer.name} in ${lot.dealer.area}, Pune. Call or WhatsApp directly.`;

  return {
    title: `${ogTitle} · PuneGaadi`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: ogTitle,
      description,
      url: canonicalUrl,
      type: 'website',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          type: 'image/jpeg',
          alt: ogTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: ogTitle,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function PublicDealerLotPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug).trim().toLowerCase();
  const lot = await getPublicDealerLot(decodedSlug);

  if (!lot) {
    const redirectedSlug = await resolveDealerSlugRedirect(decodedSlug);
    if (redirectedSlug) {
      permanentRedirect(`/d/${redirectedSlug}`);
    }
    notFound();
  }

  const { dealer, cars } = lot;
  const origin = getStaticSiteOrigin();
  const lotUrl = `${origin}/d/${dealer.slug}`;

  const whatsappContactHref = `${dealer.whatsappHrefBase}?text=${encodeURIComponent(
    `Hi ${dealer.contactName || dealer.name}, I saw your cars on PuneGaadi (${lotUrl}) and would like to enquire.`
  )}`;

  const shareCatalogueHref = buildDealerCatalogueWhatsappUrl({
    dealerName: dealer.name,
    area: dealer.area,
    carCount: cars.length,
    lotUrl,
  });

  const viewingSlotLabel = formatViewingSlotLabel(dealer.viewingSlot);
  const fullLocationLine = [
    dealer.address,
    dealer.landmark ? `Near ${dealer.landmark}` : null,
    `${dealer.area}, Pune${dealer.pincode ? ` ${dealer.pincode}` : ''}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
      <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        {dealer.coverUrl && (
          <div className="h-36 sm:h-52 w-full bg-zinc-900 overflow-hidden">
            <img
              src={dealer.coverUrl}
              alt={`${dealer.name} showroom`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              {dealer.logoUrl && (
                <img
                  src={dealer.logoUrl}
                  alt={dealer.name}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white object-cover shrink-0"
                />
              )}
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                  <span
                    data-testid="dealer-seller-badge"
                    className="inline-flex items-center rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 text-zinc-900 dark:text-zinc-100"
                  >
                    Dealer
                  </span>
                  {dealer.isVerified && (
                    <span
                      data-testid="public-dealer-verified-badge"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 text-emerald-800 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  )}
                  {dealer.establishedYear && (
                    <span className="text-zinc-600 dark:text-zinc-400 tabular-nums">
                      Est. {dealer.establishedYear}
                    </span>
                  )}
                  <span
                    data-testid="dealer-car-count"
                    className="tabular-nums text-zinc-700 dark:text-zinc-300"
                  >
                    {cars.length} {cars.length === 1 ? 'car' : 'cars'}
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {dealer.name}
                </h1>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-600 dark:text-zinc-400">
                  <p className="inline-flex items-start gap-1.5">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-zinc-400 dark:text-zinc-500 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{fullLocationLine}</span>
                  </p>
                  {dealer.mapUrl && (
                    <a
                      href={dealer.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-sky-400 hover:underline whitespace-nowrap"
                    >
                      <span>Directions</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {dealer.about && (
                  <p className="pt-1 text-sm text-zinc-700 dark:text-zinc-300 max-w-2xl leading-relaxed">
                    {dealer.about}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {dealer.showPhonePublicly && dealer.phone && (
                <a
                  href={`tel:${dealer.phone}`}
                  data-testid="dealer-call-cta"
                  className="h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-semibold text-zinc-950 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 active:scale-[0.99] transition whitespace-nowrap"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Call</span>
                </a>
              )}

              <a
                href={whatsappContactHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="dealer-whatsapp-cta"
                className="h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 active:scale-[0.99] transition whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>

              <a
                href={shareCatalogueHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="dealer-share-catalogue-cta"
                className="h-12 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-sm font-semibold text-zinc-950 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700 active:scale-[0.99] transition whitespace-nowrap"
              >
                <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Share catalogue</span>
              </a>
            </div>
          </div>

          {/* Showroom hours, specialities, services & languages */}
          <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hours &amp; viewing</span>
                </h2>
                {dealer.appointmentOnly && (
                  <span className="rounded-md border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-[11px] font-medium text-amber-900 dark:text-amber-300">
                    By appointment only
                  </span>
                )}
              </div>

              {viewingSlotLabel && (
                <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  Preferred viewing: {viewingSlotLabel}
                </p>
              )}

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-xs">
                {DEALER_DAY_META.map(({ key, shortLabel }) => {
                  const row = dealer.hours[key];
                  return (
                    <div key={key} className="flex items-center gap-1.5">
                      <dt className="font-semibold text-zinc-700 dark:text-zinc-300 w-8">
                        {shortLabel}
                      </dt>
                      <dd className="text-zinc-600 dark:text-zinc-400 tabular-nums">
                        {row.open
                          ? `${formatTime12h(row.from)}–${formatTime12h(row.to)}`
                          : 'Closed'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            <div className="space-y-2.5 text-xs">
              {dealer.services.length > 0 && (
                <div>
                  <h2 className="font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400 mb-1.5">
                    Services
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {dealer.services.map((service) => (
                      <span
                        key={service}
                        className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 text-zinc-800 dark:text-zinc-200"
                      >
                        {service}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(dealer.specialities.brands.length > 0 ||
                dealer.specialities.priceBands.length > 0 ||
                dealer.languages.length > 0) && (
                <div className="space-y-1 text-zinc-600 dark:text-zinc-400">
                  {dealer.specialities.brands.length > 0 && (
                    <p>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Specialises in:
                      </span>{' '}
                      {dealer.specialities.brands.join(', ')}
                    </p>
                  )}
                  {dealer.specialities.priceBands.length > 0 && (
                    <p>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Price range:
                      </span>{' '}
                      {dealer.specialities.priceBands
                        .map((b) => PRICE_LABEL_MAP.get(b) ?? b)
                        .join(', ')}
                    </p>
                  )}
                  {dealer.languages.length > 0 && (
                    <p>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        Languages:
                      </span>{' '}
                      {dealer.languages.join(', ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {cars.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-6 py-12 text-center space-y-3">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            No active public cars listed by {dealer.name} right now.
          </p>
          <Link
            href="/cars"
            className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl bg-zinc-950 dark:bg-zinc-100 text-sm font-semibold text-white dark:text-zinc-950 hover:bg-zinc-800 dark:hover:bg-zinc-200"
          >
            Browse all Pune cars
          </Link>
        </div>
      ) : (
        <DealerLotInventory dealerSlug={dealer.slug} cars={cars} />
      )}
    </div>
  );
}
