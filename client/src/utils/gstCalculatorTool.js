import { GST_RATES, validateCustomGstRate } from './gstCalculator.js';
import { formatCurrencyIN, formatGstRatePercent } from './invoiceRule46.js';

export const GST_CALC_LAST_RATE_KEY = 'gstbillo_calc_last_rate';
export const GST_CALC_PREFILL_STORAGE_KEY = 'gstbillo_calc_invoice_prefill';
export const DEFAULT_CALC_RATE = 18;

export const GST_CALC_MODES = {
  EXCLUSIVE: 'exclusive',
  INCLUSIVE: 'inclusive'
};

export const SUPPLY_TYPES = {
  INTRA: 'intra',
  INTER: 'inter'
};

export const INTER_STATE_HINT_MESSAGE = 'Customer ka state chunein (IGST bill ke liye zaroori)';

/**
 * Resolves initial customer state fields when arriving from the GST calculator.
 * For inter-state intent, does NOT auto-select any state so nothing is calculated
 * with an assumed/wrong state until the user chooses the customer's state.
 *
 * @param {object|null} prefill
 * @param {object} [businessProfile={}]
 * @returns {{ stateCode: string, stateName: string, supplyIntent: 'intra'|'inter', needsStateSelection: boolean } | null}
 */
export function resolvePrefillCustomerState(prefill, businessProfile = {}) {
  if (!prefill) return null;
  if (prefill.supplyType === SUPPLY_TYPES.INTER) {
    return {
      stateCode: '',
      stateName: '',
      supplyIntent: SUPPLY_TYPES.INTER,
      needsStateSelection: true
    };
  }
  return {
    stateCode: String(businessProfile?.stateCode || '27'),
    stateName: String(businessProfile?.stateName || 'Maharashtra'),
    supplyIntent: SUPPLY_TYPES.INTRA,
    needsStateSelection: false
  };
}

/**
 * Determines whether Place of Supply tax calculation is intra-state, inter-state,
 * or paused awaiting a customer state selection.
 *
 * @param {object} params
 */
export function evaluatePlaceOfSupplyTaxMode({
  invoiceType = 'TAX_INVOICE',
  exportType = 'LUT',
  businessStateCode = '27',
  customerStateCode = ''
} = {}) {
  const isBillOfSupply = invoiceType === 'BILL_OF_SUPPLY';
  const isExport = invoiceType === 'EXPORT_INVOICE';
  const isExportWithLUT = isExport && exportType === 'LUT';
  const hasCustomerState = Boolean(String(customerStateCode || '').trim());
  const taxPendingState = !isBillOfSupply && !isExportWithLUT && !isExport && !hasCustomerState;
  const isIntraState = hasCustomerState
    ? String(businessStateCode || '27') === String(customerStateCode)
    : null;

  return {
    isBillOfSupply,
    isExport,
    isExportWithLUT,
    hasCustomerState,
    taxPendingState,
    isIntraState
  };
}

const round2 = (num) => {
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round((num + 1e-11) * 100) / 100;
};

/**
 * Parses numeric amount safely (handles commas, spaces, empty/negative/invalid inputs).
 * @param {number|string} rawAmount
 * @returns {number}
 */
export function sanitizeCalculatorAmount(rawAmount) {
  if (rawAmount === '' || rawAmount === null || rawAmount === undefined) return 0;
  const cleaned = typeof rawAmount === 'string' ? rawAmount.replace(/,/g, '').trim() : rawAmount;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return parsed;
}

/**
 * Normalizes GST rate percentage between 0 and 100.
 * @param {number|string} rawRate
 * @returns {number}
 */
export function sanitizeCalculatorRate(rawRate) {
  if (rawRate === '' || rawRate === null || rawRate === undefined) return 0;
  return validateCustomGstRate(rawRate);
}

/**
 * Calculates Exclusive or Inclusive (Reverse) GST breakdown with 2-decimal precision
 * and exact CGST/SGST vs IGST split.
 *
 * Exclusive: GST = amount * rate / 100
 * Inclusive: taxable = amount * 100 / (100 + rate), GST = amount - taxable
 *
 * @param {object} params
 * @param {number|string} params.amount
 * @param {number|string} [params.rate=18]
 * @param {'exclusive'|'inclusive'} [params.mode='exclusive']
 * @param {'intra'|'inter'} [params.supplyType='intra']
 */
