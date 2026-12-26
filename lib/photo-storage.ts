const bucket = 'punegaadi-photos';

async function photoObject(id: string, method: 'GET' | 'POST' | 'DELETE', file?: Blob) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Supabase Storage is not configured');
  const path = method === 'GET' ? 'authenticated/' : '';
  const response = await fetch(`${url.replace(/\/$/, '')}/storage/v1/object/${path}${bucket}/${id}`, {
    method,
    headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) },
    body: file,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Photo storage ${method} failed (${response.status})`);
  return response;
}

export async function readPhoto(id: string, dataBase64: string | null) {
  if (dataBase64 !== null) return Buffer.from(dataBase64, 'base64');
  const response = await photoObject(id, 'GET');
  return Buffer.from(await response.arrayBuffer());
}

export async function savePhoto(id: string, bytes: Buffer, mimeType: string,
  insert: (dataBase64: string | null) => Promise<void>) {
  if (!process.env.VERCEL && !process.env.SUPABASE_URL && !process.env.SUPABASE_SECRET_KEY) {
    return insert(bytes.toString('base64'));
  }
  await photoObject(id, 'POST', new Blob([new Uint8Array(bytes)], { type: mimeType }));
  try {
    await insert(null);
  } catch (error) {
    await photoObject(id, 'DELETE').catch(() => console.error('Could not remove orphaned photo', id));
    throw error;
  }
}
