'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  ExternalLink,
  MessageCircle,
  MoreVertical,
  Plus,
  ScanLine,
} from 'lucide-react';
import {
  filterDealerCars,
  type CarPlateFilter,
  type CarSortOption,
  type CarStatusFilter,
  type CarVisibilityFilter,
  type DealerCarListItem,
} from '@/lib/dealer-utils';
import {
  isDealerVerified,
  type DealerCompletenessResult,
  type DealerVerificationStatus,
} from '@/lib/dealer-profile';
import { formatRegistrationDisplay } from '@/lib/registration';
import {
  DealerShareSheet,
  type DealerShareProfileContext,
} from './DealerShareSheet';
import { InventoryToolbar } from './inventory/InventoryToolbar';
import { InventoryCarRow } from './inventory/InventoryCarRow';

const PAGE_SIZE = 20;

const EMPTY_STATE_STEPS = [
  {
    step: '01',
    icon: ScanLine,
    title: 'Enter registration plate',
    description:
      'Auto-fill make, model, fuel, year, and insurance details directly from the plate.',
  },
  {
    step: '02',
    icon: MessageCircle,
    title: 'Share on WhatsApp',
    description:
      'Every published car gets a clean link preview ready to send to buyers in one tap.',
  },
  {
    step: '03',
    icon: BarChart3,
    title: 'Track real interest',
    description:
      'Monitor anonymous car views and WhatsApp taps without leaving your dashboard.',
  },
] as const;

const EMPTY_TAB_MESSAGES: Record<CarStatusFilter, string> = {
  all: 'No cars in your inventory yet.',
  active: 'No active cars yet.',
  draft: 'No draft cars yet.',
  sold: 'No sold cars yet.',
};

