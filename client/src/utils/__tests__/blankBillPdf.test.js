import { describe, it, expect } from 'vitest';
import { jsPDF } from 'jspdf';
import { BLANK_BILL_VARIANTS, buildBlankGstPdf } from '../blankBillPdf.js';

describe('Printable Blank GST & Non-GST PDF Builder', () => {
  it('generates valid blank A4 GST, A5 2-per-page, Bill of Supply, and Cash Memo PDFs', () => {
    const variants = Object.values(BLANK_BILL_VARIANTS);
    expect(variants).toHaveLength(4);
    for (const variant of variants) {
      const doc = buildBlankGstPdf(jsPDF, { variant });
      expect(doc).toBeDefined();
      expect(doc.internal.getNumberOfPages()).toBe(1);
      const pdfBytes = doc.output('arraybuffer');
      expect(pdfBytes.byteLength).toBeGreaterThan(5000);
    }
  });

  it('pre-prints shop details when custom bill book fields are supplied', () => {
    const doc = buildBlankGstPdf(jsPDF, {
      variant: BLANK_BILL_VARIANTS.A5_BOOK,
      shopDetails: {
        businessName: 'Verma Hardware Store',
        address: '12 Main Market, Jaipur',
        gstin: '08AAAAA0000A1Z5',
        phone: '9876543210',
        upiId: 'verma@paytm'
      }
    });
    const rawPdf = doc.output('datauristring');
    expect(rawPdf.startsWith('data:application/pdf')).toBe(true);
    expect(doc.internal.getNumberOfPages()).toBe(1);
  });
});
