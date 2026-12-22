import { preparePlateScanJpeg } from './image-compress';
import {
  cleanAndCorrectScannedPlate,
  SCAN_FAILURE_MESSAGE,
} from './plate-scan-utils';

export async function scanPlateFromFile(file: File): Promise<string> {
  let jpegBlob: Blob;
  try {
    jpegBlob = await preparePlateScanJpeg(file);
  } catch {
    throw new Error(SCAN_FAILURE_MESSAGE);
  }

  const formData = new FormData();
  formData.append('file', jpegBlob, 'plate.jpg');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const res = await fetch('/api/scan-plate', {
      method: 'POST',
      headers: {
        'X-Requested-With': 'fetch',
      },
      body: formData,
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(SCAN_FAILURE_MESSAGE);
    }

    const data = (await res.json()) as {
      plate?: string | null;
      confidence?: number;
    };

    const cleaned = cleanAndCorrectScannedPlate(data.plate);
    if (!cleaned) {
      throw new Error(SCAN_FAILURE_MESSAGE);
    }

    return cleaned;
  } catch {
    throw new Error(SCAN_FAILURE_MESSAGE);
  } finally {
    clearTimeout(timer);
  }
}