export function DealerDashboard({
  initialCars,
  dealerSlug,
  dealerName,
  dealerArea,
  dealerSellerType,
  verificationStatus,
  verificationNote,
  profileCompleteness,
  shareProfile,
}: {
  initialCars: DealerCarListItem[];
  dealerSlug: string;
  dealerName: string;
  dealerArea: string;
  dealerSellerType: 'dealer' | 'individual';
  verificationStatus?: DealerVerificationStatus;
  verificationNote?: string | null;
  profileCompleteness?: DealerCompletenessResult;
  shareProfile?: DealerShareProfileContext;
}) {
  const [cars, setCars] = useState<DealerCarListItem[]>(initialCars);
  const [statusFilter, setStatusFilter] = useState<CarStatusFilter>('all');
  const [searchReg, setSearchReg] = useState('');
  const [sortOption, setSortOption] = useState<CarSortOption>('updated_desc');
  const [visibilityFilter, setVisibilityFilter] =
    useState<CarVisibilityFilter>('all');
  const [plateFilter, setPlateFilter] = useState<CarPlateFilter>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const mobileMoreRef = useRef<HTMLDivElement>(null);

  const [busyCarId, setBusyCarId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DealerCarListItem | null>(
    null
  );
  const [shareTarget, setShareTarget] = useState<DealerCarListItem | null>(
    null
  );
  const [hideRcTarget, setHideRcTarget] = useState<DealerCarListItem | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const sellerTypeLabel = 'Dealer';
  void dealerSellerType;
  const isVerified = isDealerVerified(verificationStatus);

  useEffect(() => {
    if (!mobileMoreOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (
        mobileMoreRef.current &&
        !mobileMoreRef.current.contains(e.target as Node)
      ) {
        setMobileMoreOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileMoreOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMoreOpen]);

  const statusCounts = useMemo(() => {
    const counts = { all: cars.length, active: 0, draft: 0, sold: 0 };
    for (const car of cars) {
      counts[car.status] += 1;
    }
    return counts;
  }, [cars]);

  const filteredCars = useMemo(
    () =>
      filterDealerCars(cars, {
        status: statusFilter,
        searchReg,
        visibility: visibilityFilter,
        plate: plateFilter,
        sort: sortOption,
      }),
    [cars, statusFilter, searchReg, visibilityFilter, plateFilter, sortOption]
  );

  const visibleCars = useMemo(
    () => filteredCars.slice(0, visibleLimit),
    [filteredCars, visibleLimit]
  );

  const hasSearchOrExtraFilters =
    Boolean(searchReg.trim()) ||
    visibilityFilter !== 'all' ||
    plateFilter !== 'all';

  function handleSelectStatus(next: CarStatusFilter) {
    setStatusFilter(next);
    setVisibleLimit(PAGE_SIZE);
  }

  function handleSearchChange(value: string) {
    setSearchReg(value);
    setVisibleLimit(PAGE_SIZE);
  }

  function resetAllFilters() {
    setStatusFilter('all');
    setSearchReg('');
    setVisibilityFilter('all');
    setPlateFilter('all');
    setVisibleLimit(PAGE_SIZE);
  }

  async function patchCar(
    carId: string,
    payload: {
      status?: DealerCarListItem['status'];
      visibility?: DealerCarListItem['visibility'];
      showRegNumber?: boolean;
    }
  ) {
    setError(null);
    setBusyCarId(carId);
    try {
      const res = await fetch(`/api/dealer/cars/${carId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'fetch',
        },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        car?: {
          id: string;
          status: DealerCarListItem['status'];
          visibility: DealerCarListItem['visibility'];
          publicSlug?: string;
          publicId?: string | null;
          plateVisibility?: 'shown' | 'hidden';
          showRegNumber?: boolean;
          updatedAt: string;
        };
        error?: string;
      };

      if (!res.ok || !data.car) {
        setError(data.error ?? 'Could not update car. Please try again.');
        return;
      }

      setCars((prev) =>
        prev.map((item) =>
          item.id === carId
            ? {
                ...item,
                status: data.car!.status,
                visibility: data.car!.visibility,
                publicSlug: data.car!.publicSlug ?? item.publicSlug,
                publicId:
                  data.car!.publicId !== undefined
                    ? data.car!.publicId
                    : item.publicId,
                plateVisibility:
                  data.car!.plateVisibility ?? item.plateVisibility,
                showRegNumber: data.car!.showRegNumber ?? item.showRegNumber,
                updatedAt: data.car!.updatedAt,
              }
            : item
        )
      );
      setHideRcTarget((curr) => (curr?.id === carId ? null : curr));
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusyCarId(null);
    }
  }

  async function confirmDeleteCar() {
    if (!deleteTarget) return;
    const carId = deleteTarget.id;
    setError(null);
    setBusyCarId(carId);

    try {
      const res = await fetch(`/api/dealer/cars/${carId}`, {
        method: 'DELETE',
        headers: {
          'X-Requested-With': 'fetch',
        },
      });

      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not delete car. Please try again.');
        return;
      }

      setCars((prev) => prev.filter((item) => item.id !== carId));
      setDeleteTarget(null);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusyCarId(null);
    }
  }

  const verificationBanner = !isVerified ? (
    <div
      role="status"
      data-testid="dealer-verification-required-banner"
      className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
        verificationStatus === 'rejected'
          ? 'border-red-300 bg-red-50'
          : 'border-amber-300 bg-amber-50'
      }`}
    >
      <div className="space-y-1">
        <p
          className={`text-sm font-bold ${
            verificationStatus === 'rejected'
              ? 'text-red-950'
              : 'text-amber-950'
          }`}
        >
          {verificationStatus === 'pending'
            ? 'Verification pending review — drafts only for now'
            : verificationStatus === 'needs_changes'
              ? 'Verification needs updates — drafts only for now'
              : verificationStatus === 'rejected'
                ? 'Verification rejected — drafts only until appeal'
                : 'Verify your dealership to publish cars live'}
        </p>
        <p
          className={`text-xs sm:text-sm ${
            verificationStatus === 'rejected'
              ? 'text-red-900'
              : 'text-amber-900'
          }`}
        >
          {verificationStatus === 'pending'
            ? 'You can save car drafts now. Publishing live unlocks once your dealership is verified.'
            : verificationStatus === 'needs_changes' && verificationNote
              ? `Review note: ${verificationNote} · Save drafts anytime while you update documents.`
              : verificationStatus === 'rejected'
                ? verificationNote
                  ? `Rejection reason: ${verificationNote} · Update documents and appeal in Profile.`
                  : 'Update your documents and submit an appeal in Profile to unlock live publishing.'
                : 'You can save car drafts now. Submit your GSTIN, trade certificate, or business document in Profile to publish live.'}
        </p>
      </div>
      <Link
        href="/dealer/profile?section=verification"
        data-testid="verify-to-post-banner-link"
        className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl bg-slate-950 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        {verificationStatus === 'pending'
          ? 'View verification'
          : verificationStatus === 'rejected'
            ? 'Appeal & resubmit'
            : 'Verify dealership'}
      </Link>
    </div>
  ) : null;

  const profileBanner =
    isVerified && profileCompleteness && !profileCompleteness.canPublishCars ? (
      <div
        role="status"
        data-testid="dealer-profile-incomplete-banner"
        className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="space-y-1">
          <p className="text-sm font-bold text-amber-950">
            Complete your profile to publish cars ({profileCompleteness.percent}%)
          </p>
          <p className="text-xs sm:text-sm text-amber-900">
            You can save drafts now, but buyers need these details before a car goes live:{' '}
            {profileCompleteness.missingItems.map((i) => i.label).join(', ')}.
          </p>
        </div>
        <Link
          href={`/dealer/profile?section=${profileCompleteness.nextMissing?.section ?? 'contact'}&focus=${profileCompleteness.nextMissing?.fieldId ?? ''}`}
          data-testid="complete-profile-banner-link"
          className="min-h-[44px] px-4 inline-flex items-center justify-center rounded-xl bg-slate-950 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
        >
          Add {profileCompleteness.nextMissing?.label ?? 'missing info'}
        </Link>
      </div>
    ) : null;

  if (cars.length === 0) {
    return (
      <section className="space-y-8">
        {verificationBanner}
        {profileBanner}

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-10 shadow-xs">
          <div className="max-w-2xl space-y-4">
            <p className="text-sm font-medium text-slate-600">
              {dealerName} · {dealerArea} · {sellerTypeLabel}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
              Publish your first car in under two minutes
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Start with a registration number to pre-fill vehicle details, add
              real photos, and get a clean WhatsApp-ready listing immediately.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/dealer/cars/new"
                data-testid="header-add-car-btn"
                className="h-12 w-full sm:w-auto px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] text-white text-sm sm:text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{isVerified ? 'Add car' : 'Add draft car'}</span>
              </Link>
              <Link
                href="/dealer/profile"
                className="h-12 px-5 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                <span>Edit lot profile</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200/80 grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {EMPTY_STATE_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-900">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {item.step}
                    </span>
                  </div>
                  <h2 className="text-sm font-semibold text-slate-950">
                    {item.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {verificationBanner}
      {profileBanner}

      {/* 1. Header */}
      <div className="space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 [text-wrap:balance]">
              Inventory
            </h1>
          </div>

          {/* Mobile "More" menu button for secondary page-level actions */}
          <div ref={mobileMoreRef} className="relative sm:hidden shrink-0">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={mobileMoreOpen}
              aria-label="More inventory actions"
              data-testid="header-mobile-more-btn"
              onClick={() => setMobileMoreOpen((prev) => !prev)}
              className="min-h-[44px] px-3 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
            >
              <span>More</span>
              <MoreVertical className="h-4 w-4 text-slate-500" aria-hidden="true" />
            </button>

            {mobileMoreOpen && (
              <div
                role="menu"
                aria-label="More inventory actions"
                className="absolute right-0 top-full mt-1.5 z-40 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
              >
                <Link
                  href={`/d/${dealerSlug}`}
                  role="menuitem"
                  onClick={() => setMobileMoreOpen(false)}
                  className="min-h-[44px] w-full px-3.5 flex items-center gap-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  <ExternalLink
                    className="h-4 w-4 text-slate-500 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Public lot</span>
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile full-width Add car CTA */}
        <div className="sm:hidden">
          <Link
            href="/dealer/cars/new"
            data-testid="header-add-car-mobile"
            className="h-12 w-full px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] text-white text-base font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isVerified ? 'Add car' : 'Add draft car'}</span>
          </Link>
        </div>

        {/* Desktop top-right button group */}
        <div className="hidden sm:flex items-center gap-2.5 shrink-0">
          <Link
            href={`/d/${dealerSlug}`}
            data-testid="header-public-lot-link"
            className="h-11 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <span>Public lot</span>
            <ExternalLink
              className="h-4 w-4 text-slate-500 shrink-0"
              aria-hidden="true"
            />
          </Link>

          <Link
            href="/dealer/cars/new"
            data-testid="header-add-car-desktop"
            className="h-11 px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] text-white text-sm font-semibold hover:bg-[#A8311B] active:scale-[0.99] transition whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{isVerified ? 'Add car' : 'Add draft car'}</span>
          </Link>
        </div>
      </div>

      {/* 2. Sticky Toolbar */}
      <InventoryToolbar
        searchQuery={searchReg}
        onSearchChange={handleSearchChange}
        statusFilter={statusFilter}
        onStatusChange={handleSelectStatus}
        counts={statusCounts}
        sortOption={sortOption}
        onSortChange={setSortOption}
        visibilityFilter={visibilityFilter}
        onVisibilityChange={(val) => {
          setVisibilityFilter(val);
          setVisibleLimit(PAGE_SIZE);
        }}
        plateFilter={plateFilter}
        onPlateChange={(val) => {
          setPlateFilter(val);
          setVisibleLimit(PAGE_SIZE);
        }}
        onResetExtraFilters={() => {
          setVisibilityFilter('all');
          setPlateFilter('all');
          setVisibleLimit(PAGE_SIZE);
        }}
      />

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {/* 4. List + Empty states */}
      {filteredCars.length === 0 ? (
        <div
          data-testid="inventory-empty-filtered"
          className="rounded-2xl border border-slate-200/90 bg-white px-6 py-12 text-center space-y-4"
        >
          {hasSearchOrExtraFilters ? (
            <>
              <p className="text-sm font-medium text-slate-700">
                {searchReg.trim()
                  ? `No cars match “${searchReg.trim()}”.`
                  : 'No cars match the selected filters.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {searchReg.trim() && (
                  <button
                    type="button"
                    data-testid="empty-clear-search-btn"
                    onClick={() => handleSearchChange('')}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                  >
                    Clear search
                  </button>
                )}
                {(visibilityFilter !== 'all' ||
                  plateFilter !== 'all' ||
                  statusFilter !== 'all') && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-slate-700">
                {EMPTY_TAB_MESSAGES[statusFilter]}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href="/dealer/cars/new"
                  className="min-h-[44px] px-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#C23B22] text-white text-sm font-semibold hover:bg-[#A8311B] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                >
                  <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isVerified ? 'Add car' : 'Add draft car'}</span>
                </Link>
                {statusFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => handleSelectStatus('all')}
                    className="min-h-[44px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
                  >
                    Show all cars
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs">
            {/* Sticky Desktop table header */}
            <div
              data-testid="inventory-table-header"
              className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_96px_108px_112px_104px_206px] gap-4 px-5 py-3 bg-slate-50/95 backdrop-blur-xs border-b border-slate-200/80 rounded-t-2xl text-xs font-semibold text-slate-600 lg:sticky lg:top-[196px] z-10"
            >
              <span>Car</span>
              <span className="text-right">Price</span>
              <span>Status</span>
              <span>Last 7 days</span>
              <span>Updated</span>
              <span className="text-right">Actions</span>
            </div>

            <ul
              data-testid="dealer-car-list"
              className="divide-y divide-slate-200/80"
            >
              {visibleCars.map((car) => (
                <InventoryCarRow
                  key={car.id}
                  car={car}
                  isBusy={busyCarId === car.id}
                  onShare={(target) => setShareTarget(target)}
                  onToggleVisibility={(target) =>
                    void patchCar(target.id, {
                      visibility:
                        target.visibility === 'link_only'
                          ? 'public'
                          : 'link_only',
                    })
                  }
                  onToggleRc={(target) => {
                    if (target.showRegNumber) {
                      setHideRcTarget(target);
                    } else {
                      void patchCar(target.id, { showRegNumber: true });
                    }
                  }}
                  onMarkSold={(target) =>
                    void patchCar(target.id, { status: 'sold' })
                  }
                  onRequestDelete={(target) => setDeleteTarget(target)}
                />
              ))}
            </ul>
          </div>

          {/* 5. Bottom of list pagination / load more */}
          <div
            data-testid="inventory-pagination-bar"
            className="flex flex-col sm:flex-row items-center justify-between gap-3 px-1"
          >
            <p className="text-xs sm:text-sm text-slate-600 tabular-nums">
              Showing {visibleCars.length} of {filteredCars.length}{' '}
              {filteredCars.length === 1 ? 'car' : 'cars'}
            </p>
            {visibleCars.length < filteredCars.length && (
              <button
                type="button"
                data-testid="inventory-load-more-btn"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                className="min-h-[44px] w-full sm:w-auto px-5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                Load more ({filteredCars.length - visibleCars.length} remaining)
              </button>
            )}
          </div>
        </div>
      )}

      {shareTarget && (
        <DealerShareSheet
          car={{
            id: shareTarget.id,
            regNumber: shareTarget.regNumber,
            publicSlug: shareTarget.publicSlug,
            showRegNumber: shareTarget.showRegNumber,
            make: shareTarget.make,
            model: shareTarget.model,
            variant: shareTarget.variant,
            year: shareTarget.year,
            priceInr: shareTarget.priceInr,
            kmDriven: shareTarget.kmDriven,
            fuel: shareTarget.fuel,
            transmission: shareTarget.transmission,
            ownerCount: shareTarget.ownerCount,
            color: shareTarget.color,
            keysCount: shareTarget.keysCount,
            accidentFree: shareTarget.accidentFree,
            pendingWork: shareTarget.pendingWork,
            pendingWorkIncludedInPrice: shareTarget.pendingWorkIncludedInPrice,
          }}
          dealerSlug={dealerSlug}
          shareProfile={shareProfile}
          onClose={() => setShareTarget(null)}
        />
      )}

      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          data-testid="delete-car-dialog"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div>
              <h2
                id="delete-dialog-title"
                className="text-lg font-bold text-slate-950"
              >
                Delete this car?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                This permanently removes{' '}
                <span className="font-semibold text-slate-950">
                  {deleteTarget.make} {deleteTarget.model} ({deleteTarget.year})
                </span>{' '}
                ·{' '}
                <span className="font-mono text-slate-900">
                  {formatRegistrationDisplay(deleteTarget.regNumber)}
                </span>
                .
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyCarId === deleteTarget.id}
                onClick={() => setDeleteTarget(null)}
                className="h-11 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyCarId === deleteTarget.id}
                onClick={confirmDeleteCar}
                className="h-11 rounded-xl bg-red-600 text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-60"
              >
                {busyCarId === deleteTarget.id ? 'Deleting…' : 'Delete car'}
              </button>
            </div>
          </div>
        </div>
      )}

      {hideRcTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="hide-rc-dialog-title"
          data-testid="hide-rc-warning-dialog"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div>
              <h2
                id="hide-rc-dialog-title"
                className="text-lg font-bold text-slate-950"
              >
                Hide the registration number?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Links you already shared will stop working. We&apos;ll give{' '}
                <span className="font-semibold text-slate-950">
                  {hideRcTarget.year} {hideRcTarget.make} {hideRcTarget.model}
                </span>{' '}
                a private link without its plate.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busyCarId === hideRcTarget.id}
                onClick={() => setHideRcTarget(null)}
                className="h-11 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyCarId === hideRcTarget.id}
                data-testid="confirm-hide-rc-btn"
                onClick={() =>
                  void patchCar(hideRcTarget.id, { showRegNumber: false })
                }
                className="h-11 rounded-xl bg-slate-950 text-sm font-semibold text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                {busyCarId === hideRcTarget.id ? 'Hiding…' : 'Hide RC'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
