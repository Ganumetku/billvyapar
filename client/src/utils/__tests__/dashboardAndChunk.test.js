import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { isChunkLoadError, reloadOnceForChunkError } from '../lazyWithRetry';
import worker from '../../../../worker.js';

describe('lazyWithRetry chunk recovery', () => {
  const originalWindow = globalThis.window;
  const originalSessionStorage = globalThis.sessionStorage;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
    if (originalSessionStorage === undefined) {
      delete globalThis.sessionStorage;
    } else {
      globalThis.sessionStorage = originalSessionStorage;
    }
  });

  it('detects dynamic import & MIME fallback errors cleanly', () => {
    expect(isChunkLoadError(new Error('Failed to fetch dynamically imported module: /assets/Foo.js'))).toBe(true);
    expect(isChunkLoadError(new Error("Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of 'text/html'"))).toBe(true);
    expect(isChunkLoadError({ name: 'ChunkLoadError', message: 'Loading chunk 4 failed' })).toBe(true);
    expect(isChunkLoadError(new Error('Regular runtime bug'))).toBe(false);
  });

  it('triggers automatic reload at most once within cooldown window', () => {
    const store = new Map();
    const reloadFn = vi.fn();

    globalThis.window = { location: { reload: reloadFn } };
    globalThis.sessionStorage = {
      getItem: (k) => store.get(k) || null,
      setItem: (k, v) => store.set(k, v)
    };

    expect(reloadOnceForChunkError()).toBe(true);
    expect(reloadFn).toHaveBeenCalledTimes(1);

    // Second immediate attempt within 15s cooldown must NOT trigger infinite reload loop
    expect(reloadOnceForChunkError()).toBe(false);
    expect(reloadFn).toHaveBeenCalledTimes(1);
  });
});

describe('Worker stale asset chunk protection', () => {
  it('returns 404 (not 200 HTML) when a missing /assets/*.js falls back to index.html', async () => {
    const htmlFallbackEnv = {
      ASSETS: {
        fetch: vi.fn().mockResolvedValue(
          new Response('<!doctype html><html></html>', {
            status: 200,
            headers: { 'Content-Type': 'text/html; charset=utf-8' }
          })
        )
      }
    };
    const res = await worker.fetch(
      new Request('https://gstbillo.com/assets/Dashboard-OLDHASH.js'),
      htmlFallbackEnv
    );
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('Asset not found');
  });

  it('serves real /assets/*.js with 200 unchanged', async () => {
    const jsEnv = {
      ASSETS: {
        fetch: vi.fn().mockResolvedValue(
          new Response('console.log(1);', {
            status: 200,
            headers: { 'Content-Type': 'application/javascript; charset=utf-8' }
          })
        )
      }
    };
    const res = await worker.fetch(
      new Request('https://gstbillo.com/assets/index-abc.js'),
      jsEnv
    );
    expect(res.status).toBe(200);
  });
});
