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

const NOINDEX_EXACT_PATHS = new Set([
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/customers',
  '/parties',
  '/clients',
  '/reports',
  '/invoices',
  '/items',
  '/inventory',
  '/profile',
  '/dashboard',
  '/settings',
  '/admin',
  '/subscription',
  '/terms-of-use',
  '/privacy-policy'
]);

function isNoindexPath(pathname) {
  const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  if (NOINDEX_EXACT_PATHS.has(clean)) return true;
  if (clean.startsWith('/invoices/')) return true;
  return false;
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

    // Normalize trailing slashes on non-root page paths (301 to canonical non-slash URL)
    if (
      url.pathname !== '/' &&
      url.pathname.endsWith('/') &&
      !url.pathname.startsWith('/api/') &&
      !url.pathname.startsWith('/sb/') &&
      !url.pathname.startsWith('/assets/') &&
      !/\.[a-z0-9]+\/$/i.test(url.pathname)
    ) {
      const stripped = url.pathname.replace(/\/+$/, '');
      return Response.redirect(`${url.origin}${stripped}${url.search}`, 301);
    }

    // Canonical 301 redirects for legacy/alias paths
    const redirects = {
      '/invoice-generator': '/invoices/new',
      '/landing': '/'
    };

    if (redirects[url.pathname]) {
      return Response.redirect(`${url.origin}${redirects[url.pathname]}`, 301);
    }

    const response = await env.ASSETS.fetch(request);
    const noindex = isNoindexPath(url.pathname);
    
    // Ensure HTML responses are never cached stale across Cloudflare regional POPs or browsers
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      const newHeaders = new Headers(response.headers);
      newHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      newHeaders.set('Pragma', 'no-cache');
      newHeaders.set('Expires', '0');

      if (noindex) {
        newHeaders.set('X-Robots-Tag', 'noindex, follow');
        const htmlText = await response.text();
        const patchedHtml = htmlText.replace(
          /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>/i,
          '<meta name="robots" content="noindex, follow" />'
        );
        return new Response(patchedHtml, {
          status: response.status,
          statusText: response.statusText,
          headers: newHeaders
        });
      }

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
