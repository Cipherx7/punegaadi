'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { formatOwnerOptionLabel } from '@/lib/add-car-flow';
import type { CarFormDraftState } from '../car-form/types';

interface StepRcConfirmProps {
  form: CarFormDraftState;
  saving: boolean;
  onConfirm: () => void;
  onEditManually: () => void;
}

export function StepRcConfirm({
  form,
  saving,
  onConfirm,
  onEditManually,
}: StepRcConfirmProps) {
  const [expanded, setExpanded] = useState(false);

  const ownerDisplay =
    (form.ownerName ?? '').trim() || (form.ownerNameMasked ?? '').trim();
  const rcDetails = [
    { label: 'RTO', value: form.rtoCode },
    { label: 'Registered place', value: form.registeredPlace },
    {
      label: 'Insurance',
      value: [form.insuranceCompany, form.insuranceValidTill]
        .filter(Boolean)
        .join(' · '),
    },
    { label: 'Fitness valid till', value: form.fitnessValidTill },
    { label: 'PUC valid till', value: form.pucValidTill },
    { label: 'Road tax valid till', value: form.taxValidTill },
    { label: 'Manufacturing month / year', value: form.manufacturingMonthYr },
    { label: 'Registration date', value: form.registeredAt },
    {
      label: 'Seats',
      value: form.seatCapacity ? `${form.seatCapacity} seats` : '',
    },
    {
      label: 'Financier',
      value:
        form.financier ||
        (form.hypothecation === true
          ? 'Hypothecated'
          : form.hypothecation === false
            ? 'No hypothecation'
            : ''),
    },
  ].filter((item) => Boolean(item.value && item.value.trim()));

  const tags = [
    form.fuel,
    form.transmission || null,
    form.ownerCount >= 1 ? formatOwnerOptionLabel(form.ownerCount) : null,
    form.color || null,
  ].filter((item): item is string => Boolean(item && item.trim()));

  return (
    <div className="flex-1 flex flex-col justify-between gap-6">
      <div className="space-y-5">
        <div className="space-y-1.5">
          <h1 className="text-[28px] sm:text-[30px] leading-tight font-bold tracking-tight text-slate-950">
            Is this your car?
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Check the details fetched from its RC before continuing.
          </p>
        </div>

        <div
          data-testid="rc-confirm-card"
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {form.year || '—'}
            </p>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-bold text-slate-950 leading-snug">
              {form.make} {form.model}
            </h2>
            {form.variant && (
              <p className="mt-0.5 text-sm sm:text-base text-slate-600">
                {form.variant}
              </p>
            )}
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {ownerDisplay && (
            <div
              data-testid="rc-registered-owner-line"
              className="pt-3 border-t border-slate-100 flex items-start gap-2 text-sm text-slate-700"
            >
              <Lock
                className="h-4 w-4 text-slate-500 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium text-slate-900">
                  Registered owner: {ownerDisplay}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Shown only to you for RC verification. Never shown to buyers.
                </p>
              </div>
            </div>
          )}
        </div>

        <div>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            data-testid="toggle-rc-details-btn"
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 hover:text-slate-950 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-md"
          >
            <span>See the details saved from the RC</span>
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          {expanded && (
            <dl
              data-testid="rc-saved-details-list"
              className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm"
            >
              {rcDetails.length > 0 ? (
                rcDetails.map((row) => (
                  <div key={row.label}>
                    <dt className="text-xs text-slate-500">{row.label}</dt>
                    <dd className="mt-0.5 font-medium text-slate-900">
                      {row.value}
                    </dd>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 col-span-full">
                  No additional RC compliance dates were returned for this
                  vehicle.
                </p>
              )}
            </dl>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-xs p-3 sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <div className="max-w-[560px] mx-auto space-y-2.5">
          <button
            type="button"
            disabled={saving}
            onClick={onConfirm}
            data-testid="rc-confirm-yes-btn"
            className="min-h-[48px] w-full rounded-xl bg-slate-950 px-5 text-base font-semibold text-white hover:bg-slate-800 active:scale-[0.99] transition motion-reduce:transition-none motion-reduce:active:scale-100 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Yes, that&apos;s my car
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onEditManually}
            data-testid="rc-confirm-edit-btn"
            className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-5 text-sm sm:text-base font-semibold text-slate-900 hover:bg-slate-50 transition-colors motion-reduce:transition-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
          >
            Something&apos;s wrong, let me edit
          </button>
        </div>
      </div>
    </div>
  );
}
