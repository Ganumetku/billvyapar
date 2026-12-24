import { supabase, isSupabaseConfigured, setSyncStatus } from './supabase';
import { deleteAdminUserInSupabase } from '../utils/adminActions';
import { toLocalISODate } from '../utils/localDate';
import { FREE_PRO_DAYS, FREE_PRO_PLAN_LABEL, resolveFreeProEndMs, daysLeft } from '../utils/plan';

/**
 * Direct Supabase API Client Layer for BillVyapar GST
 * Replaces crashing Vercel monolith with zero-latency PostgreSQL direct queries and Row Level Security.
 */

// Storage Keys for Isolated Guest and Authenticated Data
export const GUEST_STORAGE_KEY = 'gstbillo_guest_cache_v1';
export const AUTH_STORAGE_KEY = 'gstbillo_offline_cache_v1';
const LEGACY_STORAGE_KEY = 'billvyapar_offline_cache_v3';

let lastDetectedUser = null;
let pendingUserPromise = null;

if (isSupabaseConfigured() && supabase?.auth?.onAuthStateChange) {
  supabase.auth.onAuthStateChange((_event, session) => {
    lastDetectedUser = session?.user || null;
  });
}

function hasStoredSupabaseSession() {
  if (lastDetectedUser) return true;
  try {
    if (typeof localStorage === 'undefined') return false;
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.access_token && parsed?.user?.id) return true;
        }
      }
    }
  } catch (_) {}
  return false;
}

function getStorageKey(user) {
  return (user || hasStoredSupabaseSession()) ? AUTH_STORAGE_KEY : GUEST_STORAGE_KEY;
}

// Local fallback store for offline resilience (NO PASSWORDS OR SENSITIVE SECRETS)
function getOfflineStore(user = null) {
  try {
    const key = getStorageKey(user);
    let raw = localStorage.getItem(key);

    // Seamless legacy migration for logged-in user
    if (!raw && (user || hasStoredSupabaseSession())) {
      raw = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        localStorage.setItem(AUTH_STORAGE_KEY, raw);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
    }

    return raw ? JSON.parse(raw) : { profile: null, items: [], customers: [], invoices: [], subscription: null, dashboardSummary: null };
  } catch (e) {
    return { profile: null, items: [], customers: [], invoices: [], subscription: null, dashboardSummary: null };
  }
}

export function getCachedWorkspaceData() {
  const store = getOfflineStore();
  return {
    profile: store.profile || null,
    items: Array.isArray(store.items) ? store.items : [],
    customers: Array.isArray(store.customers) ? store.customers : [],
    invoices: Array.isArray(store.invoices) ? store.invoices : [],
    subscription: store.subscription || null,
    dashboardStats: store.dashboardSummary || null
  };
}

function saveOfflineStore(store, user = null) {
  try {
    const key = getStorageKey(user);
    localStorage.setItem(key, JSON.stringify(store));
  } catch (e) {}
}

/**
 * Summary of unauthenticated guest bills in localStorage
 */
export function getGuestDataSummary() {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return { invoiceCount: 0, invoices: [] };
    const data = JSON.parse(raw);
    const invoices = Array.isArray(data.invoices) ? data.invoices : [];
    return { invoiceCount: invoices.length, invoices };
  } catch (e) {
    return { invoiceCount: 0, invoices: [] };
  }
}

/**
 * Migrates local guest bills into the authenticated user's account without overwriting existing data
 */
export async function migrateGuestDataToUser(user) {
  if (!user) return { success: false, migrated: 0 };
  try {
    const { invoices } = getGuestDataSummary();
    if (!invoices || invoices.length === 0) return { success: true, migrated: 0 };

    let count = 0;
    for (const inv of invoices) {
      try {
        await api.post('/invoices', inv);
        count++;
      } catch (err) {
        console.warn('Guest bill migration error:', err);
      }
    }

    localStorage.removeItem(GUEST_STORAGE_KEY);
    return { success: true, migrated: count };
  } catch (e) {
    console.error('Migration failed:', e);
    return { success: false, error: e.message };
  }
}

async function getAuthenticatedUser() {
  if (!isSupabaseConfigured() || !supabase) {
    lastDetectedUser = null;
    return null;
  }
  if (pendingUserPromise) return pendingUserPromise;

  pendingUserPromise = (async () => {
    try {
      // Read cached/auto-refreshed local JWT session in <1ms without extra /auth/v1/user roundtrips
      const { data: { session }, error: sessErr } = await supabase.auth.getSession();
      if (!sessErr && session?.user) {
        lastDetectedUser = session.user;
        return session.user;
      }
      lastDetectedUser = null;
      return null;
    } catch (e) {
      lastDetectedUser = null;
      return null;
    } finally {
      pendingUserPromise = null;
    }
  })();

  return pendingUserPromise;
}

// Data Mappers: Supabase snake_case <-> Frontend camelCase
function mapCustomerFromDb(c) {
  if (!c) return null;
  return {
    id: c.id,
    name: c.name,
    gstin: c.gstin || '',
    stateCode: c.state_code || '27',
    stateName: c.state_name || 'Maharashtra',
    phone: c.phone || '',
    email: c.email || '',
    addressLine1: c.address_line1 || '',
    city: c.city || '',
    pincode: c.pincode || '',
    shippingAddressLine1: c.shipping_address_line1 || c.address_line1 || '',
    shippingCity: c.shipping_city || c.city || '',
    shippingStateCode: c.shipping_state_code || c.state_code || '27',
    shippingPincode: c.shipping_pincode || c.pincode || '',
    createdAt: c.created_at
  };
}

