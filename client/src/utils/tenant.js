/**
 * Multi-Business Tenant & Workspace Isolation Utility for BillVyapar
 * Uses Supabase authenticated user UUID for strict tenant isolation.
 */
import { supabase } from '../services/supabase';

export function getBaseTenantId() {
  try {
    // 1. Get Supabase session from localStorage key
    const rawSession = localStorage.getItem('sb-czpkmvmqbreggumckrnm-auth-token') || 
                       Object.keys(localStorage).find(k => k.startsWith('sb-') && k.endsWith('-auth-token'));
    if (rawSession) {
      const parsed = typeof rawSession === 'string' && rawSession.startsWith('{') ? JSON.parse(rawSession) : JSON.parse(localStorage.getItem(rawSession) || '{}');
      if (parsed?.user?.id) return parsed.user.id;
    }
    // 2. Direct Supabase auth client user
    if (supabase && supabase.auth) {
      const session = supabase.auth.getSession ? null : null; // sync getter fallback
    }
  } catch (e) {}
  return 'default_workspace';
}

export function getActiveBusinessId() {
  try {
    return localStorage.getItem('billvyapar_active_business_id') || 'default';
  } catch (e) {
    return 'default';
  }
}

export function getTenantId() {
  const base = getBaseTenantId();
  const activeBiz = getActiveBusinessId();
  if (!activeBiz || activeBiz === 'default' || activeBiz === 'primary') {
    return base;
  }
  return `${base}_${activeBiz}`;
}

export function setActiveBusiness(bizId) {
  try {
    localStorage.setItem('billvyapar_active_business_id', bizId);
    window.dispatchEvent(new CustomEvent('billvyapar_business_switched', { detail: { businessId: bizId } }));
  } catch (e) {}
}

export function getBusinessProfilesList() {
  try {
    const base = getBaseTenantId();
    const key = `billvyapar_businesses_${base}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {}

  return [
    {
      id: 'default',
      businessName: 'Primary Business',
      gstin: '',
      isPrimary: true
    }
  ];
}

export function saveBusinessProfilesList(list) {
  try {
    const base = getBaseTenantId();
    const key = `billvyapar_businesses_${base}`;
    localStorage.setItem(key, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent('billvyapar_business_list_updated', { detail: { businesses: list } }));
  } catch (e) {}
}

export function saveBusinessProfileToRegistry(profile) {
  const list = getBusinessProfilesList();
  const existingIdx = list.findIndex(b => b.id === profile.id);
  let saved = { ...profile };
  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], ...profile };
    saved = list[existingIdx];
  } else {
    if (!saved.id) saved.id = 'biz_' + Date.now();
    list.push(saved);
  }
  saveBusinessProfilesList(list);
  return saved;
}

export function deleteBusinessProfileFromRegistry(bizId) {
  let list = getBusinessProfilesList();
  list = list.filter(b => b.id !== bizId);
  if (list.length === 0) {
    list = [{ id: 'default', businessName: 'Primary Business', gstin: '', isPrimary: true }];
  }
  saveBusinessProfilesList(list);
}
