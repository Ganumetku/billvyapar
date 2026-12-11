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
  '/verify-email',
  '/callback',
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

const NOINDEX_PATH_PREFIXES = [
  '/invoices/',
  '/customers/',
  '/parties/',
  '/clients/',
  '/reports/',
  '/items/',
  '/inventory/',
  '/profile/',
  '/dashboard/',
  '/settings/',
  '/admin/',
  '/subscription/',
  '/auth/',
  '/reset-password/',
  '/login/',
  '/signup/'
];

function isNoindexPath(pathname) {
  const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  if (NOINDEX_EXACT_PATHS.has(clean)) return true;
  return NOINDEX_PATH_PREFIXES.some((prefix) => clean.startsWith(prefix));
}

const KNOWN_PUBLIC_EXACT_PATHS = new Set([
  '/',
  '/gst-bill-kaise-banaye',
  '/gst-invoice-format',
  '/free-billing-software-for-shop',
  '/vyapar-alternative-free',
  '/invoice-templates',
  '/handwritten-gst-bill-format',
  '/gst-calculator',
  '/hsn-code-finder',
  '/sac-code-list',
  '/about',
  '/contact',
  '/support'
]);

const KNOWN_CHAPTER_PART_SLUGS = new Set([
  '29-part-2',
  '84-part-2',
  '85-part-2'
]);

function isKnownPublicPath(pathname) {
  const clean = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';
  if (KNOWN_PUBLIC_EXACT_PATHS.has(clean)) return true;
  const chMatch = clean.match(/^\/hsn-code\/chapter-(\d{2})(?:-part-(\d+))?$/);
  if (!chMatch) return false;
  const chNum = Number(chMatch[1]);
  if (chNum < 1 || chNum > 98) return false;
  if (chMatch[2]) {
    return KNOWN_CHAPTER_PART_SLUGS.has(`${chMatch[1]}-part-${chMatch[2]}`);
  }
  return true;
}

function patchNoindexResponse(response, statusOverride = null) {
  const newHeaders = new Headers(response.headers);
  newHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  newHeaders.set('Pragma', 'no-cache');
  newHeaders.set('Expires', '0');
  newHeaders.set('X-Robots-Tag', 'noindex, follow');

  return response.text().then((htmlText) => {
    const patchedHtml = htmlText.replace(
      /<meta\s+name="robots"\s+content="[\s\S]*?"\s*\/?>/i,
      '<meta name="robots" content="noindex, follow" />'
    );
    return new Response(patchedHtml, {
      status: statusOverride || response.status,
      statusText: statusOverride === 404 ? 'Not Found' : response.statusText,
      headers: newHeaders
    });
  });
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
      return Response.redirect(`${url.origin}${redirects[url.pathname]}${url.search}`, 301);
    }

    // Prevent stale JS/CSS chunk requests from getting 200 text/html SPA fallback
    if (url.pathname.startsWith('/assets/')) {
      const assetRes = await env.ASSETS.fetch(request);
      const assetCt = (assetRes.headers.get('content-type') || '').toLowerCase();
      if (assetCt.includes('text/html')) {
        return new Response('Asset not found', {
          status: 404,
          statusText: 'Not Found',
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'no-store'
          }
        });
      }
      return assetRes;
    }

    const noindex = isNoindexPath(url.pathname);
    const knownPublic = isKnownPublicPath(url.pathname);
    const hasFileExt = /\.[a-z0-9]+$/i.test(url.pathname);
    const isUnknownRoute =
      !noindex &&
      !knownPublic &&
      !hasFileExt &&
      !url.pathname.startsWith('/api/') &&
      !url.pathname.startsWith('/sb/');

    if (isUnknownRoute) {
      let notFoundRes = await env.ASSETS.fetch(new Request(`${url.origin}/404`, request));
      if (!notFoundRes || notFoundRes.status >= 400) {
        notFoundRes = await env.ASSETS.fetch(request);
      }
      const contentType = notFoundRes.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        return patchNoindexResponse(notFoundRes, 404);
      }
      return new Response(notFoundRes.body, {
        status: 404,
        statusText: 'Not Found',
        headers: {
          'Content-Type': contentType || 'text/plain; charset=utf-8',
          'X-Robots-Tag': 'noindex, follow',
          'Cache-Control': 'no-cache, no-store, must-revalidate'
        }
      });
    }

    const response = await env.ASSETS.fetch(request);

    // Ensure HTML responses are never cached stale across Cloudflare regional POPs or browsers
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/html')) {
      if (noindex) {
        return patchNoindexResponse(response);
      }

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