function mapItemFromDb(i) {
  if (!i) return null;
  return {
    id: i.id,
    name: i.name,
    hsnCode: i.hsn_code || '',
    price: parseFloat(i.price) || 0,
    purchasePrice: parseFloat(i.purchase_price) || 0,
    gstRate: parseFloat(i.gst_rate) !== undefined ? parseFloat(i.gst_rate) : 18,
    uom: i.uom || 'Pcs',
    itemType: i.item_type || 'PRODUCT',
    currentStock: parseFloat(i.current_stock) || 0,
    openingStock: parseFloat(i.opening_stock) || 0,
    lowStockThreshold: parseFloat(i.low_stock_threshold) || 5,
    stockHistory: i.stock_history || [],
    createdAt: i.created_at
  };
}

function mapInvoiceFromDb(inv) {
  if (!inv) return null;
  return {
    id: inv.id,
    invoiceNumber: inv.invoice_number,
    invoiceDate: inv.invoice_date,
    dueDate: inv.due_date,
    invoiceType: inv.invoice_type || 'TAX_INVOICE',
    currency: inv.currency || 'INR',
    customer: inv.customer || {},
    business: inv.business || {},
    items: inv.items || [],
    transport: inv.transport || {},
    exportDetails: inv.export_details || null,
    originalInvoiceReference: inv.original_invoice_reference || null,
    proformaDetails: inv.proforma_details || null,
    subtotal: parseFloat(inv.subtotal) || 0,
    flatDiscount: parseFloat(inv.flat_discount) || 0,
    totalTax: parseFloat(inv.total_tax) || 0,
    totalCgst: parseFloat(inv.total_cgst) || 0,
    totalSgst: parseFloat(inv.total_sgst) || 0,
    totalIgst: parseFloat(inv.total_igst) || 0,
    roundOff: parseFloat(inv.round_off) || 0,
    grandTotal: parseFloat(inv.grand_total) || 0,
    paidAmount: parseFloat(inv.paid_amount) || 0,
    balanceDue: parseFloat(inv.balance_due) || 0,
    status: inv.status || 'UNPAID',
    isIntraState: inv.is_intra_state !== undefined ? inv.is_intra_state : true,
    notes: inv.notes || '',
    terms: inv.terms || '',
    createdAt: inv.created_at
  };
}

function mapProfileFromDb(p) {
  if (!p) return null;
  return {
    id: p.id,
    businessName: p.trade_name || 'My Business',
    tradeName: p.trade_name || 'My Business',
    legalName: p.legal_name || '',
    gstin: p.gstin || '',
    stateCode: p.state_code || '27',
    stateName: p.state_name || 'Maharashtra',
    phone: p.phone || '',
    email: p.email || '',
    addressLine1: p.address_line1 || '',
    city: p.city || '',
    pincode: p.pincode || '',
    bankName: p.bank_name || '',
    accountNumber: p.account_number || '',
    ifscCode: p.ifsc_code || '',
    branchName: p.branch_name || '',
    accountName: p.account_name || '',
    upiId: p.upi_id || 'shop@okicici',
    defaultTerms: p.default_terms || 'Goods once sold will not be taken back.',
    logoUrl: p.logo_url || ''
  };
}

export function computeDashboardStats(invoices = []) {
  let totalRevenue = 0;
  let totalGstCollected = 0;
  let totalIgst = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let unpaidAmount = 0;
  let unpaidCount = 0;

  invoices.forEach(inv => {
    const total = parseFloat(inv.grandTotal) || 0;
    const status = inv.status || 'UNPAID';
    totalRevenue += total;
    totalCgst += parseFloat(inv.totalCgst) || 0;
    totalSgst += parseFloat(inv.totalSgst) || 0;
    totalIgst += parseFloat(inv.totalIgst) || 0;
    totalGstCollected += parseFloat(inv.totalTax) || 0;

    if (status !== 'PAID') {
      unpaidAmount += total;
      unpaidCount += 1;
    }
  });

  return {
    totalInvoices: invoices.length,
    totalRevenue,
    totalGstCollected,
    totalIgst,
    totalCgst,
    totalSgst,
    unpaidAmount,
    unpaidCount
  };
}

function computeGstr1(invoices = [], selectedMonth = '') {
  let totalTaxableValue = 0;
  let totalTax = 0;
  let totalIgst = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalRevenue = 0;
  let unpaidAmount = 0;
  const rateWiseMap = {};

  const filtered = invoices.filter(inv => {
    if (!selectedMonth) return true;
    return (inv.invoiceDate || '').startsWith(selectedMonth);
  });

  filtered.forEach(inv => {
    const grandTotal = parseFloat(inv.grandTotal) || 0;
    totalRevenue += grandTotal;
    if (inv.status !== 'PAID') unpaidAmount += grandTotal;

    if (inv.items && Array.isArray(inv.items)) {
      inv.items.forEach(item => {
        const rate = parseFloat(item.gstRate) || 0;
        const taxable = parseFloat(item.taxableValue) || 0;
        const cgst = parseFloat(item.cgst) || 0;
        const sgst = parseFloat(item.sgst) || 0;
        const igst = parseFloat(item.igst) || 0;
        const taxAmount = cgst + sgst + igst;

        totalTaxableValue += taxable;
        totalTax += taxAmount;
        totalCgst += cgst;
        totalSgst += sgst;
        totalIgst += igst;

        if (!rateWiseMap[rate]) {
          rateWiseMap[rate] = { gstRate: rate, taxableValue: 0, cgst: 0, sgst: 0, igst: 0, taxAmount: 0, count: 0 };
        }
        rateWiseMap[rate].taxableValue += taxable;
        rateWiseMap[rate].cgst += cgst;
        rateWiseMap[rate].sgst += sgst;
        rateWiseMap[rate].igst += igst;
        rateWiseMap[rate].taxAmount += taxAmount;
        rateWiseMap[rate].count += 1;
      });
    }
  });

  return {
    month: selectedMonth,
    totalInvoices: filtered.length,
    totalRevenue,
    totalTaxableValue,
    totalTax,
    totalIgst,
    totalCgst,
    totalSgst,
    unpaidAmount,
    rateWiseSummary: Object.values(rateWiseMap),
    invoices: filtered
  };
}

