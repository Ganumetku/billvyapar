import { describe, it, expect } from 'vitest';
import {
  BILL_COPY_OPTIONS,
  REEXPORT_MODIFIED_BILL_MESSAGE,
  formatCurrencyIN,
  formatSupplierAddress,
  formatCustomerAddress,
  formatDateDDMMYYYY,
  formatGstRatePercent,
  hasInvoicePayloadChanged,
  validateRule46Warnings
} from '../invoiceRule46.js';
import { generateInvoicePDF } from '../pdfGenerator.js';

function getPdfTextContent(doc) {
  const pages = doc?.internal?.pages || [];
  return pages
    .filter(Array.isArray)
    .map((pageCmds) => pageCmds.join('\n'))
    .join('\n')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

describe('GST Rule 46 Compliance & Invoice Re-export Guard', () => {
  describe('Re-export guard when saved bill is modified', () => {
    const baseSavedInvoice = {
      invoiceNumber: 'INV-2026-0001',
      invoiceDate: '2026-12-10',
      dueDate: '2026-12-25',
      invoiceType: 'TAX_INVOICE',
      billCopyLabel: 'ORIGINAL FOR RECIPIENT',
      currency: 'INR',
      business: {
        businessName: 'Sharma Kirana Store',
        gstin: '27AAACS1414Q1Z2',
        addressLine1: 'Shop 4, Main Market',
        city: 'Mumbai',
        stateCode: '27',
        stateName: 'Maharashtra',
        phone: '9876543210'
      },
      customer: {
        id: 'cust-1',
        name: 'Ramesh Traders',
        gstin: '29AABCR1234F1Z5',
        addressLine1: 'MG Road',
        city: 'Bengaluru',
        stateCode: '29',
        stateName: 'Karnataka',
        phone: '9822011223'
      },
      items: [
        {
          id: '1',
          name: 'Refined Oil Tin',
          hsnCode: '1512',
          quantity: 2,
          rate: 2500,
          discountPercent: 0,
          uom: 'Pcs',
          gstRate: 5,
          taxableValue: 5000,
          itemTotal: 5250
        }
      ],
      flatDiscount: 0,
      subtotal: 5000,
      totalTax: 250,
      totalCgst: 0,
      totalSgst: 0,
      totalIgst: 250,
      roundOff: 0,
      grandTotal: 5250,
      paidAmount: 5250,
      balanceDue: 0,
      status: 'PAID',
      notes: '',
      terms: 'Goods once sold will not be taken back.'
    };

    it('treats unmodified form state (ignoring internal IDs and string/number formatting) as unchanged', () => {
      const unmodifiedClone = {
        ...baseSavedInvoice,
        customer: { ...baseSavedInvoice.customer, id: '' },
        items: [{ ...baseSavedInvoice.items[0], rate: '2500', quantity: '2' }]
      };
      expect(hasInvoicePayloadChanged(unmodifiedClone, baseSavedInvoice)).toBe(false);
    });

    it('detects changes to item rate, quantity, customer, or shop details and prevents stale re-export', () => {
      const modifiedRate = {
        ...baseSavedInvoice,
        items: [{ ...baseSavedInvoice.items[0], rate: 3000, taxableValue: 6000, itemTotal: 6300 }],
        subtotal: 6000,
        grandTotal: 6300
      };
      const modifiedCustomer = {
        ...baseSavedInvoice,
        customer: { ...baseSavedInvoice.customer, name: 'Suresh Enterprises' }
      };
      const modifiedShopAddr = {
        ...baseSavedInvoice,
        business: { ...baseSavedInvoice.business, addressLine1: 'Plot 99, MIDC' }
      };

      expect(hasInvoicePayloadChanged(modifiedRate, baseSavedInvoice)).toBe(true);
      expect(hasInvoicePayloadChanged(modifiedCustomer, baseSavedInvoice)).toBe(true);
      expect(hasInvoicePayloadChanged(modifiedShopAddr, baseSavedInvoice)).toBe(true);
      expect(REEXPORT_MODIFIED_BILL_MESSAGE).toBe(
        "Ye bill pehle hi save ho chuka hai. Badlav ke saath naya bill banane ke liye '+ New Bill' dabayein, ya Invoices list se is bill ko edit karein."
      );
    });
  });

  describe('B2B & Shop Address Soft Warnings (Rule 46)', () => {
    const validBusiness = {
      businessName: 'Bharat Hardware',
      addressLine1: '14 Laxmi Market',
      gstin: '27AAACB1111F1Z1',
      stateCode: '27'
    };

    it('warns when Tax Invoice has empty shop address, but not for Bill of Supply', () => {
      const warningsTaxInv = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: { ...validBusiness, addressLine1: '' },
        customer: { name: 'Walk-in', gstin: '' },
        items: [{ name: 'Paint', hsnCode: '' }]
      });
      expect(warningsTaxInv.some((w) => w.id === 'shop_address_missing')).toBe(true);

      const warningsBos = validateRule46Warnings({
        invoiceType: 'BILL_OF_SUPPLY',
        business: { ...validBusiness, addressLine1: '' },
        customer: { name: 'Walk-in', gstin: '' },
        items: [{ name: 'Rice', hsnCode: '' }]
      });
      expect(warningsBos.some((w) => w.id === 'shop_address_missing')).toBe(false);
    });

    it('warns for B2B bill with missing customer address, empty HSN, or HSN shorter than 4 digits', () => {
      const warnings = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: validBusiness,
        customer: { name: 'Karan Traders', gstin: '27AABCK1234L1Z9', addressLine1: '' },
        items: [
          { name: 'Drill Machine', hsnCode: '' },
          { name: 'Steel Screws', hsnCode: '731' }
        ]
      });

      const messages = warnings.map((w) => w.message);
      expect(messages).toContain('B2B bill mein customer ka address zaroori hai (Rule 46).');
      expect(messages).toContain('B2B bill mein HSN/SAC code zaroori hai (₹5 crore tak turnover: kam se kam 4 digit).');
      expect(warnings.some((w) => w.id === 'hsn_too_short')).toBe(true);
    });

    it('returns zero warnings when all B2B Rule 46 fields are valid', () => {
      const warnings = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: validBusiness,
        customer: { name: 'Karan Traders', gstin: '27AABCK1234L1Z9', addressLine1: 'Sector 18, Vashi' },
        items: [{ name: 'Drill Machine', hsnCode: '8467' }]
      });
      expect(warnings).toHaveLength(0);
    });

    it('ignores buyer address & HSN warnings on B2C bills under 50,000', () => {
      const warnings = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: validBusiness,
        customer: { name: 'Ravi', gstin: '', addressLine1: '' },
        items: [{ name: 'LED Bulb', hsnCode: '', quantity: 1, rate: 500 }],
        subtotal: 500
      });
      expect(warnings).toHaveLength(0);
    });

    it('warns on unregistered >= 50,000 bill if Cash Sale/empty name or empty address in Hinglish and Hindi', () => {
      const cashSaleWarn = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: validBusiness,
        customer: { name: 'Cash Sale', gstin: '', addressLine1: '', stateCode: '27', stateName: 'Maharashtra' },
        items: [{ name: 'LED TV', quantity: 1, rate: 60000 }],
        subtotal: 60000
      });
      expect(cashSaleWarn.map((w) => w.message)).toContain(
        '₹50,000 ya usse bade bill par unregistered customer ka naam, address aur state likhna zaroori hai (Rule 46).'
      );

      const emptyAddrWarn = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: validBusiness,
        customer: { name: 'Ramesh Verma', gstin: '', addressLine1: '', stateCode: '27' },
        items: [{ name: 'AC', quantity: 1, rate: 50000 }],
        subtotal: 50000,
        lang: 'hi'
      });
      expect(emptyAddrWarn.map((w) => w.message)).toContain(
        '₹50,000 या उससे बड़े बिल पर अनरजिस्टर्ड ग्राहक का नाम, पता और राज्य लिखना ज़रूरी है (Rule 46).'
      );

      const validHighValueB2c = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: validBusiness,
        customer: { name: 'Ramesh Verma', gstin: '', addressLine1: '12 MG Road', stateCode: '27', stateName: 'Maharashtra' },
        items: [{ name: 'AC', quantity: 1, rate: 60000 }],
        subtotal: 60000
      });
      expect(validHighValueB2c).toHaveLength(0);
    });

    it('warns when a Tax Invoice charges GST without the shop GSTIN', () => {
      const noGstin = { ...validBusiness, gstin: '' };
      const warnings = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: noGstin,
        customer: { name: 'Ravi', gstin: '' },
        items: [{ name: 'LED Bulb', quantity: 1, rate: 100, gstRate: 18 }],
        subtotal: 100
      });
      expect(warnings[0].id).toBe('supplier_gstin_missing');
      expect(warnings[0].field).toBe('shopGstin');

      const zeroRated = validateRule46Warnings({
        invoiceType: 'TAX_INVOICE',
        business: noGstin,
        customer: { name: 'Ravi', gstin: '' },
        items: [{ name: 'Rice', quantity: 1, rate: 100, gstRate: 0 }],
        subtotal: 100
      });
      expect(zeroRated.some((w) => w.id === 'supplier_gstin_missing')).toBe(false);

      const billOfSupply = validateRule46Warnings({
        invoiceType: 'BILL_OF_SUPPLY',
        business: noGstin,
        customer: { name: 'Ravi', gstin: '' },
        items: [{ name: 'LED Bulb', quantity: 1, rate: 100, gstRate: 18 }],
        subtotal: 100
      });
      expect(billOfSupply.some((w) => w.id === 'supplier_gstin_missing')).toBe(false);
    });
  });

  describe('Indian currency formatting, empty-field hiding, copy labels, and PDF output', () => {
    it('formats Indian numbers, dates (DD-MM-YYYY), and GST rates without trailing .0', () => {
      expect(formatCurrencyIN(201000)).toBe('2,01,000.00');
      expect(formatCurrencyIN(18090)).toBe('18,090.00');
      expect(formatCurrencyIN(237180.5)).toBe('2,37,180.50');
      expect(formatCurrencyIN(0)).toBe('0.00');

      expect(formatDateDDMMYYYY('2026-12-11')).toBe('11-12-2026');
      expect(formatDateDDMMYYYY('2026-12-11T10:15:00Z')).toBe('11-12-2026');
      expect(formatDateDDMMYYYY('11-12-2026')).toBe('11-12-2026');
      expect(formatDateDDMMYYYY('')).toBe('');

      expect(formatGstRatePercent(9)).toBe('9%');
      expect(formatGstRatePercent(18)).toBe('18%');
      expect(formatGstRatePercent(2.5)).toBe('2.5%');
      expect(formatGstRatePercent('9.0')).toBe('9%');
      expect(formatGstRatePercent(0)).toBe('0%');
    });

    it('hides empty supplier & customer fields without printing N/A', () => {
      expect(formatSupplierAddress({})).toBe('');
      expect(formatCustomerAddress({})).toBe('');
      expect(BILL_COPY_OPTIONS.map((o) => o.label)).toEqual([
        'None',
        'ORIGINAL FOR RECIPIENT',
        'DUPLICATE FOR TRANSPORTER',
        'TRIPLICATE FOR SUPPLIER'
      ]);
    });

    it('B2C PDF omits N/A and Address line completely when customer address is empty and carries no GSTBillo branding', async () => {
      const b2cInvoice = {
        invoiceNumber: 'INV-B2C-01',
        invoiceDate: '2026-12-10',
        dueDate: '2026-12-10',
        invoiceType: 'TAX_INVOICE',
        isIntraState: true,
        currency: 'INR',
        business: {
          businessName: 'Patel Provision Store',
          addressLine1: '',
          city: '',
          gstin: '',
          stateCode: '27',
          stateName: 'Maharashtra',
          phone: '',
          email: ''
        },
        customer: {
          name: 'Walk-in Customer',
          gstin: '',
          addressLine1: '',
          city: '',
          pincode: '',
          stateCode: '27',
          stateName: 'Maharashtra',
          phone: '',
          email: ''
        },
        items: [
          {
            name: 'Commercial Printer',
            hsnCode: '8443',
            quantity: 1,
            uom: 'Pcs',
            rate: 201000,
            discountPercent: 0,
            gstRate: 18,
            taxableValue: 201000,
            itemTotal: 237180
          }
        ],
        subtotal: 201000,
        flatDiscount: 0,
        totalCgst: 18090,
        totalSgst: 18090,
        totalIgst: 0,
        roundOff: 0,
        grandTotal: 237180,
        status: 'PAID'
      };

      const doc = await generateInvoicePDF(b2cInvoice);
      const pdfText = getPdfTextContent(doc);

      expect(pdfText).not.toContain('N/A');
      expect(pdfText).not.toContain('Address:');
      expect(pdfText).not.toContain('Valid without physical signature');
      expect(pdfText).not.toContain('Due Date:');
      expect(pdfText).not.toContain('9.0%');
      expect(pdfText).toContain('Date: 10-12-2026');
      expect(pdfText).toContain('9%');
      expect(pdfText).not.toContain('GSTBillo');
      expect(pdfText).toContain('For Patel Provision Store');
      expect(pdfText).toContain('Authorized Signatory');
      expect(pdfText).toContain('2,01,000.00');
      expect(pdfText).toContain('18,090.00');
      expect(pdfText).toContain('2,37,180.00');

      const billedToIdx = pdfText.indexOf('BILLED TO');
      const headerSlice = pdfText.slice(0, billedToIdx);
      expect(headerSlice.match(/Patel Provision Store/g)).toHaveLength(1);
    });

    it('B2B inter-state PDF prints Shop Address above GSTIN, copy label, and IGST with Indian commas', async () => {
      const b2bInvoice = {
        invoiceNumber: 'INV-B2B-99',
        invoiceDate: '2026-12-10',
        dueDate: '2026-12-25',
        invoiceType: 'TAX_INVOICE',
        billCopyLabel: 'ORIGINAL FOR RECIPIENT',
        isIntraState: false,
        currency: 'INR',
        business: {
          businessName: 'Apex Industrial Supplies',
          addressLine1: 'Plot 42, MIDC Phase II',
          city: 'Pune',
          pincode: '411019',
          gstin: '27AAACA9999K1Z5',
          stateCode: '27',
          stateName: 'Maharashtra',
          phone: '9822001100'
        },
        customer: {
          name: 'Surat Textile Mills Pvt Ltd',
          gstin: '24AABCS8888L1Z2',
          addressLine1: 'Ring Road, Textile Market',
          city: 'Surat',
          pincode: '395002',
          stateCode: '24',
          stateName: 'Gujarat',
          phone: '9898112233'
        },
        items: [
          {
            name: 'CNC Control Panel',
            hsnCode: '853710',
            quantity: 1,
            uom: 'Set',
            rate: 201000,
            discountPercent: 0,
            gstRate: 18,
            taxableValue: 201000,
            itemTotal: 237180
          }
        ],
        subtotal: 201000,
        flatDiscount: 0,
        totalCgst: 0,
        totalSgst: 0,
        totalIgst: 36180,
        roundOff: 0,
        grandTotal: 237180,
        status: 'UNPAID'
      };

      const doc = await generateInvoicePDF(b2bInvoice);
      const pdfText = getPdfTextContent(doc);

      const addrPos = pdfText.indexOf('Plot 42, MIDC Phase II, Pune - 411019');
      const gstinPos = pdfText.indexOf('GSTIN: 27AAACA9999K1Z5');
      expect(addrPos).toBeGreaterThan(-1);
      expect(gstinPos).toBeGreaterThan(addrPos);

      expect(pdfText).toContain('ORIGINAL FOR RECIPIENT');
      expect(pdfText).toContain('Date: 10-12-2026');
      expect(pdfText).toContain('Due Date: 25-12-2026');
      expect(pdfText).toContain('18%');
      expect(pdfText).not.toContain('18.0%');
      expect(pdfText).toContain('2,01,000.00');
      expect(pdfText).toContain('36,180.00');
      expect(pdfText).toContain('2,37,180.00');
      expect(pdfText).not.toContain('N/A');

      const billedToIdx = pdfText.indexOf('BILLED TO');
      const headerSlice = pdfText.slice(0, billedToIdx);
      expect(headerSlice.match(/Apex Industrial Supplies/g)).toHaveLength(1);
    });

    it('renders per-line CGST/SGST and IGST amounts cleanly alongside rate without trailing .0', async () => {
      const intra5PctInvoice = {
        invoiceNumber: 'INV-INTRA-5',
        invoiceDate: '2026-12-11',
        dueDate: '2026-12-20',
        invoiceType: 'TAX_INVOICE',
        isIntraState: true,
        currency: 'INR',
        business: { businessName: 'Kiran Electronics', legalName: 'Kiran Electronics Pvt Ltd', stateCode: '27', stateName: 'Maharashtra' },
        customer: { name: 'Cash Sale', stateCode: '27', stateName: 'Maharashtra' },
        items: [
          {
            name: 'Smart LED Television 55-Inch Ultra HD Display Panel',
            hsnCode: '8528',
            quantity: 1,
            uom: 'Pcs',
            rate: 60000,
            gstRate: 5,
            taxableValue: 60000,
            cgst: 1500,
            sgst: 1500,
            itemTotal: 63000
          }
        ],
        subtotal: 60000,
        totalCgst: 1500,
        totalSgst: 1500,
        grandTotal: 63000,
        status: 'UNPAID'
      };

      const doc = await generateInvoicePDF(intra5PctInvoice);
      const pdfText = getPdfTextContent(doc);
      expect(pdfText).toContain('2.5%');
      expect(pdfText).not.toContain('2.50%');
      expect(pdfText).toContain('1,500.00');
      expect(pdfText).toContain('60,000.00');
      expect(pdfText).toContain('63,000.00');
      expect(pdfText).toContain('(Kiran Electronics Pvt Ltd)');
      expect(pdfText).toContain('Date: 11-12-2026');
      expect(pdfText).toContain('Due Date: 20-12-2026');
    });

    it('hides billCopyLabel on non-Tax-Invoice documents like Bill of Supply', async () => {
      const bosInvoice = {
        invoiceNumber: 'BOS-001',
        invoiceDate: '2026-12-10',
        invoiceType: 'BILL_OF_SUPPLY',
        billCopyLabel: 'ORIGINAL FOR RECIPIENT',
        isIntraState: true,
        business: { businessName: 'Kisan Agro' },
        customer: { name: 'Raju' },
        items: [{ name: 'Wheat', quantity: 10, rate: 50, gstRate: 0, itemTotal: 500 }],
        subtotal: 500,
        grandTotal: 500
      };
      const doc = await generateInvoicePDF(bosInvoice);
      const pdfText = getPdfTextContent(doc);
      expect(pdfText).not.toContain('ORIGINAL FOR RECIPIENT');
    });
  });
});
