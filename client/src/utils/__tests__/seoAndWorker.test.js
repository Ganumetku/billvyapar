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
