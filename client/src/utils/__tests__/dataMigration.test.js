import { describe, it, expect, beforeEach } from 'vitest';
import { hasLegacyLocalData, getLegacyLocalStats } from '../dataMigration.js';

// Simple localStorage mock for node environment
const storage = {};
globalThis.localStorage = {
  getItem: (k) => storage[k] || null,
  setItem: (k, v) => { storage[k] = String(v); },
  removeItem: (k) => { delete storage[k]; },
  clear: () => { Object.keys(storage).forEach(k => delete storage[k]); }
};

describe('dataMigration utility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns false when no legacy localStorage exists', () => {
    expect(hasLegacyLocalData()).toBe(false);
    expect(getLegacyLocalStats()).toEqual({ invoices: 0, customers: 0, items: 0 });
  });

  it('detects legacy localStorage data accurately', () => {
    const mockLegacyDb = {
      invoices: {
        'default_tenant': [
          { invoiceNumber: 'INV-001', grandTotal: 1000 },
          { invoiceNumber: 'INV-002', grandTotal: 2500 }
        ]
      },
      customers: {
        'default_tenant': [
          { name: 'Acme Corp', gstin: '27AAAAA0000A1Z5' }
        ]
      },
      items: {
        'default_tenant': [
          { name: 'Widget A', price: 100 },
          { name: 'Widget B', price: 200 }
        ]
      }
    };

    localStorage.setItem('billvyapar_cloud_db_v2', JSON.stringify(mockLegacyDb));

    expect(hasLegacyLocalData()).toBe(true);
    const stats = getLegacyLocalStats();
    expect(stats.invoices).toBe(2);
    expect(stats.customers).toBe(1);
    expect(stats.items).toBe(2);
  });
});
