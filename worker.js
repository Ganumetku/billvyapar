export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