export function getFinancialYear(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  if (isNaN(d.getTime())) return '2026-2027';
  const y = d.getFullYear();
  const m = d.getMonth(); // 0-indexed: 0 is Jan, 3 is Apr
  return m >= 3 ? `${y}-${y + 1}` : `${y - 1}-${y}`;
}

/**
 * Universal Direct API Handler matching axios signature
 */
const api = {
  async get(url) {
    const user = await getAuthenticatedUser();
    const offlineStore = getOfflineStore();

    // 1. Business Profile
    if (url.includes('/profile')) {
      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('business_profiles')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const profile = mapProfileFromDb(data);
            offlineStore.profile = profile;
            saveOfflineStore(offlineStore);
            return { data: { success: true, data: profile } };
          }
        } catch (e) {
          console.warn('Profile fetch fallback:', e);
        }
      }
      setSyncStatus(isSupabaseConfigured() ? 'SAVED_LOCALLY' : 'SETUP_REQUIRED');
      return { data: { success: true, data: offlineStore.profile } };
    }

    // 2. Customers
    if (url.includes('/customers')) {
      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('customers')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mapped = data.map(mapCustomerFromDb);
            offlineStore.customers = mapped;
            saveOfflineStore(offlineStore);
            return { data: { success: true, data: mapped } };
          }
        } catch (e) {
          console.warn('Customers fetch fallback:', e);
        }
      }
      setSyncStatus(isSupabaseConfigured() ? 'SAVED_LOCALLY' : 'SETUP_REQUIRED');
      return { data: { success: true, data: offlineStore.customers || [] } };
    }

    // 3. Items / Products
    if (url.includes('/items')) {
      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('items')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mapped = data.map(mapItemFromDb);
            offlineStore.items = mapped;
            saveOfflineStore(offlineStore);
            return { data: { success: true, data: mapped } };
          }
        } catch (e) {
          console.warn('Items fetch fallback:', e);
        }
      }
      setSyncStatus(isSupabaseConfigured() ? 'SAVED_LOCALLY' : 'SETUP_REQUIRED');
      return { data: { success: true, data: offlineStore.items || [] } };
    }

    // 4. Invoices
    if (url.includes('/invoices')) {
      // Auto-sequence Next Number
      if (url.includes('/next-number')) {
        let count = 0;
        if (user && supabase) {
          try {
            const { count: dbCount } = await supabase
              .from('invoices')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', user.id);
            if (dbCount !== null && dbCount !== undefined) count = dbCount;
          } catch (e) {}
        }
        if (count === 0) count = (offlineStore.invoices || []).length;
        const nextCount = count + 1;
        const year = new Date().getFullYear();
        const nextNumber = `INV-${year}-${String(nextCount).padStart(4, '0')}`;
        return { data: { success: true, nextInvoiceNumber: nextNumber, count: nextCount } };
      }

      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('invoices')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mapped = data.map(mapInvoiceFromDb);
            offlineStore.invoices = mapped;
            saveOfflineStore(offlineStore);
            return { data: { success: true, data: mapped } };
          }
        } catch (e) {
          console.warn('Invoices fetch fallback:', e);
        }
      }
      setSyncStatus(isSupabaseConfigured() ? 'SAVED_LOCALLY' : 'SETUP_REQUIRED');
      return { data: { success: true, data: offlineStore.invoices || [] } };
    }

    // 5. Reports
    if (url.includes('/reports/dashboard-stats')) {
      let invoices = offlineStore.invoices || [];
      if (user && supabase) {
        // Select lightweight summary columns only (skip heavy items/business/transport/terms JSONB)
        const { data, error } = await supabase
          .from('invoices')
          .select('id,invoice_number,invoice_date,invoice_type,grand_total,balance_due,total_tax,total_cgst,total_sgst,total_igst,status,customer,created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false });
        if (error) throw error;
        if (data) invoices = data.map(mapInvoiceFromDb);
      }
      const stats = computeDashboardStats(invoices);
      if (url.includes('includeRecent=1')) {
        stats.recentInvoices = invoices.slice(0, 5);
      }
      offlineStore.dashboardSummary = stats;
      saveOfflineStore(offlineStore, user);
      return { data: { success: true, data: stats } };
    }

    if (url.includes('/reports/gstr1')) {
      let invoices = offlineStore.invoices || [];
      if (user && supabase) {
        try {
          const { data } = await supabase.from('invoices').select('*').eq('user_id', user.id);
          if (data) invoices = data.map(mapInvoiceFromDb);
        } catch (e) {}
      }
      const urlObj = new URL('http://dummy.com' + url);
      const month = urlObj.searchParams.get('month') || '';
      const gstr1 = computeGstr1(invoices, month);
      return { data: { success: true, data: gstr1 } };
    }

    // 6. Subscription Status (1-Year Free Pro, then paid Pro)
    if (url.includes('/subscription/status')) {
      if (user && supabase) {
        try {
          const { data } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('user_id', user.id)
            .maybeSingle();

          const isOwner = ['ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com', 'developertechx@gmail.com'].includes((user.email || '').toLowerCase().trim());
          const isPro = isOwner || Boolean(data?.is_pro);
          const trialEnd = resolveFreeProEndMs({
            trialEndDate: data?.trial_end_date,
            startDate: data?.trial_start_date || data?.created_at || user.created_at
          });
          const daysRemaining = isOwner ? 999 : daysLeft(trialEnd);
          const isTrialExpired = !isPro && daysRemaining <= 0;

          return {
            data: {
              success: true,
              data: {
                isPro,
                daysRemaining,
                isTrialExpired,
                plan: isOwner ? 'PRO_UNLIMITED' : (data?.plan || (isPro ? 'PRO_UNLIMITED' : 'FREE_TRIAL')),
                status: isTrialExpired ? 'EXPIRED' : (data?.status || 'ACTIVE'),
                utrNumber: data?.utr_number || null,
                planName: isPro ? 'GSTBillo Pro Unlimited' : (isTrialExpired ? 'Free Year Ended' : `${FREE_PRO_PLAN_LABEL} (${daysRemaining} days left)`)
              }
            }
          };
        } catch (e) {}
      }

      // Default fallback view
      return {
        data: {
          success: true,
          data: {
            isPro: false,
            daysRemaining: FREE_PRO_DAYS,
            isTrialExpired: false,
            plan: 'FREE_TRIAL',
            status: 'ACTIVE',
            planName: `${FREE_PRO_PLAN_LABEL} (${FREE_PRO_DAYS} days left)`
          }
        }
      };
    }

    // 7. Admin Users List (Direct Supabase query for Owner)
    if (url.includes('/admin/users')) {
      let users = [];
      if (supabase) {
        try {
          const { data: profiles, error: pErr } = await supabase
            .from('business_profiles')
            .select('*')
            .order('created_at', { ascending: false });

          const { data: subs } = await supabase
            .from('subscriptions')
            .select('*');

          if (!pErr && profiles && Array.isArray(profiles)) {
            users = profiles.map(p => {
              const sub = subs?.find(s => s.user_id === p.user_id);
              const isOwner = ['ganeshmetku7832@gmail.com', 'ganesh.technicul@gmail.com', 'developertechx@gmail.com'].includes((p.email || '').toLowerCase().trim());
              
              const trialEnd = resolveFreeProEndMs({
                trialEndDate: sub?.trial_end_date,
                startDate: sub?.trial_start_date || p.created_at
              });
              
              const daysRemaining = isOwner ? 999 : daysLeft(trialEnd);
              const isPro = isOwner ? true : Boolean(sub?.is_pro);
              const isTrialExpired = !isPro && daysRemaining <= 0;

              return {
                id: p.user_id,
                userId: p.user_id,
                email: p.email || 'No email',
                businessName: p.trade_name || 'My Business',
                phone: p.phone || '',
                createdAt: p.created_at || new Date().toISOString(),
                isPro: isPro,
                daysRemaining: isOwner ? 999 : daysRemaining,
                isTrialExpired: isTrialExpired,
                plan: isOwner ? 'OWNER_UNLIMITED' : (sub?.plan || (isPro ? 'PRO_UNLIMITED' : 'FREE_TRIAL'))
              };
            });
          }
        } catch (e) {
          console.warn('Admin users query note:', e);
        }
      }
      return { data: { success: true, data: users } };
    }

    // 8. Admin Payment Claims (Direct Supabase query for Owner)
    if (url.includes('/admin/claims')) {
      let claims = [];
      if (supabase) {
        try {
          const { data } = await supabase
            .from('subscriptions')
            .select('*')
            .not('utr_number', 'is', null)
            .order('updated_at', { ascending: false });

          // Also fetch profiles to decorate claims with customer email/business name
          const { data: profiles } = await supabase
            .from('business_profiles')
            .select('user_id, trade_name, email, phone');

          if (data && Array.isArray(data)) {
            claims = data.map(c => {
              const userProf = profiles?.find(p => p.user_id === c.user_id);
              return {
                id: c.id,
                claimId: c.id,
                userId: c.user_id,
                businessName: userProf?.trade_name || 'Business User',
                email: userProf?.email || '',
                phone: userProf?.phone || '',
                utrNumber: c.utr_number,
                amount: 49,
                status: c.status || 'PENDING',
                submittedAt: c.updated_at || c.created_at,
                createdAt: c.created_at
              };
            });
          }
        } catch (e) {
          console.warn('Admin claims fetch note:', e);
        }
      }
      return { data: { success: true, data: claims } };
    }

    // 9. Admin Customer Support Tickets (Help Desk)
    if (url.includes('/admin/support-tickets')) {
      let tickets = [];
      if (supabase) {
        try {
          const { data, error } = await supabase
            .from('contact_tickets')
            .select('*')
            .order('created_at', { ascending: false });

          if (!error && data && Array.isArray(data)) {
            tickets = data.map(t => ({
              ticketId: t.ticket_id || t.id,
              name: t.name || 'Customer',
              email: t.email || '',
              phone: t.phone || '',
              category: t.category || 'General Support',
              subject: t.subject || 'Support Query',
              message: t.message || '',
              status: t.status || 'OPEN',
              createdAt: t.created_at
            }));
          }
        } catch (e) {
          console.warn('Admin support tickets query note:', e);
        }
      }
      return { data: { success: true, data: tickets } };
    }

    return { data: { success: true, data: [] } };
  },

  async post(url, payload = {}) {
    const user = await getAuthenticatedUser();
    const offlineStore = getOfflineStore();

    // 1. Create Customer
    if (url.includes('/customers')) {
      const newCust = {
        id: 'cust_' + Date.now(),
        ...payload,
        createdAt: new Date().toISOString()
      };

      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('customers')
            .insert({
              user_id: user.id,
              name: payload.name,
              gstin: payload.gstin || '',
              state_code: payload.stateCode || '27',
              state_name: payload.stateName || 'Maharashtra',
              phone: payload.phone || '',
              email: payload.email || '',
              address_line1: payload.addressLine1 || '',
              city: payload.city || '',
              pincode: payload.pincode || '',
              shipping_address_line1: payload.shippingAddressLine1 || payload.addressLine1 || '',
              shipping_city: payload.shippingCity || payload.city || '',
              shipping_state_code: payload.shippingStateCode || payload.stateCode || '27',
              shipping_pincode: payload.shippingPincode || payload.pincode || ''
            })
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mappedCust = mapCustomerFromDb(data);
            offlineStore.customers = [mappedCust, ...(offlineStore.customers || []).filter(c => c.id !== mappedCust.id)];
            saveOfflineStore(offlineStore, user);
            return { data: { success: true, data: mappedCust, message: 'Party added successfully!' } };
          }
        } catch (e) {
          console.warn('Customer create fallback:', e);
        }
      }

      offlineStore.customers.unshift(newCust);
      saveOfflineStore(offlineStore);
      setSyncStatus('SAVED_LOCALLY');
      return { data: { success: true, data: newCust, message: 'Party saved locally.' } };
    }

    // 2. Create Item
    if (url.includes('/items')) {
      const newItem = {
        id: 'item_' + Date.now(),
        ...payload,
        createdAt: new Date().toISOString()
      };

      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('items')
            .insert({
              user_id: user.id,
              name: payload.name,
              hsn_code: payload.hsnCode || '',
              price: parseFloat(payload.price) || 0,
              purchase_price: parseFloat(payload.purchasePrice) || 0,
              gst_rate: parseFloat(payload.gstRate) !== undefined ? parseFloat(payload.gstRate) : 18,
              uom: payload.uom || 'Pcs',
              item_type: payload.itemType || 'PRODUCT',
              current_stock: parseFloat(payload.currentStock) || 0,
              opening_stock: parseFloat(payload.openingStock) || 0,
              low_stock_threshold: parseFloat(payload.lowStockThreshold) || 5
            })
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mappedItem = mapItemFromDb(data);
            offlineStore.items = [mappedItem, ...(offlineStore.items || []).filter(i => i.id !== mappedItem.id)];
            saveOfflineStore(offlineStore, user);
            return { data: { success: true, data: mappedItem, message: 'Item saved to catalog!' } };
          }
        } catch (e) {
          console.warn('Item create fallback:', e);
        }
      }

      offlineStore.items.unshift(newItem);
      saveOfflineStore(offlineStore);
      setSyncStatus('SAVED_LOCALLY');
      return { data: { success: true, data: newItem, message: 'Item saved locally.' } };
    }

    // 3. Create Invoice
    if (url.includes('/invoices')) {
      const invDate = payload.invoiceDate || toLocalISODate();
      const targetFy = getFinancialYear(invDate);

      // Duplicate Check (VAL-02): Disallow duplicate invoice number within the same Financial Year
      let isDuplicate = false;
      if (user && supabase) {
        try {
          const { data: dupCheck } = await supabase
            .from('invoices')
            .select('invoice_number, invoice_date')
            .eq('user_id', user.id)
            .eq('invoice_number', payload.invoiceNumber);
          
          if (dupCheck && dupCheck.length > 0) {
            isDuplicate = dupCheck.some(inv => getFinancialYear(inv.invoice_date) === targetFy);
          }
        } catch (e) {}
      }
      
      if (!isDuplicate && offlineStore.invoices) {
        isDuplicate = offlineStore.invoices.some(
          inv => inv.invoiceNumber === payload.invoiceNumber && getFinancialYear(inv.invoiceDate) === targetFy
        );
      }

      if (isDuplicate) {
        return {
          data: {
            success: false,
            error: `Invoice number "${payload.invoiceNumber}" already exists in Financial Year ${targetFy}. Duplicate invoice numbers in the same financial year are prohibited under GST rules.`
          }
        };
      }

      const newInv = {
        id: 'inv_' + Date.now(),
        ...payload,
        createdAt: new Date().toISOString()
      };

      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('invoices')
            .insert({
              user_id: user.id,
              invoice_number: payload.invoiceNumber,
              invoice_date: payload.invoiceDate || toLocalISODate(),
              due_date: payload.dueDate || null,
              invoice_type: payload.invoiceType || 'TAX_INVOICE',
              currency: payload.currency || 'INR',
              customer: payload.customer || {},
              business: payload.business || {},
              items: payload.items || [],
              transport: payload.transport || {},
              export_details: payload.exportDetails || null,
              original_invoice_reference: payload.originalInvoiceReference || null,
              proforma_details: payload.proformaDetails || null,
              subtotal: parseFloat(payload.subtotal) || 0,
              flat_discount: parseFloat(payload.flatDiscount) || 0,
              total_tax: parseFloat(payload.totalTax) || 0,
              total_cgst: parseFloat(payload.totalCgst) || 0,
              total_sgst: parseFloat(payload.totalSgst) || 0,
              total_igst: parseFloat(payload.totalIgst) || 0,
              round_off: parseFloat(payload.roundOff) || 0,
              grand_total: parseFloat(payload.grandTotal) || 0,
              paid_amount: parseFloat(payload.paidAmount) || 0,
              balance_due: parseFloat(payload.balanceDue) || 0,
              status: payload.status || 'UNPAID',
              is_intra_state: payload.isIntraState !== undefined ? payload.isIntraState : true,
              notes: payload.notes || '',
              terms: payload.terms || ''
            })
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');

            // Inventory Stock Update (INV-01): PURCHASE_BILL adds stock; Sales invoices deduct stock
            if (Array.isArray(payload.items) && payload.items.length > 0) {
              const isPurchase = payload.invoiceType === 'PURCHASE_BILL';
              const shouldAdjustStock = isPurchase || (payload.reduceStock !== false && payload.invoiceType !== 'PROFORMA_INVOICE');
              if (shouldAdjustStock) {
                for (const line of payload.items) {
                  const qty = parseFloat(line.quantity) || 0;
                  if (qty <= 0) continue;
                  try {
                    const { data: dbItem } = await supabase.from('items').select('id, current_stock').eq('user_id', user.id).eq('name', line.name).single();
                    if (dbItem) {
                      const cur = parseFloat(dbItem.current_stock) || 0;
                      const updated = isPurchase ? (cur + qty) : Math.max(0, cur - qty);
                      await supabase.from('items').update({ current_stock: updated }).eq('id', dbItem.id).eq('user_id', user.id);
                    }
                  } catch (e) {}
                  const cachedIdx = (offlineStore.items || []).findIndex(it => it.id === line.id || it.name === line.name);
                  if (cachedIdx >= 0) {
                    const curLocal = parseFloat(offlineStore.items[cachedIdx].currentStock) || 0;
                    offlineStore.items[cachedIdx].currentStock = isPurchase ? (curLocal + qty) : Math.max(0, curLocal - qty);
                  }
                }
              }
            }

            const mappedInvoice = mapInvoiceFromDb(data);
            offlineStore.invoices = [mappedInvoice, ...(offlineStore.invoices || []).filter(i => i.id !== mappedInvoice.id)];
            offlineStore.dashboardSummary = null;
            saveOfflineStore(offlineStore, user);
            return { data: { success: true, data: mappedInvoice, message: 'Invoice created successfully!' } };
          }
        } catch (e) {
          console.warn('Invoice create fallback:', e);
        }
      }

      // Offline stock adjustment
      if (Array.isArray(payload.items) && payload.items.length > 0) {
        const isPurchase = payload.invoiceType === 'PURCHASE_BILL';
        const shouldAdjustStock = isPurchase || (payload.reduceStock !== false && payload.invoiceType !== 'PROFORMA_INVOICE');
        if (shouldAdjustStock) {
          for (const line of payload.items) {
            const qty = parseFloat(line.quantity) || 0;
            if (qty <= 0) continue;
            const idx = offlineStore.items.findIndex(it => it.id === line.id || it.name === line.name);
            if (idx >= 0) {
              const cur = parseFloat(offlineStore.items[idx].currentStock) || 0;
              offlineStore.items[idx].currentStock = isPurchase ? (cur + qty) : Math.max(0, cur - qty);
            }
          }
        }
      }

      offlineStore.invoices.unshift(newInv);
      saveOfflineStore(offlineStore);
      setSyncStatus('SAVED_LOCALLY');
      return { data: { success: true, data: newInv, message: 'Invoice saved locally.' } };
    }

    // 4. Submit UTR Payment
    if (url.includes('/subscription/submit-utr')) {
      if (user && supabase) {
        try {
          await supabase
            .from('subscriptions')
            .upsert({
              user_id: user.id,
              utr_number: payload.utrNumber,
              utr_submitted_at: new Date().toISOString(),
              status: 'PENDING'
            });
          setSyncStatus('SYNCED');
        } catch (e) {}
      }
      return { data: { success: true, message: 'UTR Submitted! Pending Verification.' } };
    }

    // 5. Submit Support Ticket
    if (url.includes('/contact')) {
      const ticketId = 'SUP-' + Date.now().toString(36).toUpperCase();
      const failure = { data: { success: false, error: 'Could not send your message right now. Please try again, or email us directly.' } };
      if (!supabase) return failure;
      try {
        const { error } = await supabase.from('contact_tickets').insert({
          user_id: user?.id || null,
          ticket_id: ticketId,
          name: payload.name || 'Anonymous',
          email: payload.email || '',
          phone: payload.phone || '',
          category: payload.category || 'General Support',
          subject: payload.subject || '',
          message: payload.message || '',
          status: 'OPEN'
        });
        if (error) {
          console.error('Support ticket insert failed:', error);
          return failure;
        }
      } catch (e) {
        console.error('Support ticket insert failed:', e);
        return failure;
      }
      return { data: { success: true, data: { ticketId }, message: 'Support ticket submitted successfully! Ticket ID: ' + ticketId } };
    }

    // Admin Claims Approval / Rejection
    if (url.includes('/admin/claims/approve')) {
      if (supabase) {
        try {
          await supabase
            .from('subscriptions')
            .upsert({
              user_id: payload.userId,
              is_pro: true,
              status: 'ACTIVE',
              plan: 'PRO_UNLIMITED',
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' });
        } catch (e) {}
      }
      return { data: { success: true, message: 'Claim approved!' } };
    }

    if (url.includes('/admin/claims/reject')) {
      return { data: { success: true, message: 'Claim rejected.' } };
    }

    return { data: { success: true } };
  },

  async put(url, payload = {}) {
    const user = await getAuthenticatedUser();
    const offlineStore = getOfflineStore();

    // 1. Update Profile
    if (url.includes('/profile')) {
      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('business_profiles')
            .upsert({
              user_id: user.id,
              trade_name: payload.businessName || payload.tradeName || 'My Business',
              legal_name: payload.legalName || '',
              gstin: payload.gstin || '',
              state_code: payload.stateCode || '27',
              state_name: payload.stateName || 'Maharashtra',
              phone: payload.phone || '',
              email: payload.email || user.email || '',
              address_line1: payload.addressLine1 || '',
              city: payload.city || '',
              pincode: payload.pincode || '',
              bank_name: payload.bankName || '',
              account_number: payload.accountNumber || '',
              ifsc_code: payload.ifscCode || '',
              branch_name: payload.branchName || '',
              account_name: payload.accountName || '',
              upi_id: payload.upiId || 'shop@okicici',
              default_terms: payload.defaultTerms || '',
              logo_url: payload.logoUrl || '',
              updated_at: new Date().toISOString()
            })
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const profile = mapProfileFromDb(data);
            offlineStore.profile = profile;
            saveOfflineStore(offlineStore);
            return { data: { success: true, data: profile, message: 'Profile updated successfully!' } };
          }
        } catch (e) {
          console.warn('Profile update fallback:', e);
        }
      }

      offlineStore.profile = payload;
      saveOfflineStore(offlineStore);
      setSyncStatus('SAVED_LOCALLY');
      return { data: { success: true, data: payload, message: 'Profile updated locally.' } };
    }

    // 2. Update Customer
    if (url.includes('/customers/')) {
      const custId = url.split('/').pop();
      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('customers')
            .update({
              name: payload.name,
              gstin: payload.gstin || '',
              state_code: payload.stateCode || '27',
              state_name: payload.stateName || 'Maharashtra',
              phone: payload.phone || '',
              email: payload.email || '',
              address_line1: payload.addressLine1 || '',
              city: payload.city || '',
              pincode: payload.pincode || '',
              shipping_address_line1: payload.shippingAddressLine1 || payload.addressLine1 || '',
              shipping_city: payload.shippingCity || payload.city || '',
              shipping_state_code: payload.shippingStateCode || payload.stateCode || '27',
              shipping_pincode: payload.shippingPincode || payload.pincode || '',
              updated_at: new Date().toISOString()
            })
            .eq('id', custId)
            .eq('user_id', user.id)
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mappedCust = mapCustomerFromDb(data);
            offlineStore.customers = (offlineStore.customers || []).map(c => c.id === mappedCust.id ? mappedCust : c);
            saveOfflineStore(offlineStore, user);
            return { data: { success: true, data: mappedCust, message: 'Party updated!' } };
          }
        } catch (e) {}
      }

      const idx = offlineStore.customers.findIndex(c => c.id === custId);
      if (idx !== -1) {
        offlineStore.customers[idx] = { ...offlineStore.customers[idx], ...payload };
        saveOfflineStore(offlineStore);
      }
      return { data: { success: true, message: 'Party updated.' } };
    }

    // 3. Update Item (Stock or details)
    if (url.includes('/items/')) {
      const itemId = url.split('/').pop();
      if (user && supabase) {
        try {
          const updateObj = { updated_at: new Date().toISOString() };
          if (payload.name) updateObj.name = payload.name;
          if (payload.hsnCode !== undefined) updateObj.hsn_code = payload.hsnCode;
          if (payload.price !== undefined) updateObj.price = parseFloat(payload.price) || 0;
          if (payload.purchasePrice !== undefined) updateObj.purchase_price = parseFloat(payload.purchasePrice) || 0;
          if (payload.gstRate !== undefined) updateObj.gst_rate = parseFloat(payload.gstRate) || 0;
          if (payload.uom) updateObj.uom = payload.uom;
          if (payload.currentStock !== undefined) updateObj.current_stock = parseFloat(payload.currentStock) || 0;
          if (payload.stockHistory) updateObj.stock_history = payload.stockHistory;

          const { data, error } = await supabase
            .from('items')
            .update(updateObj)
            .eq('id', itemId)
            .eq('user_id', user.id)
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mappedItem = mapItemFromDb(data);
            offlineStore.items = (offlineStore.items || []).map(i => i.id === mappedItem.id ? mappedItem : i);
            saveOfflineStore(offlineStore, user);
            return { data: { success: true, data: mappedItem, message: 'Item updated!' } };
          }
        } catch (e) {}
      }

      const idx = offlineStore.items.findIndex(i => i.id === itemId);
      if (idx !== -1) {
        offlineStore.items[idx] = { ...offlineStore.items[idx], ...payload };
        saveOfflineStore(offlineStore);
      }
      return { data: { success: true, message: 'Item updated.' } };
    }

    // 4. Update Invoice
    if (url.includes('/invoices/')) {
      const invId = url.split('/').pop();
      if (user && supabase) {
        try {
          const { data, error } = await supabase
            .from('invoices')
            .update({
              status: payload.status,
              paid_amount: parseFloat(payload.paidAmount) || 0,
              balance_due: parseFloat(payload.balanceDue) || 0,
              updated_at: new Date().toISOString()
            })
            .eq('id', invId)
            .eq('user_id', user.id)
            .select()
            .single();

          if (!error && data) {
            setSyncStatus('SYNCED');
            const mappedInv = mapInvoiceFromDb(data);
            offlineStore.invoices = (offlineStore.invoices || []).map(i => (i.id === mappedInv.id || i.invoiceNumber === mappedInv.invoiceNumber) ? mappedInv : i);
            offlineStore.dashboardSummary = null;
            saveOfflineStore(offlineStore, user);
            return { data: { success: true, data: mappedInv, message: 'Invoice updated!' } };
          }
        } catch (e) {}
      }

      const idx = offlineStore.invoices.findIndex(i => i.id === invId || i.invoiceNumber === invId);
      if (idx !== -1) {
        offlineStore.invoices[idx] = { ...offlineStore.invoices[idx], ...payload };
        saveOfflineStore(offlineStore);
      }
      return { data: { success: true, message: 'Invoice updated.' } };
    }

    // 5. Admin User Pro Status Update
    if (url.includes('/admin/users/update-pro')) {
      if (supabase) {
        try {
          await supabase
            .from('subscriptions')
            .upsert({
              user_id: payload.userId,
              is_pro: payload.isPro,
              status: payload.isPro ? 'ACTIVE' : 'EXPIRED',
              plan: payload.isPro ? 'PRO_UNLIMITED' : 'FREE_TRIAL',
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' });
        } catch (e) {}
      }
      return { data: { success: true, message: 'User status updated.' } };
    }

    // 6. Admin Extend Trial
    if (url.includes('/admin/users/extend-trial')) {
      if (supabase) {
        try {
          const extensionDays = payload.days || 15;
          const newEndDate = new Date(Date.now() + extensionDays * 86400000).toISOString();
          await supabase
            .from('subscriptions')
            .upsert({
              user_id: payload.userId,
              is_pro: false,
              status: 'ACTIVE',
              plan: 'FREE_TRIAL',
              trial_end_date: newEndDate,
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id' });
        } catch (e) {}
      }
      return { data: { success: true, message: `Free access extended by ${payload.days || 15} days.` } };
    }

    return { data: { success: true } };
  },

  async delete(url) {
    const user = await getAuthenticatedUser();
    const offlineStore = getOfflineStore();
    const id = url.split('/').pop();

    // Admin User Deletion (Owner Control Panel)
    if (url.includes('/admin/users/')) {
      const result = await deleteAdminUserInSupabase(supabase, id, { currentUser: user });
      return { data: result };
    }

    // Account Deletion & Right to Erasure under DPDP Act 2023 (DPDP-01)
    if (url.includes('/account') || url.includes('/profile/erase')) {
      if (user && supabase) {
        try {
          await supabase.from('invoices').delete().eq('user_id', user.id);
          await supabase.from('customers').delete().eq('user_id', user.id);
          await supabase.from('items').delete().eq('user_id', user.id);
          await supabase.from('subscriptions').delete().eq('user_id', user.id);
          await supabase.from('business_profiles').delete().eq('user_id', user.id);
          await supabase.from('contact_tickets').delete().eq('user_id', user.id);
          await supabase.auth.signOut();
        } catch (e) {
          console.warn('Account deletion error:', e);
        }
      }
      localStorage.removeItem('gstbillo_guest_cache_v1');
      localStorage.removeItem('gstbillo_offline_cache_v1');
      localStorage.removeItem('billvyapar_cloud_db_v2');
      localStorage.removeItem('billvyapar_offline_cache_v3');
      lastDetectedUser = null;
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith('gstbillo_') || k.startsWith('billvyapar_') || k.startsWith('sb-')) localStorage.removeItem(k);
      });
      return { data: { success: true, message: 'Your account and all associated GST records have been permanently erased.' } };
    }

    if (url.includes('/customers/')) {
      if (user && supabase) {
        try {
          await supabase.from('customers').delete().eq('id', id).eq('user_id', user.id);
          setSyncStatus('SYNCED');
        } catch (e) {}
      }
      offlineStore.customers = offlineStore.customers.filter(c => c.id !== id);
      saveOfflineStore(offlineStore);
      return { data: { success: true, message: 'Party deleted.' } };
    }

    if (url.includes('/items/')) {
      if (user && supabase) {
        try {
          await supabase.from('items').delete().eq('id', id).eq('user_id', user.id);
          setSyncStatus('SYNCED');
        } catch (e) {}
      }
      offlineStore.items = offlineStore.items.filter(i => i.id !== id);
      saveOfflineStore(offlineStore);
      return { data: { success: true, message: 'Item deleted.' } };
    }

    if (url.includes('/invoices/')) {
      if (user && supabase) {
        try {
          await supabase.from('invoices').delete().eq('id', id).eq('user_id', user.id);
          setSyncStatus('SYNCED');
        } catch (e) {}
      }
      offlineStore.invoices = offlineStore.invoices.filter(i => i.id !== id && i.invoiceNumber !== id);
      offlineStore.dashboardSummary = null;
      saveOfflineStore(offlineStore, user);
      return { data: { success: true, message: 'Invoice deleted.' } };
    }

    return { data: { success: true } };
  }
};

export default api;
