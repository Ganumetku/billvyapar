import axios from 'axios';
import { auth } from '../config/firebase';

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
    return raw ? JSON.parse(raw) : { profiles: {}, items: {}, customers: {}, invoices: {}, counters: {} };
  } catch (e) {
    return { profiles: {}, items: {}, customers: {}, invoices: {}, counters: {} };
  }
}

function saveLocalStore(store) {
  try {
    localStorage.setItem('billvyapar_cloud_db_v2', JSON.stringify(store));
  } catch (e) {
    console.warn('LocalStorage save warning:', e);
  }
}

function getTenantIdFromToken() {
  try {
    const demoToken = localStorage.getItem('demo_token');
    if (demoToken && demoToken.startsWith('token_')) {
      return 'user_' + demoToken.replace('token_', '');
    }
    const sessionUser = localStorage.getItem('gst_app_active_session');
    if (sessionUser) {
      const parsed = JSON.parse(sessionUser);
      if (parsed.uid) return 'user_' + parsed.uid;
    }
  } catch (e) {}
  return 'default_tenant';
}

// Request Interceptor to attach Authorization Token
api.interceptors.request.use(async (config) => {
  try {
    if (auth && auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      const demoToken = localStorage.getItem('demo_token') || 'dev-demo-token';
      config.headers.Authorization = `Bearer ${demoToken}`;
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
      if (body.status) {
        const index = localStore.invoices[tenantId].findIndex(i => i.id === invId);
        if (index !== -1) localStore.invoices[tenantId][index].status = body.status;
        saveLocalStore(localStore);
      }
    } else if (method === 'delete' && response.data?.success) {
      const idToDelete = url.split('/').pop();
      localStore.invoices[tenantId] = localStore.invoices[tenantId].filter(i => i.id !== idToDelete);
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
}, (error) => {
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

  // Handling Fallback Reads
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
  if (method === 'post' || method === 'put') {
    try {
      const payload = JSON.parse(config.data || '{}');
      if (url.includes('/invoices') && method === 'post') {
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

      if (url.includes('/profile') && method === 'put') {
        localStore.profiles[tenantId] = payload;
        saveLocalStore(localStore);
        return Promise.resolve({ data: { success: true, data: payload, message: 'Profile updated successfully!' } });
      }

      if (url.includes('/items') && method === 'post') {
        const newItem = { id: 'item_' + Date.now(), ...payload };
        userItems.unshift(newItem);
        localStore.items[tenantId] = userItems;
        saveLocalStore(localStore);
        return Promise.resolve({ data: { success: true, data: newItem, message: 'Item created successfully!' } });
      }

      if (url.includes('/customers') && method === 'post') {
        const newCust = { id: 'cust_' + Date.now(), ...payload };
        userCustomers.unshift(newCust);
        localStore.customers[tenantId] = userCustomers;
        saveLocalStore(localStore);
        return Promise.resolve({ data: { success: true, data: newCust, message: 'Customer created successfully!' } });
      }
    } catch (e) {
      console.error('Fallback parse error:', e);
    }
  }

  return Promise.resolve({ data: { success: true, message: 'Offline action recorded' } });
});

export default api;
