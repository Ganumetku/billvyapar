const DEFAULT_SUPABASE_URL = 'https://czpkmvmqbreggumckrnm.supabase.co';

const STRIPPED_REQUEST_HEADERS = [
  'host',
  'cookie',
  'content-length',
  'connection',
  'cdn-loop',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip'
];

/**
 * Proxies /sb/* requests same-origin to Supabase so users on networks where
 * *.supabase.co is DNS/SNI blocked (e.g. Indian ISPs) can register and sync reliably.
 */
async function handleSupabaseProxy(request, url, env) {
  const upstreamBase = (env?.SUPABASE_URL || DEFAULT_SUPABASE_URL).replace(/\/+$/, '');
  const upstreamPath = url.pathname.replace(/^\/sb/, '') || '/';
  const targetUrl = `${upstreamBase}${upstreamPath}${url.search}`;

  const upstreamHeaders = new Headers(request.headers);
  for (const name of STRIPPED_REQUEST_HEADERS) {
    upstreamHeaders.delete(name);
  }
  for (const key of Array.from(upstreamHeaders.keys())) {
    if (key.toLowerCase().startsWith('cf-')) {
      upstreamHeaders.delete(key);
    }
  }

  try {
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    const upstreamResponse = await fetch(targetUrl, {
      method: request.method,
      headers: upstreamHeaders,
      body: hasBody ? request.body : undefined,
      redirect: 'manual'
    });

    const responseHeaders = new Headers(upstreamResponse.headers);
    responseHeaders.delete('set-cookie');
    responseHeaders.set('Cache-Control', 'no-store');

    return new Response(upstreamResponse.body, {
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: responseHeaders
    });
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: 'upstream_unreachable',
        message: 'Authentication service is temporarily unreachable. Please try again.'
      }),
      {
        status: 502,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      }
    );
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Same-origin Supabase reverse proxy (/sb/*)
    if (url.pathname === '/sb' || url.pathname.startsWith('/sb/')) {
      return handleSupabaseProxy(request, url, env);
    }

    // Google Site Verification token
    if (url.pathname === '/google5cf1ad9ed0993738.html') {
      return new Response('google-site-verification: google5cf1ad9ed0993738.html', {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }

    // Canonical 301 redirects to eliminate duplicate/dead URLs in Google Search
    const redirects = {
      '/invoice-generator': '/invoices/new',
      '/invoice-generator/': '/invoices/new',
      '/invoice-templates': '/gst-invoice-format',
      '/invoice-templates/': '/gst-invoice-format',
      '/contact': '/support',
      '/contact/': '/support',
      '/about': '/',
      '/about/': '/',
      '/landing': '/',
      '/landing/': '/'
    };

    if (redirects[url.pathname]) {
      return Response.redirect(`${url.origin}${redirects[url.pathname]}`, 301);
    }

    const response = await env.ASSETS.fetch(request);
    
    // Ensure HTML responses are never cached stale across Cloudflare regional POPs or browsers
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      const newHeaders = new Headers(response.headers);
      newHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      newHeaders.set('Pragma', 'no-cache');
      newHeaders.set('Expires', '0');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders
      });
    }

    // Ensure sitemap.xml has explicit XML content-type and short cache
    if (url.pathname === '/sitemap.xml') {
      const newHeaders = new Headers(response.headers);
      newHeaders.set('Content-Type', 'application/xml; charset=utf-8');
      newHeaders.set('Cache-Control', 'public, max-age=3600, must-revalidate');
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders
      });
    }

    return response;
  }
};
