import { formatPriceInr } from './currency';
import { normalizeRegistrationNumber } from './registration';

export function formatIndianKm(kmDriven: number): string {
  if (!Number.isFinite(kmDriven) || kmDriven < 0) return '0';
  return Math.round(kmDriven).toLocaleString('en-IN');
}

export function formatOwnerCount(ownerCount: number): string {
  if (ownerCount <= 1) return '1st owner';
  if (ownerCount === 2) return '2nd owner';
  if (ownerCount === 3) return '3rd owner';
  return `${ownerCount}th owner`;
}

export function formatWhatsappNumber(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

/**
 * Buyer -> Dealer WhatsApp inquiry message:
 * - Disclosed RC: Hi, I am interested in the <year make model>, <reg number>. <car url>
 * - Private RC:   Hi, I am interested in the <year make model>. <car url>
 */
export function buildBuyerWhatsappMessage(input: {
  year: number;
  make: string;
  model: string;
  regNumber?: string | null;
  carUrl: string;
}): string {
  const reg = input.regNumber
    ? normalizeRegistrationNumber(input.regNumber)
    : '';
  if (reg) {
    return `Hi, I am interested in the ${input.year} ${input.make} ${input.model}, ${reg}. ${input.carUrl}`;
  }
  return `Hi, I am interested in the ${input.year} ${input.make} ${input.model}. ${input.carUrl}`;
}

export function buildBuyerWhatsappUrl(input: {
  whatsappNumber: string;
  year: number;
  make: string;
  model: string;
  regNumber?: string | null;
  carUrl: string;
}): string {
  const waNumber = formatWhatsappNumber(input.whatsappNumber);
  const text = buildBuyerWhatsappMessage(input);
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

export interface CarShareKeyFactsInput {
  variant?: string | null;
  fuel?: string | null;
  transmission?: string | null;
  ownerCount?: number | null;
  color?: string | null;
  keysCount?: number | null;
  accidentFree?: boolean | null;
  pendingWork?: string | null;
  pendingWorkIncludedInPrice?: boolean | null;
}

function formatSharePendingWork(
  pendingWork: string | null | undefined,
  included: boolean | null | undefined,
  lang: 'en' | 'hi' | 'mr'
): string | null {
  if (pendingWork === undefined) return null;
  const trimmed = pendingWork?.trim() ?? '';
  if (!trimmed) {
    if (lang === 'hi') return 'पेंडिंग काम: कोई नहीं';
    if (lang === 'mr') return 'बाकी काम: काही नाही';
    return 'Pending work: None reported';
  }
  const priceTag =
    included === true
      ? lang === 'hi'
        ? ' (कीमत में शामिल)'
        : lang === 'mr'
          ? ' (किंमतीत समाविष्ट)'
          : ' (Included in price)'
      : included === false
        ? lang === 'hi'
          ? ' (कीमत में शामिल नहीं)'
          : lang === 'mr'
            ? ' (किंमतीत समाविष्ट नाही)'
            : ' (Not included in price)'
        : '';
  if (lang === 'hi') return `पेंडिंग काम: ${trimmed}${priceTag}`;
  if (lang === 'mr') return `बाकी काम: ${trimmed}${priceTag}`;
  return `Pending work: ${trimmed}${priceTag}`;
}

function buildKeyFactLines(
  input: {
    year: number;
    kmDriven: number;
  } & CarShareKeyFactsInput,
  lang: 'en' | 'hi' | 'mr'
): string[] {
  const hasFacts =
    Boolean(input.fuel?.trim()) ||
    Boolean(input.transmission?.trim()) ||
    typeof input.ownerCount === 'number' ||
    Boolean(input.color?.trim()) ||
    typeof input.keysCount === 'number' ||
    input.accidentFree !== undefined ||
    input.pendingWork !== undefined;

  if (!hasFacts) return [];

  const specsParts: string[] = [
    String(input.year),
    `${formatIndianKm(input.kmDriven)} km`,
  ];
  if (input.fuel?.trim()) specsParts.push(input.fuel.trim());
  if (input.transmission?.trim()) specsParts.push(input.transmission.trim());
  if (typeof input.ownerCount === 'number' && input.ownerCount > 0) {
    specsParts.push(formatOwnerCount(input.ownerCount));
  }
  if (input.color?.trim()) specsParts.push(input.color.trim());

  const conditionParts: string[] = [];
  if (typeof input.keysCount === 'number' && input.keysCount > 0) {
    if (lang === 'hi') {
      conditionParts.push(`${input.keysCount} चाबी`);
    } else if (lang === 'mr') {
      conditionParts.push(`${input.keysCount} चावी`);
    } else {
      conditionParts.push(
        input.keysCount === 1 ? '1 key' : `${input.keysCount} keys`
      );
    }
  }
  if (input.accidentFree === true) {
    conditionParts.push(
      lang === 'hi'
        ? 'कोई एक्सीडेंट नहीं'
        : lang === 'mr'
          ? 'अपघात नाही'
          : 'No accidents'
    );
  } else if (input.accidentFree === false) {
    conditionParts.push(
      lang === 'hi'
        ? 'एक्सीडेंट हुआ था'
        : lang === 'mr'
          ? 'अपघात झाला होता'
          : 'Had an accident'
    );
  } else if (input.accidentFree === null) {
    conditionParts.push(
      lang === 'hi'
        ? 'एक्सीडेंट इतिहास: निश्चित नहीं'
        : lang === 'mr'
          ? 'अपघात माहिती: खात्री नाही'
          : 'Accident status: Not sure'
    );
  }
  const pendingLine = formatSharePendingWork(
    input.pendingWork,
    input.pendingWorkIncludedInPrice,
    lang
  );
  if (pendingLine) conditionParts.push(pendingLine);

  const lines: string[] = [];
  if (specsParts.length > 0) {
    const label =
      lang === 'hi'
        ? 'मुख्य विवरण'
        : lang === 'mr'
          ? 'गाडीची माहिती'
          : 'Key facts';
    lines.push(`${label}: ${specsParts.join(' · ')}`);
  }
  if (conditionParts.length > 0) {
    const label =
      lang === 'hi' ? 'स्थिति' : lang === 'mr' ? 'स्थिती' : 'Condition';
    lines.push(`${label}: ${conditionParts.join(' · ')}`);
  }
  return lines;
}

/**
 * Dealer share WhatsApp message:
 * - Basic call: `<year make model> · ₹<price> Lakh · <km> km. <car url>`
 * - Key-facts / Profile-enriched call: adds key facts, contactName,
 *   phone (when showPhonePublicly !== false), viewingSlotLabel, and shareLanguage.
 */
export function buildDealerShareMessage(
  input: {
    year: number;
    make: string;
    model: string;
    priceInr: number;
    kmDriven: number;
    carUrl: string;
    contactName?: string | null;
    phone?: string | null;
    showPhonePublicly?: boolean;
    viewingSlotLabel?: string | null;
    shareLanguage?: 'en' | 'hi' | 'mr' | null;
  } & CarShareKeyFactsInput
): string {
  const titleName = input.variant?.trim()
    ? `${input.year} ${input.make} ${input.model} ${input.variant.trim()}`
    : `${input.year} ${input.make} ${input.model}`;
  const baseLine = `${titleName} · ${formatPriceInr(input.priceInr)} · ${formatIndianKm(input.kmDriven)} km.`;
  const contact = input.contactName?.trim() || '';
  const visiblePhone =
    input.showPhonePublicly === false ? '' : (input.phone?.trim() || '');
  const slot = input.viewingSlotLabel?.trim() || '';
  const lang = input.shareLanguage ?? 'en';
  const factLines = buildKeyFactLines(input, lang);

  if (
    factLines.length === 0 &&
    !contact &&
    !visiblePhone &&
    !slot &&
    (!input.shareLanguage || lang === 'en')
  ) {
    return `${baseLine} ${input.carUrl}`;
  }

  const lines: string[] = [baseLine, ...factLines];
  if (lang === 'hi') {
    if (slot) lines.push(`देखने का समय: ${slot}`);
    if (contact || visiblePhone) {
      const who = [contact, visiblePhone].filter(Boolean).join(' · ');
      lines.push(`संपर्क: ${who}`);
    }
    lines.push(`विवरण देखें: ${input.carUrl}`);
  } else if (lang === 'mr') {
    if (slot) lines.push(`पाहण्याची वेळ: ${slot}`);
    if (contact || visiblePhone) {
      const who = [contact, visiblePhone].filter(Boolean).join(' · ');
      lines.push(`संपर्क: ${who}`);
    }
    lines.push(`गाडी पहा: ${input.carUrl}`);
  } else {
    if (slot) lines.push(`Viewing: ${slot}`);
    if (contact || visiblePhone) {
      const who = [contact, visiblePhone].filter(Boolean).join(' · ');
      lines.push(`Contact: ${who}`);
    }
    lines.push(input.carUrl);
  }
  return lines.join('\n');
}

export function buildDealerShareWhatsappUrl(
  input: {
    year: number;
    make: string;
    model: string;
    priceInr: number;
    kmDriven: number;
    carUrl: string;
    contactName?: string | null;
    phone?: string | null;
    showPhonePublicly?: boolean;
    viewingSlotLabel?: string | null;
    shareLanguage?: 'en' | 'hi' | 'mr' | null;
  } & CarShareKeyFactsInput
): string {
  const text = buildDealerShareMessage(input);
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildBuyerShareText(
  input: {
    year: number;
    make: string;
    model: string;
    priceInr: number;
    kmDriven: number;
  } & CarShareKeyFactsInput
): string {
  const titleName = input.variant?.trim()
    ? `${input.year} ${input.make} ${input.model} ${input.variant.trim()}`
    : `${input.year} ${input.make} ${input.model}`;
  const headline = `${titleName} · ${formatPriceInr(input.priceInr)} · ${formatIndianKm(input.kmDriven)} km`;
  const factLines = buildKeyFactLines(input, 'en');
  return [headline, ...factLines].join('\n');
}

/**
 * Open Graph metadata builder for server-rendered link previews.
 */
export function buildCarOgMeta(input: {
  year: number;
  make: string;
  model: string;
  priceInr: number;
  kmDriven: number;
  fuel: string;
  ownerCount: number;
  area: string;
}): { title: string; description: string } {
  const title = `${input.year} ${input.make} ${input.model} · ${formatPriceInr(input.priceInr)}`;
  const description = `${formatIndianKm(input.kmDriven)} km · ${input.fuel} · ${formatOwnerCount(input.ownerCount)} · ${input.area}, Pune`;
  return { title, description };
}
