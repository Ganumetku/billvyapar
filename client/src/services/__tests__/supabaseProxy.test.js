import { describe, it, expect, vi } from 'vitest';
import {
  getNormalizedSupabaseUrl,
  extractProjectRef,
  shouldUseSameOriginProxy,
  resolveSupabaseClientUrl,
  createResilientSupabaseFetch
} from '../supabase';
import worker from '../../../../worker.js';

describe('Supabase Same-Origin Proxy Resolution', () => {
  const upstreamUrl = 'https://czpkmvmqbreggumckrnm.supabase.co';

  it('normalizes project reference IDs and trims trailing slashes', () => {
    expect(getNormalizedSupabaseUrl('czpkmvmqbreggumckrnm')).toBe(upstreamUrl);
    expect(getNormalizedSupabaseUrl('https://czpkmvmqbreggumckrnm.supabase.co/')).toBe(upstreamUrl);
    expect(extractProjectRef(upstreamUrl)).toBe('czpkmvmqbreggumckrnm');
  });

  it('uses /sb proxy on gstbillo.com and workers.dev while keeping direct URL on localhost', () => {
    expect(shouldUseSameOriginProxy({ origin: 'https://gstbillo.com', hostname: 'gstbillo.com' })).toBe(true);
    expect(shouldUseSameOriginProxy({ origin: 'https://www.gstbillo.com', hostname: 'www.gstbillo.com' })).toBe(true);
    expect(shouldUseSameOriginProxy({ origin: 'https://billvyapar.user.workers.dev', hostname: 'billvyapar.user.workers.dev' })).toBe(true);
    expect(shouldUseSameOriginProxy({ origin: 'http://localhost:5173', hostname: 'localhost' })).toBe(false);
    expect(shouldUseSameOriginProxy({ origin: 'https://billvyapar.vercel.app', hostname: 'billvyapar.vercel.app' })).toBe(false);
    expect(shouldUseSameOriginProxy({ origin: 'http://localhost:5173', hostname: 'localhost' }, 'true')).toBe(true);
  });

  it('preserves the project storageKey when proxied through gstbillo.com/sb', () => {
    const resolved = resolveSupabaseClientUrl(upstreamUrl, {
      origin: 'https://gstbillo.com',
      hostname: 'gstbillo.com'
    });
    expect(resolved.clientUrl).toBe('https://gstbillo.com/sb');
    expect(resolved.proxyPrefix).toBe('https://gstbillo.com/sb');
    expect(resolved.storageKey).toBe('sb-czpkmvmqbreggumckrnm-auth-token');
  });

  it('does not retry real Supabase 4xx JSON responses via fallback', async () => {
    const jsonErrorResponse = new Response(
      JSON.stringify({ code: 'weak_password', message: 'Password should be at least 6 characters.' }),
      { status: 422, headers: { 'Content-Type': 'application/json' } }
    );
    const mockFetch = vi.fn().mockResolvedValueOnce(jsonErrorResponse);

    const resilientFetch = createResilientSupabaseFetch({
      proxyPrefix: 'https://gstbillo.com/sb',
      upstreamUrl,
      baseFetch: mockFetch
    });

    const res = await resilientFetch('https://gstbillo.com/sb/auth/v1/signup', { method: 'POST', body: '{}' });
    expect(res.status).toBe(422);
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith('https://gstbillo.com/sb/auth/v1/signup', { method: 'POST', body: '{}' });
  });

  it('falls back to direct Supabase URL on network error, HTML fallback, or 502 proxy error', async () => {
    const directOk = new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

    const mockFetchNetworkFail = vi.fn()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(directOk.clone());

    const fetch1 = createResilientSupabaseFetch({
      proxyPrefix: 'https://gstbillo.com/sb',
      upstreamUrl,
      baseFetch: mockFetchNetworkFail
    });

    const res1 = await fetch1('https://gstbillo.com/sb/auth/v1/signup', { method: 'POST', body: '{}' });
    expect(res1.status).toBe(200);
    expect(mockFetchNetworkFail).toHaveBeenNthCalledWith(
      2,
      'https://czpkmvmqbreggumckrnm.supabase.co/auth/v1/signup',
      { method: 'POST', body: '{}' }
    );

    const htmlFallback = new Response('<!doctype html><html></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html' }
    });
    const mockFetchHtml = vi.fn()
      .mockResolvedValueOnce(htmlFallback)
      .mockResolvedValueOnce(directOk.clone());

    const fetch2 = createResilientSupabaseFetch({
      proxyPrefix: 'https://gstbillo.com/sb',
      upstreamUrl,
      baseFetch: mockFetchHtml
    });

    const res2 = await fetch2('https://gstbillo.com/sb/rest/v1/business_profiles', { method: 'GET' });
    expect(res2.status).toBe(200);
    expect(mockFetchHtml).toHaveBeenNthCalledWith(
      2,
      'https://czpkmvmqbreggumckrnm.supabase.co/rest/v1/business_profiles',
      { method: 'GET' }
    );
  });
});

describe('Cloudflare Worker /sb Proxy Handler', () => {
  it('forwards /sb/* requests to upstream Supabase stripping host/cookie/cf headers', async () => {
    const originalFetch = globalThis.fetch;
    const mockUpstream = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { id: '123' } }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': '__cf_bm=abc; Domain=supabase.co'
        }
      })
    );
    globalThis.fetch = mockUpstream;

    try {
      const req = new Request('https://gstbillo.com/sb/auth/v1/signup?redirect_to=https%3A%2F%2Fgstbillo.com', {
        method: 'POST',
        headers: {
          'Host': 'gstbillo.com',
          'Cookie': 'session=abc',
          'CF-Connecting-IP': '1.2.3.4',
          'Content-Type': 'application/json',
          'apikey': 'sb_publishable_test'
        },
        body: JSON.stringify({ email: 'a@b.com', password: 'secret' })
      });

      const env = { ASSETS: { fetch: vi.fn() } };
      const res = await worker.fetch(req, env);

      expect(res.status).toBe(200);
      expect(res.headers.get('set-cookie')).toBeNull();
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(env.ASSETS.fetch).not.toHaveBeenCalled();

      const [targetUrl, init] = mockUpstream.mock.calls[0];
      expect(targetUrl).toBe('https://czpkmvmqbreggumckrnm.supabase.co/auth/v1/signup?redirect_to=https%3A%2F%2Fgstbillo.com');
      expect(init.method).toBe('POST');
      expect(init.headers.get('host')).toBeNull();
      expect(init.headers.get('cookie')).toBeNull();
      expect(init.headers.get('cf-connecting-ip')).toBeNull();
      expect(init.headers.get('apikey')).toBe('sb_publishable_test');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
