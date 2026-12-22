'use client';

import type { CarStatusFilter, DealerInventoryPortfolio } from '@/lib/dealer-utils';
import { formatPortfolioInr } from '@/lib/currency';

interface InventorySummaryStripProps {
  counts: {
    all: number;
    active: number;
    draft: number;
    sold: number;
  };
  publicActive: number;
  views7d: number;
  waTaps7d: number;
  portfolio: DealerInventoryPortfolio;
  statusFilter: CarStatusFilter;
  onSelectStatus: (status: CarStatusFilter) => void;
}

export function InventorySummaryStrip({
  counts,
  publicActive,
  views7d,
  waTaps7d,
  portfolio,
  statusFilter,
  onSelectStatus,
}: InventorySummaryStripProps) {
  const statusCards: {
    value: CarStatusFilter;
    label: string;
    count: number;
    subtext: string;
  }[] = [
    {
      value: 'all',
      label: 'Total cars',
      count: counts.all,
      subtext: `${counts.active} active`,
    },
    {
      value: 'active',
      label: 'Active',
      count: counts.active,
      subtext: `${publicActive} public`,
    },
    {
      value: 'draft',
      label: 'Drafts',
      count: counts.draft,
      subtext: 'In progress',
    },
    {
      value: 'sold',
      label: 'Sold',
      count: counts.sold,
      subtext:
        portfolio.soldValueInr > 0
          ? formatPortfolioInr(portfolio.soldValueInr)
          : 'Completed',
    },
  ];

  return (
    <div
      data-testid="dealer-kpi-strip"
      className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-2.5 overflow-x-auto pb-1 snap-x lg:grid lg:grid-cols-[repeat(6,minmax(0,1fr))_minmax(156px,1.25fr)] lg:overflow-visible lg:pb-0"
    >
      {statusCards.map((card) => {
        const active = statusFilter === card.value;
        return (
          <button
            key={card.value}
            type="button"
            aria-pressed={active}
            data-testid={`summary-card-${card.value}`}
            onClick={() => onSelectStatus(card.value)}
            className={`snap-start min-w-[132px] lg:min-w-0 min-h-[44px] text-left rounded-2xl border p-3.5 transition-colors flex flex-col justify-between gap-1 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
              active
                ? 'border-slate-950 bg-slate-950 text-white shadow-xs'
                : 'border-slate-200/90 bg-white text-slate-950 hover:border-slate-300'
            }`}
          >
            <span
              className={`text-xs font-medium flex items-center justify-between gap-1.5 ${
                active ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              <span>{card.label}</span>
              {active && (
                <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                  On
                </span>
              )}
            </span>
            <span className="text-xl font-bold tracking-tight tabular-nums">
              {card.count}
            </span>
            <span
              className={`text-xs tabular-nums truncate ${
                active ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {card.subtext}
            </span>
          </button>
        );
      })}

      <div className="snap-start min-w-[136px] lg:min-w-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 flex flex-col justify-between gap-1 shrink-0">
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          Views (7d)
        </span>
        <span className="text-xl font-bold tracking-tight text-slate-950 tabular-nums">
          {views7d.toLocaleString('en-IN')}
        </span>
        <span className="text-xs text-slate-500 truncate">Last 7 days</span>
      </div>

      <div className="snap-start min-w-[144px] lg:min-w-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 flex flex-col justify-between gap-1 shrink-0">
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          WA taps (7d)
        </span>
        <span
          className={`text-xl font-bold tracking-tight tabular-nums ${
            waTaps7d > 0 ? 'text-emerald-700' : 'text-slate-950'
          }`}
        >
          {waTaps7d.toLocaleString('en-IN')}
        </span>
        <span className="text-xs text-slate-500 truncate">Buyer enquiries</span>
      </div>

      <div
        data-testid="dealer-portfolio-cost"
        className="snap-start min-w-[168px] lg:min-w-0 rounded-2xl border border-slate-200/90 bg-white p-3.5 flex flex-col justify-between gap-1 shrink-0"
      >
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          Stock portfolio
        </span>
        <span className="text-lg xl:text-xl font-bold tracking-tight text-slate-950 tabular-nums whitespace-nowrap">
          {formatPortfolioInr(portfolio.totalInStockValueInr)}
        </span>
        <span className="text-xs text-slate-500 tabular-nums truncate">
          {portfolio.draftValueInr > 0
            ? `Active ${formatPortfolioInr(portfolio.activeValueInr)}`
            : `${portfolio.inStockCount} in stock`}
        </span>
      </div>
    </div>
  );
}
