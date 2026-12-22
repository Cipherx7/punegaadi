import { desc, eq, inArray } from 'drizzle-orm';
import { db } from '../src/db/index.ts';
import {
  cars,
  dealers,
  dealerVerificationDocs,
  dealerVerificationLogs,
} from '../src/db/schema.ts';
import {
  normalizeVerificationStatus,
  type DealerVerificationAction,
  type DealerVerificationLogEntry,
  type DealerVerificationStatus,
} from './dealer-profile';
import {
  computeDealerVerificationQueueCounts,
  type AdminDealerQueueFilter,
} from './admin-verification';

export interface AdminVerificationDocMeta {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl: string;
  createdAt: string;
}

export interface AdminDealerQueueItem {
  id: string;
  name: string;
  slug: string;
  contactName: string;
  phone: string;
  whatsappNumber: string;
  email: string | null;
  area: string;
  address: string;
  pincode: string | null;
  landmark: string | null;
  mapUrl: string | null;
  sellerType: 'dealer' | 'individual';
  legalRegType: string | null;
  legalRegNumber: string | null;
  gstin: string | null;
  tradeCertNo: string | null;
  verificationDocUrl: string | null;
  verificationStatus: DealerVerificationStatus;
  verificationNote: string | null;
  createdAt: string;
  carCounts: {
    active: number;
    draft: number;
    sold: number;
  };
  docs: AdminVerificationDocMeta[];
  logs: DealerVerificationLogEntry[];
}

function normalizeLogAction(raw: string): DealerVerificationAction {
  if (
    raw === 'submitted' ||
    raw === 'resubmitted' ||
    raw === 'approved' ||
    raw === 'needs_changes' ||
    raw === 'rejected'
  ) {
    return raw;
  }
  return 'submitted';
}

export function mapVerificationLogRow(row: {
  id: string;
  action: string;
  fromStatus: string;
  toStatus: string;
  note: string | null;
  actorIdentifier: string;
  createdAt: Date;
}): DealerVerificationLogEntry {
  return {
    id: row.id,
    action: normalizeLogAction(row.action),
    fromStatus: normalizeVerificationStatus(row.fromStatus),
    toStatus: normalizeVerificationStatus(row.toStatus),
    note: row.note ?? null,
    actorIdentifier: row.actorIdentifier,
    createdAt: row.createdAt.toISOString(),
  };
}

const STATUS_PRIORITY: Record<DealerVerificationStatus, number> = {
  pending: 0,
  needs_changes: 1,
  rejected: 2,
  not_submitted: 3,
  verified: 4,
};

function extractDocIdFromDealerUrl(url: string | null): string | null {
  if (!url) return null;
  const match = url.match(
    /\/api\/dealer\/verification-doc\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i
  );
  return match ? match[1] : null;
}

export async function getAdminDealersQueue(): Promise<{
  counts: Record<AdminDealerQueueFilter, number>;
  dealers: AdminDealerQueueItem[];
}> {
  const dealerRows = await db
    .select()
    .from(dealers)
    .orderBy(desc(dealers.createdAt));

  if (dealerRows.length === 0) {
    return {
      counts: computeDealerVerificationQueueCounts([]),
      dealers: [],
    };
  }

  const dealerIds = dealerRows.map((d) => d.id);

  const [carRows, docRows, logRows] = await Promise.all([
    db
      .select({
        dealerId: cars.dealerId,
        status: cars.status,
      })
      .from(cars)
      .where(inArray(cars.dealerId, dealerIds)),
    db
      .select({
        id: dealerVerificationDocs.id,
        dealerId: dealerVerificationDocs.dealerId,
        fileName: dealerVerificationDocs.fileName,
        mimeType: dealerVerificationDocs.mimeType,
        sizeBytes: dealerVerificationDocs.sizeBytes,
        createdAt: dealerVerificationDocs.createdAt,
      })
      .from(dealerVerificationDocs)
      .where(inArray(dealerVerificationDocs.dealerId, dealerIds))
      .orderBy(desc(dealerVerificationDocs.createdAt)),
    db
      .select()
      .from(dealerVerificationLogs)
      .where(inArray(dealerVerificationLogs.dealerId, dealerIds))
      .orderBy(desc(dealerVerificationLogs.createdAt)),
  ]);

  const carCountsByDealer = new Map<
    string,
    { active: number; draft: number; sold: number }
  >();
  for (const row of carRows) {
    const existing = carCountsByDealer.get(row.dealerId) ?? {
      active: 0,
      draft: 0,
      sold: 0,
    };
    existing[row.status] += 1;
    carCountsByDealer.set(row.dealerId, existing);
  }

  const docsByDealer = new Map<string, AdminVerificationDocMeta[]>();
  for (const doc of docRows) {
    const list = docsByDealer.get(doc.dealerId) ?? [];
    list.push({
      id: doc.id,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      previewUrl: `/api/admin/verification-doc/${doc.id}`,
      createdAt: doc.createdAt.toISOString(),
    });
    docsByDealer.set(doc.dealerId, list);
  }

  const logsByDealer = new Map<string, DealerVerificationLogEntry[]>();
  for (const log of logRows) {
    const list = logsByDealer.get(log.dealerId) ?? [];
    if (list.length < 30) {
      list.push(mapVerificationLogRow(log));
      logsByDealer.set(log.dealerId, list);
    }
  }

  const mapped: AdminDealerQueueItem[] = dealerRows.map((row) => {
    const verificationStatus = normalizeVerificationStatus(
      row.verificationStatus
    );
    const dealerDocs = docsByDealer.get(row.id) ?? [];
    const activeDocId = extractDocIdFromDealerUrl(row.verificationDocUrl);
    const sortedDocs = activeDocId
      ? [
          ...dealerDocs.filter((d) => d.id === activeDocId),
          ...dealerDocs.filter((d) => d.id !== activeDocId),
        ]
      : dealerDocs;

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      contactName: row.contactName ?? '',
      phone: row.phone,
      whatsappNumber: row.whatsappNumber,
      email: row.email ?? null,
      area: row.area,
      address: row.address ?? '',
      pincode: row.pincode ?? null,
      landmark: row.landmark ?? null,
      mapUrl: row.mapsUrl ?? row.mapUrl ?? null,
      sellerType: row.sellerType,
      legalRegType: row.legalRegType ?? null,
      legalRegNumber: row.legalRegNumber ?? null,
      gstin: row.gstin ?? null,
      tradeCertNo: row.tradeCertNo ?? null,
      verificationDocUrl: row.verificationDocUrl ?? null,
      verificationStatus,
      verificationNote: row.verificationNote ?? null,
      createdAt: row.createdAt.toISOString(),
      carCounts: carCountsByDealer.get(row.id) ?? {
        active: 0,
        draft: 0,
        sold: 0,
      },
      docs: sortedDocs,
      logs: logsByDealer.get(row.id) ?? [],
    };
  });

  mapped.sort((a, b) => {
    const pDiff =
      STATUS_PRIORITY[a.verificationStatus] -
      STATUS_PRIORITY[b.verificationStatus];
    if (pDiff !== 0) return pDiff;
    const aLatest = a.logs[0]?.createdAt ?? a.createdAt;
    const bLatest = b.logs[0]?.createdAt ?? b.createdAt;
    return bLatest.localeCompare(aLatest);
  });

  return {
    counts: computeDealerVerificationQueueCounts(mapped),
    dealers: mapped,
  };
}

