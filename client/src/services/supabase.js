import { createClient } from '@supabase/supabase-js';

export const getNormalizedSupabaseUrl = (url) => {
  if (!url) return '';
  const trimmed = url.trim().replace(/\/+$/, '');
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  // If user passed only the project reference id (e.g. czpkmvmqbreggumckrnm)
  return `https://${trimmed.replace(/\.supabase\.co.*$/, '')}.supabase.co`;
};

export const extractProjectRef = (url) => {
  try {
    const parsed = new URL(url);
    return parsed.hostname.split('.')[0] || 'gstbillo';
  } catch (e) {
    return 'czpkmvmqbreggumckrnm';
  }
};

export const shouldUseSameOriginProxy = (locationObj, envUseProxy) => {
  if (!locationObj || !locationObj.origin || !locationObj.origin.startsWith('http')) {
    return false;
  }
  if (envUseProxy === 'true') return true;
  if (envUseProxy === 'false') return false;

  const host = (locationObj.hostname || '').toLowerCase();
  return (
    host === 'gstbillo.com' ||
    host === 'www.gstbillo.com' ||
    host.endsWith('.workers.dev')
  );
};

export const resolveSupabaseClientUrl = (upstreamUrl, locationObj, envUseProxy) => {
  const projectRef = extractProjectRef(upstreamUrl);
  const storageKey = `sb-${projectRef}-auth-token`;

  if (shouldUseSameOriginProxy(locationObj, envUseProxy)) {
    const proxyPrefix = `${locationObj.origin.replace(/\/+$/, '')}/sb`;
    return { clientUrl: proxyPrefix, proxyPrefix, storageKey };
  }

  return { clientUrl: upstreamUrl, proxyPrefix: '', storageKey };
};

/**
 * Wraps fetch so same-origin /sb requests transparently fall back to the direct
 * Supabase URL if the proxy is unavailable (e.g. static preview without Worker).
 */
export const createResilientSupabaseFetch = ({ proxyPrefix, upstreamUrl, baseFetch }) => {
  const fetchImpl = baseFetch || ((...args) => fetch(...args));

  return async (input, init) => {
    const rawUrl = typeof input === 'string'
      ? input
      : (input instanceof URL ? input.toString() : input?.url || '');

    if (!proxyPrefix || !rawUrl.startsWith(proxyPrefix)) {
      return fetchImpl(input, init);
    }

    const fallbackUrl = `${upstreamUrl}${rawUrl.slice(proxyPrefix.length)}`;
    const clonedRequest = typeof Request !== 'undefined' && input instanceof Request
      ? input.clone()
      : null;

    const retryDirect = () => {
      if (clonedRequest) {
        return fetchImpl(new Request(fallbackUrl, clonedRequest), init);
      }
      return fetchImpl(fallbackUrl, init);
    };

    try {
      const response = await fetchImpl(input, init);
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      // If SPA asset server returned HTML (index.html) or proxy gateway failed, retry direct Supabase
      if (contentType.includes('text/html') || response.status === 502) {
        return retryDirect();
      }
      return response;
    } catch (err) {
      return retryDirect();
    }
  };
};

const DEFAULT_SUPABASE_URL = 'https://czpkmvmqbreggumckrnm.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_m0rfl88FxTfi4-TImXuBVw_7BvUZIkk';

const supabaseUrl = getNormalizedSupabaseUrl(import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY).trim();

const { clientUrl, proxyPrefix, storageKey } = resolveSupabaseClientUrl(
  supabaseUrl,
  typeof window !== 'undefined' ? window.location : null,
  import.meta.env.VITE_USE_SUPABASE_PROXY
);

// Check if credentials are valid and not placeholders
export const isSupabaseConfigured = () => {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-actual-anon-key')
  );
};

export const supabase = isSupabaseConfigured()
  ? createClient(clientUrl, supabaseAnonKey, {
      auth: {
        storageKey,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      },
      global: {
        fetch: createResilientSupabaseFetch({
          proxyPrefix,
          upstreamUrl: supabaseUrl
        })
      }
    })
  : null;

// Global Sync Status State for UI Badge (UX-01)
// 'SYNCED' | 'SAVED_LOCALLY' | 'OFFLINE' | 'SETUP_REQUIRED'
let currentSyncStatus = isSupabaseConfigured() ? 'SYNCED' : 'SETUP_REQUIRED';
const syncListeners = new Set();

export function getSyncStatus() {
  return currentSyncStatus;
}

export function setSyncStatus(status) {
  if (currentSyncStatus !== status) {
    currentSyncStatus = status;
    syncListeners.forEach(listener => {
      try {
        listener(status);
      } catch (e) {}
    });
  }
}

export function subscribeSyncStatus(listener) {
  syncListeners.add(listener);
  listener(currentSyncStatus);
  return () => syncListeners.delete(listener);
}

// Window online/offline event listeners
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    if (isSupabaseConfigured()) {
      setSyncStatus('SYNCED');
    }
  });
  window.addEventListener('offline', () => {
    setSyncStatus('OFFLINE');
  });
}
