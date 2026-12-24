import { describe, it, expect } from 'vitest';
import { 
  calculateInvoiceTotals, 
  GST_RATES, 
  GST_RATES_LEGACY, 
  getApplicableGstRates, 
  roundToTwo 
} from '../gstCalculator.js';

// ─── Helper: single-item invoice shortcut ────────────────────────────────────
function calcSingleItem(overrides = {}, invoiceOverrides = {}) {
  const item = {
    name: 'Test Item',
    hsnCode: '8471',
    quantity: 1,
    rate: 1000,
    discountPercent: 0,
    uom: 'Pcs',
    gstRate: 18,
    cessPercent: 0,
    cessPerUnit: 0,
    ...overrides
  };
  return calculateInvoiceTotals({
    items: [item],
    businessStateCode: '27',
    customerStateCode: '27',
    invoiceType: 'TAX_INVOICE',
    exportType: '',
    flatDiscount: 0,
    flatDiscountType: 'flat',
    taxInclusive: false,
    ...invoiceOverrides
  });
}

// ═════════════════════════════════════════════════════════════════════════════
// 1. GST RATE SLABS (GST 2.0)
// ═════════════════════════════════════════════════════════════════════════════
describe('GST 2.0 Rate Slabs', () => {
  it('should contain updated GST 2.0 rates', () => {
    expect(GST_RATES).toEqual([0, 0.25, 3, 5, 18, 40]);
  });

  it('should NOT contain abolished 12% or 28% rates', () => {
    expect(GST_RATES).not.toContain(12);
    expect(GST_RATES).not.toContain(28);
  });

  it('allows legacy 12% and 28% rates for pre-Sep 2025 backdated invoices', () => {
    const legacyRates = getApplicableGstRates('2024-08-15');
    expect(legacyRates).toEqual([0, 5, 12, 18, 28]);
    expect(legacyRates).toContain(12);
    expect(legacyRates).toContain(28);
  });

  it('enforces GST 2.0 slabs for current/future dates', () => {
    const currentRates = getApplicableGstRates('2026-10-30');
    expect(currentRates).toEqual([0, 0.25, 3, 5, 18, 40]);
    expect(currentRates).not.toContain(12);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. INTRA-STATE (CGST + SGST)
// ═════════════════════════════════════════════════════════════════════════════
describe('Intra-state (CGST + SGST)', () => {
  it('18% on ₹1000 → CGST ₹90 + SGST ₹90', () => {
    const result = calcSingleItem({ rate: 1000, gstRate: 18 });
    expect(result.totalCgst).toBe(90);
    expect(result.totalSgst).toBe(90);
    expect(result.totalIgst).toBe(0);
    expect(result.totalTax).toBe(180);
    expect(result.calculatedItems[0].taxableValue).toBe(1000);
  });

  it('5% on ₹500 → CGST ₹12.50 + SGST ₹12.50', () => {
    const result = calcSingleItem({ rate: 500, gstRate: 5 });
    expect(result.totalCgst).toBe(12.5);
    expect(result.totalSgst).toBe(12.5);
    expect(result.totalTax).toBe(25);
  });

  it('40% demerit slab on ₹10000 → CGST ₹2000 + SGST ₹2000', () => {
    const result = calcSingleItem({ rate: 10000, gstRate: 40 });
    expect(result.totalCgst).toBe(2000);
    expect(result.totalSgst).toBe(2000);
    expect(result.totalTax).toBe(4000);
  });

  it('0.25% on ₹100000 (diamonds) → CGST ₹125 + SGST ₹125', () => {
    const result = calcSingleItem({ rate: 100000, gstRate: 0.25 });
    expect(result.totalCgst).toBe(125);
    expect(result.totalSgst).toBe(125);
    expect(result.totalTax).toBe(250);
  });

  it('3% on ₹50000 (gold) → CGST ₹750 + SGST ₹750', () => {
    const result = calcSingleItem({ rate: 50000, gstRate: 3 });
    expect(result.totalCgst).toBe(750);
    expect(result.totalSgst).toBe(750);
    expect(result.totalTax).toBe(1500);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. INTER-STATE (IGST)
// ═════════════════════════════════════════════════════════════════════════════
describe('Inter-state (IGST)', () => {
  it('18% on ₹1000, state 27→29 → IGST ₹180', () => {
    const result = calcSingleItem(
      { rate: 1000, gstRate: 18 },
      { businessStateCode: '27', customerStateCode: '29' }
    );
    expect(result.totalCgst).toBe(0);
    expect(result.totalSgst).toBe(0);
    expect(result.totalIgst).toBe(180);
    expect(result.totalTax).toBe(180);
    expect(result.isIntraState).toBe(false);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. FLAT DISCOUNT — TAX ON NET TAXABLE (Section 15(3))
// ═════════════════════════════════════════════════════════════════════════════
describe('Flat Discount (Section 15(3))', () => {
  it('₹2000 flat discount on ₹10000 → tax on ₹8000', () => {
    const result = calcSingleItem(
      { rate: 10000, gstRate: 18 },
      { flatDiscount: 2000, flatDiscountType: 'flat' }
    );
    expect(result.flatDiscVal).toBe(2000);
    expect(result.netTaxableSubtotal).toBe(8000);
    expect(result.totalTax).toBe(1440); // 8000 * 18%
    expect(result.calculatedItems[0].taxableValue).toBe(8000);
    expect(result.grandTotal).toBe(9440); // 8000 net + 1440 tax = 9440
  });

  it('20% flat discount on ₹10000 → tax on ₹8000', () => {
    const result = calcSingleItem(
      { rate: 10000, gstRate: 18 },
      { flatDiscount: 20, flatDiscountType: 'percent' }
    );
    expect(result.flatDiscVal).toBe(2000);
    expect(result.netTaxableSubtotal).toBe(8000);
    expect(result.totalTax).toBe(1440);
  });

  it('flat discount proportionally distributed across 2 items', () => {
    const items = [
      { name: 'A', hsnCode: '1', quantity: 1, rate: 6000, discountPercent: 0, uom: 'Pcs', gstRate: 18, cessPercent: 0, cessPerUnit: 0 },
      { name: 'B', hsnCode: '2', quantity: 1, rate: 4000, discountPercent: 0, uom: 'Pcs', gstRate: 18, cessPercent: 0, cessPerUnit: 0 }
    ];
    const result = calculateInvoiceTotals({
      items,
      businessStateCode: '27',
      customerStateCode: '27',
      flatDiscount: 1000,
      flatDiscountType: 'flat'
    });
    // Item A gets 60% of ₹1000 = ₹600 discount → taxable ₹5400
    // Item B gets 40% of ₹1000 = ₹400 discount → taxable ₹3600
    expect(result.calculatedItems[0].taxableValue).toBe(5400);
    expect(result.calculatedItems[1].taxableValue).toBe(3600);
    expect(result.netTaxableSubtotal).toBe(9000);
    expect(result.totalTax).toBe(1620); // 9000 * 18%
  });

  it('flat discount cannot exceed raw subtotal', () => {
    const result = calcSingleItem(
      { rate: 1000, gstRate: 18 },
      { flatDiscount: 5000, flatDiscountType: 'flat' }
    );
    expect(result.flatDiscVal).toBe(1000); // capped at rawSubtotal
    expect(result.netTaxableSubtotal).toBe(0);
    expect(result.totalTax).toBe(0);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 5. CGST/SGST ODD PAISE ROUNDING
// ═════════════════════════════════════════════════════════════════════════════
describe('CGST/SGST Rounding (floor/ceil split)', () => {
  it('₹0.05 tax → CGST ₹0.02 + SGST ₹0.03 (sum = ₹0.05)', () => {
    // taxable = 0.277... → 18% = 0.05
    // We need a line where tax = 0.05
    // taxable ≈ 0.28, tax = 0.28*18/100 = 0.0504 → rounds to 0.05
    // Let's use 5% on ₹1 = 0.05 tax
    const result = calcSingleItem({ rate: 1, gstRate: 5 });
    const item = result.calculatedItems[0];
    expect(item.cgst + item.sgst).toBe(item.totalTaxForLine);
    expect(item.cgst).toBe(0.02);  // floor(0.025) = 0.02
    expect(item.sgst).toBe(0.03);  // 0.05 - 0.02 = 0.03
  });

  it('₹1.01 tax → CGST ₹0.50 + SGST ₹0.51 (sum = ₹1.01)', () => {
    // 18% on ₹5.61 = 1.0098 → rounds to 1.01
    const result = calcSingleItem({ rate: 5.61, gstRate: 18 });
    const item = result.calculatedItems[0];
    expect(item.cgst + item.sgst).toBe(item.totalTaxForLine);
  });

  it('₹0.01 tax → CGST ₹0.00 + SGST ₹0.01', () => {
    // 5% on ₹0.20 = 0.01
    const result = calcSingleItem({ rate: 0.20, gstRate: 5 });
    const item = result.calculatedItems[0];
    expect(item.cgst).toBe(0);
    expect(item.sgst).toBe(0.01);
    expect(item.cgst + item.sgst).toBe(item.totalTaxForLine);
  });

  it('many items: sum of CGST+SGST always equals line tax', () => {
    const items = Array.from({ length: 50 }, (_, i) => ({
      name: `Item${i}`, hsnCode: '1', quantity: 1, 
      rate: 100 + i * 3.33, discountPercent: 0, uom: 'Pcs', gstRate: 18,
      cessPercent: 0, cessPerUnit: 0
    }));
    const result = calculateInvoiceTotals({
      items, businessStateCode: '27', customerStateCode: '27'
    });
    result.calculatedItems.forEach(item => {
      expect(roundToTwo(item.cgst + item.sgst)).toBe(item.totalTaxForLine);
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 6. TAX-INCLUSIVE (MRP MODE)
// ═════════════════════════════════════════════════════════════════════════════
describe('Tax-inclusive (MRP)', () => {
  it('₹1180 MRP @ 18% → taxable ₹1000, tax ₹180', () => {
    const result = calcSingleItem(
      { rate: 1180, gstRate: 18 },
      { taxInclusive: true }
    );
    expect(result.calculatedItems[0].taxableValue).toBe(1000);
    expect(result.totalTax).toBe(180);
    expect(result.grandTotal).toBe(1180);
  });

  it('₹105 MRP @ 5% → taxable ₹100, tax ₹5', () => {
    const result = calcSingleItem(
      { rate: 105, gstRate: 5 },
      { taxInclusive: true }
    );
    expect(result.calculatedItems[0].taxableValue).toBe(100);
    expect(result.totalTax).toBe(5);
  });

  it('item-level taxInclusive overrides invoice-level', () => {
    const result = calcSingleItem(
      { rate: 1180, gstRate: 18, taxInclusive: true },
      { taxInclusive: false }
    );
    expect(result.calculatedItems[0].taxableValue).toBe(1000);
    expect(result.totalTax).toBe(180);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 7. CESS
// ═════════════════════════════════════════════════════════════════════════════
describe('Cess', () => {
  it('18% GST + 5% cess on ₹10000', () => {
    const result = calcSingleItem({ rate: 10000, gstRate: 18, cessPercent: 5 });
    expect(result.calculatedItems[0].cessAmount).toBe(500);
    expect(result.totalCess).toBe(500);
    expect(result.totalTax).toBe(1800);
    expect(result.grandTotal).toBe(Math.round(10000 + 1800 + 500));
  });

  it('per-unit cess: 10 units × ₹5/unit cess', () => {
    const result = calcSingleItem({ rate: 1000, quantity: 10, gstRate: 18, cessPerUnit: 5 });
    expect(result.calculatedItems[0].cessAmount).toBe(50);
    expect(result.totalCess).toBe(50);
  });

  it('both % and per-unit cess combined', () => {
    const result = calcSingleItem({
      rate: 1000, quantity: 5, gstRate: 18,
      cessPercent: 10, cessPerUnit: 2
    });
    // taxable = 5000, cess = 5000*10% + 5*2 = 500 + 10 = 510
    expect(result.calculatedItems[0].cessAmount).toBe(510);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 8. ZERO QUANTITY / EDGE CASES
// ═════════════════════════════════════════════════════════════════════════════
describe('Edge Cases', () => {
  it('quantity 0 → all zeros', () => {
    const result = calcSingleItem({ quantity: 0, rate: 1000, gstRate: 18 });
    expect(result.netTaxableSubtotal).toBe(0);
    expect(result.totalTax).toBe(0);
    expect(result.grandTotal).toBe(0);
  });

  it('rate 0 → all zeros', () => {
    const result = calcSingleItem({ quantity: 10, rate: 0, gstRate: 18 });
    expect(result.netTaxableSubtotal).toBe(0);
    expect(result.totalTax).toBe(0);
  });

  it('0% GST rate → no tax', () => {
    const result = calcSingleItem({ rate: 1000, gstRate: 0 });
    expect(result.totalTax).toBe(0);
    expect(result.grandTotal).toBe(1000);
  });

  it('decimal quantity: 1.5 Kg × ₹200 = ₹300 taxable', () => {
    const result = calcSingleItem({ quantity: 1.5, rate: 200, gstRate: 18 });
    expect(result.calculatedItems[0].taxableValue).toBe(300);
    expect(result.totalTax).toBe(54); // 300 * 18%
  });

  it('very small decimal quantity: 0.001 × ₹100000 = ₹100 taxable', () => {
    const result = calcSingleItem({ quantity: 0.001, rate: 100000, gstRate: 18 });
    expect(result.calculatedItems[0].taxableValue).toBe(100);
    expect(result.totalTax).toBe(18);
  });

  it('large amount: ₹1 crore (₹10,000,000)', () => {
    const result = calcSingleItem({ rate: 10000000, gstRate: 18 });
    expect(result.totalTax).toBe(1800000);
    expect(result.grandTotal).toBe(11800000);
  });

  it('item-level percentage discount 10% on ₹1000', () => {
    const result = calcSingleItem({ rate: 1000, discountPercent: 10, gstRate: 18 });
    expect(result.calculatedItems[0].taxableValue).toBe(900);
    expect(result.totalTax).toBe(162); // 900 * 18%
  });

  it('empty items array → all zeros', () => {
    const result = calculateInvoiceTotals({ items: [] });
    expect(result.netTaxableSubtotal).toBe(0);
    expect(result.totalTax).toBe(0);
    expect(result.grandTotal).toBe(0);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 9. BILL OF SUPPLY / EXPORT
// ═════════════════════════════════════════════════════════════════════════════
describe('Bill of Supply & Export', () => {
  it('Bill of Supply → 0 tax regardless of GST rate', () => {
    const result = calcSingleItem(
      { rate: 1000, gstRate: 18 },
      { invoiceType: 'BILL_OF_SUPPLY' }
    );
    expect(result.totalTax).toBe(0);
    expect(result.isBillOfSupply).toBe(true);
    expect(result.grandTotal).toBe(1000);
  });

  it('Export with LUT → 0 tax', () => {
    const result = calcSingleItem(
      { rate: 1000, gstRate: 18 },
      { invoiceType: 'EXPORT_INVOICE', exportType: 'LUT' }
    );
    expect(result.totalTax).toBe(0);
    expect(result.isExportWithLUT).toBe(true);
  });

  it('Export with tax → IGST charged', () => {
    const result = calcSingleItem(
      { rate: 1000, gstRate: 18 },
      { invoiceType: 'EXPORT_INVOICE', exportType: 'WITH_TAX' }
    );
    expect(result.totalIgst).toBe(180);
    expect(result.totalTax).toBe(180);
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 10. ROUND-OFF
// ═════════════════════════════════════════════════════════════════════════════
describe('Grand Total Round-off', () => {
  it('grand total rounded to nearest rupee', () => {
    // 18% on ₹123 = 22.14, total = 145.14 → rounds to 145
    const result = calcSingleItem({ rate: 123, gstRate: 18 });
    expect(result.grandTotal).toBe(Math.round(result.unroundedGrandTotal));
    expect(typeof result.roundOff).toBe('number');
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 11. roundToTwo helper
// ═════════════════════════════════════════════════════════════════════════════
describe('roundToTwo', () => {
  it('basic rounding', () => {
    expect(roundToTwo(1.005)).toBe(1.01); // This is a notorious JS edge case
    expect(roundToTwo(1.004)).toBe(1);
    expect(roundToTwo(0.1 + 0.2)).toBe(0.3);
    expect(roundToTwo(99.999)).toBe(100);
  });
});

describe('paisa-exact rounding', () => {
  it('splits an even line tax into equal CGST and SGST despite float noise', () => {
    const { calculatedItems } = calculateInvoiceTotals({
      items: [{ quantity: 1, rate: 3.2, gstRate: 18 }]
    });
    expect(calculatedItems[0].totalTaxForLine).toBe(0.58);
    expect(calculatedItems[0].cgst).toBe(0.29);
    expect(calculatedItems[0].sgst).toBe(0.29);
  });

  it('never splits an even line tax unequally across a range of rates', () => {
    for (let paise = 1; paise <= 5000; paise++) {
      const { calculatedItems } = calculateInvoiceTotals({
        items: [{ quantity: 1, rate: paise / 100, gstRate: 18 }]
      });
      const { totalTaxForLine, cgst, sgst } = calculatedItems[0];
      expect(roundToTwo(cgst + sgst)).toBe(totalTaxForLine);
      if (Math.round(totalTaxForLine * 100) % 2 === 0) expect(cgst).toBe(sgst);
    }
  });

  it('allocates the full flat discount across lines with no paisa leftover', () => {
    const result = calculateInvoiceTotals({
      items: [1, 2, 3].map(() => ({ quantity: 1, rate: 100, gstRate: 0 })),
      flatDiscount: 100
    });
    const allocated = result.calculatedItems.reduce((sum, it) => sum + it.flatDiscountShare, 0);
    expect(roundToTwo(allocated)).toBe(100);
    expect(result.netTaxableSubtotal).toBe(200);
  });
});