export async function getAdminDealerDetail(
  dealerId: string
): Promise<AdminDealerQueueItem | null> {
  const [row] = await db
    .select()
    .from(dealers)
    .where(eq(dealers.id, dealerId))
    .limit(1);

  if (!row) return null;

  const [carRows, docRows, logRows] = await Promise.all([
    db
      .select({ status: cars.status })
      .from(cars)
      .where(eq(cars.dealerId, dealerId)),
    db
      .select({
        id: dealerVerificationDocs.id,
        fileName: dealerVerificationDocs.fileName,
        mimeType: dealerVerificationDocs.mimeType,
        sizeBytes: dealerVerificationDocs.sizeBytes,
        createdAt: dealerVerificationDocs.createdAt,
      })
      .from(dealerVerificationDocs)
      .where(eq(dealerVerificationDocs.dealerId, dealerId))
      .orderBy(desc(dealerVerificationDocs.createdAt)),
    db
      .select()
      .from(dealerVerificationLogs)
      .where(eq(dealerVerificationLogs.dealerId, dealerId))
      .orderBy(desc(dealerVerificationLogs.createdAt))
      .limit(50),
  ]);

  const carCounts = { active: 0, draft: 0, sold: 0 };
  for (const c of carRows) {
    carCounts[c.status] += 1;
  }

  const activeDocId = extractDocIdFromDealerUrl(row.verificationDocUrl);
  const docs: AdminVerificationDocMeta[] = docRows.map((doc) => ({
    id: doc.id,
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    previewUrl: `/api/admin/verification-doc/${doc.id}`,
    createdAt: doc.createdAt.toISOString(),
  }));

  const sortedDocs = activeDocId
    ? [
        ...docs.filter((d) => d.id === activeDocId),
        ...docs.filter((d) => d.id !== activeDocId),
      ]
    : docs;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    contactName: row.contactName ?? '',
    phone: row.phone,
    whatsappNumber: row.whatsappNumber,
    email: row.email ?? null,
    area: row.area,
    address: row.address ?? '',
    pincode: row.pincode ?? null,
    landmark: row.landmark ?? null,
    mapUrl: row.mapsUrl ?? row.mapUrl ?? null,
    sellerType: row.sellerType,
    legalRegType: row.legalRegType ?? null,
    legalRegNumber: row.legalRegNumber ?? null,
    gstin: row.gstin ?? null,
    tradeCertNo: row.tradeCertNo ?? null,
    verificationDocUrl: row.verificationDocUrl ?? null,
    verificationStatus: normalizeVerificationStatus(row.verificationStatus),
    verificationNote: row.verificationNote ?? null,
    createdAt: row.createdAt.toISOString(),
    carCounts,
    docs: sortedDocs,
    logs: logRows.map(mapVerificationLogRow),
  };
}