export function calculateGstBreakdown({
  amount,
  rate = DEFAULT_CALC_RATE,
  mode = GST_CALC_MODES.EXCLUSIVE,
  supplyType = SUPPLY_TYPES.INTRA
} = {}) {
  const cleanAmount = sanitizeCalculatorAmount(amount);
  const cleanRate = sanitizeCalculatorRate(rate);
  const isInclusive = mode === GST_CALC_MODES.INCLUSIVE;
  const isInter = supplyType === SUPPLY_TYPES.INTER;

  if (cleanAmount <= 0) {
    return {
      amount: 0,
      taxableValue: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      totalGst: 0,
      finalAmount: 0,
      rate: cleanRate,
      mode: isInclusive ? GST_CALC_MODES.INCLUSIVE : GST_CALC_MODES.EXCLUSIVE,
      supplyType: isInter ? SUPPLY_TYPES.INTER : SUPPLY_TYPES.INTRA
    };
  }

  let taxableValue = 0;
  let totalGst = 0;
  let finalAmount = 0;

  if (isInclusive) {
    finalAmount = round2(cleanAmount);
    taxableValue = round2((finalAmount * 100) / (100 + cleanRate));
    totalGst = round2(finalAmount - taxableValue);
  } else {
    taxableValue = round2(cleanAmount);
    totalGst = round2((taxableValue * cleanRate) / 100);
    finalAmount = round2(taxableValue + totalGst);
  }

  const totalPaise = Math.round(totalGst * 100);
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isInter) {
    igst = totalGst;
  } else {
    const cgstPaise = Math.ceil(totalPaise / 2);
    const sgstPaise = totalPaise - cgstPaise;
    cgst = cgstPaise / 100;
    sgst = sgstPaise / 100;
  }

  return {
    amount: cleanAmount,
    taxableValue,
    cgst,
    sgst,
    igst,
    totalGst,
    finalAmount,
    rate: cleanRate,
    mode: isInclusive ? GST_CALC_MODES.INCLUSIVE : GST_CALC_MODES.EXCLUSIVE,
    supplyType: isInter ? SUPPLY_TYPES.INTER : SUPPLY_TYPES.INTRA
  };
}

/**
 * Formats calculator results as a compact shareable text summary with Indian commas.
 * @param {object} result
 * @returns {string}
 */
export function buildGstSummaryText(result) {
  const safe = result || calculateGstBreakdown({ amount: 0 });
  const modeLabel = safe.mode === GST_CALC_MODES.INCLUSIVE ? 'GST Hatayein (Inclusive)' : 'GST Jodein (Exclusive)';
  const taxLines =
    safe.supplyType === SUPPLY_TYPES.INTER
      ? `IGST (${formatGstRatePercent(safe.rate)}): ₹${formatCurrencyIN(safe.igst)}`
      : `CGST (${formatGstRatePercent(safe.rate / 2)}): ₹${formatCurrencyIN(safe.cgst)} | SGST (${formatGstRatePercent(safe.rate / 2)}): ₹${formatCurrencyIN(safe.sgst)}`;

  return [
    `GST Calculation (${modeLabel} @ ${formatGstRatePercent(safe.rate)})`,
    `Taxable Value: ₹${formatCurrencyIN(safe.taxableValue)}`,
    taxLines,
    `Total GST: ₹${formatCurrencyIN(safe.totalGst)}`,
    `Final Amount: ₹${formatCurrencyIN(safe.finalAmount)}`,
    'https://gstbillo.com/gst-calculator'
  ].join('\n');
}

/**
 * Reads last selected GST rate from localStorage safely.
 * @returns {number}
 */
export function getStoredCalculatorRate() {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_CALC_RATE;
    const raw = localStorage.getItem(GST_CALC_LAST_RATE_KEY);
    if (raw === null || raw === '') return DEFAULT_CALC_RATE;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) return DEFAULT_CALC_RATE;
    return Math.round(parsed * 1000) / 1000;
  } catch {
    return DEFAULT_CALC_RATE;
  }
}

/**
 * Saves last selected GST rate to localStorage safely.
 * @param {number|string} rate
 */
