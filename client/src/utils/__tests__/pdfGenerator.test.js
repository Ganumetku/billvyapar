import { describe, it, expect } from 'vitest';
import { generateInvoicePDF } from '../pdfGenerator.js';

describe('PDF Generation Multi-Page Test (PDF-01)', () => {
  it('generates clean multi-page PDF for 100 items without error and adds pages properly', async () => {
    // Generate 100 items
    const items = Array.from({ length: 100 }, (_, i) => ({
      name: `Test Product Item #${i + 1}`,
      hsnCode: '8471',
      quantity: 2,
      rate: 150 + i,
      discountPercent: 5,
      uom: 'Pcs',
      gstRate: 18,
      taxableValue: (2 * (150 + i)) * 0.95,
      itemTotal: (2 * (150 + i)) * 0.95 * 1.18
    }));

    const mockInvoice = {
      invoiceNumber: 'INV-TEST-100',
      invoiceDate: '2026-10-31',
      dueDate: '2026-11-15',
      invoiceType: 'TAX_INVOICE',
      currency: 'INR',
      reverseCharge: true,
      items,
      subtotal: 35000,
      flatDiscount: 1000,
      totalTax: 6120,
      totalCgst: 3060,
      totalSgst: 3060,
      totalIgst: 0,
      roundOff: 0,
      grandTotal: 40120,
      status: 'UNPAID'
    };

    const mockBusiness = {
      businessName: 'Apex Enterprises',
      gstin: '27AAACT2727Q1ZW',
      stateCode: '27',
      stateName: 'Maharashtra',
      bankName: 'HDFC Bank',
      accountNumber: '50100234567890',
      ifscCode: 'HDFC0001234'
    };

    const doc = await generateInvoicePDF(mockInvoice, mockBusiness);
    expect(doc).toBeDefined();
    
    // 100 items must span at least 3 pages
    const pageCount = doc.internal.getNumberOfPages();
    expect(pageCount).toBeGreaterThanOrEqual(3);
  });
});
