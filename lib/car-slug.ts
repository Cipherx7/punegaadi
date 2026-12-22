import crypto from 'node:crypto';

const SLUG_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz';
const PUBLIC_ID_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz';

/**
 * Generates a short, collision-resistant, URL-safe opaque share slug
 * for legacy listings whose RC plate number is kept private (e.g. `car-7k3m9p2x`).
 */
export function generateOpaqueCarSlug(length: number = 8): string {
  const bytes = crypto.randomBytes(length);
  let suffix = '';
  for (let i = 0; i < length; i += 1) {
    suffix += SLUG_ALPHABET[bytes[i] % SLUG_ALPHABET.length];
  }
  return `car-${suffix}`;
}

/**
 * Generates a random, unguessable 8-character lowercase alphanumeric public ID
 * for hidden-plate car URLs (`/c/{id}`).
 */
export function generatePublicCarId(length: number = 8): string {
  const bytes = crypto.randomBytes(length);
  let id = '';
  for (let i = 0; i < length; i += 1) {
    id += PUBLIC_ID_ALPHABET[bytes[i] % PUBLIC_ID_ALPHABET.length];
  }
  return id;
}
