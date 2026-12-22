import { revalidatePath } from 'next/cache';
import { parseCarUrlIdentifier } from './registration';

/**
 * Triggers on-demand ISR revalidation for public pages affected by
 * publishing, editing, hiding, marking sold, or deleting a car.
 */
export function revalidatePublicInventory(input: {
  publicSlug?: string | null;
  previousPublicSlug?: string | null;
  publicId?: string | null;
  regNumber?: string | null;
  previousRegNumber?: string | null;
  dealerSlug?: string | null;
  previousDealerSlug?: string | null;
}) {
  try {
    revalidatePath('/');
    revalidatePath('/cars');
    revalidatePath('/dealers');
    revalidatePath('/sitemap.xml');

    if (input.dealerSlug) {
      revalidatePath(`/d/${input.dealerSlug}`);
    }
    if (input.previousDealerSlug && input.previousDealerSlug !== input.dealerSlug) {
      revalidatePath(`/d/${input.previousDealerSlug}`);
    }

    const paths = new Set<string>();
    if (input.publicId) {
      paths.add(`/c/${input.publicId.toLowerCase()}`);
    }
    for (const candidate of [
      input.publicSlug,
      input.previousPublicSlug,
      input.regNumber,
      input.previousRegNumber,
    ]) {
      if (!candidate) continue;
      const parsed = parseCarUrlIdentifier(candidate);
      if (parsed.valid && parsed.normalized) {
        paths.add(`/${parsed.normalized}`);
      }
    }

    for (const p of paths) {
      revalidatePath(p);
    }
  } catch (error) {
    console.warn('ISR revalidation skipped or failed:', error);
  }
}
