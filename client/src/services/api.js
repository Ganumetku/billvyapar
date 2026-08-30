import axios from 'axios';
import { auth } from '../config/firebase';
import { supabase, isSupabaseConfigured } from './supabase';
import { getTenantId } from '../utils/tenant';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Helper for local persistent store mirror
function getLocalStore() {
  try {
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    const store = raw ? JSON.parse(raw) : { profiles: {}, items: {}, customers: {}, invoices: {}, counters: {} };

    const tenantId = getTenantId();
    const doublePrefixed = 'user_' + tenantId;

    ['invoices', 'customers', 'items', 'profiles'].forEach(entity => {
      if (!store[entity]) store[entity] = {};

      const currentData = store[entity][tenantId];
      const isEmptyCurrent = Array.isArray(currentData) ? currentData.length === 0 : !currentData;

      if (isEmptyCurrent) {
        if (store[entity][doublePrefixed] && (Array.isArray(store[entity][doublePrefixed]) ? store[entity][doublePrefixed].length > 0 : Boolean(store[entity][doublePrefixed]))) {
          store[entity][tenantId] = store[entity][doublePrefixed];
        } else if (tenantId !== 'default_tenant' && store[entity]['default_tenant'] && (Array.isArray(store[entity]['default_tenant']) ? store[entity]['default_tenant'].length > 0 : Boolean(store[entity]['default_tenant']))) {
          store[entity][tenantId] = store[entity]['default_tenant'];
        }
      }
    });

    return store;
  } catch (e) {
    return { profiles: {}, items: {}, customers: {}, invoices: {}, counters: {} };
  }
}

// Background Supabase Sync Helper
async function syncToSupabase(table, action, data, tenantId) {
  if (!isSupabaseConfigured() || !supabase) return;
  try {
    if (table === 'invoices') {
      if (action === 'upsert' && data) {
        await supabase.from('invoices').upsert({
          user_id: tenantId,
          invoice_number: data.invoiceNumber || 'INV-001',
          invoice_date: data.invoiceDate || new Date().toISOString().split('T')[0],
          due_date: data.dueDate || null,
          customer: data.customer || {},
          business: data.business || {},
          items: data.items || [],
          transport: data.transport || {},
          subtotal: parseFloat(data.subtotal) || 0,
          flat_discount: parseFloat(data.flatDiscount) || 0,
          total_tax: parseFloat(data.totalTax) || 0,
          total_cgst: parseFloat(data.totalCgst) || 0,
          total_sgst: parseFloat(data.totalSgst) || 0,
          total_igst: parseFloat(data.totalIgst) || 0,
          round_off: parseFloat(data.roundOff) || 0,
          grand_total: parseFloat(data.grandTotal) || 0,
          status: data.status || 'UNPAID',
          is_intra_state: data.isIntraState !== undefined ? data.isIntraState : true,
          notes: data.notes || '',
          terms: data.terms || ''
        });
      } else if (action === 'delete' && data) {
        await supabase.from('invoices').delete().eq('invoice_number', data);
      }
    } else if (table === 'customers') {
      if (action === 'upsert' && data) {
        await supabase.from('customers').upsert({
          user_id: tenantId,
          name: data.name,
          gstin: data.gstin || '',
          state_code: data.stateCode || '27',
          state_name: data.stateName || 'Maharashtra',
          phone: data.phone || '',
          email: data.email || '',
          address_line1: data.addressLine1 || '',
          city: data.city || '',
          pincode: data.pincode || ''
        });
      } else if (action === 'delete' && data) {
        await supabase.from('customers').delete().eq('id', data);
      }
    } else if (table === 'items') {
      if (action === 'upsert' && data) {
        await supabase.from('items').upsert({
          user_id: tenantId,
          name: data.name,
          hsn_code: data.hsnCode || '',
          price: parseFloat(data.price) || 0,
          gst_rate: parseFloat(data.gstRate) || 18,
          uom: data.uom || 'Pcs'
        });
      } else if (action === 'delete' && data) {
        await supabase.from('items').delete().eq('id', data);
      }
    } else if (table === 'business_profiles') {
      if (action === 'upsert' && data) {
        await supabase.from('business_profiles').upsert({
          user_id: tenantId,
          trade_name: data.tradeName || data.businessName || 'Business',
          legal_name: data.legalName || '',
          gstin: data.gstin || '',
          state_code: data.stateCode || '27',
          state_name: data.stateName || 'Maharashtra',
          phone: data.phone || '',
          email: data.email || '',
          address_line1: data.addressLine1 || '',
          city: data.city || '',
          pincode: data.pincode || '',
          bank_name: data.bankName || '',
          account_number: data.accountNumber || '',
          ifsc_code: data.ifscCode || '',
          branch_name: data.branchName || '',
          upi_id: data.upiId || 'shop@okicici',
          default_terms: data.defaultTerms || '',
          logo_url: data.logoUrl || ''
        });
      }
    }
  } catch (err) {
    console.warn('Supabase async sync notice:', err);
  }
}

