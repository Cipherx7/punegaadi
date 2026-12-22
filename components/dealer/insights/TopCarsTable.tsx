'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Car } from 'lucide-react';
import { formatPriceInr } from '@/lib/currency';
import { formatRegistrationDisplay } from '@/lib/registration';
import type { InsightsTopCarRow } from '@/lib/dealer-analytics-queries';

type SortKey =
  | 'views'
  | 'uniqueVisitors'
  | 'waTaps'
  | 'callTaps'
  | 'enquiryRate'
  | 'shares'
  | 'priceInr'
  | 'daysListed';

const COLUMNS: readonly { key: SortKey; label: string }[] = [
  { key: 'priceInr', label: 'Price' },
  { key: 'views', label: 'Views' },
  { key: 'uniqueVisitors', label: 'Unique visitors' },
  { key: 'waTaps', label: 'WhatsApp taps' },
  { key: 'callTaps', label: 'Call taps' },
  { key: 'enquiryRate', label: 'Enquiry rate' },
  { key: 'shares', label: 'Shares' },
  { key: 'daysListed', label: 'Days listed' },
];

export function TopCarsTable({ rows }: { rows: InsightsTopCarRow[] }) {
  const [sortKey, setSortKey] = useState<SortKey>('views');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const sortedRows = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      if (diff !== 0) {
        return sortDir === 'desc' ? -diff : diff;
      }
      return b.views - a.views;
    });
    return copy;
  }, [rows, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  if (rows.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        No cars listed yet. Add a car to track how buyers interact with it.
      </p>
    );
  }

  return (
    <div
      data-testid="insights-top-cars-table"
      className="overflow-x-auto rounded-xl border border-slate-200 bg-white"
    >
      <table className="w-full min-w-[780px] text-left text-xs sm:text-sm tabular-nums">
        <thead className="bg-slate-50 border-b border-slate-200 text-slate-700">
          <tr>
            <th scope="col" className="px-3.5 py-3 font-semibold min-w-[230px]">
              Car
            </th>
            {COLUMNS.map((col) => {
              const active = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={
                    active
                      ? sortDir === 'desc'
                        ? 'descending'
                        : 'ascending'
                      : 'none'
                  }
                  className="px-3 py-3 text-right font-semibold whitespace-nowrap"
                >
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={`inline-flex items-center justify-end gap-1 min-h-[32px] hover:text-slate-950 ${
                      active ? 'text-slate-950' : 'text-slate-600'
                    }`}
                  >
                    <span>{col.label}</span>
                    {active &&
                      (sortDir === 'desc' ? (
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ))}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-slate-900">
          {sortedRows.map((car) => (
            <tr key={car.carId} className="hover:bg-slate-50/70">
              <td className="px-3.5 py-3 align-top">
                <div className="flex items-start gap-2.5">
                  <div className="h-11 w-14 rounded-md bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                    {car.thumbnailUrl ? (
                      <img
                        src={car.thumbnailUrl}
                        alt={`${car.year} ${car.make} ${car.model}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Car
                        className="h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <Link
                      href={`/dealer/cars/${car.carId}/edit`}
                      className="font-semibold text-slate-950 hover:text-blue-700 block truncate"
                    >
                      {car.year} {car.make} {car.model}
                    </Link>
                    <p className="font-mono text-[11px] text-slate-500">
                      {formatRegistrationDisplay(car.regNumber)}
                      {car.status === 'sold' ? ' · Sold' : ''}
                    </p>
                    {car.hint && (
                      <p
                        data-testid={`car-hint-${car.regNumber}`}
                        className={`mt-1 inline-block rounded-md border px-2 py-0.5 text-[11px] font-medium leading-snug ${
                          car.hint === 'No views yet'
                            ? 'border-slate-200 bg-slate-100 text-slate-700'
                            : 'border-amber-200 bg-amber-50 text-amber-900'
                        }`}
                      >
                        Hint: {car.hint}
                      </p>
                    )}
                  </div>
                </div>
              </td>
              <td className="px-3 py-3 text-right font-semibold whitespace-nowrap align-top">
                {formatPriceInr(car.priceInr)}
              </td>
              <td className="px-3 py-3 text-right font-semibold align-top">
                {car.views.toLocaleString('en-IN')}
              </td>
              <td className="px-3 py-3 text-right align-top">
                {car.uniqueVisitors.toLocaleString('en-IN')}
              </td>
              <td className="px-3 py-3 text-right font-semibold text-emerald-800 align-top">
                {car.waTaps.toLocaleString('en-IN')}
              </td>
              <td className="px-3 py-3 text-right align-top">
                {car.callTaps.toLocaleString('en-IN')}
              </td>
              <td className="px-3 py-3 text-right font-medium align-top">
                {car.enquiryRate.toFixed(1)}%
              </td>
              <td className="px-3 py-3 text-right align-top">
                {car.shares.toLocaleString('en-IN')}
              </td>
              <td className="px-3 py-3 text-right text-slate-600 align-top">
                {car.daysListed}d
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
