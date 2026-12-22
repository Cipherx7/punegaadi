'use client';

import { useState } from 'react';
import type {
  BodyTypeDemandRow,
  InsightsTimeSeriesPoint,
} from '@/lib/dealer-analytics-queries';

function formatNum(value: number): string {
  return value.toLocaleString('en-IN');
}

export function ViewsAndTapsLineChart({
  data,
}: {
  data: InsightsTimeSeriesPoint[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const width = 680;
  const height = 220;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;
  const innerWidth = width - padLeft - padRight;
  const innerHeight = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.views, d.waTaps))
  );
  // Nice rounded upper bound for Y axis
  const niceMax =
    maxVal <= 5
      ? Math.max(4, maxVal)
      : Math.ceil(maxVal / 5) * 5;

  const stepX =
    data.length > 1 ? innerWidth / (data.length - 1) : innerWidth / 2;

  const getX = (idx: number) =>
    data.length > 1 ? padLeft + idx * stepX : padLeft + innerWidth / 2;
  const getY = (val: number) =>
    padTop + innerHeight - (val / niceMax) * innerHeight;

  const viewsPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.views).toFixed(1)}`)
    .join(' ');

  const waTapsPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(d.waTaps).toFixed(1)}`)
    .join(' ');

  const yTicks = [0, Math.round(niceMax / 2), niceMax];
  const xTickStep =
    data.length <= 7 ? 1 : data.length <= 31 ? 5 : 15;

  const activePoint =
    activeIndex !== null && data[activeIndex] ? data[activeIndex] : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2 font-medium text-slate-900">
            <span
              className="inline-block h-0.5 w-5 bg-blue-700"
              aria-hidden="true"
            />
            Views (solid line)
          </span>
          <span className="inline-flex items-center gap-2 font-medium text-slate-900">
            <span
              className="inline-block h-0.5 w-5 border-t-2 border-dashed border-emerald-700"
              aria-hidden="true"
            />
            WhatsApp taps (dashed line)
          </span>
        </div>

        <p
          aria-live="polite"
          className="text-xs font-medium text-slate-600 tabular-nums min-h-[18px]"
        >
          {activePoint
            ? `${activePoint.label}: ${formatNum(activePoint.views)} views · ${formatNum(activePoint.waTaps)} WhatsApp taps`
            : 'Tap or hover a day to inspect exact counts'}
        </p>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Line chart showing daily car views and WhatsApp taps"
          className="w-full min-w-[320px] h-auto select-none"
        >
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="#64748B"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {data.length > 0 && (
            <>
              <path
                d={viewsPath}
                fill="none"
                stroke="#1D4ED8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={waTapsPath}
                fill="none"
                stroke="#047857"
                strokeWidth="2.25"
                strokeDasharray="6 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {data.map((d, i) => {
            const x = getX(i);
            const isTick = i === 0 || i === data.length - 1 || i % xTickStep === 0;
            const isSelected = activeIndex === i;

            return (
              <g key={d.day}>
                {isTick && (
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor={
                      i === 0
                        ? 'start'
                        : i === data.length - 1
                          ? 'end'
                          : 'middle'
                    }
                    fontSize="11"
                    fill="#64748B"
                  >
                    {d.label}
                  </text>
                )}

                {isSelected && (
                  <line
                    x1={x}
                    y1={padTop}
                    x2={x}
                    y2={padTop + innerHeight}
                    stroke="#94A3B8"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}

                {(data.length <= 31 || isSelected) && (
                  <>
                    <circle
                      cx={x}
                      cy={getY(d.views)}
                      r={isSelected ? 4.5 : 2.5}
                      fill="#1D4ED8"
                    />
                    <circle
                      cx={x}
                      cy={getY(d.waTaps)}
                      r={isSelected ? 4.5 : 2.5}
                      fill="#047857"
                    />
                  </>
                )}

                <rect
                  x={Math.max(padLeft, x - Math.max(8, stepX / 2))}
                  y={padTop}
                  width={Math.max(16, stepX)}
                  height={innerHeight}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={() => setActiveIndex((curr) => (curr === i ? null : i))}
                />
              </g>
            );
          })}
        </svg>
      </div>

      <details className="rounded-xl border border-slate-200 bg-slate-50/70">
        <summary className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
          View daily numbers table
        </summary>
        <div className="overflow-x-auto border-t border-slate-200 bg-white rounded-b-xl">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold">Date</th>
                <th className="px-3 py-2 font-semibold text-right">Views</th>
                <th className="px-3 py-2 font-semibold text-right">
                  WhatsApp taps
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {data.map((d) => (
                <tr key={d.day}>
                  <td className="px-3 py-1.5">{d.label}</td>
                  <td className="px-3 py-1.5 text-right font-medium">
                    {formatNum(d.views)}
                  </td>
                  <td className="px-3 py-1.5 text-right font-medium">
                    {formatNum(d.waTaps)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function BodyTypeComparisonChart({
  rows,
}: {
  rows: BodyTypeDemandRow[];
}) {
  if (rows.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        No body type activity in this period yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
        <span className="inline-flex items-center gap-2 font-medium text-slate-900">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-700"
            aria-hidden="true"
          />
          % of views
        </span>
        <span className="inline-flex items-center gap-2 font-medium text-slate-900">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-slate-400"
            aria-hidden="true"
          />
          % of your active stock
        </span>
      </div>

      <ul className="space-y-3.5">
        {rows.map((row) => (
          <li key={row.bodyType} className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs sm:text-sm">
              <span className="font-semibold text-slate-900">{row.label}</span>
              <span className="text-xs text-slate-600 tabular-nums">
                {row.viewsSharePct}% views ({formatNum(row.views)}) ·{' '}
                {row.stockSharePct}% stock ({row.stockCount}{' '}
                {row.stockCount === 1 ? 'car' : 'cars'})
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-12 text-[11px] text-slate-500 shrink-0">
                  Views
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-700"
                    style={{ width: `${Math.max(row.viewsSharePct, row.views > 0 ? 3 : 0)}%` }}
                  />
                </div>
                <span className="w-10 text-right text-[11px] font-semibold text-slate-800 tabular-nums shrink-0">
                  {row.viewsSharePct}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-12 text-[11px] text-slate-500 shrink-0">
                  Stock
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-400"
                    style={{ width: `${Math.max(row.stockSharePct, row.stockCount > 0 ? 3 : 0)}%` }}
                  />
                </div>
                <span className="w-10 text-right text-[11px] font-medium text-slate-700 tabular-nums shrink-0">
                  {row.stockSharePct}%
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <details className="rounded-xl border border-slate-200 bg-slate-50/70">
        <summary className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
          View table
        </summary>
        <div className="overflow-x-auto border-t border-slate-200 bg-white rounded-b-xl">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold">Car type</th>
                <th className="px-3 py-2 font-semibold text-right">Views</th>
                <th className="px-3 py-2 font-semibold text-right">
                  % of views
                </th>
                <th className="px-3 py-2 font-semibold text-right">
                  Active cars
                </th>
                <th className="px-3 py-2 font-semibold text-right">
                  % of stock
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {rows.map((r) => (
                <tr key={r.bodyType}>
                  <td className="px-3 py-1.5 font-medium">{r.label}</td>
                  <td className="px-3 py-1.5 text-right">{formatNum(r.views)}</td>
                  <td className="px-3 py-1.5 text-right">{r.viewsSharePct}%</td>
                  <td className="px-3 py-1.5 text-right">{r.stockCount}</td>
                  <td className="px-3 py-1.5 text-right">{r.stockSharePct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export interface HorizontalBarItem {
  id: string;
  label: string;
  value: number;
  valueText: string;
  secondaryText: string;
  tableExtra?: string;
}

export function HorizontalDemandChart({
  items,
  emptyText,
  barColorClass = 'bg-slate-900',
  tableHeaders,
}: {
  items: HorizontalBarItem[];
  emptyText: string;
  barColorClass?: string;
  tableHeaders: [string, string, string];
}) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-600">{emptyText}</p>;
  }

  const maxVal = Math.max(1, ...items.map((item) => item.value));

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {items.map((item) => {
          const widthPct =
            item.value > 0 ? Math.max(4, Math.round((item.value / maxVal) * 100)) : 0;

          return (
            <li key={item.id} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs sm:text-sm">
                <span className="font-semibold text-slate-900 truncate">
                  {item.label}
                </span>
                <span className="text-xs text-slate-700 tabular-nums whitespace-nowrap shrink-0">
                  <strong className="font-semibold text-slate-950">
                    {item.valueText}
                  </strong>{' '}
                  <span className="text-slate-500">· {item.secondaryText}</span>
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${barColorClass}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>

      <details className="rounded-xl border border-slate-200 bg-slate-50/70">
        <summary className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
          View table
        </summary>
        <div className="overflow-x-auto border-t border-slate-200 bg-white rounded-b-xl">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2 font-semibold">{tableHeaders[0]}</th>
                <th className="px-3 py-2 font-semibold text-right">
                  {tableHeaders[1]}
                </th>
                <th className="px-3 py-2 font-semibold text-right">
                  {tableHeaders[2]}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-1.5 font-medium">{item.label}</td>
                  <td className="px-3 py-1.5 text-right">{item.valueText}</td>
                  <td className="px-3 py-1.5 text-right">
                    {item.tableExtra ?? item.secondaryText}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