export function saveStoredCalculatorRate(rate) {
  try {
    if (typeof localStorage === 'undefined') return;
    const clean = sanitizeCalculatorRate(rate);
    localStorage.setItem(GST_CALC_LAST_RATE_KEY, String(clean));
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

/**
 * Builds the /invoices/new URL with query params to prefill 1 item from the calculator.
 * @param {object} params
 * @param {number} params.taxableValue
 * @param {number} params.gstRate
 * @param {'intra'|'inter'} [params.supplyType='intra']
 * @returns {string}
 */
export function buildInvoicePrefillUrl({ taxableValue, gstRate, supplyType = SUPPLY_TYPES.INTRA }) {
  const cleanRate = round2(Number(taxableValue) || 0);
  const cleanGst = sanitizeCalculatorRate(gstRate);
  const cleanSupply = supplyType === SUPPLY_TYPES.INTER ? SUPPLY_TYPES.INTER : SUPPLY_TYPES.INTRA;
  const params = new URLSearchParams({
    prefill: 'calc',
    rate: cleanRate > 0 ? String(cleanRate) : '',
    gst: String(cleanGst),
    supply: cleanSupply
  });
  return `/invoices/new?${params.toString()}`;
}

/**
 * Stores prefill payload in sessionStorage as a clean handoff backup.
 * @param {object} payload
 */
export function saveInvoicePrefillSession(payload) {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.setItem(GST_CALC_PREFILL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

/**
 * Clears any consumed calculator prefill from sessionStorage.
 */
export function clearInvoicePrefillSession() {
  try {
    if (typeof sessionStorage === 'undefined') return;
    sessionStorage.removeItem(GST_CALC_PREFILL_STORAGE_KEY);
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

/**
 * Parses calculator or HSN prefill data from URL query string or sessionStorage JSON.
 * Returns null if no valid prefill signal is present.
 *
 * @param {string} [search='']
 * @param {string|null} [sessionRaw=null]
 * @returns {{ rate: number, gstRate: number, isCustomGst: boolean, quantity: 1, supplyType: 'intra'|'inter', hsnCode?: string } | null}
 */
export function parseInvoicePrefillParams(search = '', sessionRaw = null) {
  let rawRate = null;
  let rawGst = null;
  let rawSupply = null;
  let hasCalcSignal = false;

  if (search) {
    const queryStr = String(search).startsWith('?') ? String(search) : `?${search}`;
    const params = new URLSearchParams(queryStr);
    if (params.get('prefill') === 'hsn' || (!params.has('rate') && params.get('prefill') !== 'calc' && params.has('hsn'))) {
      const cleanHsn = String(params.get('hsn') || '').replace(/\s+/g, '').trim();
      if (/^[0-9]{2,8}$/.test(cleanHsn)) {
        return {
          hsnCode: cleanHsn,
          rate: 0,
          gstRate: DEFAULT_CALC_RATE,
          isCustomGst: false,
          quantity: 1,
          supplyType: SUPPLY_TYPES.INTRA
        };
      }
      return null;
    }
    if (params.get('prefill') === 'calc' || params.has('rate')) {
      hasCalcSignal = true;
      rawRate = params.get('rate');
      rawGst = params.get('gst');
      rawSupply = params.get('supply');
    }
  }

  if (!hasCalcSignal && sessionRaw) {
    try {
      const parsed = typeof sessionRaw === 'string' ? JSON.parse(sessionRaw) : sessionRaw;
      if (parsed && typeof parsed === 'object') {
        hasCalcSignal = true;
        rawRate = parsed.rate;
        rawGst = parsed.gstRate ?? parsed.gst;
        rawSupply = parsed.supplyType ?? parsed.supply;
      }
    } catch {
      return null;
    }
  }

  if (!hasCalcSignal) return null;

  const parsedRate = Number(rawRate);
  if (!Number.isFinite(parsedRate) || parsedRate <= 0) {
    return null;
  }

  const parsedGst =
    rawGst === null || rawGst === ''
      ? DEFAULT_CALC_RATE
      : sanitizeCalculatorRate(rawGst);

  const supplyType = rawSupply === SUPPLY_TYPES.INTER ? SUPPLY_TYPES.INTER : SUPPLY_TYPES.INTRA;
  const isCustomGst = !GST_RATES.includes(parsedGst);

  return {
    rate: round2(parsedRate),
    gstRate: parsedGst,
    isCustomGst,
    quantity: 1,
    supplyType
  };
}