function saveLocalStore(store) {
  try {
    localStorage.setItem('billvyapar_cloud_db_v2', JSON.stringify(store));
  } catch (e) {
    console.warn('LocalStorage save warning:', e);
  }
}

function getActiveUserSession() {
  try {
    const raw = localStorage.getItem('gst_app_active_session');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

function getTenantIdFromToken() {
  return getTenantId();
}

function getInvoiceGrandTotal(inv) {
  if (!inv) return 0;
  if (inv.grandTotal !== undefined && inv.grandTotal !== null && !isNaN(inv.grandTotal) && Number(inv.grandTotal) > 0) {
    return Number(inv.grandTotal);
  }
  let sum = 0;
  if (inv.items && Array.isArray(inv.items)) {
    inv.items.forEach(item => {
      const qty = parseFloat(item.quantity) || 0;
      const rate = parseFloat(item.rate) || 0;
      const gstRate = parseFloat(item.gstRate) || 0;
      const taxable = item.taxableValue !== undefined ? parseFloat(item.taxableValue) : (qty * rate);
      const tax = item.itemTotal !== undefined ? (parseFloat(item.itemTotal) - taxable) : (taxable * (gstRate / 100));
      const total = item.itemTotal !== undefined ? parseFloat(item.itemTotal) : (taxable + tax);
      sum += total;
    });
  }
  return Math.round(sum);
}

function calculateStatsFromInvoices(invoices = []) {
  let totalRevenue = 0;
  let totalGstCollected = 0;
  let totalIgst = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let unpaidAmount = 0;
  let unpaidCount = 0;

  invoices.forEach(inv => {
    const grandTotal = getInvoiceGrandTotal(inv);
    const status = inv.status || 'UNPAID';
    totalRevenue += grandTotal;

    if (inv.items && Array.isArray(inv.items)) {
      inv.items.forEach(item => {
        const cgst = parseFloat(item.cgst) || 0;
        const sgst = parseFloat(item.sgst) || 0;
        const igst = parseFloat(item.igst) || 0;
        totalCgst += cgst;
        totalSgst += sgst;
        totalIgst += igst;
        totalGstCollected += (cgst + sgst + igst);
      });
    }

    if (status !== 'PAID') {
      unpaidAmount += grandTotal;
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

function calculateGstr1FromInvoices(invoices = [], selectedMonth = '') {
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
    const grandTotal = getInvoiceGrandTotal(inv);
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

// Request Interceptor to attach Authorization Token
api.interceptors.request.use(async (config) => {
  try {
    if (auth && auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      const demoToken = localStorage.getItem('demo_token');
      if (demoToken) {
        config.headers.Authorization = `Bearer ${demoToken}`;
      } else {
        delete config.headers.Authorization;
      }
    }
  } catch (error) {
    console.error("Token attachment error:", error);
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response Interceptor for Fail-Safe Persistent Data Backup & Hydration on Serverless/Vercel
api.interceptors.response.use((response) => {
  const url = response.config.url || '';
  const method = (response.config.method || 'get').toLowerCase();
  const tenantId = getTenantIdFromToken();
  const localStore = getLocalStore();

  if (!localStore.profiles[tenantId]) localStore.profiles[tenantId] = null;
  if (!localStore.items[tenantId]) localStore.items[tenantId] = [];
  if (!localStore.customers[tenantId]) localStore.customers[tenantId] = [];
  if (!localStore.invoices[tenantId]) localStore.invoices[tenantId] = [];
  if (!localStore.counters[tenantId]) localStore.counters[tenantId] = 0;

  // Intercept & Hydrate Reports / Dashboard Stats
  if (url.includes('/reports/dashboard-stats')) {
    const userInvoices = localStore.invoices[tenantId] || [];
    if (userInvoices.length > 0 || !response.data?.data?.totalInvoices) {
      const calculatedStats = calculateStatsFromInvoices(userInvoices);
      response.data = { success: true, data: calculatedStats };
    }
  }

  if (url.includes('/reports/gstr1')) {
    const userInvoices = localStore.invoices[tenantId] || [];
    const urlObj = new URL('http://dummy.com' + url);
    const monthParam = urlObj.searchParams.get('month') || '';
    if (userInvoices.length > 0 || !response.data?.data?.totalInvoices) {
      const calculatedGstr1 = calculateGstr1FromInvoices(userInvoices, monthParam);
      response.data = { success: true, data: calculatedGstr1 };
    }
  }

  // Intercept & Mirror Profile
  if (url.includes('/profile')) {
    if (method === 'put' && response.data?.success && response.data?.data) {
      localStore.profiles[tenantId] = response.data.data;
      saveLocalStore(localStore);
    } else if (method === 'get') {
      if (!response.data?.data && localStore.profiles[tenantId]) {
        response.data = { success: true, data: localStore.profiles[tenantId] };
      } else if (response.data?.data) {
        localStore.profiles[tenantId] = response.data.data;
        saveLocalStore(localStore);
      }
    }
  }

  // Intercept & Mirror Items
  if (url.includes('/items')) {
    if (method === 'post' && response.data?.success && response.data?.data) {
      localStore.items[tenantId].unshift(response.data.data);
      saveLocalStore(localStore);
    } else if (method === 'put' && response.data?.success && response.data?.data) {
      const index = localStore.items[tenantId].findIndex(i => i.id === response.data.data.id);
      if (index !== -1) localStore.items[tenantId][index] = response.data.data;
      saveLocalStore(localStore);
    } else if (method === 'delete' && response.data?.success) {
      const idToDelete = url.split('/').pop();
      localStore.items[tenantId] = localStore.items[tenantId].filter(i => i.id !== idToDelete);
      saveLocalStore(localStore);
    } else if (method === 'get') {
      if ((!response.data?.data || response.data.data.length === 0) && localStore.items[tenantId].length > 0) {
        response.data = { success: true, data: localStore.items[tenantId] };
      } else if (response.data?.data && response.data.data.length > 0) {
        localStore.items[tenantId] = response.data.data;
        saveLocalStore(localStore);
      }
    }
  }

  // Intercept & Mirror Customers
  if (url.includes('/customers')) {
    if (method === 'post' && response.data?.success && response.data?.data) {
      localStore.customers[tenantId].unshift(response.data.data);
      saveLocalStore(localStore);
    } else if (method === 'put' && response.data?.success && response.data?.data) {
      const index = localStore.customers[tenantId].findIndex(c => c.id === response.data.data.id);
      if (index !== -1) localStore.customers[tenantId][index] = response.data.data;
      saveLocalStore(localStore);
    } else if (method === 'delete' && response.data?.success) {
      const idToDelete = url.split('/').pop();
      localStore.customers[tenantId] = localStore.customers[tenantId].filter(c => c.id !== idToDelete);
      saveLocalStore(localStore);
    } else if (method === 'get') {
      if ((!response.data?.data || response.data.data.length === 0) && localStore.customers[tenantId].length > 0) {
        response.data = { success: true, data: localStore.customers[tenantId] };
      } else if (response.data?.data && response.data.data.length > 0) {
        localStore.customers[tenantId] = response.data.data;
        saveLocalStore(localStore);
      }
    }
  }

  // Intercept & Mirror Invoices
  if (url.includes('/invoices')) {
    if (url.includes('/next-number')) {
      const currentCount = localStore.invoices[tenantId].length + 1;
      const year = new Date().getFullYear();
      const padded = String(currentCount).padStart(4, '0');
      const nextNum = `INV-${year}-${padded}`;
      response.data = { success: true, nextInvoiceNumber: nextNum, count: currentCount };
    } else if (method === 'post' && response.data?.success && response.data?.data) {
      localStore.invoices[tenantId].unshift(response.data.data);
      saveLocalStore(localStore);
    } else if (method === 'put' && response.data?.success) {
      const invId = url.split('/').pop();
      const body = JSON.parse(response.config.data || '{}');
      const index = localStore.invoices[tenantId].findIndex(i => i.id === invId || i.invoiceNumber === invId);
      if (index !== -1) {
        localStore.invoices[tenantId][index] = { ...localStore.invoices[tenantId][index], ...body };
        saveLocalStore(localStore);
      }
    } else if (method === 'delete' && response.data?.success) {
      const idToDelete = url.split('/').pop();
      localStore.invoices[tenantId] = localStore.invoices[tenantId].filter(i => i.id !== idToDelete && i.invoiceNumber !== idToDelete);
      saveLocalStore(localStore);
    } else if (method === 'get') {
      if ((!response.data?.data || response.data.data.length === 0) && localStore.invoices[tenantId].length > 0) {
        response.data = { success: true, data: localStore.invoices[tenantId] };
      } else if (response.data?.data && response.data.data.length > 0) {
        localStore.invoices[tenantId] = response.data.data;
        saveLocalStore(localStore);
      }
    }
  }

  return response;
}, async (error) => {
  // Fail-Safe Offline/Serverless Fallback for Vercel
  const config = error.config || {};
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();
  const tenantId = getTenantIdFromToken();
  const localStore = getLocalStore();

  if (!localStore.profiles[tenantId]) localStore.profiles[tenantId] = null;
  if (!localStore.items[tenantId]) localStore.items[tenantId] = [];
  if (!localStore.customers[tenantId]) localStore.customers[tenantId] = [];
  if (!localStore.invoices[tenantId]) localStore.invoices[tenantId] = [];

  const userProfiles = localStore.profiles[tenantId];
  const userItems = localStore.items[tenantId];
  const userCustomers = localStore.customers[tenantId];
  const userInvoices = localStore.invoices[tenantId];

  if (url.includes('/subscription/status')) {
    if (!localStore.subscriptions) localStore.subscriptions = {};
    let sub = localStore.subscriptions[tenantId];
    if (!sub) {
      const now = new Date();
      sub = {
        plan: 'FREE_TRIAL',
        status: 'ACTIVE',
        trialStartDate: now.toISOString(),
        trialEndDate: new Date(now.getTime() + 15 * 86400000).toISOString(),
        isPro: false
      };
      localStore.subscriptions[tenantId] = sub;
      saveLocalStore(localStore);
    }
    const nowMs = Date.now();
    const trialEndMs = new Date(sub.trialEndDate || Date.now()).getTime();
    const daysRemaining = Math.max(0, Math.ceil((trialEndMs - nowMs) / (1000 * 60 * 60 * 24)));
    const isTrialExpired = !sub.isPro && daysRemaining <= 0;
    const isPro = Boolean(sub.isPro);
    const pendingClaim = (localStore.paymentClaims || []).find(c => c.userId === tenantId && c.status === 'PENDING');

    return Promise.resolve({
      data: {
        success: true,
        data: {
          ...sub,
          isPro,
          daysRemaining,
          isTrialExpired,
          pendingClaim: pendingClaim || null,
          planName: isPro ? 'Pro Unlimited Plan' : (pendingClaim ? 'Payment Under Verification' : (isTrialExpired ? 'Trial Expired' : `15-Day Free Trial (${daysRemaining} days left)`))
        }
      }
    });
  }

  if (url.includes('/subscription/submit-utr')) {
    const payload = JSON.parse(config.data || '{}');
    const sessionUser = getActiveUserSession();
    const userEmail = (sessionUser?.email || localStore.lastUserEmail || '').toLowerCase().trim();
    const targetTenantId = userEmail ? ('user_' + btoa(userEmail).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)) : tenantId;
    
    const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
    const dbUser = userEmail ? usersDb[userEmail] : null;
    const userProfiles = localStore.profiles[targetTenantId];
    const businessName = dbUser?.businessName || userProfiles?.business_name || 'Business Owner';

    const claim = {
      id: 'utr_' + Date.now(),
      userId: targetTenantId,
      email: userEmail || 'user@billvyapar.app',
      businessName: businessName,
      utrNumber: payload.utrNumber,
      amount: payload.amount || 49,
      submittedAt: new Date().toISOString(),
      status: 'PENDING'
    };

    if (!localStore.paymentClaims) localStore.paymentClaims = [];
    localStore.paymentClaims = localStore.paymentClaims.filter(c => 
      c.userId !== targetTenantId && (c.email || '').toLowerCase() !== userEmail && c.status !== 'PENDING'
    );
    localStore.paymentClaims.unshift(claim);
    saveLocalStore(localStore);

    // Save to shared localStorage key (works on same domain / multi-tab / same device)
    try {
      const existingShared = JSON.parse(localStorage.getItem('gst_app_global_claims_v2') || '[]');
      const updatedShared = [claim, ...existingShared.filter(c => 
        c.userId !== targetTenantId && (c.email || '').toLowerCase() !== userEmail && c.status !== 'PENDING'
      )];
      localStorage.setItem('gst_app_global_claims_v2', JSON.stringify(updatedShared));
    } catch (e) {}

    // Async sync to Supabase cloud DB (Real-time Cloud Sync for ALL Devices & Browsers!)
    if (isSupabaseConfigured() && supabase && userEmail) {
      try {
        const { data: updatedRows } = await supabase
          .from('business_profiles')
          .update({
            account_number: payload.utrNumber,
            bank_name: 'PENDING_UTR',
            default_terms: JSON.stringify(claim)
          })
          .eq('email', userEmail)
          .select('*');

        if (!updatedRows || updatedRows.length === 0) {
          await supabase.from('business_profiles').insert({
            user_id: targetTenantId,
            email: userEmail,
            trade_name: businessName,
            account_number: payload.utrNumber,
            bank_name: 'PENDING_UTR',
            default_terms: JSON.stringify(claim)
          });
        }
      } catch (err) {
        console.warn('Supabase claim sync warning:', err);
      }
    }

    return Promise.resolve({
      data: {
        success: true,
        data: claim,
        message: '🎉 UTR Submitted! Pending Owner Verification.'
      }
    });
  }

  if (url.includes('/admin/claims/approve')) {
    const payload = JSON.parse(config.data || '{}');
    const claimId = payload.claimId;
    if (!localStore.paymentClaims) localStore.paymentClaims = [];
    
    const claim = localStore.paymentClaims.find(c => c.id === claimId || c.userId === payload.userId || (c.email && c.email.toLowerCase() === (payload.email || '').toLowerCase()));
    if (claim) {
      claim.status = 'APPROVED';
      claim.approvedAt = new Date().toISOString();
    }

    // Activate Pro Plan for this user
    const targetUid = payload.userId || (claim ? claim.userId : null);
    const targetEmail = payload.email || claim?.email;

    if (targetUid) {
      if (!localStore.subscriptions) localStore.subscriptions = {};
      localStore.subscriptions[targetUid] = {
        plan: 'PRO_UNLIMITED',
        status: 'ACTIVE',
        isPro: true,
        activatedAt: new Date().toISOString()
      };
    }
    saveLocalStore(localStore);

    // Update shared claims store
    try {
      const existingShared = JSON.parse(localStorage.getItem('gst_app_global_claims_v2') || '[]');
      existingShared.forEach(c => {
        if (c.id === claimId || c.userId === payload.userId || (c.email && c.email.toLowerCase() === (targetEmail || '').toLowerCase())) {
          c.status = 'APPROVED';
          c.approvedAt = new Date().toISOString();
        }
      });
      localStorage.setItem('gst_app_global_claims_v2', JSON.stringify(existingShared));
    } catch (e) {}

    // Update Supabase Cloud DB
    if (isSupabaseConfigured() && supabase) {
      try {
        if (targetEmail) {
          await supabase
            .from('business_profiles')
            .update({
              ifsc_code: 'APPROVED',
              bank_name: 'PRO_ACTIVE'
            })
            .eq('email', targetEmail.toLowerCase().trim());
        }
      } catch (err) {
        console.warn('Supabase approve sync warning:', err);
      }
    }

    return Promise.resolve({ data: { success: true, message: '🎉 Payment Approved & Pro Plan Activated!' } });
  }

  if (url.includes('/admin/claims/reject')) {
    const payload = JSON.parse(config.data || '{}');
    const claimId = payload.claimId;
    if (!localStore.paymentClaims) localStore.paymentClaims = [];
    
    const claim = localStore.paymentClaims.find(c => c.id === claimId || c.userId === payload.userId);
    if (claim) {
      claim.status = 'REJECTED';
      claim.rejectedAt = new Date().toISOString();
      saveLocalStore(localStore);
    }

    return Promise.resolve({ data: { success: true, message: 'Payment claim rejected.' } });
  }

  if (url.includes('/admin/claims')) {
    const localStore = getLocalStore();
    if (!localStore.paymentClaims) localStore.paymentClaims = [];
    
    let allClaimsMap = {};
    
    // 1. Local claims
    localStore.paymentClaims.forEach(c => {
      if (c && (c.email || c.userId)) {
        const key = (c.email || c.userId).toLowerCase().trim();
        allClaimsMap[key] = c;
      }
    });

    // 2. Shared localStorage claims
    try {
      const shared = JSON.parse(localStorage.getItem('gst_app_global_claims_v2') || '[]');
      shared.forEach(c => {
        if (c && (c.email || c.userId)) {
          const key = (c.email || c.userId).toLowerCase().trim();
          allClaimsMap[key] = c;
        }
      });
    } catch (e) {}

    // 3. Supabase Cloud DB claims
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: cloudProfiles } = await supabase.from('business_profiles').select('*');
        if (cloudProfiles && Array.isArray(cloudProfiles)) {
          cloudProfiles.forEach(p => {
            if (p.account_number && p.account_number.length >= 6) {
              let claimData = null;
              try {
                if (p.default_terms && p.default_terms.startsWith('{')) {
                  claimData = JSON.parse(p.default_terms);
                }
              } catch (e) {}

              const email = (p.email || claimData?.email || '').toLowerCase().trim();
              const uid = p.user_id || claimData?.userId || (email ? ('user_' + btoa(email).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)) : 'unknown');
              const key = email || uid;
              const isApproved = p.ifsc_code === 'APPROVED' || localStore.subscriptions[uid]?.isPro;

              allClaimsMap[key] = {
                id: claimData?.id || ('utr_' + uid),
                userId: uid,
                email: email || uid,
                businessName: p.trade_name || claimData?.businessName || 'Business Owner',
                utrNumber: p.account_number,
                amount: claimData?.amount || 49,
                submittedAt: p.updated_at || claimData?.submittedAt || new Date().toISOString(),
                status: isApproved ? 'APPROVED' : (claimData?.status || 'PENDING')
              };
            }
          });
        }
      } catch (err) {
        console.warn('Supabase claims fetch warning:', err);
      }
    }

    const mergedClaims = Object.values(allClaimsMap);

    return Promise.resolve({
      data: {
        success: true,
        data: mergedClaims
      }
    });
  }

  if (url.includes('/subscription/activate')) {
    if (!localStore.subscriptions) localStore.subscriptions = {};
    const activatedSub = {
      plan: 'PRO_UNLIMITED',
      status: 'ACTIVE',
      isPro: true,
      activatedAt: new Date().toISOString()
    };
    localStore.subscriptions[tenantId] = activatedSub;
    saveLocalStore(localStore);
    return Promise.resolve({
      data: {
        success: true,
        data: activatedSub,
        message: '🎉 Pro Subscription Activated Successfully!'
      }
    });
  }

  if (url.includes('/admin/users/update-pro')) {
    const payload = JSON.parse(config.data || '{}');
    const targetUid = payload.userId || tenantId;
    if (!localStore.subscriptions[targetUid]) localStore.subscriptions[targetUid] = {};
    localStore.subscriptions[targetUid].isPro = payload.isPro;
    saveLocalStore(localStore);

    if (isSupabaseConfigured() && supabase && targetUid) {
      try {
        await supabase.from('business_profiles').upsert({
          user_id: targetUid,
          ifsc_code: payload.isPro ? 'APPROVED' : 'TRIAL',
          bank_name: payload.isPro ? 'PRO_ACTIVE' : 'FREE_TRIAL'
        });
      } catch (err) {}
    }

    return Promise.resolve({ data: { success: true, message: 'Pro status updated' } });
  }

  if (url.includes('/admin/users/extend-trial')) {
    const payload = JSON.parse(config.data || '{}');
    const targetUid = payload.userId || tenantId;
    if (!localStore.subscriptions[targetUid]) localStore.subscriptions[targetUid] = {};
    const curEnd = new Date(localStore.subscriptions[targetUid].trialEndDate || Date.now());
    curEnd.setDate(curEnd.getDate() + (payload.days || 15));
    localStore.subscriptions[targetUid].trialEndDate = curEnd.toISOString();
    localStore.subscriptions[targetUid].isPro = false;
    saveLocalStore(localStore);
    return Promise.resolve({ data: { success: true, message: 'Trial extended' } });
  }

  if (url.includes('/admin/users')) {
    const usersDb = JSON.parse(localStorage.getItem('gst_app_users_db') || '{}');
    const localStore = getLocalStore();
    if (!localStore.subscriptions) localStore.subscriptions = {};

    let cloudUsersMap = {};
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data: cloudProfiles } = await supabase.from('business_profiles').select('*');
        if (cloudProfiles && Array.isArray(cloudProfiles)) {
          cloudProfiles.forEach(p => {
            if (p.email) {
              const norm = p.email.toLowerCase().trim();
              cloudUsersMap[norm] = {
                uid: p.user_id || ('user_' + btoa(norm).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16)),
                email: norm,
                phone: p.phone || '',
                businessName: p.trade_name || p.legal_name || 'Business Owner',
                createdAt: p.created_at || new Date().toISOString()
              };
            }
          });
        }
      } catch (err) {
        console.warn('Supabase admin users fetch warning:', err);
      }
    }

    const mergedUsersMap = { ...cloudUsersMap };
    Object.keys(usersDb).forEach(email => {
      const norm = email.toLowerCase().trim();
      mergedUsersMap[norm] = {
        ...mergedUsersMap[norm],
        ...usersDb[email]
      };
    });

    const userEmails = Object.keys(mergedUsersMap);
    const usersData = [];

    userEmails.forEach(email => {
      const user = mergedUsersMap[email];
      const uid = user.uid || ('user_' + btoa(email.toLowerCase()).replace(/[^a-zA-Z0-9]/g, '').substring(0, 16));
      let sub = localStore.subscriptions[uid];
      if (!sub) {
        const now = new Date(user.createdAt || Date.now());
        sub = {
          plan: 'FREE_TRIAL',
          status: 'ACTIVE',
          trialStartDate: now.toISOString(),
          trialEndDate: new Date(now.getTime() + 15 * 86400000).toISOString(),
          isPro: false
        };
        localStore.subscriptions[uid] = sub;
      }
      const nowMs = Date.now();
      const trialEndMs = new Date(sub.trialEndDate || Date.now()).getTime();
      const daysRemaining = Math.max(0, Math.ceil((trialEndMs - nowMs) / (1000 * 60 * 60 * 24)));
      const isTrialExpired = !sub.isPro && daysRemaining <= 0;

      usersData.push({
        userId: uid,
        email: email,
        phone: user.phone || '',
        businessName: user.businessName || 'Business Owner',
        createdAt: user.createdAt || sub.trialStartDate || new Date().toISOString(),
        ...sub,
        daysRemaining,
        isTrialExpired
      });
    });

    if (usersData.length === 0) {
      const now = new Date();
      usersData.push({
        userId: tenantId,
        email: 'owner@billvyapar.com',
        businessName: 'BillVyapar Store',
        createdAt: now.toISOString(),
        plan: 'FREE_TRIAL',
        status: 'ACTIVE',
        trialStartDate: now.toISOString(),
        trialEndDate: new Date(now.getTime() + 15 * 86400000).toISOString(),
        isPro: true,
        daysRemaining: 15,
        isTrialExpired: false
      });
    }

    saveLocalStore(localStore);
    return Promise.resolve({ data: { success: true, data: usersData } });
  }

  // Handling Fallback Reads
  if (url.includes('/reports/dashboard-stats')) {
    const stats = calculateStatsFromInvoices(userInvoices);
    return Promise.resolve({ data: { success: true, data: stats } });
  }

  if (url.includes('/reports/gstr1')) {
    const urlObj = new URL('http://dummy.com' + url);
    const monthParam = urlObj.searchParams.get('month') || '';
    const gstr1 = calculateGstr1FromInvoices(userInvoices, monthParam);
    return Promise.resolve({ data: { success: true, data: gstr1 } });
  }

  if (url.includes('/profile') && method === 'get') {
    return Promise.resolve({ data: { success: true, data: userProfiles } });
  }
  if (url.includes('/items') && method === 'get') {
    return Promise.resolve({ data: { success: true, data: userItems } });
  }
  if (url.includes('/customers') && method === 'get') {
    return Promise.resolve({ data: { success: true, data: userCustomers } });
  }
  if (url.includes('/invoices')) {
    if (url.includes('/next-number')) {
      const currentCount = userInvoices.length + 1;
      const year = new Date().getFullYear();
      const padded = String(currentCount).padStart(4, '0');
      const nextNum = `INV-${year}-${padded}`;
      return Promise.resolve({ data: { success: true, nextInvoiceNumber: nextNum, count: currentCount } });
    }
    if (method === 'get') {
      return Promise.resolve({ data: { success: true, data: userInvoices } });
    }
  }

  // Handling Fallback Writes (POST/PUT/DELETE)
  if (method === 'post' || method === 'put' || method === 'delete') {
    try {
      const payload = JSON.parse(config.data || '{}');

      if (url.includes('/invoices')) {
        const invId = url.split('/').pop();
        if (method === 'post') {
          const newInv = {
            id: 'inv_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
            ...payload,
            createdAt: new Date().toISOString()
          };
          userInvoices.unshift(newInv);
          localStore.invoices[tenantId] = userInvoices;
          saveLocalStore(localStore);
          return Promise.resolve({ data: { success: true, data: newInv, message: 'Invoice created successfully!' } });
        }
        if (method === 'put') {
          const index = userInvoices.findIndex(i => i.id === invId || i.invoiceNumber === invId);
          if (index !== -1) {
            userInvoices[index] = { ...userInvoices[index], ...payload };
            localStore.invoices[tenantId] = userInvoices;
            saveLocalStore(localStore);
            return Promise.resolve({ data: { success: true, data: userInvoices[index], message: 'Invoice updated!' } });
          }
        }
        if (method === 'delete') {
          localStore.invoices[tenantId] = userInvoices.filter(i => i.id !== invId && i.invoiceNumber !== invId);
          saveLocalStore(localStore);
          return Promise.resolve({ data: { success: true, message: 'Invoice deleted!' } });
        }
      }

      if (url.includes('/profile') && method === 'put') {
        localStore.profiles[tenantId] = payload;
        saveLocalStore(localStore);
        return Promise.resolve({ data: { success: true, data: payload, message: 'Profile updated successfully!' } });
      }

      if (url.includes('/items')) {
        const itemId = url.split('/').pop();
        if (method === 'post') {
          const newItem = { id: 'item_' + Date.now(), ...payload };
          userItems.unshift(newItem);
          localStore.items[tenantId] = userItems;
          saveLocalStore(localStore);
          return Promise.resolve({ data: { success: true, data: newItem, message: 'Item created successfully!' } });
        }
        if (method === 'delete') {
          localStore.items[tenantId] = userItems.filter(i => i.id !== itemId);
          saveLocalStore(localStore);
          return Promise.resolve({ data: { success: true, message: 'Item deleted!' } });
        }
      }

      if (url.includes('/customers')) {
        const custId = url.split('/').pop();
        if (method === 'post') {
          const newCust = { id: 'cust_' + Date.now(), ...payload };
          userCustomers.unshift(newCust);
          localStore.customers[tenantId] = userCustomers;
          saveLocalStore(localStore);
          return Promise.resolve({ data: { success: true, data: newCust, message: 'Customer created successfully!' } });
        }
        if (method === 'put') {
          const index = userCustomers.findIndex(c => c.id === custId);
          if (index !== -1) {
            userCustomers[index] = { ...userCustomers[index], ...payload, id: custId };
            localStore.customers[tenantId] = userCustomers;
            saveLocalStore(localStore);
            return Promise.resolve({ data: { success: true, data: userCustomers[index], message: 'Customer updated successfully!' } });
          }
          return Promise.resolve({ data: { success: true, data: { id: custId, ...payload } } });
        }
        if (method === 'delete') {
          localStore.customers[tenantId] = userCustomers.filter(c => c.id !== custId);
          saveLocalStore(localStore);
          return Promise.resolve({ data: { success: true, message: 'Customer deleted!' } });
        }
      }

      if (url.includes('/contact') && method === 'post') {
        if (!localStore.contactMessages) localStore.contactMessages = [];
        const ticketId = 'SUP-' + Date.now().toString(36).toUpperCase();
        const contactTicket = {
          ticketId,
          name: payload.name || 'Anonymous',
          email: payload.email || '',
          phone: payload.phone || 'N/A',
          category: payload.category || 'General Query',
          subject: payload.subject || '',
          message: payload.message || '',
          targetEmail: 'ganeshmetku7832@gmail.com',
          createdAt: new Date().toISOString(),
          status: 'OPEN'
        };
        localStore.contactMessages.unshift(contactTicket);
        saveLocalStore(localStore);
        return Promise.resolve({
          data: {
            success: true,
            data: contactTicket,
            emailSent: false,
            message: '🎉 Support request submitted successfully! Recorded for ganeshmetku7832@gmail.com.'
          }
        });
      }
    } catch (e) {
      console.error('Fallback parse error:', e);
    }
  }

  return Promise.resolve({ data: { success: true, message: 'Offline action recorded' } });
});

export default api;
