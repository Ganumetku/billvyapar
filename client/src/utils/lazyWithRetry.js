import { lazy } from 'react';

const RELOAD_STORAGE_KEY = 'gstbillo_chunk_reload_at';
const RELOAD_COOLDOWN_MS = 15000;

/**
 * Detects dynamic import / Vite CSS-or-JS chunk load failures (including HTML fallback MIME errors).
 * @param {unknown} error
 * @returns {boolean}
 */
export function isChunkLoadError(error) {
  const msg = String(error?.message || error || '').toLowerCase();
  const name = String(error?.name || '').toLowerCase();
  return (
    name === 'chunkloaderror' ||
    msg.includes('failed to fetch dynamically imported module') ||
    msg.includes('loading chunk') ||
    msg.includes('loading css chunk') ||
    msg.includes('importing a module script failed') ||
    msg.includes("expected a javascript-or-wasm module script but the server responded with a mime type of 'text/html'") ||
    msg.includes('unable to preload css')
  );
}

/**
 * Triggers a single automatic page reload on chunk/preload error (guarded by 15s cooldown in sessionStorage).
 * @returns {boolean} true if reload was triggered
 */
export function reloadOnceForChunkError() {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0');
    const now = Date.now();
    if (!Number.isFinite(last) || now - last > RELOAD_COOLDOWN_MS) {
      sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
      window.location.reload();
      return true;
    }
  } catch {
    // Fallback reload once per page instance if sessionStorage is blocked
    if (!window.__gstbilloChunkReloaded) {
      window.__gstbilloChunkReloaded = true;
      window.location.reload();
      return true;
    }
  }
  return false;
}

/**
 * React.lazy wrapper that reloads once automatically if a newly deployed build invalidated an old chunk.
 * @template T
 * @param {() => Promise<T>} importer
 */
export function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      return await importer();
    } catch (err) {
      if (isChunkLoadError(err) && reloadOnceForChunkError()) {
        // Keep Suspense pending while browser reloads to the new build
        return new Promise(() => {});
      }
      throw err;
    }
  });
}
