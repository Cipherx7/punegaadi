import Link from 'next/link';
import { CheckCircle2, ChevronRight, Lock, MapPin } from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import {
  buildBuyerShareText,
  buildBuyerWhatsappMessage,
  formatIndianKm,
  formatOwnerCount,
} from '@/lib/share';
import { getStaticSiteOrigin } from '@/lib/site-url';
import {
  getSimilarPublicCars,
  type PublicCarDetail,
} from '@/lib/public-car-queries';
import { CarPhotoGallery } from '@/components/buyer/CarPhotoGallery';
import { BuyerShareButton } from '@/components/buyer/BuyerShareButton';
import { CarSilhouetteCard } from '@/components/buyer/CarSilhouetteCard';
import { CarAnalyticsTracker } from '@/components/buyer/CarAnalyticsTracker';
import { TrackedCarContactBar } from '@/components/buyer/TrackedCarContactBar';
import { FavoriteButton } from '@/components/buyer/FavoriteButton';
import { CarSpecsAccordion } from '@/components/buyer/CarSpecsAccordion';
import { CarDetailBackButton } from '@/components/buyer/CarDetailBackButton';
import { getCatalogueIndex } from '@/lib/catalogue';
import { buildCarSpecSections } from '@/lib/car-specs';

export async function PublicCarDetailView({ car }: { car: PublicCarDetail }) {
  const origin = getStaticSiteOrigin();
  const carUrl = `${origin}/${car.publicSlug}`;
  const carTitle = `${car.year} ${car.make} ${car.model}`;
  const isSold = car.status === 'sold';

  const similarCars = isSold
    ? await getSimilarPublicCars({
        excludeCarId: car.id,
        bodyType: car.bodyType,
        priceInr: car.priceInr,
        limit: 4,
      })
    : [];

  const whatsappMessage = buildBuyerWhatsappMessage({
    year: car.year,
    make: car.make,
    model: car.model,
    regNumber: car.showRegNumber ? car.regNumber : null,
    carUrl,
  });
  const whatsappUrl = `${car.dealer.whatsappHrefBase}?text=${encodeURIComponent(
    whatsappMessage
  )}`;

  const callHref =
    car.dealer.showPhonePublicly && car.dealer.phone
      ? `tel:${car.dealer.phone}`
      : null;
  const sellerTypeLabel = 'Dealer';
  const hasCustomCarLocation =
    car.locationSameAsDealer === false && Boolean(car.locationArea?.trim());
  const effectiveArea = hasCustomCarLocation
    ? car.locationArea!.trim()
    : car.dealer.area;

  const carSpecs = buildCarSpecSections(getCatalogueIndex(), {
    make: car.make,
    model: car.model,
    variant: car.variant,
    year: car.year,
    fuel: car.fuel,
    transmission: car.transmission,
    bodyType: car.bodyType,
    kmDriven: car.kmDriven,
    ownerCount: car.ownerCount,
    color: car.color,
    keysCount: car.keysCount,
    serviceHistory: car.serviceHistory,
    accidentFree: car.accidentFree,
    insuranceValidTill: car.insuranceValidTill,
    fitnessValidTill: car.fitnessValidTill,
    pucValidTill: car.pucValidTill,
    taxValidTill: car.taxValidTill,
    insuranceCompany: car.insuranceCompany,
    registeredAt: car.registeredAt,
    registeredPlace: car.registeredPlace,
    rtoCode: car.rtoCode,
    manufacturingMonthYr: car.manufacturingMonthYr,
    rcStatus: car.rcStatus,
    rcNorms: car.rcNorms,
    vehicleClassDesc: car.vehicleClassDesc,
    seatCapacity: car.seatCapacity,
    hypothecation: car.hypothecation,
    financier: car.financier,
    rtoNocIssued: car.rtoNocIssued,
  });

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10 pb-20 sm:pb-24 space-y-5">
      <CarAnalyticsTracker carId={car.id} isActive={car.status === 'active'} />
      <div className="flex items-center gap-3 min-w-0">
        <CarDetailBackButton fallbackHref="/cars" />
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 min-w-0 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400"
        >
          <Link
            href="/cars"
            className="hover:text-zinc-950 dark:hover:text-zinc-100 font-medium shrink-0"
          >
            Cars
          </Link>
          <ChevronRight
            className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500 shrink-0"
            aria-hidden="true"
          />
          <span className="font-mono text-zinc-800 dark:text-zinc-200 truncate">
            {car.regNumberDisplay}
          </span>
        </nav>
      </div>

      {isSold && (
        <div
          role="status"
          data-testid="sold-banner"
          className="rounded-2xl border border-amber-300 dark:border-amber-700/80 bg-amber-50 dark:bg-amber-950/40 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
        >
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-amber-950 dark:text-amber-200">
              SOLD
            </p>
            <p className="text-sm text-amber-900 dark:text-amber-300">
              This car is no longer available. See similar active cars in Pune
              below.
            </p>
          </div>
          <Link
            href="/cars"
            className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl border border-amber-400 dark:border-amber-600 bg-white dark:bg-zinc-900 text-sm font-semibold text-amber-950 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-950/70 whitespace-nowrap shrink-0"
          >
            Browse available cars
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div
            data-testid="car-detail-title-bar"
            className="flex flex-wrap items-start sm:items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 leading-tight">
                {carTitle}
              </h1>
              {car.variant && (
                <p className="mt-0.5 text-base text-zinc-600 dark:text-zinc-400">
                  {car.variant}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <FavoriteButton
                variant="labeled"
                car={{
                  regNumber: car.publicSlug,
                  publicSlug: car.publicSlug,
                  make: car.make,
                  model: car.model,
                  variant: car.variant,
                  bodyType: car.bodyType,
                  year: car.year,
                  fuel: car.fuel,
                  kmDriven: car.kmDriven,
                  ownerCount: car.ownerCount,
                  priceInr: car.priceInr,
                  color: car.color,
                  dealerName: car.dealer.name,
                  area: effectiveArea,
                  coverUrl: car.photos[0]?.url ?? null,
                }}
              />
              <BuyerShareButton
                title={`${carTitle} · ${formatPriceInr(car.priceInr)}`}
                text={buildBuyerShareText({
                  year: car.year,
                  make: car.make,
                  model: car.model,
                  variant: car.variant,
                  priceInr: car.priceInr,
                  kmDriven: car.kmDriven,
                  fuel: car.fuel,
                  transmission: car.transmission,
                  ownerCount: car.ownerCount,
                  color: car.color,
                  keysCount: car.keysCount,
                  accidentFree: car.accidentFree,
                  pendingWork: car.pendingWork,
                  pendingWorkIncludedInPrice: car.pendingWorkIncludedInPrice,
                })}
                url={carUrl}
              />
            </div>
          </div>

          <CarPhotoGallery photos={car.photos} title={carTitle} />
          <CarSpecsAccordion specs={carSpecs} />
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400">
              <span
                data-testid="seller-type-badge"
                className="inline-flex items-center rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 text-zinc-900 dark:text-zinc-100"
              >
                {sellerTypeLabel}
              </span>
              <span
                data-testid="car-reg-display"
                className="font-mono text-zinc-700 dark:text-zinc-300"
              >
                {car.regNumberDisplay}
              </span>
              {!car.showRegNumber && (
                <span
                  data-testid="rc-masked-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:text-zinc-300"
                  title="Dealer kept the full RC plate private"
                >
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>RC masked</span>
                </span>
              )}
            </div>

            <p className="text-2xl sm:text-3xl font-bold text-zinc-950 dark:text-zinc-50 tabular-nums">
              {formatPriceInr(car.priceInr)}
            </p>
          </section>

          <section
            aria-labelledby="key-facts-heading"
            data-testid="car-key-facts"
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5"
          >
            <h2
              id="key-facts-heading"
              className="text-sm font-semibold text-zinc-950 dark:text-zinc-50"
            >
              Key facts
            </h2>

            <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm">
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  {car.manufacturingMonthYr ? 'Year / Mfg' : 'Model year'}
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {car.manufacturingMonthYr
                    ? `${car.year} (${car.manufacturingMonthYr})`
                    : car.year}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  KM driven
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {formatIndianKm(car.kmDriven)} km
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Fuel
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {car.fuel}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Transmission
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {car.transmission}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Owner
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {formatOwnerCount(car.ownerCount)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Registered RTO
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {car.registeredPlace || car.rtoCode || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Colour
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {car.color || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Service history
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {car.serviceHistory === 'full'
                    ? 'Full'
                    : car.serviceHistory === 'partial'
                      ? 'Partial'
                      : 'None'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Accident free
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50">
                  {car.accidentFree === true
                    ? 'Yes'
                    : car.accidentFree === false
                      ? 'No'
                      : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  Keys
                </dt>
                <dd className="mt-0.5 font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                  {car.keysCount === 1
                    ? '1 key'
                    : car.keysCount
                      ? `${car.keysCount} keys`
                      : '—'}
                </dd>
              </div>
            </dl>
          </section>

          {(car.pendingWork?.trim() || car.reasonForSelling?.trim()) && (
            <section
              aria-labelledby="dealer-notes-heading"
              data-testid="car-dealer-notes"
              className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 space-y-3"
            >
              <h2
                id="dealer-notes-heading"
                className="text-sm font-semibold text-zinc-950 dark:text-zinc-50"
              >
                Dealer notes
              </h2>
              {car.pendingWork?.trim() && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Pending work
                    {car.pendingWorkIncludedInPrice !== null && (
                      <span>
                        {' '}
                        ·{' '}
                        {car.pendingWorkIncludedInPrice
                          ? 'Included in price'
                          : 'Not included in price'}
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                    {car.pendingWork.trim()}
                  </p>
                </div>
              )}
              {car.reasonForSelling?.trim() && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Reason for selling
                  </p>
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-relaxed">
                    {car.reasonForSelling.trim()}
                  </p>
                </div>
              )}
            </section>
          )}

          <section
            aria-labelledby="dealer-card-heading"
            className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3 min-w-0">
              {car.dealer.logoUrl && (
                <img
                  src={car.dealer.logoUrl}
                  alt={car.dealer.name}
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-xl border border-zinc-200 dark:border-zinc-700 object-cover shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2
                    id="dealer-card-heading"
                    className="text-base font-bold text-zinc-950 dark:text-zinc-50 truncate"
                  >
                    {car.dealer.name}
                  </h2>
                  {car.dealer.isVerified && (
                    <span
                      data-testid="car-dealer-verified-badge"
                      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 shrink-0"
                    >
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
                <p className="mt-0.5 inline-flex items-center gap-1 text-sm text-zinc-600 dark:text-zinc-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {hasCustomCarLocation
                      ? `Car at ${effectiveArea}, Pune`
                      : `${car.dealer.area}, Pune`}
                  </span>
                </p>
                {hasCustomCarLocation && (
                  <div
                    data-testid="car-custom-location-detail"
                    className="mt-1 space-y-0.5 text-xs text-zinc-500 dark:text-zinc-400"
                  >
                    {car.locationAddress?.trim() && (
                      <p className="leading-snug">{car.locationAddress.trim()}</p>
                    )}
                    <p className="flex flex-wrap items-center gap-2">
                      <span>Showroom: {car.dealer.area}, Pune</span>
                      {car.locationMapUrl?.trim() && (
                        <a
                          href={car.locationMapUrl.trim()}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-blue-700 dark:text-sky-400 hover:underline"
                        >
                          View car on map
                        </a>
                      )}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <Link
              href={`/d/${car.dealer.slug}`}
              className="min-h-[44px] px-3.5 inline-flex items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-sm font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-700 whitespace-nowrap shrink-0"
            >
              View lot
            </Link>
          </section>
        </div>
      </div>

      {isSold && similarCars.length > 0 && (
        <section
          aria-labelledby="similar-cars-heading"
          className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="similar-cars-heading"
              className="text-lg sm:text-xl font-bold text-zinc-950 dark:text-zinc-50"
            >
              Similar cars in Pune
            </h2>
            <Link
              href="/cars"
              className="text-sm font-semibold text-blue-700 dark:text-sky-400 hover:text-blue-900 dark:hover:text-sky-300 whitespace-nowrap"
            >
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {similarCars.map((item) => (
              <CarSilhouetteCard key={item.id} car={item} headingLevel="h3" />
            ))}
          </div>
        </section>
      )}

      <TrackedCarContactBar
        carId={car.id}
        isActive={car.status === 'active'}
        carTitle={carTitle}
        priceDisplay={formatPriceInr(car.priceInr)}
        area={effectiveArea}
        callHref={callHref}
        whatsappUrl={whatsappUrl}
      />
    </div>
  );
}
