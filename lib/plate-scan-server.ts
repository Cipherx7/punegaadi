import 'server-only';
import { GoogleGenAI } from '@google/genai';
import { parseGeminiPlateResponse } from './plate-scan-utils';

const PLATE_SCAN_MODEL = 'gemini-4-hydrogen';
const SCAN_TIMEOUT_MS = 10_000;

const PLATE_SCAN_PROMPT =
  'Read the vehicle registration number plate in this image. If there are several vehicles, use the plate nearest the centre or the largest. Ignore all other text. Return JSON only: {"plate": string or null, "confidence": number from 0 to 1}. The plate must contain only capital letters and digits, with no spaces or hyphens.';

let cachedAi: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

export class PlateScanConfigError extends Error {
  constructor() {
    super('GEMINI_API_KEY is not configured.');
  }
}

export class PlateScanTimeoutError extends Error {
  constructor() {
    super('Plate scan timed out.');
  }
}

export async function scanPlateWithGemini(
  jpegBuffer: Buffer
): Promise<{ plate: string | null; confidence: number }> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new PlateScanConfigError();
  }

  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new PlateScanTimeoutError());
    }, SCAN_TIMEOUT_MS);
  });

  const base64Image = jpegBuffer.toString('base64');

  try {
    const interactionPromise = ai.interactions.create(
      {
        model: PLATE_SCAN_MODEL,
        input: [
          {
            type: 'image',
            mime_type: 'image/jpeg',
            data: base64Image,
          },
          {
            type: 'text',
            text: PLATE_SCAN_PROMPT,
          },
        ],
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
        },
        store: false,
      },
      {
        timeout: SCAN_TIMEOUT_MS,
        signal: controller.signal,
      }
    );

    const interaction = await Promise.race([interactionPromise, timeoutPromise]);
    return parseGeminiPlateResponse(interaction.output_text);
  } catch (err) {
    if (err instanceof PlateScanTimeoutError || controller.signal.aborted) {
      throw new PlateScanTimeoutError();
    }
    throw err;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}
