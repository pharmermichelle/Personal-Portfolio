// Temporary guest staging only. Never attach production domains or services.
const encoder = new TextEncoder();

function response(status, asset = null, extra = {}) {
  const headers = new Headers(asset?.headers);
  headers.set('Cache-Control', 'private, no-store');
  headers.set('Cloudflare-CDN-Cache-Control', 'no-store');
  headers.append('Vary', 'Authorization');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('Strict-Transport-Security', 'max-age=86400');
  if (!headers.has('Content-Security-Policy')) {
    headers.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; form-action 'none'");
  }
  for (const [name, value] of Object.entries(extra)) headers.set(name, value);
  return new Response(asset?.body ?? null, { status, headers });
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).protocol !== 'https:') return response(403);
    if (!/^[a-f0-9]{64}$/.test(env.STAGING_PASSWORD ?? '')) return response(503);

    const supplied = encoder.encode(request.headers.get('Authorization') ?? '');
    const expected = encoder.encode('Basic ' + btoa('staging:' + env.STAGING_PASSWORD));
    if (supplied.length !== expected.length || !crypto.subtle.timingSafeEqual(supplied, expected)) {
      return response(401, null, { 'WWW-Authenticate': 'Basic realm="Private staging"' });
    }
    if (!['GET', 'HEAD'].includes(request.method)) return response(405, null, { Allow: 'GET, HEAD' });

    // Never forward credentials, cookies or client-controlled routing headers.
    const headers = new Headers();
    for (const name of ['Range', 'If-None-Match', 'If-Modified-Since']) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name));
    }
    const asset = await env.ASSETS.fetch(new Request(request.url, { method: request.method, headers, redirect: 'manual' }));
    return response(asset.status, asset);
  },
};
