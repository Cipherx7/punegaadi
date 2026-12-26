// Vercel holds only the bucket-specific token. Supabase supplies the project key here.
const tokenDigest = '89a2daca409f14f95d8c2955dbac1a0f3541387d10728b925b1f7d5505fcb315';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

Deno.serve(async (request: Request) => {
  const token = request.headers.get('x-photo-token') ?? '';
  if (!/^[0-9a-f]{64}$/.test(token)) return new Response(null, { status: 401 });
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const digest = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
  if (digest !== tokenDigest) return new Response(null, { status: 401 });

  const id = new URL(request.url).pathname.split('/').pop() ?? '';
  if (!uuid.test(id)) return new Response(null, { status: 400 });
  const method = request.method;
  if (!['GET', 'POST', 'DELETE'].includes(method)) return new Response(null, { status: 405 });

  const key = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default
    || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!key) return new Response(null, { status: 503 });
  const headers = new Headers({ apikey: key });
  if (key.startsWith('eyJ')) headers.set('Authorization', 'Bearer ' + key);
  if (method === 'POST') headers.set('Content-Type', request.headers.get('content-type') ?? '');
  const path = method === 'GET' ? 'authenticated/' : '';
  const url = Deno.env.get('SUPABASE_URL') + '/storage/v1/object/' + path + 'punegaadi-photos/' + id;
  const result = await fetch(url, {
    method, headers, redirect: 'error', body: method === 'POST' ? request.body : null,
  });
  const image = result.ok && method === 'GET';
  if (!image) await result.body?.cancel();
  return new Response(image ? result.body : null, {
    status: result.status,
    headers: { 'Cache-Control': 'private, no-store', 'Content-Type': 'application/octet-stream' },
  });
});
