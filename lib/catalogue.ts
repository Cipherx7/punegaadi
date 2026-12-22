import 'server-only';

import fs from 'node:fs';
import path from 'node:path';
import {
  buildCatalogueIndex,
  isValidCatalogue,
  queryModels,
  queryVariants,
  type BrandSummary,
  type CarsQueryFilters,
  type Catalogue,
  type CatalogueAttribution,
  type CatalogueCounts,
  type CatalogueIndex,
  type CatalogueLicense,
  type Engine,
  type FlattenedVariant,
  type Model,
  type ModelSummary,
  type Trim,
  type Variant,
  type VariantsQueryFilters,
} from '@/lib/catalogue-core';

export type {
  BrandSummary,
  CarsQueryFilters,
  Catalogue,
  CatalogueAttribution,
  CatalogueCounts,
  CatalogueIndex,
  CatalogueLicense,
  Engine,
  FlattenedVariant,
  Model,
  ModelSummary,
  Trim,
  Variant,
  VariantsQueryFilters,
};

const CATALOGUE_SOURCE_URL = 'https://variantwise.com/data/catalogue.json';
const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;
const REFRESH_TIMEOUT_MS = 8000;

interface CatalogueCacheState {
  index: CatalogueIndex | null;
  lastRefreshAttemptMs: number;
  refreshInFlight: Promise<void> | null;
}

const globalForCatalogue = globalThis as typeof globalThis & {
  __vwCatalogueCache?: CatalogueCacheState;
};

function getCacheState(): CatalogueCacheState {
  if (!globalForCatalogue.__vwCatalogueCache) {
    globalForCatalogue.__vwCatalogueCache = {
      index: null,
      lastRefreshAttemptMs: 0,
      refreshInFlight: null,
    };
  }
  return globalForCatalogue.__vwCatalogueCache;
}

function loadFromDisk(): CatalogueIndex {
  const filePath = path.join(process.cwd(), 'data', 'catalogue.json');
  const rawText = fs.readFileSync(filePath, 'utf8');
  const parsed: unknown = JSON.parse(rawText);
  if (!isValidCatalogue(parsed)) {
    throw new Error('Invalid catalogue.json structure on disk.');
  }
  return buildCatalogueIndex(parsed);
}

function triggerBackgroundRefreshIfDue(state: CatalogueCacheState): void {
  const now = Date.now();
  if (state.refreshInFlight) return;
  if (now - state.lastRefreshAttemptMs < REFRESH_INTERVAL_MS) return;

  state.lastRefreshAttemptMs = now;
  state.refreshInFlight = (async () => {
    try {
      const response = await fetch(CATALOGUE_SOURCE_URL, {
        cache: 'no-store',
        signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
        headers: {
          Accept: 'application/json',
        },
      });
      if (!response.ok) return;
      const remoteData: unknown = await response.json();
      if (!isValidCatalogue(remoteData)) return;
      state.index = buildCatalogueIndex(remoteData);
    } catch {
      // Keep serving the existing in-memory dataset if refresh fails.
    } finally {
      state.refreshInFlight = null;
    }
  })();
}

export function getCatalogueIndex(): CatalogueIndex {
  const state = getCacheState();
  if (!state.index) {
    state.index = loadFromDisk();
    // Avoid kicking off an immediate network refresh right after cold boot;
    // refresh only after 24 hours have elapsed.
    state.lastRefreshAttemptMs = Date.now();
  } else {
    triggerBackgroundRefreshIfDue(state);
  }
  return state.index;
}

export function getCatalogue(): Catalogue {
  return getCatalogueIndex().catalogue;
}

export function getModel(id: string): Model | null {
  const normalized = id.trim().toLowerCase();
  if (!normalized) return null;
  return getCatalogueIndex().modelsById.get(normalized) ?? null;
}

export function searchModels(
  filters: Partial<CarsQueryFilters> = {},
): { items: ModelSummary[]; total: number } {
  return queryModels(getCatalogueIndex(), filters);
}

export function searchVariants(
  filters: Partial<VariantsQueryFilters> = {},
): { items: FlattenedVariant[]; total: number } {
  return queryVariants(getCatalogueIndex(), filters);
}

export function getBrands(): BrandSummary[] {
  return getCatalogueIndex().brands;
}

export function getCatalogueMeta(): {
  dataAsOf: string;
  counts: CatalogueCounts;
  license: CatalogueLicense;
  attribution: CatalogueAttribution;
} {
  const catalogue = getCatalogue();
  return {
    dataAsOf: catalogue.dataAsOf,
    counts: catalogue.counts,
    license: catalogue.license,
    attribution: catalogue.attribution,
  };
}
