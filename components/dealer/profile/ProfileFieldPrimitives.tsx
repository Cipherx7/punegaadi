'use client';

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { DealerProfileSectionId } from '@/lib/dealer-profile';

export function VisibilityTag({
  visibility,
}: {
  visibility: 'public' | 'private';
}) {
  if (visibility === 'public') return null;
  return (
    <span className="text-[11px] font-medium text-slate-500">
      Private
    </span>
  );
}

export function ProfileFieldHeader({
  htmlFor,
  label,
  required,
  visibility,
}: {
  htmlFor?: string;
  label: string;
  required?: boolean;
  visibility: 'public' | 'private';
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1.5">
      {htmlFor ? (
        <label
          htmlFor={htmlFor}
          className="text-sm font-medium text-slate-900"
        >
          {label}
          {required ? (
            <span className="text-red-600 ml-0.5" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : (
        <span className="text-sm font-medium text-slate-900">
          {label}
          {required ? (
            <span className="text-red-600 ml-0.5" aria-hidden="true">
              *
            </span>
          ) : null}
        </span>
      )}
      <VisibilityTag visibility={visibility} />
    </div>
  );
}

export function ProfileSwitch({
  id,
  checked,
  onChange,
  label,
  helperText,
  visibility,
}: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  helperText?: string;
  visibility: 'public' | 'private';
}) {
  return (
    <div className="rounded-xl border border-slate-200/90 bg-slate-50/90 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <label
              htmlFor={id}
              className="text-sm font-medium text-slate-950 cursor-pointer"
            >
              {label}
            </label>
            <VisibilityTag visibility={visibility} />
          </div>
          {helperText && (
            <p className="text-xs text-slate-600 leading-relaxed">
              {helperText}
            </p>
          )}
        </div>

        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-11 w-14 shrink-0 items-center rounded-xl border p-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 ${
            checked
              ? 'border-slate-950 bg-slate-950'
              : 'border-slate-300 bg-white'
          }`}
        >
          <span className="sr-only">{label}</span>
          <span
            aria-hidden="true"
            className={`h-8 w-6 rounded-lg transition-transform ${
              checked
                ? 'translate-x-5 bg-white'
                : 'translate-x-0 bg-slate-400'
            }`}
          />
        </button>
      </div>
    </div>
  );
}

export function ProfileSectionCard({
  sectionId,
  title,
  summary,
  isDesktopActive = true,
  isMobileOpen,
  onToggleMobile,
  isDirty,
  saving,
  savedNotice,
  error,
  saveDisabled,
  onSave,
  saveLabel = 'Save changes',
  hideSaveBar = false,
  prevLabel,
  onPrev,
  nextLabel,
  onNext,
  children,
}: {
  sectionId: DealerProfileSectionId;
  title: string;
  summary: string;
  isDesktopActive?: boolean;
  isMobileOpen: boolean;
  onToggleMobile: () => void;
  isDirty: boolean;
  saving: boolean;
  savedNotice: string | null;
  error: string | null;
  saveDisabled: boolean;
  onSave: () => void;
  saveLabel?: string;
  hideSaveBar?: boolean;
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel?: string;
  onNext?: () => void;
  children: ReactNode;
}) {
  return (
    <section
      id={`section-${sectionId}`}
      data-testid={`profile-section-${sectionId}`}
      aria-labelledby={`heading-${sectionId}`}
      className={`${
        isDesktopActive ? 'block' : 'lg:hidden'
      } scroll-mt-24 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden`}
    >
      {/* Mobile accordion trigger (< lg) */}
      <button
        type="button"
        onClick={onToggleMobile}
        aria-expanded={isMobileOpen}
        aria-controls={`body-${sectionId}`}
        data-testid={`mobile-toggle-${sectionId}`}
        className="lg:hidden w-full min-h-[56px] px-4 py-3.5 bg-slate-50/80 border-b border-slate-200/70 flex items-center justify-between gap-3 text-left hover:bg-slate-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-base font-bold text-slate-950">{title}</span>
            {isDirty && (
              <span className="inline-block h-2 w-2 rounded-full bg-amber-500" />
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-600 truncate">{summary}</p>
        </div>
        {isMobileOpen ? (
          <ChevronUp className="h-5 w-5 text-slate-500 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-5 w-5 text-slate-500 shrink-0" aria-hidden="true" />
        )}
      </button>

      {/* Desktop section header (>= lg) */}
      <div className="hidden lg:flex items-center justify-between gap-4 px-6 py-4 bg-slate-50/90 border-b border-slate-200/80">
        <div>
          <h2
            id={`heading-${sectionId}`}
            className="text-lg font-bold tracking-tight text-slate-950"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">{summary}</p>
        </div>
        {isDirty && (
          <span className="text-xs font-semibold text-amber-800 whitespace-nowrap">
            Unsaved changes
          </span>
        )}
      </div>

      {/* Shared body (collapsed on mobile unless open, visible on active desktop tab) */}
      <div
        id={`body-${sectionId}`}
        className={`${isMobileOpen ? 'block' : 'hidden lg:block'} px-4 py-5 sm:px-6 space-y-6`}
      >
        {children}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}

        {!hideSaveBar && (
          <div className="-mx-4 sm:-mx-6 -mb-5 px-4 sm:px-6 py-4 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-h-[20px]" aria-live="polite">
              {onPrev && prevLabel && (
                <button
                  type="button"
                  onClick={onPrev}
                  className="hidden lg:inline-flex min-h-[44px] px-3 items-center gap-1 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>{prevLabel}</span>
                </button>
              )}
              {savedNotice ? (
                <span
                  data-testid={`saved-notice-${sectionId}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{savedNotice}</span>
                </span>
              ) : isDirty ? (
                <span className="text-xs text-amber-800 font-medium">
                  Changes not saved yet
                </span>
              ) : (
                <span className="text-xs text-slate-500">Up to date</span>
              )}
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              {onNext && nextLabel && (
                <button
                  type="button"
                  onClick={onNext}
                  className="hidden lg:inline-flex min-h-[44px] px-3.5 items-center gap-1 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <span>Next: {nextLabel}</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                data-testid={`save-section-${sectionId}`}
                disabled={saveDisabled || saving}
                onClick={onSave}
                className="min-h-[44px] px-5 rounded-xl bg-[#0B1120] text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              >
                {saving ? 'Saving…' : saveLabel}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
