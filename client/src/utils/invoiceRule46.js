/**
 * Pure utilities for GST Rule 46 compliance, Indian currency formatting,
 * empty-field-safe address formatting, bill copy preferences, and saved-bill
 * modification detection.
 *
 * Keep this module free of jsPDF/pdfGenerator imports so content and form
 * routes never eagerly bundle pdf-vendor.
 */

export const BILL_COPY_STORAGE_KEY = 'gstbillo_bill_copy_label';

export const BILL_COPY_OPTIONS = [
  { value: '', label: 'None' },
  { value: 'ORIGINAL FOR RECIPIENT', label: 'ORIGINAL FOR RECIPIENT' },
  { value: 'DUPLICATE FOR TRANSPORTER', label: 'DUPLICATE FOR TRANSPORTER' },
  { value: 'TRIPLICATE FOR SUPPLIER', label: 'TRIPLICATE FOR SUPPLIER' }
];

export const REEXPORT_MODIFIED_BILL_MESSAGE =
  "Ye bill pehle hi save ho chuka hai. Badlav ke saath naya bill banane ke liye '+ New Bill' dabayein, ya Invoices list se is bill ko edit karein.";

const ALLOWED_COPY_VALUES = new Set(BILL_COPY_OPTIONS.map((opt) => opt.value));

/**
 * Reads the persisted bill copy label from browser storage if valid.
 * @returns {string}
 */
export function getStoredBillCopyLabel() {
  try {
    if (typeof localStorage === 'undefined') return '';
    const saved = localStorage.getItem(BILL_COPY_STORAGE_KEY) || '';
    return ALLOWED_COPY_VALUES.has(saved) ? saved : '';
  } catch {
    return '';
  }
}

/**
 * Persists the selected bill copy label in browser storage.
 * @param {string} value
 */
