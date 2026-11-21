import { createClient } from '@supabase/supabase-js';

const getNormalizedSupabaseUrl = (url) => {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  // If user passed only the project reference id (e.g. czpkmvmqbreggumckrnm)
  return `https://${trimmed.replace(/\.supabase\.co.*$/, '')}.supabase.co`;
};

const DEFAULT_SUPABASE_URL = 'https://czpkmvmqbreggumckrnm.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_m0rfl88FxTfi4-TImXuBVw_7BvUZIkk';

const supabaseUrl = getNormalizedSupabaseUrl(import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_ANON_KEY).trim();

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
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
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
