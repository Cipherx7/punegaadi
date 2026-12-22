export const SCAN_FAILURE_MESSAGE =
  "Couldn't read the plate. Try again closer, in good light, or type it.";

export const MAX_SCAN_IMAGE_BYTES = 1_572_864; // 1.5 MB

export const SCANNED_STANDARD_PLATE_REGEX =
  /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/;

export const SCANNED_BH_PLATE_REGEX = /^[0-9]{2}BH[0-9]{4}[A-Z]{1,2}$/;

const LETTER_TO_DIGIT: Record<string, string> = {
  O: '0',
  I: '1',
  B: '8',
  S: '5',
  Z: '2',
};

const DIGIT_TO_LETTER: Record<string, string> = {
  '0': 'O',
  '1': 'I',
  '8': 'B',
  '5': 'S',
  '2': 'Z',
};

function coerceChar(ch: string, kind: 'L' | 'D'): { char: string; edits: number } | null {
  if (kind === 'D') {
    if (ch >= '0' && ch <= '9') return { char: ch, edits: 0 };
    const mapped = LETTER_TO_DIGIT[ch];
    return mapped ? { char: mapped, edits: 1 } : null;
  }

  if (ch >= 'A' && ch <= 'Z') return { char: ch, edits: 0 };
  const mapped = DIGIT_TO_LETTER[ch];
  return mapped ? { char: mapped, edits: 1 } : null;
}

function applyTemplate(
  raw: string,
  template: string
): { value: string; edits: number } | null {
  if (raw.length !== template.length) return null;
  let value = '';
  let edits = 0;

  for (let i = 0; i < raw.length; i += 1) {
    const kind = template[i] as 'L' | 'D';
    const result = coerceChar(raw[i], kind);
    if (!result) return null;
    value += result.char;
    edits += result.edits;
  }

  return { value, edits };
}

/**
 * Normalizes a scanned plate string, applies positional look-alike corrections
 * (O<->0, I<->1, B<->8, S<->5, Z<->2), and validates against standard Indian
 * and BH-series plate patterns.
 */
export function cleanAndCorrectScannedPlate(
  rawPlate: string | null | undefined
): string | null {
  if (typeof rawPlate !== 'string') return null;
  const cleaned = rawPlate.toUpperCase().replace(/[\s-]+/g, '').trim();
  if (!cleaned || !/^[A-Z0-9]+$/.test(cleaned)) {
    return null;
  }

  if (
    SCANNED_STANDARD_PLATE_REGEX.test(cleaned) ||
    SCANNED_BH_PLATE_REGEX.test(cleaned)
  ) {
    return cleaned;
  }

  const candidates: Array<{ value: string; edits: number; priority: number }> = [];

  // Standard Indian plates: LL + D{1,2} + L{1,3} + DDDD
  // Order priority prefers common 2-digit RTO + 2-letter series first on ties.
  const rtoLengths = [2, 1] as const;
  const seriesLengths = [2, 1, 3] as const;
  let priorityIndex = 0;

  for (const rtoLen of rtoLengths) {
    for (const seriesLen of seriesLengths) {
      const template =
        'LL' + 'D'.repeat(rtoLen) + 'L'.repeat(seriesLen) + 'DDDD';
      const attempt = applyTemplate(cleaned, template);
      if (attempt && SCANNED_STANDARD_PLATE_REGEX.test(attempt.value)) {
        candidates.push({
          value: attempt.value,
          edits: attempt.edits,
          priority: priorityIndex,
        });
      }
      priorityIndex += 1;
    }
  }

  // BH-series plates: DD + BH + DDDD + L{1,2}
  for (const suffixLen of [2, 1] as const) {
    const template = 'DDLLDDDD' + 'L'.repeat(suffixLen);
    const attempt = applyTemplate(cleaned, template);
    if (attempt && SCANNED_BH_PLATE_REGEX.test(attempt.value)) {
      candidates.push({
        value: attempt.value,
        edits: attempt.edits,
        priority: priorityIndex,
      });
    }
    priorityIndex += 1;
  }

  if (candidates.length === 0) {
    return null;
  }

  candidates.sort((a, b) => a.edits - b.edits || a.priority - b.priority);
  return candidates[0].value;
}

/**
 * Parses the JSON response returned by Gemini and validates the plate.
 */
export function parseGeminiPlateResponse(rawText: string | null | undefined): {
  plate: string | null;
  confidence: number;
} {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { plate: null, confidence: 0 };
  }

  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let jsonCandidate = withoutFences;
  if (!jsonCandidate.startsWith('{')) {
    const firstBrace = withoutFences.indexOf('{');
    const lastBrace = withoutFences.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      jsonCandidate = withoutFences.slice(firstBrace, lastBrace + 1);
    }
  }

  try {
    const parsed = JSON.parse(jsonCandidate) as {
      plate?: unknown;
      confidence?: unknown;
    };
    const rawConfidence =
      typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
        ? parsed.confidence
        : 0;
    const confidence = Math.max(0, Math.min(1, rawConfidence));
    const rawPlate = typeof parsed.plate === 'string' ? parsed.plate : null;
    const plate = cleanAndCorrectScannedPlate(rawPlate);
    return { plate, confidence: plate ? confidence : 0 };
  } catch {
    return { plate: null, confidence: 0 };
  }
}

export function isJpegMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  );
}

function isLocalHost(host: string): boolean {
  const normalized = host.trim().toLowerCase();
  return (
    normalized.startsWith('localhost:') ||
    normalized === 'localhost' ||
    normalized.startsWith('127.0.0.1:') ||
    normalized === '127.0.0.1' ||
    normalized.startsWith('[::1]:') ||
    normalized === '[::1]'
  );
}

export function isHttpsRequest(input: {
  forwardedProto?: string | null;
  host?: string | null;
  urlProtocol?: string | null;
}): boolean {
  const proto = input.forwardedProto?.split(',')[0]?.trim().toLowerCase();
  if (proto === 'https') {
    return true;
  }

  if (input.urlProtocol?.toLowerCase() === 'https:' && !proto) {
    return true;
  }

  return isLocalHost(input.host ?? '');
}
