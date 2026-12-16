import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { AUTH_STORAGE_KEY, GUEST_STORAGE_KEY, getCachedWorkspaceData } from '../../services/api';

describe('getCachedWorkspaceData instant cache hydration', () => {
  const originalLocalStorage = globalThis.localStorage;

  beforeEach(() => {
    const store = new Map();
    globalThis.localStorage = {
      get length() {
        return store.size;
      },
      key: (idx) => Array.from(store.keys())[idx] || null,
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    };
  });

  afterEach(() => {
    globalThis.localStorage = originalLocalStorage;
  });

  it('reads guest workspace cache synchronously when not signed in', () => {
    localStorage.setItem(
      GUEST_STORAGE_KEY,
      JSON.stringify({
        profile: { businessName: 'Guest Kirana', stateCode: '27' },
        invoices: [{ id: 'inv-1', invoiceNumber: 'INV-2026-0001' }],
        customers: [{ id: 'c1', name: 'Rahul' }],
        items: [{ id: 'i1', name: 'Sugar' }]
      })
    );

    const cached = getCachedWorkspaceData();
    expect(cached.profile?.businessName).toBe('Guest Kirana');
    expect(cached.invoices).toHaveLength(1);
    expect(cached.customers).toHaveLength(1);
    expect(cached.items).toHaveLength(1);
  });

  it('reads authenticated workspace cache when Supabase session token exists in localStorage', () => {
    localStorage.setItem(
      'sb-czpkmvmqbreggumckrnm-auth-token',
      JSON.stringify({ access_token: 'tok', user: { id: 'user-99' } })
    );
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        profile: { businessName: 'Apex Mart', stateCode: '29' },
        invoices: [{ id: 'inv-auth', invoiceNumber: 'INV-2026-0009', grandTotal: 1180 }],
        customers: [{ id: 'c-auth', name: 'Neha Electronics' }],
        items: [],
        dashboardSummary: { totalInvoices: 1, totalRevenue: 1180, recentInvoices: [{ id: 'inv-auth' }] }
      })
    );

    const cached = getCachedWorkspaceData();
    expect(cached.profile?.businessName).toBe('Apex Mart');
    expect(cached.invoices[0].invoiceNumber).toBe('INV-2026-0009');
    expect(cached.dashboardStats?.totalRevenue).toBe(1180);
  });
});
