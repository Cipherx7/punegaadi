const MAX_LONG_EDGE = 1600;
const TARGET_MAX_BYTES = 400 * 1024; // 400 KB target ceiling
const QUALITY_STEPS = [0.82, 0.72, 0.62, 0.52];

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function decodeImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall through to HTMLImageElement decoding
    }
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses an image file in the browser to ~1600px on the long edge
 * in WebP (falling back to JPEG), aiming for 200–400 KB.
 */
export async function compressCarPhoto(file: File): Promise<{
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg';
  width: number;
  height: number;
}> {
  const decoded = await decodeImage(file);

  try {
    const longEdge = Math.max(decoded.width, decoded.height);
    const scale = longEdge > MAX_LONG_EDGE ? MAX_LONG_EDGE / longEdge : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser could not initialize image compression.');
    }

    ctx.drawImage(decoded.source, 0, 0, width, height);

    const probeWebp = await canvasToBlob(canvas, 'image/webp', QUALITY_STEPS[0]);
    const preferredMime: 'image/webp' | 'image/jpeg' =
      probeWebp && probeWebp.type === 'image/webp' ? 'image/webp' : 'image/jpeg';

    let bestBlob: Blob | null =
      preferredMime === 'image/webp' ? probeWebp : null;

    for (let i = 0; i < QUALITY_STEPS.length; i += 1) {
      if (i === 0 && bestBlob) {
        if (bestBlob.size <= TARGET_MAX_BYTES) {
          return { blob: bestBlob, mimeType: preferredMime, width, height };
        }
        continue;
      }

      const candidate = await canvasToBlob(
        canvas,
        preferredMime,
        QUALITY_STEPS[i]
      );
      if (candidate) {
        bestBlob = candidate;
        if (candidate.size <= TARGET_MAX_BYTES) {
          return { blob: candidate, mimeType: preferredMime, width, height };
        }
      }
    }

    if (!bestBlob) {
      throw new Error('Could not compress photo.');
    }

    return { blob: bestBlob, mimeType: preferredMime, width, height };
  } finally {
    decoded.cleanup();
  }
}

export interface UploadedPhotoResult {
  id: string;
  url: string;
  sizeBytes: number;
}

function uploadOnce(
  blob: Blob,
  mimeType: string,
  onProgress: (percent: number) => void
): Promise<UploadedPhotoResult> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/dealer/photos/upload', true);
    xhr.setRequestHeader('X-Requested-With', 'fetch');
    xhr.timeout = 25_000;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          id?: string;
          url?: string;
          sizeBytes?: number;
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.url && parsed.id) {
          onProgress(100);
          resolve({
            id: parsed.id,
            url: parsed.url,
            sizeBytes: parsed.sizeBytes ?? blob.size,
          });
        } else {
          reject(new Error(parsed.error ?? 'Upload failed.'));
        }
      } catch {
        reject(new Error('Upload failed.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during upload.'));
    xhr.ontimeout = () => reject(new Error('Upload timed out.'));

    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
    const formData = new FormData();
    formData.append('file', blob, `car-photo.${ext}`);
    xhr.send(formData);
  });
}

/**
 * Uploads a compressed photo in the background with automatic retry and progress updates.
 */
