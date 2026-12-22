'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Share2 } from 'lucide-react';
import type {
  DealerInsightsPayload,
  InsightsRangeDays,
} from '@/lib/dealer-analytics-queries';
import type { PeriodDelta } from '@/lib/analytics';
import {
  DealerShareSheet,
  type DealerShareProfileContext,
} from '../DealerShareSheet';
import {
  BodyTypeComparisonChart,
  HorizontalDemandChart,
  ViewsAndTapsLineChart,
} from './InsightsCharts';
import { TopCarsTable } from './TopCarsTable';

const RANGE_OPTIONS: readonly { value: InsightsRangeDays; label: string }[] = [
  { value: 7, label: 'Last 7 days' },
  { value: 30, label: 'Last 30 days' },
  { value: 90, label: 'Last 90 days' },
];

function formatDeltaTone(delta: PeriodDelta): string {
  if (delta.direction === 'up' || delta.direction === 'new') {
    return 'text-emerald-700';
  }
  if (delta.direction === 'down') {
    return 'text-red-700';
  }
  return 'text-slate-500';
}

export function DealerInsightsClient({
  initialData,
  dealerSlug,
  shareProfile,
}: {
  initialData: DealerInsightsPayload;
  dealerSlug: string;
  shareProfile?: DealerShareProfileContext;
}) {
  const [data, setData] = useState<DealerInsightsPayload>(initialData);
  const [range, setRange] = useState<InsightsRangeDays>(initialData.rangeDays);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  async function selectRange(nextRange: InsightsRangeDays) {
    if (nextRange === range && !error) return;
    setRange(nextRange);
    setLoading(true);
    setError(null);

    try {
      const url = new URL(window.location.href);
      url.searchParams.set('range', String(nextRange));
      window.history.replaceState(window.history.state, '', url.toString());

      const res = await fetch(`/api/dealer/insights?range=${nextRange}`, {
        cache: 'no-store',
      });
      if (!res.ok) {
        setError('Could not refresh insights right now. Please try again.');
        return;
      }
      const nextPayload = (await res.json()) as DealerInsightsPayload;
      setData(nextPayload);
    } catch {
      setError('Network error while loading insights.');
    } finally {
      setLoading(false);
    }
  }

  const summaryCards = [
    {
      id: 'views',
      label: 'Total views',
      display: data.summary.views.value.toLocaleString('en-IN'),
      delta: data.summary.views.change,
    },
    {
      id: 'unique',
      label: 'Unique visitors',
      display: data.summary.uniqueVisitors.value.toLocaleString('en-IN'),
      delta: data.summary.uniqueVisitors.change,
    },
    {
      id: 'wa',
      label: 'WhatsApp taps',
      display: data.summary.waTaps.value.toLocaleString('en-IN'),
      delta: data.summary.waTaps.change,
    },
    {
      id: 'call',
      label: 'Call taps',
      display: data.summary.callTaps.value.toLocaleString('en-IN'),
      delta: data.summary.callTaps.change,
    },
    {
      id: 'rate',
      label: 'Enquiry rate',
      display: `${data.summary.enquiryRate.value.toFixed(1)}%`,
      delta: data.summary.enquiryRate.change,
      sublabel: '(WhatsApp + Call taps) / visitors',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header + Date range selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950">
            Insights
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-600 tabular-nums">
            Anonymous buyer activity · {data.periodStart} to {data.periodEnd}
          </p>
        </div>

        <div
          role="group"
          aria-label="Select date range"
          className="inline-grid grid-cols-3 gap-1 rounded-xl bg-slate-200/80 p-1 w-full sm:w-auto"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                disabled={loading}
                onClick={() => selectRange(opt.value)}
                data-testid={`range-btn-${opt.value}`}
                className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      {/* Empty state for new dealers with no data yet */}
      {!data.hasAnyData ? (
        <section
          data-testid="insights-empty-state"
          className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center max-w-lg mx-auto"
        >
          <p className="text-base text-slate-800 leading-relaxed">
            Share a car link on WhatsApp to start seeing views and contact taps
            here.
          </p>
          <div className="mt-5 flex justify-center">
            {data.shareableCar ? (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                data-testid="insights-empty-share-btn"
                className="h-12 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition whitespace-nowrap"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                <span>Share a car</span>
              </button>
            ) : (
              <Link
                href="/dealer/cars/new"
                data-testid="insights-empty-add-btn"
                className="h-12 px-6 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add your first car</span>
              </Link>
            )}
          </div>
        </section>
      ) : (
        <div
          className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : 'opacity-100'}`}
        >
          {/* 1. Summary cards */}
          <section aria-labelledby="insights-summary-heading">
            <h2 id="insights-summary-heading" className="sr-only">
              Summary metrics
            </h2>
            <div
              data-testid="insights-summary-cards"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3"
            >
              {summaryCards.map((card) => (
                <div
                  key={card.id}
                  data-testid={`summary-card-${card.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col justify-between"
                >
                  <p className="text-xs font-medium text-slate-600">
                    {card.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-950 tabular-nums">
                    {card.display}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs tabular-nums">
                    <span className={`font-semibold ${formatDeltaTone(card.delta)}`}>
                      {card.delta.label}
                    </span>
                    <span className="text-slate-500">
                      vs prev {data.rangeDays}d
                    </span>
                  </div>
                  {card.sublabel && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      {card.sublabel}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 2. Views and WhatsApp taps over time */}
          <section
            aria-labelledby="insights-over-time-heading"
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
          >
            <div>
              <h2
                id="insights-over-time-heading"
                className="text-base font-bold text-slate-950"
              >
                Views and WhatsApp taps over time
              </h2>
              <p className="text-xs text-slate-600">
                Daily anonymous views and WhatsApp button taps across your cars.
              </p>
            </div>
            <ViewsAndTapsLineChart data={data.timeSeries} />
          </section>

          {/* 3. Top cars (sortable table) */}
          <section
            aria-labelledby="insights-top-cars-heading"
            className="space-y-3"
          >
            <div>
              <h2
                id="insights-top-cars-heading"
                className="text-base font-bold text-slate-950"
              >
                Top cars
              </h2>
              <p className="text-xs text-slate-600">
                Tap any column header to sort. Hints highlight patterns worth a
                quick look, not guaranteed causes.
              </p>
            </div>
            <TopCarsTable rows={data.topCars} />
          </section>

          {/* 4 & 7. Demand by car type + Where views come from */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section
              aria-labelledby="insights-body-type-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
            >
              <div>
                <h2
                  id="insights-body-type-heading"
                  className="text-base font-bold text-slate-950"
                >
                  Demand by car type
                </h2>
                <p className="text-xs text-slate-600">
                  Share of buyer views compared with your active stock.
                </p>
              </div>
              <BodyTypeComparisonChart rows={data.bodyTypeDemand} />
            </section>

            <section
              aria-labelledby="insights-sources-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
            >
              <div>
                <h2
                  id="insights-sources-heading"
                  className="text-base font-bold text-slate-950"
                >
                  Where views come from
                </h2>
                <p className="text-xs text-slate-600">
                  How buyers reached your car pages.
                </p>
              </div>
              <HorizontalDemandChart
                items={data.sourceBreakdown.map((src) => ({
                  id: src.source,
                  label: src.label,
                  value: src.views,
                  valueText: `${src.views.toLocaleString('en-IN')} views (${src.sharePct}%)`,
                  secondaryText: `${src.waTaps} WA · ${src.callTaps} call taps`,
                  tableExtra: `${src.sharePct}% (${src.waTaps} WA, ${src.callTaps} call)`,
                }))}
                emptyText="No traffic sources recorded yet."
                barColorClass="bg-emerald-700"
                tableHeaders={['Source', 'Views', 'Share & taps']}
              />
            </section>
          </div>

          {/* 5 & 6. Demand by brand + Demand by price range */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section
              aria-labelledby="insights-brand-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
            >
              <div>
                <h2
                  id="insights-brand-heading"
                  className="text-base font-bold text-slate-950"
                >
                  Demand by brand
                </h2>
                <p className="text-xs text-slate-600">
                  Top 10 brands by views, beside your active cars of that brand.
                </p>
              </div>
              <HorizontalDemandChart
                items={data.brandDemand.map((b) => ({
                  id: b.make,
                  label: b.make,
                  value: b.views,
                  valueText: `${b.views.toLocaleString('en-IN')} views`,
                  secondaryText: `${b.dealerActiveCount} in stock`,
                  tableExtra: String(b.dealerActiveCount),
                }))}
                emptyText="No brand views in this period yet."
                barColorClass="bg-blue-700"
                tableHeaders={['Brand', 'Views', 'Your active cars']}
              />
            </section>

            <section
              aria-labelledby="insights-price-band-heading"
              className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
            >
              <div>
                <h2
                  id="insights-price-band-heading"
                  className="text-base font-bold text-slate-950"
                >
                  Demand by price range
                </h2>
                <p className="text-xs text-slate-600">
                  Views per price band alongside how many active cars you stock.
                </p>
              </div>
              <HorizontalDemandChart
                items={data.priceBandDemand.map((band) => ({
                  id: band.band,
                  label: band.label,
                  value: band.views,
                  valueText: `${band.views.toLocaleString('en-IN')} views`,
                  secondaryText: `${band.dealerActiveCount} in stock`,
                  tableExtra: String(band.dealerActiveCount),
                }))}
                emptyText="No price band views yet."
                barColorClass="bg-slate-900"
                tableHeaders={['Price range', 'Views', 'Your active cars']}
              />
            </section>
          </div>

          {/* 8. Gaps in your stock */}
          <section
            aria-labelledby="insights-gaps-heading"
            data-testid="insights-stock-gaps"
            className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-3"
          >
            <div>
              <h2
                id="insights-gaps-heading"
                className="text-base font-bold text-slate-950"
              >
                Gaps in your stock
              </h2>
              <p className="text-xs text-slate-600">
                Based on aggregate anonymous buyer searches across Pune.
              </p>
            </div>

            {!data.stockGaps.ready ? (
              <p
                data-testid="stock-gaps-not-ready"
                className="text-sm text-slate-600"
              >
                More Pune buyer searches are needed before stock gaps appear
                here ({data.stockGaps.totalSearches} of{' '}
                {data.stockGaps.minRequired} searches in the last{' '}
                {data.rangeDays} days).
              </p>
            ) : data.stockGaps.gaps.length === 0 ? (
              <p className="text-sm text-slate-600">
                Your active stock already covers the most common buyer searches
                across Pune in this period.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                {data.stockGaps.gaps.map((gap) => (
                  <li
                    key={gap.key}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
                  >
                    <span className="font-medium text-slate-900">
                      {gap.summary}
                    </span>
                    <span className="text-xs font-semibold text-amber-800 whitespace-nowrap tabular-nums">
                      {gap.dealerCarCount === 0
                        ? 'No matching stock'
                        : 'Only 1 car in stock'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {shareOpen && data.shareableCar && (
        <DealerShareSheet
          car={data.shareableCar}
          dealerSlug={dealerSlug}
          shareProfile={shareProfile}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
