import { supabase, isSupabaseConfigured } from '../services/supabase';
import { toLocalISODate } from './localDate';

/**
 * Checks if the browser has legacy offline data from prior versions of the app.
 */
export function hasLegacyLocalData() {
  try {
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    if (!raw) return false;
    const store = JSON.parse(raw);
    const hasInvoices = Object.values(store.invoices || {}).some(arr => Array.isArray(arr) && arr.length > 0);
    const hasCustomers = Object.values(store.customers || {}).some(arr => Array.isArray(arr) && arr.length > 0);
    const hasItems = Object.values(store.items || {}).some(arr => Array.isArray(arr) && arr.length > 0);
    return hasInvoices || hasCustomers || hasItems;
  } catch (e) {
    return false;
  }
}

/**
 * Returns summary stats of legacy offline data awaiting cloud sync.
 */
export function getLegacyLocalStats() {
  try {
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    if (!raw) return { invoices: 0, customers: 0, items: 0 };
    const store = JSON.parse(raw);
    
    let invoices = 0;
    Object.values(store.invoices || {}).forEach(arr => { if (Array.isArray(arr)) invoices += arr.length; });
    let customers = 0;
    Object.values(store.customers || {}).forEach(arr => { if (Array.isArray(arr)) customers += arr.length; });
    let items = 0;
    Object.values(store.items || {}).forEach(arr => { if (Array.isArray(arr)) items += arr.length; });

    return { invoices, customers, items };
  } catch (e) {
    return { invoices: 0, customers: 0, items: 0 };
  }
}

/**
 * Migrates all legacy offline data into the user's authenticated Supabase database.
 */
export async function migrateLegacyDataToSupabase(user) {
  const userId = user?.id || user?.uid;
  if (!user || !userId) {
    throw new Error('Please sign in to migrate your local data to the cloud database.');
  }
  if (!isSupabaseConfigured() || !supabase) {
    throw new Error('Supabase is not configured. Cloud migration is unavailable.');
  }

  const raw = localStorage.getItem('billvyapar_cloud_db_v2');
  if (!raw) return { migratedInvoices: 0, migratedCustomers: 0, migratedItems: 0 };

  const store = JSON.parse(raw);

  let migratedCustomers = 0;
  let migratedItems = 0;
  let migratedInvoices = 0;

  // 1. Migrate Customers
  const allCustomers = [];
  Object.values(store.customers || {}).forEach(arr => {
    if (Array.isArray(arr)) allCustomers.push(...arr);
  });
  for (const c of allCustomers) {
    if (!c.name) continue;
    const { error } = await supabase.from('customers').insert({
      user_id: userId,
      name: c.name,
      gstin: c.gstin || '',
      state_code: c.stateCode || '27',
      state_name: c.stateName || 'Maharashtra',
      phone: c.phone || '',
      email: c.email || '',
      address_line1: c.addressLine1 || '',
      city: c.city || '',
      pincode: c.pincode || '',
      shipping_address_line1: c.shippingAddressLine1 || c.addressLine1 || '',
      shipping_city: c.shippingCity || c.city || '',
      shipping_state_code: c.shippingStateCode || c.stateCode || '27',
      shipping_pincode: c.shippingPincode || c.pincode || ''
    });
    if (!error) migratedCustomers++;
  }

  // 2. Migrate Items
  const allItems = [];
  Object.values(store.items || {}).forEach(arr => {
    if (Array.isArray(arr)) allItems.push(...arr);
  });
  for (const i of allItems) {
    if (!i.name) continue;
    const { error } = await supabase.from('items').insert({
      user_id: userId,
      name: i.name,
      hsn_code: i.hsnCode || '',
      price: parseFloat(i.price) || 0,
      purchase_price: parseFloat(i.purchasePrice) || 0,
      gst_rate: parseFloat(i.gstRate) || 18,
      uom: i.uom || 'Pcs',
      item_type: i.itemType || 'PRODUCT',
      current_stock: parseFloat(i.currentStock) || 0,
      opening_stock: parseFloat(i.openingStock) || 0,
      low_stock_threshold: parseFloat(i.lowStockThreshold) || 5
    });
    if (!error) migratedItems++;
  }

  // 3. Migrate Invoices
  const allInvoices = [];
  Object.values(store.invoices || {}).forEach(arr => {
    if (Array.isArray(arr)) allInvoices.push(...arr);
  });
  for (const inv of allInvoices) {
    if (!inv.invoiceNumber) continue;
    const { error } = await supabase.from('invoices').insert({
      user_id: userId,
      invoice_number: inv.invoiceNumber,
      invoice_date: inv.invoiceDate || toLocalISODate(),
      due_date: inv.dueDate || null,
      invoice_type: inv.invoiceType || 'TAX_INVOICE',
      currency: inv.currency || 'INR',
      customer: inv.customer || {},
      business: inv.business || {},
      items: inv.items || [],
      transport: inv.transport || {},
      export_details: inv.exportDetails || null,
      original_invoice_reference: inv.originalInvoiceReference || null,
      proforma_details: inv.proformaDetails || null,
      subtotal: parseFloat(inv.subtotal) || 0,
      flat_discount: parseFloat(inv.flatDiscount) || 0,
      total_tax: parseFloat(inv.totalTax) || 0,
      total_cgst: parseFloat(inv.totalCgst) || 0,
      total_sgst: parseFloat(inv.totalSgst) || 0,
      total_igst: parseFloat(inv.totalIgst) || 0,
      round_off: parseFloat(inv.roundOff) || 0,
      grand_total: parseFloat(inv.grandTotal) || 0,
      paid_amount: parseFloat(inv.paidAmount) || 0,
      balance_due: parseFloat(inv.balanceDue) || 0,
      status: inv.status || 'UNPAID',
      is_intra_state: inv.isIntraState !== undefined ? inv.isIntraState : true,
      notes: inv.notes || '',
      terms: inv.terms || ''
    });
    if (!error) migratedInvoices++;
  }

  // Archive and clear legacy data after successful migration
  try {
    localStorage.setItem('billvyapar_legacy_backup_' + Date.now(), raw);
    localStorage.removeItem('billvyapar_cloud_db_v2');
  } catch (e) {}

  return { migratedCustomers, migratedItems, migratedInvoices };
}

