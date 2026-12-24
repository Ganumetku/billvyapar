/**
 * Centralized GST Calculation Engine — Single Source of Truth
 * ============================================================
 * All tax calculations (CreateInvoice, PDF, Reports, GSTR JSON, E-Way Bill)
 * MUST use this module. Do NOT duplicate tax math elsewhere.
 *
 * Compliant with:
 *  - GST 2.0 rate structure (effective 22 Sep 2025)
 *  - Section 15(3) CGST Act (discount deducted before tax)
 *  - CGST+SGST rounding: floor/ceil split so sum === line tax
 *
 * @module gstCalculator
 */

// ─── GST 2.0 Rate Slabs (effective 22 Sep 2025) ─────────────────────────────
// 0%     — Exempt / Nil
// 0.25%  — Rough diamonds, semi-polished stones
// 3%     — Gold, silver, platinum jewelry
// 5%     — Merit rate (essentials, agriculture, medicine)
// 18%    — Standard rate (most goods & services)
// 40%    — Demerit / luxury (replaced old 28% + compensation cess)
// ─────────────────────────────────────────────────────────────────────────────
export const GST_2_0_EFFECTIVE_DATE = '2025-09-22';
export const GST_RATES = [0, 0.25, 3, 5, 18, 40];
export const GST_RATES_LEGACY = [0, 5, 12, 18, 28];

/**
 * Returns legally applicable GST slabs based on the transaction / invoice date.
 * Transactions prior to 22 Sep 2025 permit legacy 12% and 28% slabs.
 * Current and future transactions use rationalized GST 2.0 slabs.
 *
 * @param {string} invoiceDateStr - ISO date string (YYYY-MM-DD)
 * @returns {number[]} Array of permitted GST percentage slabs
 */
export function getApplicableGstRates(invoiceDateStr) {
  if (!invoiceDateStr) return GST_RATES;
  const str = String(invoiceDateStr).trim().substring(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str < GST_2_0_EFFECTIVE_DATE ? GST_RATES_LEGACY : GST_RATES;
  }
  try {
    const invDate = new Date(invoiceDateStr);
    const cutoff = new Date(GST_2_0_EFFECTIVE_DATE);
    if (!isNaN(invDate.getTime()) && invDate < cutoff) {
      return GST_RATES_LEGACY;
    }
  } catch (e) {}
  return GST_RATES;
}

/**
 * Check if a rate is a legacy abolished rate (12% or 28%) for the given invoice date.
 * Returns true if the bill is dated on or after 22 Sep 2025 and the rate is 12% or 28%.
 *
 * @param {number} rate - GST rate percentage
 * @param {string} invoiceDateStr - ISO date string (YYYY-MM-DD)
 * @returns {boolean}
 */
export function isLegacyGstRate(rate, invoiceDateStr) {
  const numRate = Number(rate);
  if (numRate !== 12 && numRate !== 28) return false;
  const str = String(invoiceDateStr || '').trim().substring(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str >= GST_2_0_EFFECTIVE_DATE;
  }
  try {
    const invDate = new Date(invoiceDateStr);
    const cutoff = new Date(GST_2_0_EFFECTIVE_DATE);
    if (!isNaN(invDate.getTime())) {
      return invDate >= cutoff;
    }
  } catch (e) {}
  return true;
}

/**
 * Validate and clamp a custom GST percentage rate.
 * Disallows negative values, non-numeric strings, and rates exceeding 100%.
 *
 * @param {string|number} val - Input rate value
 * @returns {number} Clamped valid percentage between 0 and 100
 */
export function validateCustomGstRate(val) {
  if (val === '' || val === null || val === undefined) return 0;
  const num = parseFloat(val);
  if (isNaN(num)) return 0;
  return Math.min(100, Math.max(0, Math.round(num * 100) / 100));
}

/**
 * Round a number to 2 decimal places (standard paise rounding)
 * @param {number} n
 * @returns {number}
 */
