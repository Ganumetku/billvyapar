import { describe, it, expect } from 'vitest';
import { buildThermalReceiptHtml, getReceiptUpiUri } from '../thermalReceipt.js';

const invoice = {
  invoiceNumber: 'INV-2026-0001',
  invoiceDate: '2026-12-24',
  invoiceType: 'TAX_INVOICE',
  business: { businessName: 'Shree Ganesh Kirana Store', gstin: '27ABCDE1234F1Z5', addressLine1: 'Shop 4, Main Bazar', city: 'Pune', phone: '9823456780', upiId: 'shreeganesh@upi' },
  customer: { name: 'Ramesh <Sharma>' },
  items: [
    { name: 'Aashirvaad Atta 10kg', hsnCode: '1101', quantity: 2, rate: 420, gstRate: 5, uom: 'Pcs', itemTotal: 882 },
    { name: '', quantity: 1, rate: 0 }
  ],
  subtotal: 840,
  totalCgst: 21,
  totalSgst: 21,
  totalIgst: 0,
  roundOff: 0,
  grandTotal: 882,
  paidAmount: 882,
  balanceDue: 0,
  terms: 'Goods once sold will not be taken back.\nSecond line'
};

describe('thermal receipt', () => {
  it('sizes the page to the paper width and lists items, tax and total', () => {
    const html = buildThermalReceiptHtml(invoice, { widthMm: 80 });
    expect(html).toContain('@page { size: 80mm auto; margin: 0; }');
    expect(html).toContain('width: 72mm');
    expect(html).toContain('TAX INVOICE');
    expect(html).toContain('24-12-2026');
    expect(html).toContain('2 Pcs x 420.00');
    expect(html).toContain('882.00');
    expect(html).toContain('CGST');
    expect(html).not.toContain('IGST');
    expect(html).toContain('Goods once sold will not be taken back.');
    expect(html).not.toContain('Second line');
    expect(html.match(/class="item"/g)).toHaveLength(1);
  });

  it('uses the narrower layout for 2-inch paper', () => {
    const html = buildThermalReceiptHtml(invoice, { widthMm: 58 });
    expect(html).toContain('@page { size: 58mm auto; margin: 0; }');
    expect(html).toContain('width: 48mm');
  });

  it('escapes user-entered text', () => {
    const html = buildThermalReceiptHtml(invoice);
    expect(html).toContain('Ramesh &lt;Sharma&gt;');
    expect(html).not.toContain('<Sharma>');
  });

  it('shows balance due and builds a UPI link for the unpaid amount', () => {
    const partly = { ...invoice, paidAmount: 500, balanceDue: 382 };
    const html = buildThermalReceiptHtml(partly);
    expect(html).toContain('Balance Due');
    expect(getReceiptUpiUri(partly)).toContain('am=382.00');
    expect(getReceiptUpiUri({ ...invoice, business: { ...invoice.business, upiId: '' } })).toBe('');
  });
});
