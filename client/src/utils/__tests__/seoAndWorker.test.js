import { describe, it, expect, vi } from 'vitest';
import { normalizeCanonicalUrl } from '../../components/SEO';
import worker from '../../../../worker.js';

describe('normalizeCanonicalUrl', () => {
  it('forces https://gstbillo.com, strips trailing slash and query/hash params', () => {
    expect(normalizeCanonicalUrl('https://gstbillo.com/')).toBe('https://gstbillo.com/');
    expect(normalizeCanonicalUrl('https://gstbillo.com/invoice-templates/')).toBe('https://gstbillo.com/invoice-templates');
    expect(normalizeCanonicalUrl('https://gstbillo.com/contact?utm_source=google#form')).toBe('https://gstbillo.com/contact');
    expect(normalizeCanonicalUrl('https://billvyapar.vercel.app/about/')).toBe('https://gstbillo.com/about');
    expect(normalizeCanonicalUrl('', '/gst-invoice-format/')).toBe('https://gstbillo.com/gst-invoice-format');
  });
});

describe('Cloudflare Worker SEO headers & redirects', () => {
  const sampleIndexHtml = '<!doctype html><html><head><meta name="robots" content="index, follow, max-image-preview:large" /></head><body></body></html>';

  it('keeps all React Router app, dynamic, legal, and auth callback routes 200 with noindex, follow (never 404)', async () => {
    const knownAppUrls = [
      'https://gstbillo.com/login',
      'https://gstbillo.com/login?redirect=/invoices',
      'https://gstbillo.com/signup',
      'https://gstbillo.com/forgot-password',
      'https://gstbillo.com/reset-password',
      'https://gstbillo.com/reset-password?token_hash=abc123&type=recovery',
      'https://gstbillo.com/auth/callback?code=oauth-code-123',
      'https://gstbillo.com/verify-email?token=xyz',
      'https://gstbillo.com/callback?code=123',
      'https://gstbillo.com/invoices/new',
      'https://gstbillo.com/invoices/create',
      'https://gstbillo.com/invoices/inv-98765',
      'https://gstbillo.com/invoices/inv-98765/edit',
      'https://gstbillo.com/invoices',
      'https://gstbillo.com/profile',
      'https://gstbillo.com/items',
      'https://gstbillo.com/inventory',
      'https://gstbillo.com/customers',
      'https://gstbillo.com/customers/cust-42',
      'https://gstbillo.com/parties',
      'https://gstbillo.com/clients',
      'https://gstbillo.com/reports',
      'https://gstbillo.com/reports/gstr1',
      'https://gstbillo.com/subscription',
      'https://gstbillo.com/admin',
      'https://gstbillo.com/dashboard',
      'https://gstbillo.com/settings',
      'https://gstbillo.com/terms-of-use',
      'https://gstbillo.com/privacy-policy'
    ];

    for (const url of knownAppUrls) {
      const env = {
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
          )
        }
      };
      const res = await worker.fetch(new Request(url), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, follow');
      const body = await res.text();
      expect(body).toContain('<meta name="robots" content="noindex, follow" />');
    }

    // Auth callback or query params on root "/" should remain 200 (handled by HomeRoute in App.jsx)
    const rootCallbackRes = await worker.fetch(
      new Request('https://gstbillo.com/?code=auth-code-1&type=recovery'),
      {
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
          )
        }
      }
    );
    expect(rootCallbackRes.status).toBe(200);

    // Alias redirects preserve query parameters
    for (const [alias, target] of [
      ['https://gstbillo.com/landing?utm_source=test', 'https://gstbillo.com/?utm_source=test'],
      ['https://gstbillo.com/invoice-generator?prefill=hsn&hsn=8544', 'https://gstbillo.com/invoices/new?prefill=hsn&hsn=8544']
    ]) {
      const redirRes = await worker.fetch(new Request(alias), { ASSETS: { fetch: vi.fn() } });
      expect(redirRes.status).toBe(301);
      expect(redirRes.headers.get('location')).toBe(target);
    }

    // Unknown routes (including invalid chapter numbers) return 404 + noindex, follow
    for (const badUrl of [
      'https://gstbillo.com/some-random-404-page',
      'https://gstbillo.com/hsn-code/chapter-99',
      'https://gstbillo.com/hsn-code/chapter-01-part-2'
    ]) {
      const notFoundRes = await worker.fetch(
        new Request(badUrl),
        {
          ASSETS: {
            fetch: vi.fn().mockResolvedValue(
              new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
            )
          }
        }
      );
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.headers.get('X-Robots-Tag')).toBe('noindex, follow');
      expect(await notFoundRes.text()).toContain('<meta name="robots" content="noindex, follow" />');
    }
  });

  it('keeps all public App.jsx SEO routes 200 indexable without X-Robots-Tag noindex', async () => {
    const publicRoutes = [
      '/',
      '/gst-bill-kaise-banaye',
      '/vyapar-alternative-free',
      '/gst-invoice-format',
      '/invoice-templates',
      '/handwritten-gst-bill-format',
      '/gst-calculator',
      '/hsn-code-finder',
      '/sac-code-list',
      '/hsn-code/chapter-01',
      '/hsn-code/chapter-84-part-2',
      '/free-billing-software-for-shop',
      '/about',
      '/contact',
      '/support'
    ];
    for (const pathname of publicRoutes) {
      const env = {
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
          )
        }
      };
      const res = await worker.fetch(new Request(`https://gstbillo.com${pathname}`), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBeNull();
    }
  });

  it('adds X-Robots-Tag and rewrites meta robots to noindex, follow on private/app/legal routes', async () => {
    const noindexUrls = [
      'https://gstbillo.com/login',
      'https://gstbillo.com/signup',
      'https://gstbillo.com/customers',
      'https://gstbillo.com/reports',
      'https://gstbillo.com/invoices/new',
      'https://gstbillo.com/invoices/inv-123',
      'https://gstbillo.com/dashboard',
      'https://gstbillo.com/settings',
      'https://gstbillo.com/terms-of-use',
      'https://gstbillo.com/privacy-policy'
    ];

    for (const url of noindexUrls) {
      const env = {
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
          )
        }
      };
      const res = await worker.fetch(new Request(url), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBe('noindex, follow');
      const body = await res.text();
      expect(body).toContain('<meta name="robots" content="noindex, follow" />');
    }
  });

  it('keeps public content routes indexable without X-Robots-Tag noindex and strips trailing slashes', async () => {
    const publicUrls = [
      'https://gstbillo.com/',
      'https://gstbillo.com/invoice-templates',
      'https://gstbillo.com/handwritten-gst-bill-format',
      'https://gstbillo.com/about',
      'https://gstbillo.com/contact',
      'https://gstbillo.com/support'
    ];

    for (const url of publicUrls) {
      const env = {
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
          )
        }
      };
      const res = await worker.fetch(new Request(url), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBeNull();
      const body = await res.text();
      expect(body).toContain('index, follow');
    }

    const slashRes = await worker.fetch(new Request('https://gstbillo.com/invoice-templates/'), { ASSETS: { fetch: vi.fn() } });
    expect(slashRes.status).toBe(301);
    expect(slashRes.headers.get('location')).toBe('https://gstbillo.com/invoice-templates');
  });

  it('does NOT 301-redirect root "/", /api/*, /sb/*, or static assets/files', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('{"ok":true}', { status: 200, headers: { 'Content-Type': 'application/json' } })
    );

    try {
      const makeAssetsEnv = (contentType = 'text/plain') => ({
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response('ok', { status: 200, headers: { 'Content-Type': contentType } })
          )
        }
      });

      const nonRedirected = [
        { url: 'https://gstbillo.com/', ct: 'text/html' },
        { url: 'https://gstbillo.com/api/health', ct: 'application/json' },
        { url: 'https://gstbillo.com/api/invoices/', ct: 'application/json' },
        { url: 'https://gstbillo.com/assets/index-abc.js', ct: 'application/javascript' },
        { url: 'https://gstbillo.com/assets/index-abc.css', ct: 'text/css' },
        { url: 'https://gstbillo.com/images/landing/template-kirana.webp', ct: 'image/webp' },
        { url: 'https://gstbillo.com/sitemap.xml', ct: 'application/xml' },
        { url: 'https://gstbillo.com/robots.txt', ct: 'text/plain' }
      ];

      for (const item of nonRedirected) {
        const res = await worker.fetch(new Request(item.url), makeAssetsEnv(item.ct));
        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
      }

      // /sb/* should proxy (200 from mocked upstream fetch) and NOT 301 redirect
      const sbRes = await worker.fetch(new Request('https://gstbillo.com/sb/auth/v1/health/'), makeAssetsEnv());
      expect(sbRes.status).toBe(200);
      expect(sbRes.headers.get('location')).toBeNull();
      // Unknown routes should return HTTP 404 with noindex, follow (never 200 homepage soft-404)
      const notFoundRes = await worker.fetch(
        new Request('https://gstbillo.com/some-random-404-page'),
        {
          ASSETS: {
            fetch: vi.fn().mockResolvedValue(
              new Response(sampleIndexHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
            )
          }
        }
      );
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.headers.get('X-Robots-Tag')).toBe('noindex, follow');
      expect(await notFoundRes.text()).toContain('<meta name="robots" content="noindex, follow" />');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