export function saveStoredBillCopyLabel(value) {
  const safe = ALLOWED_COPY_VALUES.has(value) ? value : '';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(BILL_COPY_STORAGE_KEY, safe);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Formats numbers using the Indian numbering system with 2 decimals (e.g. 2,01,000.00).
 * @param {number|string} value
 * @returns {string}
 */
export function formatCurrencyIN(value) {
  const parsed = parseFloat(value);
  const safe = Number.isFinite(parsed) ? parsed : 0;
  return safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

/**
 * Formats ISO/YYYY-MM-DD dates for display as DD-MM-YYYY without altering stored values.
 * @param {string} dateStr
 * @returns {string}
 */
export function formatDateDDMMYYYY(dateStr) {
  const raw = String(dateStr ?? '').trim();
  if (!raw) return '';
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  const ddmmyyyyMatch = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmmyyyyMatch) {
    return raw;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const yyyy = String(parsed.getFullYear());
    return `${dd}-${mm}-${yyyy}`;
  }
  return raw;
}

/**
 * Formats a GST rate percentage cleanly without trailing ".0" (e.g. 9%, 18%, 2.5%).
 * @param {number|string} rate
 * @returns {string}
 */
export function formatGstRatePercent(rate) {
  const parsed = parseFloat(rate);
  if (!Number.isFinite(parsed) || parsed <= 0) return '0%';
  const rounded = Math.round(parsed * 1000) / 1000;
  return `${rounded}%`;
}

function joinAddressParts(parts = [], pincode = '') {
  const cleanParts = parts
    .map((p) => String(p || '').trim())
    .filter(Boolean);
  const base = cleanParts.join(', ');
  const pin = String(pincode || '').trim();
  if (!base && !pin) return '';
  if (!base) return pin;
  return pin ? `${base} - ${pin}` : base;
}

/**
 * Formats supplier address without empty/N/A placeholders.
 * @param {object} business
 * @returns {string}
 */
export function formatSupplierAddress(business = {}) {
  return joinAddressParts(
    [business?.addressLine1, business?.addressLine2, business?.city],
    business?.pincode
  );
}

/**
 * Formats customer address without empty/N/A placeholders.
 * @param {object} customer
 * @returns {string}
 */
export function formatCustomerAddress(customer = {}) {
  return joinAddressParts(
    [customer?.addressLine1, customer?.addressLine2, customer?.city],
    customer?.pincode
  );
}

const str = (v) => String(v ?? '').trim();
const num = (v) => {
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Canonicalizes editable invoice payload fields so internal IDs or raw vs numeric
 * formatting differences do not create false positives when checking edits.
 * @param {object} payload
 * @returns {object}
 */
export function normalizeInvoiceForComparison(payload = {}) {
  const biz = payload?.business || {};
  const cust = payload?.customer || {};
  const trans = payload?.transport || {};
  const exp = payload?.exportDetails || null;
  const orig = payload?.originalInvoiceReference || null;

  return {
    invoiceNumber: str(payload?.invoiceNumber),
    invoiceDate: str(payload?.invoiceDate),
    dueDate: str(payload?.dueDate),
    invoiceType: str(payload?.invoiceType || 'TAX_INVOICE'),
    billCopyLabel: str(payload?.invoiceType === 'TAX_INVOICE' ? payload?.billCopyLabel : ''),
    currency: str(payload?.currency || 'INR'),
    reverseCharge: Boolean(payload?.reverseCharge),
    business: {
      businessName: str(biz.businessName),
      legalName: str(biz.legalName),
      gstin: str(biz.gstin).toUpperCase(),
      phone: str(biz.phone),
      email: str(biz.email).toLowerCase(),
      addressLine1: str(biz.addressLine1),
      addressLine2: str(biz.addressLine2),
      city: str(biz.city),
      pincode: str(biz.pincode),
      stateCode: str(biz.stateCode),
      stateName: str(biz.stateName),
      upiId: str(biz.upiId)
    },
    customer: {
      name: str(cust.name),
      gstin: str(cust.gstin).toUpperCase(),
      phone: str(cust.phone),
      email: str(cust.email).toLowerCase(),
      addressLine1: str(cust.addressLine1),
      city: str(cust.city),
      pincode: str(cust.pincode),
      stateCode: str(cust.stateCode),
      stateName: str(cust.stateName)
    },
    items: (Array.isArray(payload?.items) ? payload.items : []).map((it) => ({
      name: str(it?.name),
      hsnCode: str(it?.hsnCode),
      quantity: num(it?.quantity),
      rate: num(it?.rate),
      discountPercent: num(it?.discountPercent),
      uom: str(it?.uom || 'Pcs'),
      gstRate: num(it?.gstRate),
      taxableValue: num(it?.taxableValue),
      itemTotal: num(it?.itemTotal)
    })),
    flatDiscount: num(payload?.flatDiscount),
    subtotal: num(payload?.subtotal),
    totalTax: num(payload?.totalTax),
    totalCgst: num(payload?.totalCgst),
    totalSgst: num(payload?.totalSgst),
    totalIgst: num(payload?.totalIgst),
    roundOff: num(payload?.roundOff),
    grandTotal: num(payload?.grandTotal),
    paidAmount: num(payload?.paidAmount),
    balanceDue: num(payload?.balanceDue),
    status: str(payload?.status),
    notes: str(payload?.notes),
    terms: str(payload?.terms),
    transport: {
      vehicleNumber: str(trans.vehicleNumber).toUpperCase(),
      transporterName: str(trans.transporterName),
      transporterId: str(trans.transporterId).toUpperCase(),
      transDistance: str(trans.transDistance),
      transMode: str(trans.transMode),
      vehicleType: str(trans.vehicleType),
      lrNumber: str(trans.lrNumber)
    },
    exportDetails: exp
      ? {
          exportType: str(exp.exportType),
          currency: str(exp.currency),
          portOfLoading: str(exp.portOfLoading),
          countryOfDestination: str(exp.countryOfDestination),
          shippingBillNo: str(exp.shippingBillNo),
          shippingBillDate: str(exp.shippingBillDate)
        }
      : null,
    originalInvoiceReference: orig
      ? {
          invoiceNumber: str(orig.invoiceNumber),
          invoiceDate: str(orig.invoiceDate),
          reason: str(orig.reason)
        }
      : null
  };
}

/**
 * Returns true if the current form payload differs from a previously saved invoice.
 * @param {object} currentPayload
 * @param {object} savedPayload
 * @returns {boolean}
 */
export function hasInvoicePayloadChanged(currentPayload, savedPayload) {
  if (!savedPayload) return false;
  return (
    JSON.stringify(normalizeInvoiceForComparison(currentPayload)) !==
    JSON.stringify(normalizeInvoiceForComparison(savedPayload))
  );
}

/**
 * Validates soft GST Rule 46 compliance checks before PDF/WhatsApp/Print export.
 * Never hard-blocks; returns soft warning objects with jump-to-field targets.
 *
 * @param {object} params
 * @param {string} params.invoiceType
 * @param {object} params.business
 * @param {object} params.customer
 * @param {Array<object>} params.items
 * @param {number|string} [params.subtotal]
 * @param {'en'|'hi'} [params.lang='en']
 * @returns {Array<{ id: string, field: string, message: string }>}
 */
export function validateRule46Warnings({
  invoiceType = 'TAX_INVOICE',
  business = {},
  customer = {},
  items = [],
  subtotal,
  lang = 'en'
} = {}) {
  const isHi = lang === 'hi';
  const warnings = [];
  const shopAddr = str(business?.addressLine1);

  const chargesGst = (Array.isArray(items) ? items : []).some(
    (item) => item && str(item.name) && num(item.gstRate) > 0
  );
  if (invoiceType === 'TAX_INVOICE' && chargesGst && !str(business?.gstin)) {
    warnings.push({
      id: 'supplier_gstin_missing',
      field: 'shopGstin',
      message: isHi
        ? 'आपका GSTIN खाली है। GST रजिस्ट्रेशन के बिना बिल पर GST (CGST/SGST/IGST) नहीं लिया जा सकता। अपना GSTIN भरें, या Non-GST बिल (Bill of Supply) बनाएं।'
        : 'Aapka GSTIN khali hai. GST registration ke bina bill par GST (CGST/SGST/IGST) nahi le sakte. Apna GSTIN bharein, ya Non-GST bill (Bill of Supply) banayein.'
    });
  }

  if (invoiceType === 'TAX_INVOICE' && !shopAddr) {
    warnings.push({
      id: 'shop_address_missing',
      field: 'shopAddress',
      message: isHi
        ? 'दुकान का पता (Shop Address) खाली है — GST Tax Invoice पर सप्लायर का पता प्रिंट होना ज़रूरी है (Rule 46).'
        : 'Shop ka address khali hai — GST Tax Invoice par supplier ka address print hona zaroori hai (Rule 46).'
    });
  }

  const indexedActiveItems = (Array.isArray(items) ? items : [])
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item && str(item.name));

  const computedTaxableValue =
    subtotal !== undefined && subtotal !== null
      ? num(subtotal)
      : indexedActiveItems.reduce((sum, { item }) => {
          if (item.taxableValue !== undefined && item.taxableValue !== null) {
            return sum + num(item.taxableValue);
          }
          const qty = num(item.quantity);
          const rate = num(item.rate);
          const discPct = num(item.discountPercent);
          return sum + Math.round(qty * rate * (1 - discPct / 100) * 100) / 100;
        }, 0);

  const buyerGstin = str(customer?.gstin);
  if (buyerGstin) {
    const buyerAddr = str(customer?.addressLine1);
    if (!buyerAddr) {
      warnings.push({
        id: 'buyer_address_missing',
        field: 'customerAddress',
        message: isHi
          ? 'B2B बिल में ग्राहक का पता ज़रूरी है (Rule 46).'
          : 'B2B bill mein customer ka address zaroori hai (Rule 46).'
      });
    }

    const emptyHsnEntry = indexedActiveItems.find(({ item }) => !str(item.hsnCode));
    if (emptyHsnEntry) {
      warnings.push({
        id: 'hsn_missing',
        field: `hsnCode-${emptyHsnEntry.idx}`,
        message: isHi
          ? 'B2B बिल में HSN/SAC कोड ज़रूरी है (₹5 करोड़ तक टर्नओवर: कम से कम 4 अंक).'
          : 'B2B bill mein HSN/SAC code zaroori hai (₹5 crore tak turnover: kam se kam 4 digit).'
      });
    }

    const shortHsnEntry = indexedActiveItems.find(({ item }) => {
      const compact = str(item.hsnCode).replace(/\s+/g, '');
      const digitsOnly = compact.replace(/\D/g, '');
      return compact.length > 0 && (compact.length < 4 || digitsOnly.length < 4);
    });
    if (shortHsnEntry) {
      warnings.push({
        id: 'hsn_too_short',
        field: `hsnCode-${shortHsnEntry.idx}`,
        message: isHi
          ? 'B2B बिल में HSN/SAC कोड कम से कम 4 अंक का होना चाहिए (₹5 करोड़ तक टर्नओवर).'
          : 'B2B bill mein HSN/SAC code kam se kam 4 digit ka hona chahiye (₹5 crore tak turnover).'
      });
    }
  } else if (invoiceType !== 'PROFORMA_INVOICE' && computedTaxableValue >= 50000) {
    const custName = str(customer?.name);
    const isCashOrEmptyName = !custName || custName.toLowerCase() === 'cash sale';
    const buyerAddr = str(customer?.addressLine1);
    const hasState = Boolean(str(customer?.stateCode) || str(customer?.stateName));

    if (isCashOrEmptyName || !buyerAddr || !hasState) {
      warnings.push({
        id: 'b2c_high_value_missing_details',
        field: isCashOrEmptyName ? 'customerName' : 'customerAddress',
        message: isHi
          ? '₹50,000 या उससे बड़े बिल पर अनरजिस्टर्ड ग्राहक का नाम, पता और राज्य लिखना ज़रूरी है (Rule 46).'
          : '₹50,000 ya usse bade bill par unregistered customer ka naam, address aur state likhna zaroori hai (Rule 46).'
      });
    }
  }

  return warnings;
}
