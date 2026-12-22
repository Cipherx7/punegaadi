'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  History,
  LogOut,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { AdminDealerQueueItem } from '@/lib/admin-queries';
import {
  ADMIN_REASON_PRESETS,
  type AdminDealerQueueFilter,
  type AdminVerificationDecision,
} from '@/lib/admin-verification';
import type {
  DealerVerificationAction,
  DealerVerificationStatus,
} from '@/lib/dealer-profile';

const FILTER_TABS: readonly {
  key: AdminDealerQueueFilter;
  label: string;
}[] = [
  { key: 'all', label: 'All dealers' },
  { key: 'pending', label: 'Pending review' },
  { key: 'needs_changes', label: 'Needs changes' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'verified', label: 'Verified' },
  { key: 'not_submitted', label: 'Not submitted' },
];

const STATUS_META: Record<
  DealerVerificationStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Pending review',
    className: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  needs_changes: {
    label: 'Needs changes',
    className: 'border-orange-200 bg-orange-50 text-orange-900',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-red-300 bg-red-50 text-red-950',
  },
  verified: {
    label: 'Verified',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
  not_submitted: {
    label: 'Not submitted',
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  },
};

const ACTION_META: Record<
  DealerVerificationAction,
  { label: string; className: string }
> = {
  submitted: {
    label: 'Submitted',
    className: 'border-amber-200 bg-amber-50 text-amber-900',
  },
  resubmitted: {
    label: 'Appealed / Resubmitted',
    className: 'border-blue-200 bg-blue-50 text-blue-900',
  },
  approved: {
    label: 'Approved',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  },
  needs_changes: {
    label: 'Needs changes',
    className: 'border-orange-200 bg-orange-50 text-orange-900',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-red-300 bg-red-50 text-red-950',
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }: { status: DealerVerificationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.className}`}
    >
      {status === 'verified' && (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'pending' && (
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'needs_changes' && (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'rejected' && (
        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      {status === 'not_submitted' && (
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{meta.label}</span>
    </span>
  );
}

export function AdminVerificationConsole({
  admin,
  initialCounts,
  initialDealers,
}: {
  admin: { channel: 'phone' | 'email'; identifier: string };
  initialCounts: Record<AdminDealerQueueFilter, number>;
  initialDealers: AdminDealerQueueItem[];
}) {
  const router = useRouter();
  const noteRef = useRef<HTMLTextAreaElement>(null);

  const [dealers, setDealers] = useState<AdminDealerQueueItem[]>(initialDealers);
  const [counts, setCounts] =
    useState<Record<AdminDealerQueueFilter, number>>(initialCounts);
  const [filter, setFilter] = useState<AdminDealerQueueFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedDealerId, setSelectedDealerId] = useState<string | null>(
    initialDealers[0]?.id ?? null
  );
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const [decisionNote, setDecisionNote] = useState('');
  const [submittingDecision, setSubmittingDecision] =
    useState<AdminVerificationDecision | null>(null);
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'success';
    message: string;
  } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const filteredDealers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dealers.filter((dealer) => {
      if (filter !== 'all' && dealer.verificationStatus !== filter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        dealer.name,
        dealer.slug,
        dealer.area,
        dealer.contactName,
        dealer.phone,
        dealer.gstin ?? '',
        dealer.tradeCertNo ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [dealers, filter, search]);

  const selectedDealer = useMemo(() => {
    if (filteredDealers.length === 0) return null;
    const match = filteredDealers.find((d) => d.id === selectedDealerId);
    return match ?? filteredDealers[0];
  }, [filteredDealers, selectedDealerId]);

  const activeDoc = useMemo(() => {
    if (!selectedDealer || selectedDealer.docs.length === 0) return null;
    const match = selectedDealer.docs.find((d) => d.id === selectedDocId);
    return match ?? selectedDealer.docs[0];
  }, [selectedDealer, selectedDocId]);

  function handleSelectDealer(dealerId: string) {
    setSelectedDealerId(dealerId);
    setSelectedDocId(null);
    setDecisionNote('');
    setFeedback(null);
  }

  async function handleRefreshQueue() {
    setRefreshing(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/dealers', { cache: 'no-store' });
      const data = (await res.json()) as {
        ok?: boolean;
        counts?: Record<AdminDealerQueueFilter, number>;
        dealers?: AdminDealerQueueItem[];
        error?: string;
      };
      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }
      if (!res.ok || !data.ok || !data.dealers || !data.counts) {
        setFeedback({
          kind: 'error',
          message: data.error ?? 'Could not refresh queue right now.',
        });
        return;
      }
      setDealers(data.dealers);
      setCounts(data.counts);
    } catch {
      setFeedback({
        kind: 'error',
        message: 'Network error while refreshing verification queue.',
      });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleDecision(decision: AdminVerificationDecision) {
    if (!selectedDealer) return;
    setFeedback(null);

    const trimmedNote = decisionNote.trim();
    if (
      (decision === 'needs_changes' || decision === 'reject') &&
      trimmedNote.length < 5
    ) {
      setFeedback({
        kind: 'error',
        message:
          decision === 'reject'
            ? 'Enter a clear rejection reason (at least 5 characters) before rejecting.'
            : 'Enter a clear review note (at least 5 characters) explaining what needs changes.',
      });
      noteRef.current?.focus();
      return;
    }

    setSubmittingDecision(decision);
    try {
      const res = await fetch(
        `/api/admin/dealers/${selectedDealer.id}/verification`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'fetch',
          },
          body: JSON.stringify({
            decision,
            note: trimmedNote,
          }),
        }
      );

      const data = (await res.json()) as {
        ok?: boolean;
        dealer?: AdminDealerQueueItem;
        error?: string;
      };

      if (res.status === 401) {
        router.replace('/admin/login');
        return;
      }

      if (!res.ok || !data.ok || !data.dealer) {
        setFeedback({
          kind: 'error',
          message: data.error ?? 'Could not update verification status.',
        });
        return;
      }

      const updatedDealer = data.dealer;
      setDealers((prev) =>
        prev.map((d) => (d.id === updatedDealer.id ? updatedDealer : d))
      );

      // Re-fetch counts cleanly from /api/admin/dealers so tabs stay exact
      const queueRes = await fetch('/api/admin/dealers', { cache: 'no-store' });
      if (queueRes.ok) {
        const queueData = (await queueRes.json()) as {
          ok?: boolean;
          counts?: Record<AdminDealerQueueFilter, number>;
          dealers?: AdminDealerQueueItem[];
        };
        if (queueData.ok && queueData.counts && queueData.dealers) {
          setCounts(queueData.counts);
          setDealers(queueData.dealers);
        }
      }

      setDecisionNote('');
      setFeedback({
        kind: 'success',
        message:
          decision === 'approve'
            ? `${updatedDealer.name} is now verified.`
            : decision === 'needs_changes'
              ? `Requested document changes for ${updatedDealer.name}.`
              : `${updatedDealer.name} was marked as rejected.`,
      });
    } catch {
      setFeedback({
        kind: 'error',
        message: 'Network error while saving verification decision.',
      });
    } finally {
      setSubmittingDecision(null);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch('/api/admin/auth/logout', {
        method: 'POST',
        headers: { 'X-Requested-With': 'fetch' },
      });
    } finally {
      router.replace('/admin/login');
      router.refresh();
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-30 bg-[#0B1120] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
                PuneGaadi Verification Console
              </p>
              <p className="text-xs text-slate-300 truncate">
                Signed in as{' '}
                <span className="font-mono text-white">{admin.identifier}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRefreshQueue}
              disabled={refreshing}
              data-testid="admin-refresh-btn"
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 text-xs sm:text-sm font-medium text-white hover:bg-white/10 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              data-testid="admin-logout-btn"
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 text-xs sm:text-sm font-medium text-white hover:bg-white/10 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{signingOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter dealerships by verification status"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`admin-filter-${tab.key}`}
                  onClick={() => setFilter(tab.key)}
                  className={`min-h-[40px] px-3.5 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition ${
                    active
                      ? 'border-[#0B1120] bg-[#0B1120] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                      active
                        ? 'bg-white/15 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="admin-search-input"
              placeholder="Search dealer, area, GSTIN…"
              aria-label="Search dealerships"
              className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-5 items-start">
          {/* Queue list */}
          <section
            aria-label="Dealer verification queue"
            data-testid="admin-queue-list"
            className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Verification queue ({filteredDealers.length})
              </p>
            </div>

            {filteredDealers.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                No dealerships match this filter.
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 max-h-[420px] lg:max-h-[calc(100dvh-230px)] overflow-y-auto">
                {filteredDealers.map((dealer) => {
                  const isSelected = selectedDealer?.id === dealer.id;
                  return (
                    <li key={dealer.id}>
                      <button
                        type="button"
                        data-testid={`admin-dealer-row-${dealer.id}`}
                        onClick={() => handleSelectDealer(dealer.id)}
                        className={`w-full text-left px-4 py-3.5 space-y-2 transition-colors border-l-4 ${
                          isSelected
                            ? 'bg-slate-50 border-l-[#0B1120]'
                            : 'bg-white border-l-transparent hover:bg-slate-50/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-950 truncate">
                              {dealer.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {dealer.area} · {dealer.phone}
                            </p>
                          </div>
                          <StatusBadge status={dealer.verificationStatus} />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                          <span className="tabular-nums">
                            {dealer.carCounts.active} active · {dealer.carCounts.draft} drafts
                          </span>
                          {dealer.docs.length > 0 ? (
                            <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                              <FileText className="h-3 w-3 text-slate-500" aria-hidden="true" />
                              {dealer.docs.length}{' '}
                              {dealer.docs.length === 1 ? 'doc' : 'docs'}
                            </span>
                          ) : (
                            <span className="text-slate-400">No doc uploaded</span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Detail workspace */}
          {selectedDealer ? (
            <section
              data-testid="admin-dealer-detail"
              aria-label={`Details for ${selectedDealer.name}`}
              className="space-y-5 min-w-0"
            >
              {/* Summary & credentials */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-950">
                        {selectedDealer.name}
                      </h2>
                      <StatusBadge status={selectedDealer.verificationStatus} />
                    </div>
                    <p className="text-xs sm:text-sm font-mono text-slate-600">
                      /d/{selectedDealer.slug} · {selectedDealer.area}
                    </p>
                  </div>

                  <Link
                    href={`/d/${selectedDealer.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-slate-900 hover:bg-slate-50 shrink-0 self-start"
                  >
                    <span>Public page</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      GSTIN
                    </p>
                    <p className="font-mono font-semibold text-slate-950 break-all">
                      {selectedDealer.gstin || 'Not provided'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Trade certificate no.
                    </p>
                    <p className="font-mono font-semibold text-slate-950 break-all">
                      {selectedDealer.tradeCertNo || 'Not provided'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Inventory counts
                    </p>
                    <p className="font-semibold text-slate-950 tabular-nums">
                      {selectedDealer.carCounts.active} live · {selectedDealer.carCounts.draft} draft · {selectedDealer.carCounts.sold} sold
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700 pt-1 border-t border-slate-100">
                  <div className="flex items-start gap-2">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-slate-900">
                        {selectedDealer.contactName || 'Primary contact'}
                      </p>
                      <p className="font-mono">
                        Phone: {selectedDealer.phone} · WhatsApp: {selectedDealer.whatsappNumber}
                      </p>
                      {selectedDealer.email && (
                        <p className="truncate">Email: {selectedDealer.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-slate-900">
                        Showroom address
                      </p>
                      <p className="leading-relaxed">
                        {selectedDealer.address || selectedDealer.area}
                        {selectedDealer.pincode ? ` — ${selectedDealer.pincode}` : ''}
                      </p>
                    </div>
                  </div>
                </div>

                {selectedDealer.verificationNote && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-950">
                    <span className="font-semibold">Latest review note: </span>
                    <span>{selectedDealer.verificationNote}</span>
                  </div>
                )}
              </div>

              {/* Inline document preview */}
              <div
                data-testid="admin-doc-preview-panel"
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-950">
                      Uploaded verification documents
                    </h3>
                    <p className="text-xs text-slate-600">
                      Preview submitted business registration documents directly inside the console.
                    </p>
                  </div>

                  {activeDoc && (
                    <div className="flex items-center gap-2">
                      <a
                        href={activeDoc.previewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="admin-doc-open-tab"
                        className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open in tab</span>
                      </a>
                      <a
                        href={`${activeDoc.previewUrl}?download=1`}
                        data-testid="admin-doc-download"
                        className="min-h-[38px] px-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-900 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </a>
                    </div>
                  )}
                </div>

                {selectedDealer.docs.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {selectedDealer.docs.map((doc) => {
                      const isActive = activeDoc?.id === doc.id;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => setSelectedDocId(doc.id)}
                          className={`min-h-[38px] px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 ${
                            isActive
                              ? 'border-[#0B1120] bg-[#0B1120] text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="truncate max-w-[180px]">{doc.fileName}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeDoc ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 rounded-xl px-3.5 py-2 border border-slate-200">
                      <span className="font-mono font-semibold text-slate-900 truncate">
                        {activeDoc.fileName}
                      </span>
                      <span>
                        {activeDoc.mimeType} · {formatFileSize(activeDoc.sizeBytes)}
                      </span>
                    </div>

                    {activeDoc.mimeType.startsWith('image/') ? (
                      <div className="rounded-xl border border-slate-200 bg-slate-950/5 p-3 flex items-center justify-center overflow-hidden">
                        <img
                          src={activeDoc.previewUrl}
                          alt={`Verification document: ${activeDoc.fileName}`}
                          data-testid="admin-doc-preview-image"
                          className="max-h-[420px] w-auto max-w-full rounded-lg object-contain bg-white"
                        />
                      </div>
                    ) : activeDoc.mimeType === 'application/pdf' ? (
                      <iframe
                        src={activeDoc.previewUrl}
                        title={`PDF preview: ${activeDoc.fileName}`}
                        data-testid="admin-doc-preview-pdf"
                        className="w-full h-[460px] rounded-xl border border-slate-200 bg-white"
                      />
                    ) : (
                      <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                        Inline preview unavailable for this file type. Use Open in tab or Download above.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-8 text-center space-y-1">
                    <Building2 className="h-6 w-6 text-slate-400 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-700">
                      No verification document uploaded yet
                    </p>
                    <p className="text-xs text-slate-500">
                      Check GSTIN or trade certificate credentials above, or request document upload.
                    </p>
                  </div>
                )}
              </div>

              {/* Decision panel */}
              <div
                data-testid="admin-decision-panel"
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-950">
                    Review decision
                  </h3>
                  <p className="text-xs text-slate-600">
                    Approve to unlock live car posting, request document updates, or reject with a reason. Every decision is logged.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Quick reason presets
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ...ADMIN_REASON_PRESETS.needs_changes,
                      ...ADMIN_REASON_PRESETS.reject,
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDecisionNote(preset)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-left text-xs text-slate-700 hover:bg-slate-100 hover:border-slate-300"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-decision-note"
                    className="block text-xs font-semibold text-slate-800 mb-1.5"
                  >
                    Review note / rejection reason (required for Request changes or Reject)
                  </label>
                  <textarea
                    ref={noteRef}
                    id="admin-decision-note"
                    data-testid="admin-decision-note"
                    rows={3}
                    maxLength={500}
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    placeholder="Explain what needs updating or why verification was rejected..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-slate-950 focus:outline-none focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                {feedback && (
                  <p
                    role="alert"
                    data-testid="admin-decision-feedback"
                    className={`rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                      feedback.kind === 'error'
                        ? 'border-red-200 bg-red-50 text-red-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={submittingDecision !== null}
                    data-testid="admin-decision-approve"
                    onClick={() => handleDecision('approve')}
                    className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {submittingDecision === 'approve'
                        ? 'Approving…'
                        : 'Approve dealership'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={submittingDecision !== null}
                    data-testid="admin-decision-needs-changes"
                    onClick={() => handleDecision('needs_changes')}
                    className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {submittingDecision === 'needs_changes'
                        ? 'Saving…'
                        : 'Request changes'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={submittingDecision !== null}
                    data-testid="admin-decision-reject"
                    onClick={() => handleDecision('reject')}
                    className="min-h-[44px] px-4 inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 text-sm font-semibold text-red-900 hover:bg-red-100 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      {submittingDecision === 'reject'
                        ? 'Rejecting…'
                        : 'Reject dealership'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Audit log */}
              <div
                data-testid="admin-audit-log"
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  <h3 className="text-base font-bold text-slate-950">
                    Verification audit log
                  </h3>
                </div>

                {selectedDealer.logs.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No verification actions recorded yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {selectedDealer.logs.map((entry) => {
                      const actionMeta = ACTION_META[entry.action];
                      return (
                        <li
                          key={entry.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1.5 text-xs sm:text-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${actionMeta.className}`}
                              >
                                {actionMeta.label}
                              </span>
                              <span className="font-mono text-xs text-slate-600">
                                {entry.fromStatus} → {entry.toStatus}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500 tabular-nums">
                              {new Date(entry.createdAt).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>
                          {entry.note && (
                            <p className="text-slate-800 leading-relaxed">
                              {entry.note}
                            </p>
                          )}
                          <p className="text-xs text-slate-500">
                            Actor:{' '}
                            <span className="font-mono text-slate-700">
                              {entry.actorIdentifier}
                            </span>
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          ) : (
            <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Select a dealership from the queue to inspect verification details.
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