export async function uploadCarPhotoWithRetry(
  blob: Blob,
  mimeType: string,
  options: {
    maxAttempts?: number;
    onProgress: (percent: number) => void;
    onRetrying?: (attempt: number) => void;
  }
): Promise<UploadedPhotoResult> {
  const maxAttempts = options.maxAttempts ?? 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      if (attempt > 1) {
        options.onRetrying?.(attempt);
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
      return await uploadOnce(blob, mimeType, options.onProgress);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Upload failed. Tap retry to try again.');
}

/**
 * Compresses a dealer logo image to a crisp square (up to 512x512) under 400 KB.
 */
export async function compressDealerLogo(file: File): Promise<{
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg';
}> {
  const decoded = await decodeImage(file);
  try {
    const side = Math.min(512, Math.max(decoded.width, decoded.height));
    const cropSize = Math.min(decoded.width, decoded.height);
    const sx = Math.max(0, Math.floor((decoded.width - cropSize) / 2));
    const sy = Math.max(0, Math.floor((decoded.height - cropSize) / 2));

    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser could not initialize image compression.');
    ctx.drawImage(decoded.source, sx, sy, cropSize, cropSize, 0, 0, side, side);

    const probe = await canvasToBlob(canvas, 'image/webp', 0.85);
    const mimeType: 'image/webp' | 'image/jpeg' =
      probe && probe.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    let best = mimeType === 'image/webp' ? probe : null;

    for (const q of [0.85, 0.75, 0.62]) {
      const candidate = await canvasToBlob(canvas, mimeType, q);
      if (candidate) {
        best = candidate;
        if (candidate.size <= 350 * 1024) break;
      }
    }
    if (!best) throw new Error('Could not compress logo.');
    return { blob: best, mimeType };
  } finally {
    decoded.cleanup();
  }
}

/**
 * Compresses a showroom cover photo to a wide image (max 1600px wide) under 500 KB.
 */
export async function compressDealerCover(file: File): Promise<{
  blob: Blob;
  mimeType: 'image/webp' | 'image/jpeg';
}> {
  const decoded = await decodeImage(file);
  try {
    const targetMaxWidth = 1600;
    const scale =
      decoded.width > targetMaxWidth ? targetMaxWidth / decoded.width : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Browser could not initialize image compression.');
    ctx.drawImage(decoded.source, 0, 0, width, height);

    const probe = await canvasToBlob(canvas, 'image/webp', 0.82);
    const mimeType: 'image/webp' | 'image/jpeg' =
      probe && probe.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    let best = mimeType === 'image/webp' ? probe : null;

    for (const q of [0.82, 0.7, 0.58]) {
      const candidate = await canvasToBlob(canvas, mimeType, q);
      if (candidate) {
        best = candidate;
        if (candidate.size <= 450 * 1024) break;
      }
    }
    if (!best) throw new Error('Could not compress cover photo.');
    return { blob: best, mimeType };
  } finally {
    decoded.cleanup();
  }
}

export async function uploadVerificationDoc(file: File): Promise<{
  id: string;
  url: string;
  fileName: string;
  sizeBytes: number;
}> {
  const formData = new FormData();
  formData.append('file', file, file.name);
  const res = await fetch('/api/dealer/verification-doc/upload', {
    method: 'POST',
    headers: {
      'X-Requested-With': 'fetch',
    },
    body: formData,
  });
  const data = (await res.json()) as {
    ok?: boolean;
    id?: string;
    url?: string;
    fileName?: string;
    sizeBytes?: number;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.url || !data.id) {
    throw new Error(data.error ?? 'Could not upload verification document.');
  }
  return {
    id: data.id,
    url: data.url,
    fileName: data.fileName ?? file.name,
    sizeBytes: data.sizeBytes ?? file.size,
  };
}

const PLATE_SCAN_MAX_LONG_EDGE = 1280;
const PLATE_SCAN_MAX_BYTES = 1_572_864; // 1.5 MB
const PLATE_SCAN_JPEG_QUALITIES = [0.8, 0.68, 0.56];

/**
 * Validates that a file is an image, resizes it in the browser so its longest
 * side is at most 1280px, draws onto a canvas (stripping EXIF/location metadata),
 * and re-encodes as JPEG at ~0.8 quality.
 */
export async function preparePlateScanJpeg(file: File): Promise<Blob> {
  if (file.type && !file.type.toLowerCase().startsWith('image/')) {
    throw new Error('Selected file is not an image.');
  }

  const decoded = await decodeImage(file);
  try {
    const longEdge = Math.max(decoded.width, decoded.height);
    if (longEdge <= 0) {
      throw new Error('Invalid image dimensions.');
    }

    const scale =
      longEdge > PLATE_SCAN_MAX_LONG_EDGE
        ? PLATE_SCAN_MAX_LONG_EDGE / longEdge
        : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser could not initialize canvas.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(decoded.source, 0, 0, width, height);

    for (const quality of PLATE_SCAN_JPEG_QUALITIES) {
      const blob = await canvasToBlob(canvas, 'image/jpeg', quality);
      if (blob && blob.size > 0 && blob.size <= PLATE_SCAN_MAX_BYTES) {
        return blob;
      }
    }

    throw new Error('Could not encode plate photo as JPEG.');
  } finally {
    decoded.cleanup();
  }
}

