export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Google Site Verification token
    if (url.pathname === '/google5cf1ad9ed0993738.html') {
      return new Response('google-site-verification: google5cf1ad9ed0993738.html', {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }

    // Direct alias for invoice generator (Vyapar competitor keyword slug)
    if (url.pathname === '/invoice-generator') {
      return Response.redirect(`${url.origin}/invoices/new`, 301);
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
