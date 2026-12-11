import { describe, it, expect } from 'vitest';
import {
  GST_CALC_MODES,
  SUPPLY_TYPES,
  INTER_STATE_HINT_MESSAGE,
  calculateGstBreakdown,
  buildGstSummaryText,
  buildInvoicePrefillUrl,
  parseInvoicePrefillParams,
  resolvePrefillCustomerState,
  evaluatePlaceOfSupplyTaxMode
} from '../gstCalculatorTool.js';
import { formatCurrencyIN } from '../invoiceRule46.js';
import worker from '../../../../worker.js';

describe('GST Calculator Tool Utility (gstCalculatorTool)', () => {
  describe('Exclusive GST calculations (5%, 18%, 40%, 0.25%, custom 12.5%)', () => {
    it('computes 18% exclusive intra-state worked example (₹1,000 -> ₹1,180, CGST ₹90 + SGST ₹90)', () => {
      const res = calculateGstBreakdown({
        amount: 1000,
        rate: 18,
        mode: GST_CALC_MODES.EXCLUSIVE,
        supplyType: SUPPLY_TYPES.INTRA
      });
      expect(res.taxableValue).toBe(1000);
      expect(res.totalGst).toBe(180);
      expect(res.cgst).toBe(90);
      expect(res.sgst).toBe(90);
      expect(res.igst).toBe(0);
      expect(res.finalAmount).toBe(1180);
      expect(formatCurrencyIN(res.finalAmount)).toBe('1,180.00');
    });

    it('computes 5%, 40%, 0.25%, and custom 12.5% exclusive cleanly with exact CGST/SGST and IGST', () => {
      const r5 = calculateGstBreakdown({ amount: 2000, rate: 5, mode: GST_CALC_MODES.EXCLUSIVE, supplyType: SUPPLY_TYPES.INTRA });
      expect(r5.taxableValue).toBe(2000);
      expect(r5.totalGst).toBe(100);
      expect(r5.cgst).toBe(50);
      expect(r5.sgst).toBe(50);
      expect(r5.finalAmount).toBe(2100);

      const r40 = calculateGstBreakdown({ amount: 1500, rate: 40, mode: GST_CALC_MODES.EXCLUSIVE, supplyType: SUPPLY_TYPES.INTER });
      expect(r40.totalGst).toBe(600);
      expect(r40.igst).toBe(600);
      expect(r40.cgst).toBe(0);
      expect(r40.sgst).toBe(0);
      expect(r40.finalAmount).toBe(2100);

      const rDiamond = calculateGstBreakdown({ amount: 100000, rate: 0.25, mode: GST_CALC_MODES.EXCLUSIVE, supplyType: SUPPLY_TYPES.INTRA });
      expect(rDiamond.totalGst).toBe(250);
      expect(rDiamond.cgst).toBe(125);
      expect(rDiamond.sgst).toBe(125);
      expect(rDiamond.finalAmount).toBe(100250);
      expect(formatCurrencyIN(rDiamond.finalAmount)).toBe('1,00,250.00');

      const rCustom = calculateGstBreakdown({ amount: 1000, rate: 12.5, mode: GST_CALC_MODES.EXCLUSIVE, supplyType: SUPPLY_TYPES.INTRA });
      expect(rCustom.totalGst).toBe(125);
      expect(rCustom.cgst).toBe(62.5);
      expect(rCustom.sgst).toBe(62.5);
      expect(rCustom.finalAmount).toBe(1125);
    });
  });

  describe('Inclusive / Reverse GST calculations (5%, 18%, 40%, 0.25%, custom 12.5%)', () => {
    it('computes 18% inclusive worked example (₹1,180 -> taxable ₹1,000, GST ₹180)', () => {
      const res = calculateGstBreakdown({
        amount: 1180,
        rate: 18,
        mode: GST_CALC_MODES.INCLUSIVE,
        supplyType: SUPPLY_TYPES.INTRA
      });
      expect(res.taxableValue).toBe(1000);
      expect(res.totalGst).toBe(180);
      expect(res.cgst).toBe(90);
      expect(res.sgst).toBe(90);
      expect(res.igst).toBe(0);
      expect(res.finalAmount).toBe(1180);
    });

    it('computes 5%, 40%, 0.25%, and custom 12.5% inclusive with exact paisa sum', () => {
      const r5 = calculateGstBreakdown({ amount: 1050, rate: 5, mode: GST_CALC_MODES.INCLUSIVE, supplyType: SUPPLY_TYPES.INTRA });
      expect(r5.taxableValue).toBe(1000);
      expect(r5.totalGst).toBe(50);
      expect(r5.cgst).toBe(25);
      expect(r5.sgst).toBe(25);

      const r40 = calculateGstBreakdown({ amount: 1400, rate: 40, mode: GST_CALC_MODES.INCLUSIVE, supplyType: SUPPLY_TYPES.INTER });
      expect(r40.taxableValue).toBe(1000);
      expect(r40.totalGst).toBe(400);
      expect(r40.igst).toBe(400);

      const rDiamond = calculateGstBreakdown({ amount: 10025, rate: 0.25, mode: GST_CALC_MODES.INCLUSIVE, supplyType: SUPPLY_TYPES.INTRA });
      expect(rDiamond.taxableValue).toBe(10000);
      expect(rDiamond.totalGst).toBe(25);
      expect(rDiamond.cgst).toBe(12.5);
      expect(rDiamond.sgst).toBe(12.5);

      const rCustom = calculateGstBreakdown({ amount: 1000, rate: 12.5, mode: GST_CALC_MODES.INCLUSIVE, supplyType: SUPPLY_TYPES.INTRA });
      expect(rCustom.taxableValue).toBe(888.89);
      expect(rCustom.totalGst).toBe(111.11);
      expect(rCustom.cgst + rCustom.sgst).toBeCloseTo(111.11, 2);
      expect(rCustom.cgst).toBe(55.56);
      expect(rCustom.sgst).toBe(55.55);
    });
  });

  describe('Edge cases, Indian formatting & summary text', () => {
    it('safely handles empty, 0, negative, and garbage inputs as zero', () => {
      for (const bad of ['', null, undefined, 0, -500, '-1,200', 'abc']) {
        const res = calculateGstBreakdown({ amount: bad, rate: 18, mode: GST_CALC_MODES.EXCLUSIVE });
        expect(res.taxableValue).toBe(0);
        expect(res.totalGst).toBe(0);
        expect(res.cgst).toBe(0);
        expect(res.sgst).toBe(0);
        expect(res.igst).toBe(0);
        expect(res.finalAmount).toBe(0);
      }
    });

    it('handles very large amounts like 10 crore accurately with Indian formatting', () => {
      const ex10Cr = calculateGstBreakdown({
        amount: '10,00,00,000',
        rate: 18,
        mode: GST_CALC_MODES.EXCLUSIVE,
        supplyType: SUPPLY_TYPES.INTRA
      });
      expect(ex10Cr.taxableValue).toBe(100000000);
      expect(ex10Cr.totalGst).toBe(18000000);
      expect(ex10Cr.cgst).toBe(9000000);
      expect(ex10Cr.sgst).toBe(9000000);
      expect(ex10Cr.finalAmount).toBe(118000000);
      expect(formatCurrencyIN(ex10Cr.finalAmount)).toBe('11,80,00,000.00');

      const in10Cr = calculateGstBreakdown({
        amount: 100000000,
        rate: 18,
        mode: GST_CALC_MODES.INCLUSIVE,
        supplyType: SUPPLY_TYPES.INTER
      });
      expect(in10Cr.taxableValue).toBe(84745762.71);
      expect(in10Cr.totalGst).toBe(15254237.29);
      expect(in10Cr.igst).toBe(15254237.29);
      expect(formatCurrencyIN(in10Cr.taxableValue)).toBe('8,47,45,762.71');

      const summary = buildGstSummaryText(ex10Cr);
      expect(summary).toContain('₹10,00,00,000.00');
      expect(summary).toContain('₹11,80,00,000.00');
      expect(summary).toContain('https://gstbillo.com/gst-calculator');
    });
  });

  describe('Invoice prefill param parsing & Worker indexability', () => {
    it('builds and parses /invoices/new query params and sessionStorage fallback cleanly', () => {
      const url = buildInvoicePrefillUrl({
        taxableValue: 888.89,
        gstRate: 12.5,
        supplyType: SUPPLY_TYPES.INTER
      });
      expect(url).toBe('/invoices/new?prefill=calc&rate=888.89&gst=12.5&supply=inter');

      const parsed = parseInvoicePrefillParams(url.split('?')[1]);
      expect(parsed).toEqual({
        rate: 888.89,
        gstRate: 12.5,
        isCustomGst: true,
        quantity: 1,
        supplyType: 'inter'
      });

      const stdSlab = parseInvoicePrefillParams('?prefill=calc&rate=1000&gst=18&supply=intra');
      expect(stdSlab).toEqual({
        rate: 1000,
        gstRate: 18,
        isCustomGst: false,
        quantity: 1,
        supplyType: 'intra'
      });

      const fromSession = parseInvoicePrefillParams('', JSON.stringify({ rate: 5000, gstRate: 5, supplyType: 'intra' }));
      expect(fromSession).toEqual({
        rate: 5000,
        gstRate: 5,
        isCustomGst: false,
        quantity: 1,
        supplyType: 'intra'
      });
    });

    it('returns null when no prefill or invalid/zero/negative amount exists', () => {
      expect(parseInvoicePrefillParams('')).toBeNull();
      expect(parseInvoicePrefillParams('?prefill=calc&rate=0&gst=18')).toBeNull();
      expect(parseInvoicePrefillParams('?prefill=calc&rate=-100&gst=18')).toBeNull();
      expect(parseInvoicePrefillParams('?prefill=calc&rate=abc&gst=18')).toBeNull();
      expect(parseInvoicePrefillParams('', 'not-json')).toBeNull();
    });

    it('leaves customer state empty on inter-state prefill without guessing 07 and pauses tax calculation until user selects a state', () => {
      expect(INTER_STATE_HINT_MESSAGE).toBe('Customer ka state chunein (IGST bill ke liye zaroori)');

      const interState = resolvePrefillCustomerState(
        { rate: 1000, gstRate: 18, supplyType: SUPPLY_TYPES.INTER },
        { stateCode: '27', stateName: 'Maharashtra' }
      );
      expect(interState).toEqual({
        stateCode: '',
        stateName: '',
        supplyIntent: 'inter',
        needsStateSelection: true
      });
      expect(interState.stateCode).not.toBe('07');

      const pendingMode = evaluatePlaceOfSupplyTaxMode({
        invoiceType: 'TAX_INVOICE',
        businessStateCode: '27',
        customerStateCode: interState.stateCode
      });
      expect(pendingMode.hasCustomerState).toBe(false);
      expect(pendingMode.taxPendingState).toBe(true);
      expect(pendingMode.isIntraState).toBeNull();

      const chosenDifferentState = evaluatePlaceOfSupplyTaxMode({
        invoiceType: 'TAX_INVOICE',
        businessStateCode: '27',
        customerStateCode: '24'
      });
      expect(chosenDifferentState.taxPendingState).toBe(false);
      expect(chosenDifferentState.isIntraState).toBe(false);

      const intraState = resolvePrefillCustomerState(
        { rate: 1000, gstRate: 18, supplyType: SUPPLY_TYPES.INTRA },
        { stateCode: '27', stateName: 'Maharashtra' }
      );
      expect(intraState).toEqual({
        stateCode: '27',
        stateName: 'Maharashtra',
        supplyIntent: 'intra',
        needsStateSelection: false
      });
    });

    it('keeps /gst-calculator indexable in Cloudflare worker', async () => {
      const sampleHtml = '<!doctype html><html><head><meta name="robots" content="index, follow, max-image-preview:large" /></head><body></body></html>';
      const env = {
        ASSETS: {
          fetch: async () => new Response(sampleHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
        }
      };
      const res = await worker.fetch(new Request('https://gstbillo.com/gst-calculator'), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBeNull();
    });
  });
});