export function roundToTwo(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Floor a number to 2 decimal places
 * @param {number} n
 * @returns {number}
 */
function floorToTwo(n) {
  // Pre-round to 4 places so float noise (0.29 * 100 = 28.999…) doesn't floor away a paisa.
  return Math.floor(Math.round(n * 10000) / 100) / 100;
}

/**
 * Calculate complete invoice totals with correct GST logic.
 *
 * @param {Object} params
 * @param {Array}  params.items - Line items, each with:
 *   { quantity, rate, discountPercent, gstRate, hsnCode, uom, name,
 *     cessPercent?, cessPerUnit?, taxInclusive? }
 * @param {string} params.businessStateCode - Seller's state code (e.g. '27')
 * @param {string} params.customerStateCode - Buyer's state code (e.g. '29')
 * @param {string} params.invoiceType - 'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'EXPORT_INVOICE' | etc.
 * @param {string} params.exportType  - 'LUT' | 'WITH_TAX' (only when invoiceType is EXPORT_INVOICE)
 * @param {number} params.flatDiscount - Invoice-level flat discount amount or percentage value
 * @param {string} params.flatDiscountType - 'flat' (₹ amount) | 'percent' (% of rawSubtotal)
 * @param {boolean} params.taxInclusive - Invoice-level tax-inclusive toggle (MRP mode)
 *
 * @returns {Object} {
 *   calculatedItems, rawSubtotal, flatDiscVal, netTaxableSubtotal,
 *   totalCgst, totalSgst, totalIgst, totalCess, totalTax,
 *   unroundedGrandTotal, grandTotal, roundOff
 * }
 */
export function calculateInvoiceTotals({
  items = [],
  businessStateCode = '27',
  customerStateCode = '27',
  invoiceType = 'TAX_INVOICE',
  exportType = '',
  flatDiscount = 0,
  flatDiscountType = 'flat',
  taxInclusive = false
} = {}) {
  const isIntraState = String(businessStateCode) === String(customerStateCode);
  const isBillOfSupply = invoiceType === 'BILL_OF_SUPPLY';
  const isExport = invoiceType === 'EXPORT_INVOICE';
  const isExportWithLUT = isExport && exportType === 'LUT';
  const isTaxZero = isBillOfSupply || isExportWithLUT;

  // ── Pass 1: Compute gross taxable values per line ─────────────────────────
  let rawSubtotal = 0;
  const lineGrossData = items.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    const rate = parseFloat(item.rate) || 0;
    const discPct = parseFloat(item.discountPercent) || 0;
    const gstRate = isTaxZero ? 0 : (parseFloat(item.gstRate) || 0);
    const itemTaxInclusive = item.taxInclusive !== undefined ? item.taxInclusive : taxInclusive;
    const cessPercent = parseFloat(item.cessPercent) || 0;
    const cessPerUnit = parseFloat(item.cessPerUnit) || 0;

    let baseGross = qty * rate;

    // If tax-inclusive (MRP), back-calculate the taxable base
    if (itemTaxInclusive && gstRate > 0) {
      baseGross = baseGross / (1 + gstRate / 100);
    }

    // Apply item-level percentage discount
    const discAmount = roundToTwo(baseGross * (discPct / 100));
    const grossTaxableValue = Math.max(0, roundToTwo(baseGross - discAmount));

    rawSubtotal += grossTaxableValue;

    return {
      qty,
      rate,
      discPct,
      discAmount,
      gstRate,
      grossTaxableValue,
      itemTaxInclusive,
      cessPercent,
      cessPerUnit
    };
  });

  // ── Compute flat discount value ───────────────────────────────────────────
  const flatDiscInput = parseFloat(flatDiscount) || 0;
  let flatDiscVal = 0;
  if (flatDiscountType === 'percent') {
    flatDiscVal = roundToTwo(rawSubtotal * (flatDiscInput / 100));
  } else {
    flatDiscVal = roundToTwo(flatDiscInput);
  }
  // Flat discount cannot exceed raw subtotal
  flatDiscVal = Math.min(flatDiscVal, rawSubtotal);

  // ── Pass 2: Distribute flat discount proportionally & compute tax ─────────
  // Section 15(3) CGST Act: discount is deducted from taxable value before tax
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;
  let totalCess = 0;
  let netTaxableSubtotal = 0;

  // The last line with a taxable value absorbs the paisa remainder so line shares sum exactly to flatDiscVal.
  let lastDiscountLineIndex = -1;
  lineGrossData.forEach((line, i) => {
    if (line.grossTaxableValue > 0) lastDiscountLineIndex = i;
  });
  let allocatedFlatDiscount = 0;

  const calculatedItems = items.map((item, index) => {
    const line = lineGrossData[index];

    // Proportional flat discount allocation
    let lineDiscount = 0;
    if (rawSubtotal > 0 && flatDiscVal > 0) {
      lineDiscount = index === lastDiscountLineIndex
        ? roundToTwo(flatDiscVal - allocatedFlatDiscount)
        : roundToTwo((line.grossTaxableValue / rawSubtotal) * flatDiscVal);
      allocatedFlatDiscount = roundToTwo(allocatedFlatDiscount + lineDiscount);
    }

    // Net taxable value = gross taxable - proportional flat discount share
    const netTaxableValue = Math.max(0, roundToTwo(line.grossTaxableValue - lineDiscount));
    netTaxableSubtotal += netTaxableValue;

    // Tax on net taxable value (not on gross!)
    const totalTaxForLine = roundToTwo(netTaxableValue * (line.gstRate / 100));

    // CGST/SGST split with floor/ceil to prevent rounding mismatch
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (!isTaxZero) {
      if (isIntraState && !isExport) {
        cgst = floorToTwo(totalTaxForLine / 2);
        sgst = roundToTwo(totalTaxForLine - cgst);
        totalCgst += cgst;
        totalSgst += sgst;
      } else {
        igst = totalTaxForLine;
        totalIgst += igst;
      }
    }

    // Cess calculation
    let cessAmount = 0;
    if (line.cessPercent > 0) {
      cessAmount += roundToTwo(netTaxableValue * (line.cessPercent / 100));
    }
    if (line.cessPerUnit > 0) {
      cessAmount += roundToTwo(line.qty * line.cessPerUnit);
    }
    cessAmount = roundToTwo(cessAmount);
    totalCess += cessAmount;

    const itemTotal = roundToTwo(netTaxableValue + totalTaxForLine + cessAmount);

    return {
      ...item,
      quantity: line.qty,
      rate: line.rate,
      discountPercent: line.discPct,
      discountAmount: line.discAmount,
      gstRate: line.gstRate,
      grossTaxableValue: line.grossTaxableValue,
      flatDiscountShare: lineDiscount,
      taxableValue: netTaxableValue,
      taxInclusive: line.itemTaxInclusive,
      cessPercent: line.cessPercent,
      cessPerUnit: line.cessPerUnit,
      cessAmount,
      cgst,
      sgst,
      igst,
      totalTaxForLine,
      itemTotal
    };
  });

  // Round accumulated totals
  totalCgst = roundToTwo(totalCgst);
  totalSgst = roundToTwo(totalSgst);
  totalIgst = roundToTwo(totalIgst);
  totalCess = roundToTwo(totalCess);
  netTaxableSubtotal = roundToTwo(netTaxableSubtotal);

  const totalTax = roundToTwo(
    isTaxZero ? 0 : (isIntraState && !isExport ? totalCgst + totalSgst : totalIgst)
  );

  const unroundedGrandTotal = roundToTwo(netTaxableSubtotal + totalTax + totalCess);
  const grandTotal = Math.round(unroundedGrandTotal);
  const roundOff = roundToTwo(grandTotal - unroundedGrandTotal);

  return {
    calculatedItems,
    rawSubtotal: roundToTwo(rawSubtotal),
    flatDiscVal,
    flatDiscountType,
    netTaxableSubtotal,
    totalCgst,
    totalSgst,
    totalIgst,
    totalCess,
    totalTax,
    unroundedGrandTotal,
    grandTotal,
    roundOff,
    // Metadata for consumers
    isIntraState,
    isBillOfSupply,
    isExport,
    isExportWithLUT,
    isTaxZero
  };
}

