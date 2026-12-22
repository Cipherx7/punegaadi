'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import type {
  DealerCompletenessResult,
  DealerProfileSectionId,
  DealerVerificationStatus,
} from '@/lib/dealer-profile';

export function ProfileHeaderCard({
  name,
  slug,
  logoUrl,
  verificationStatus,
  completeness,
  uploadingLogo,
  onSelectLogoFile,
  onJumpToMissing,
}: {
  name: string;
  slug: string;
  logoUrl: string | null;
  verificationStatus: DealerVerificationStatus;
  completeness: DealerCompletenessResult;
  uploadingLogo: boolean;
  onSelectLogoFile: (file: File) => void;
  onJumpToMissing: (section: DealerProfileSectionId, fieldId: string) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const publicUrl = `https://punegaadi.in/d/${slug}`;
  const displayLink = `punegaadi.in/d/${slug}`;

  async function handleCopyLink() {
    try {
      const originUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/d/${slug}`
          : publicUrl;
      await navigator.clipboard.writeText(originUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section
      data-testid="profile-header-card"
      className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-6 shadow-xs space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              aria-label="Change dealership logo"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onSelectLogoFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              data-testid="header-logo-change-btn"
              disabled={uploadingLogo}
              onClick={() => fileInputRef.current?.click()}
              className="group relative h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950"
              title="Tap to change logo"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={name || 'Dealership logo'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-7 w-7 text-slate-400" aria-hidden="true" />
              )}
              <span className="absolute inset-x-0 bottom-0 bg-slate-950/75 text-white text-[10px] font-medium py-1 flex items-center justify-center gap-1">
                <Camera className="h-3 w-3" aria-hidden="true" />
                <span>{uploadingLogo ? 'Saving…' : 'Change'}</span>
              </span>
            </button>
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 truncate">
                {name || 'Your dealership'}
              </h1>
              {verificationStatus === 'verified' && (
                <span
                  data-testid="header-verification-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              )}
              {verificationStatus === 'pending' && (
                <span
                  data-testid="header-verification-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900"
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pending review</span>
                </span>
              )}
              {verificationStatus === 'needs_changes' && (
                <span
                  data-testid="header-verification-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800"
                >
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Needs changes</span>
                </span>
              )}
              {verificationStatus === 'rejected' && (
                <span
                  data-testid="header-verification-badge"
                  className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-900"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Rejected</span>
                </span>
              )}
            </div>

            <p className="text-sm font-mono text-slate-600 truncate">
              {displayLink}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="header-copy-link-btn"
            onClick={handleCopyLink}
            className="min-h-[44px] px-3.5 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <span>Copy link</span>
              </>
            )}
          </button>

          <Link
            href={`/d/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="header-view-public-link"
            className="min-h-[44px] px-4 inline-flex items-center gap-2 rounded-xl bg-[#0B1120] text-white text-sm font-semibold hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 whitespace-nowrap"
          >
            <span>View public page</span>
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Completeness bar — hidden once profile is 100% complete */}
      {completeness.percent < 100 && (
        <div
          data-testid="profile-completeness-bar"
          className="pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                data-testid="profile-completeness-label"
                className="font-semibold text-slate-900 tabular-nums"
              >
                {completeness.percent}% complete
              </span>
              {completeness.nextMissing ? (
                <button
                  type="button"
                  data-testid="next-missing-item-btn"
                  onClick={() =>
                    onJumpToMissing(
                      completeness.nextMissing!.section,
                      completeness.nextMissing!.fieldId
                    )
                  }
                  className="font-medium text-amber-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-950 rounded-sm text-left"
                >
                  Next required: Add {completeness.nextMissing.label}
                </button>
              ) : null}
            </div>

            <div
              role="progressbar"
              aria-valuenow={completeness.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Profile completeness"
              className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
            >
              <div
                className="h-full transition-all duration-300 bg-[#0B1120]"
                style={{ width: `${completeness.percent}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {verificationStatus !== 'verified' && (
        <div
          data-testid="header-verification-required-bar"
          className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm ${
            verificationStatus === 'rejected'
              ? 'border-red-200 bg-red-50/90'
              : 'border-amber-200 bg-amber-50/90'
          }`}
        >
          <p
            className={`font-medium ${
              verificationStatus === 'rejected'
                ? 'text-red-950'
                : 'text-amber-950'
            }`}
          >
            {verificationStatus === 'pending'
              ? 'Verification is under review. You can save car drafts now; live posting unlocks once approved.'
              : verificationStatus === 'needs_changes'
                ? 'Verification needs updates before you can publish cars live. You can still save drafts.'
                : verificationStatus === 'rejected'
                  ? 'Verification was rejected. You can save car drafts, update docs, and submit an appeal.'
                  : 'You can save car drafts now. Verify your dealership before publishing cars live.'}
          </p>
          <button
            type="button"
            data-testid="header-go-verification-btn"
            onClick={() => onJumpToMissing('verification', 'profile-gstin')}
            className={`min-h-[38px] px-3 rounded-lg border bg-white text-xs font-semibold whitespace-nowrap ${
              verificationStatus === 'rejected'
                ? 'border-red-300 text-red-950 hover:bg-red-100'
                : 'border-amber-300 text-amber-950 hover:bg-amber-100'
            }`}
          >
            {verificationStatus === 'rejected'
              ? 'Appeal verification'
              : 'Open verification'}
          </button>
        </div>
      )}
    </section>
  );
}
