import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { isChunkLoadError, reloadOnceForChunkError } from '../lazyWithRetry';
import { computeFloatingMenuPosition } from '../dropdownPosition';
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

describe('computeFloatingMenuPosition dropdown placement', () => {
  it('opens downward when space below is ample and flips upward near bottom edge', () => {
    const downPos = computeFloatingMenuPosition(
      { top: 200, bottom: 232, left: 900, right: 932 },
      1280,
      800,
      208,
      260
    );
    expect(downPos.top).toBe(236);
    expect(downPos.bottom).toBeUndefined();
    expect(downPos.left).toBe(724);

    const upPos = computeFloatingMenuPosition(
      { top: 680, bottom: 712, left: 900, right: 932 },
      1280,
      760,
      208,
      260
    );
    expect(upPos.bottom).toBe(84);
    expect(upPos.top).toBeUndefined();
  });

  it('clamps horizontal placement safely within narrow mobile viewports', () => {
    const mobilePos = computeFloatingMenuPosition(
      { top: 120, bottom: 152, left: 10, right: 42 },
      360,
      700,
      208,
      260
    );
    expect(mobilePos.left).toBe(8);
    expect(mobilePos.width).toBe(208);
  });
});
