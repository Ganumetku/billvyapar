import { describe, it, expect } from 'vitest';
import { 
  getApplicableGstRates, 
  calculateInvoiceTotals, 
  isLegacyGstRate,
  GST_RATES, 
  GST_RATES_LEGACY,
  GST_2_0_EFFECTIVE_DATE 
} from '../gstCalculator.js';
import { generateInvoicePDF } from '../pdfGenerator.js';

describe('GST Rates Dynamic Application & Legacy Compatibility Tests', () => {
  it('returns legacy rates (0, 5, 12, 18, 28) for invoices dated before 22 Sep 2025', () => {
    const preDate = '2025-05-15';
    const rates = getApplicableGstRates(preDate);
    expect(rates).toEqual([0, 5, 12, 18, 28]);
    expect(rates).toContain(12);
    expect(rates).toContain(28);
    expect(rates).not.toContain(40);
  });

  it('returns GST 2.0 rates (0, 0.25, 3, 5, 18, 40) for invoices dated on or after 22 Sep 2025', () => {
    const onDate = '2025-09-22';
    const futureDate = '2026-11-24';
    
    const ratesOn = getApplicableGstRates(onDate);
    expect(ratesOn).toEqual([0, 0.25, 3, 5, 18, 40]);
    expect(ratesOn).toContain(40);
    expect(ratesOn).not.toContain(12);
    expect(ratesOn).not.toContain(28);

    const ratesFuture = getApplicableGstRates(futureDate);
    expect(ratesFuture).toEqual([0, 0.25, 3, 5, 18, 40]);
  });

  it('flags legacy 12% and 28% rates with warning for bills on/after 22 Sep 2025, but permits them for backdated bills', () => {
    // Current / Post-Sep 2025 bill
    expect(isLegacyGstRate(12, '2026-11-24')).toBe(true);
    expect(isLegacyGstRate(28, '2026-11-24')).toBe(true);
    expect(isLegacyGstRate(18, '2026-11-24')).toBe(false);
    expect(isLegacyGstRate(5, '2026-11-24')).toBe(false);
    expect(isLegacyGstRate(40, '2026-11-24')).toBe(false);

    // Pre-Sep 2025 backdated bill
    expect(isLegacyGstRate(12, '2025-04-10')).toBe(false);
    expect(isLegacyGstRate(28, '2025-04-10')).toBe(false);
  });

  it('confirms warning appears if bill date is changed to on/after 22 Sep 2025 after a legacy item was added, and clears when changed back', () => {
    let invoiceDate = '2025-04-10'; // Initially pre-cutoff
    const lineItem = { name: 'Legacy 12% Item', gstRate: 12 };

    // 1. Pre-cutoff date: valid historical rate, NO warning
    expect(isLegacyGstRate(lineItem.gstRate, invoiceDate)).toBe(false);

    // 2. User changes bill date to current date (on/after 22 Sep 2025)
    invoiceDate = '2026-11-24';
    expect(isLegacyGstRate(lineItem.gstRate, invoiceDate)).toBe(true);

    // 3. User changes bill date back to historical date
    invoiceDate = '2025-05-15';
    expect(isLegacyGstRate(lineItem.gstRate, invoiceDate)).toBe(false);
  });

  it('simulates picking a catalog item with legacy rate and resolving it via 1-tap replacement', () => {
    const invoiceDate = '2026-11-24';
    const catalogItemPicked = {
      id: 'item-101',
      name: 'Old Catalog Garment',
      price: 1500,
      gstRate: 12
    };

    // 1. Initial pick: legacy rate is flagged
    let currentGstRate = catalogItemPicked.gstRate;
    expect(isLegacyGstRate(currentGstRate, invoiceDate)).toBe(true);

    // 2. User one-tap replaces to 18% (or 5%)
    currentGstRate = 18;
    expect(isLegacyGstRate(currentGstRate, invoiceDate)).toBe(false);

    // 3. Invoice recalculates cleanly with valid slab
    const totals = calculateInvoiceTotals({
      items: [{ name: catalogItemPicked.name, quantity: 1, rate: catalogItemPicked.price, gstRate: currentGstRate }],
      businessStateCode: '27',
      customerStateCode: '27',
      invoiceType: 'TAX_INVOICE'
    });
    expect(totals.totalCgst).toBe(135);
    expect(totals.totalSgst).toBe(135);
    expect(totals.grandTotal).toBe(1770);
  });

  it('calculates existing saved invoices with legacy 12% and 28% items correctly (Intra-state)', () => {
    const legacyItems = [
      {
        name: 'Legacy 12% Item (Processed Food)',
        quantity: 2,
        rate: 500,
        discountPercent: 0,
        gstRate: 12
      },
      {
        name: 'Legacy 28% Item (Cement/Air Conditioner)',
        quantity: 1,
        rate: 1000,
        discountPercent: 0,
        gstRate: 28
      }
    ];

    const result = calculateInvoiceTotals({
      items: legacyItems,
      businessStateCode: '27',
      customerStateCode: '27',
      invoiceType: 'TAX_INVOICE'
    });

    // Item 1: 1000 @ 12% = 120 tax (CGST 60, SGST 60)
    // Item 2: 1000 @ 28% = 280 tax (CGST 140, SGST 140)
    // Subtotal: 2000
    // Total CGST: 200, Total SGST: 200, Total Tax: 400
    // Grand Total: 2400
    expect(result.rawSubtotal).toBe(2000);
    expect(result.totalCgst).toBe(200);
    expect(result.totalSgst).toBe(200);
    expect(result.totalIgst).toBe(0);
    expect(result.totalTax).toBe(400);
    expect(result.grandTotal).toBe(2400);
  });

  it('calculates existing saved invoices with legacy 12% and 28% items correctly (Inter-state IGST)', () => {
    const legacyItems = [
      {
        name: 'Legacy 12% Item',
        quantity: 1,
        rate: 1000,
        discountPercent: 0,
        gstRate: 12
      },
      {
        name: 'Legacy 28% Item',
        quantity: 1,
        rate: 1000,
        discountPercent: 0,
        gstRate: 28
      }
    ];

    const result = calculateInvoiceTotals({
      items: legacyItems,
      businessStateCode: '27',
      customerStateCode: '29', // Inter-state
      invoiceType: 'TAX_INVOICE'
    });

    expect(result.rawSubtotal).toBe(2000);
    expect(result.totalCgst).toBe(0);
    expect(result.totalSgst).toBe(0);
    expect(result.totalIgst).toBe(400);
    expect(result.totalTax).toBe(400);
    expect(result.grandTotal).toBe(2400);
  });

  it('calculates invoices with 40% demerit/luxury rate and custom % (e.g. 7.5%) correctly', () => {
    const mixedItems = [
      {
        name: 'Luxury Aerated Drink / Tobacco (40% GST)',
        quantity: 10,
        rate: 100,
        discountPercent: 0,
        gstRate: 40
      },
      {
        name: 'Custom Contract Work (7.5% Custom GST)',
        quantity: 1,
        rate: 2000,
        discountPercent: 0,
        gstRate: 7.5
      }
    ];

    const result = calculateInvoiceTotals({
      items: mixedItems,
      businessStateCode: '27',
      customerStateCode: '27',
      invoiceType: 'TAX_INVOICE'
    });

    // Item 1: 1000 @ 40% = 400 tax (CGST 200, SGST 200)
    // Item 2: 2000 @ 7.5% = 150 tax (CGST 75, SGST 75)
    // Subtotal: 3000
    // Total Tax: 550 (CGST 275, SGST 275)
    // Grand Total: 3550
    expect(result.rawSubtotal).toBe(3000);
    expect(result.totalCgst).toBe(275);
    expect(result.totalSgst).toBe(275);
    expect(result.totalTax).toBe(550);
    expect(result.grandTotal).toBe(3550);
  });

  it('generates and prints valid PDF for invoices containing legacy 12% and 28% items without error', async () => {
    const mockLegacyInvoice = {
      invoiceNumber: 'INV-LEGACY-001',
      invoiceDate: '2025-04-10',
      dueDate: '2025-04-25',
      invoiceType: 'TAX_INVOICE',
      currency: 'INR',
      items: [
        {
          name: 'Legacy 12% Ghee Pack',
          hsnCode: '0405',
          quantity: 2,
          rate: 600,
          discountPercent: 0,
          uom: 'Pack',
          gstRate: 12,
          taxableValue: 1200,
          cgst: 72,
          sgst: 72,
          igst: 0,
          itemTotal: 1344
        },
        {
          name: 'Legacy 28% Compressor Unit',
          hsnCode: '8414',
          quantity: 1,
          rate: 5000,
          discountPercent: 0,
          uom: 'Pcs',
          gstRate: 28,
          taxableValue: 5000,
          cgst: 700,
          sgst: 700,
          igst: 0,
          itemTotal: 6400
        }
      ],
      subtotal: 6200,
      flatDiscount: 0,
      totalTax: 1544,
      totalCgst: 772,
      totalSgst: 772,
      totalIgst: 0,
      roundOff: 0,
      grandTotal: 7744,
      status: 'PAID'
    };

    const mockBusiness = {
      businessName: 'Sharma Trading Co.',
      gstin: '27AAACS1414Q1Z2',
      stateCode: '27',
      stateName: 'Maharashtra'
    };

    const doc = await generateInvoicePDF(mockLegacyInvoice, mockBusiness);
    expect(doc).toBeDefined();
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });

  it('generates and prints valid PDF for invoices containing 40% and custom rates without error', async () => {
    const mockNewInvoice = {
      invoiceNumber: 'INV-GST2-040',
      invoiceDate: '2026-11-24',
      dueDate: '2026-12-05',
      invoiceType: 'TAX_INVOICE',
      currency: 'INR',
      items: [
        {
          name: 'Luxury Demerit Goods',
          hsnCode: '2402',
          quantity: 5,
          rate: 200,
          discountPercent: 0,
          uom: 'Pack',
          gstRate: 40,
          taxableValue: 1000,
          cgst: 200,
          sgst: 200,
          igst: 0,
          itemTotal: 1400
        },
        {
          name: 'Special Service Line',
          hsnCode: '9983',
          quantity: 1,
          rate: 1000,
          discountPercent: 0,
          uom: 'Hrs',
          gstRate: 7.5,
          taxableValue: 1000,
          cgst: 37.5,
          sgst: 37.5,
          igst: 0,
          itemTotal: 1075
        }
      ],
      subtotal: 2000,
      flatDiscount: 0,
      totalTax: 475,
      totalCgst: 237.5,
      totalSgst: 237.5,
      totalIgst: 0,
      roundOff: 0,
      grandTotal: 2475,
      status: 'PAID'
    };

    const mockBusiness = {
      businessName: 'Apex Tech Corp',
      gstin: '27AAACT2727Q1ZW',
      stateCode: '27',
      stateName: 'Maharashtra'
    };

    const doc = await generateInvoicePDF(mockNewInvoice, mockBusiness);
    expect(doc).toBeDefined();
    expect(doc.internal.getNumberOfPages()).toBeGreaterThanOrEqual(1);
  });

  it('validates and sanitizes custom GST rates: clamps negatives to 0, max 100, handles text and decimals', () => {
    // Import validateCustomGstRate
    const { validateCustomGstRate } = require('../gstCalculator');
    
    // Negative inputs clamped to 0
    expect(validateCustomGstRate(-5)).toBe(0);
    expect(validateCustomGstRate('-18')).toBe(0);
    expect(validateCustomGstRate(-0.5)).toBe(0);

    // Inputs exceeding 100 clamped to 100
    expect(validateCustomGstRate(120)).toBe(100);
    expect(validateCustomGstRate('150.5')).toBe(100);
    expect(validateCustomGstRate(100)).toBe(100);

    // Non-numeric text and empty inputs fallback to 0
    expect(validateCustomGstRate('abc')).toBe(0);
    expect(validateCustomGstRate('')).toBe(0);
    expect(validateCustomGstRate(null)).toBe(0);
    expect(validateCustomGstRate(undefined)).toBe(0);

    // Valid positive and decimal rates preserved accurately
    expect(validateCustomGstRate(7.5)).toBe(7.5);
    expect(validateCustomGstRate('0.25')).toBe(0.25);
    expect(validateCustomGstRate('18')).toBe(18);
    expect(validateCustomGstRate('40')).toBe(40);
  });
});
