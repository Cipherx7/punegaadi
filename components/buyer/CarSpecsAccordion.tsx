'use client';

import { useState } from 'react';
import { ChevronDown, ExternalLink, SlidersHorizontal } from 'lucide-react';
import type { CarSpecResult } from '@/lib/car-specs';

export function CarSpecsAccordion({ specs }: { specs: CarSpecResult }) {
  const [isOpen, setIsOpen] = useState(false);

  const totalSpecsCount = specs.sections.reduce(
    (sum, section) => sum + section.items.length,
    0
  );

  return (
    <section
      aria-labelledby="car-specs-heading"
      data-testid="car-specs-accordion"
      className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
    >
      <button
        type="button"
        id="car-specs-heading"
        data-testid="car-specs-dropdown-toggle"
        aria-expanded={isOpen}
        aria-controls="car-specs-panel"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[60px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-zinc-50/80 dark:hover:bg-zinc-800/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-700 dark:focus-visible:outline-sky-400"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center shrink-0">
            <SlidersHorizontal
              className="h-4 w-4 text-zinc-700 dark:text-zinc-300"
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">
              Car specifications
            </span>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {specs.matchedModelLabel
                ? `${specs.matchedModelLabel} · ${totalSpecsCount} specs`
                : `${totalSpecsCount} listed vehicle details`}
            </span>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 text-zinc-500 dark:text-zinc-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id="car-specs-panel"
          data-testid="car-specs-dropdown-body"
          className="border-t border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800"
        >
          {specs.referenceExShowroomPrice && (
            <div className="px-4 sm:px-5 py-3 bg-zinc-50/70 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">
                Reference new ex-showroom price (Delhi)
              </span>
              <span className="font-semibold text-zinc-950 dark:text-zinc-50 tabular-nums">
                {specs.referenceExShowroomPrice}
              </span>
            </div>
          )}

          {specs.sections.map((section) => (
            <div key={section.id} className="px-4 sm:px-5 py-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                {section.title}
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                {section.items.map((item) => (
                  <div
                    key={`${section.id}-${item.label}`}
                    className="flex items-baseline justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2 last:border-b-0 sm:last:border-b"
                  >
                    <dt className="text-xs text-zinc-500 dark:text-zinc-400 shrink-0">
                      {item.label}
                    </dt>
                    <dd className="text-xs sm:text-sm font-medium text-zinc-950 dark:text-zinc-50 text-right tabular-nums">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}

          {specs.matched && (
            <div className="px-4 sm:px-5 py-3 bg-zinc-50/60 dark:bg-zinc-950/60 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <a
                href={specs.attributionLink || 'https://variantwise.com/data'}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-800 dark:hover:text-zinc-200 underline underline-offset-2"
              >
                Additional variant specs: VariantWise (variantwise.com), CC BY 4.0
              </a>
              {specs.matchedVariantUrl && (
                <a
                  href={specs.matchedVariantUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-100"
                >
                  <span>Full variant sheet</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
