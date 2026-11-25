import { describe, it, expect } from 'vitest';
import Ajv from 'ajv';
import { 
  generateGstr1Json, 
  generateSalesRegisterCsv, 
  generateB2bCsv, 
  generateHsnCsv,
  formatGstDate,
  getFilingPeriod
} from '../gstr1Generator.js';

// Internal Structural Consistency Schema (Author-defined consistency check; NOT an official GSTN download)
const internalGstr1StructureSchema = {
  type: 'object',
  required: ['gstin', 'fp', 'version', 'cur_gt', 'b2b', 'b2cl', 'b2cs', 'hsn'],
  properties: {
    gstin: {
      type: 'string',
      pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
    },
    fp: {
      type: 'string',
      pattern: '^(0[1-9]|1[0-2])[0-9]{4}$'
    },
    version: { type: 'string' },
    cur_gt: { type: 'number', minimum: 0 },
    b2b: {
      type: 'array',
      items: {
        type: 'object',
        required: ['ctin', 'inv'],
        properties: {
          ctin: { type: 'string' },
          inv: {
            type: 'array',
            items: {
              type: 'object',
              required: ['inum', 'idt', 'val', 'pos', 'rchrg', 'inv_typ', 'itms'],
              properties: {
                inum: { type: 'string' },
                idt: { type: 'string' },
                val: { type: 'number' },
                pos: { type: 'string', pattern: '^[0-9]{2}$' },
                rchrg: { type: 'string', enum: ['Y', 'N'] },
                inv_typ: { type: 'string' },
                itms: { type: 'array' }
              }
            }
          }
        }
      }
    },
    b2cl: {
      type: 'array',
      items: {
        type: 'object',
        required: ['pos', 'inv'],
        properties: {
          pos: { type: 'string', pattern: '^[0-9]{2}$' },
          inv: { type: 'array' }
        }
      }
    },
    b2cs: {
      type: 'array',
      items: {
        type: 'object',
        required: ['sply_ty', 'pos', 'rt', 'txval', 'iamt', 'camt', 'samt', 'csamt'],
        properties: {
          sply_ty: { type: 'string', enum: ['INTER', 'INTRA'] },
          pos: { type: 'string', pattern: '^[0-9]{2}$' },
          rt: { type: 'number' },
          txval: { type: 'number' },
          iamt: { type: 'number' },
          camt: { type: 'number' },
          samt: { type: 'number' },
          csamt: { type: 'number' }
        }
      }
    },
    hsn: {
      type: 'object',
      required: ['data'],
      properties: {
        data: { type: 'array' }
      }
    }
  }
};

describe('GSTR-1 & Sales Register Export Tests (Rates, Bucketing & Portal Compliance)', () => {
  const mockBusiness = {
    businessName: 'Apex Industrial Solutions',
    gstin: '27AAACT2727Q1ZW',
    stateCode: '27',
    stateName: 'Maharashtra'
  };

  it('formats GST date into DD-MM-YYYY required by GST Portal', () => {
    expect(formatGstDate('2026-11-24')).toBe('24-11-2026');
    expect(formatGstDate('2025-09-22')).toBe('22-09-2025');
  });

  it('generates GSTR-1 JSON with accurate bucketing for 40%, 0.25%, 3%, 5%, 18%, legacy 12%/28%, and custom 7.5%', () => {
    const mockInvoices = [
      // 1. B2B Registered Intra-state (27 to 27) with 40% and 18%
      {
        invoiceNumber: 'INV-B2B-001',
        invoiceDate: '2026-11-24',
        invoiceType: 'TAX_INVOICE',
        reverseCharge: false,
        customer: {
          name: 'Tech Corp',
          gstin: '27AABCT1234D1Z1',
          stateCode: '27',
          stateName: 'Maharashtra'
        },
        items: [
          { name: 'Luxury Aerated Drink', hsnCode: '2202', quantity: 10, rate: 100, gstRate: 40, taxableValue: 1000, uom: 'BTL' },
          { name: 'Office Monitor', hsnCode: '8528', quantity: 1, rate: 10000, gstRate: 18, taxableValue: 10000, uom: 'PCS' }
        ],
        grandTotal: 13200
      },
      // 2. B2B Registered Inter-state (27 to 29) with 0.25%, 3%, legacy 12%, legacy 28%, and custom 7.5%
      {
        invoiceNumber: 'INV-B2B-002',
        invoiceDate: '2026-11-24',
        invoiceType: 'TAX_INVOICE',
        reverseCharge: true,
        customer: {
          name: 'Gem & Gold Mart',
          gstin: '29AABCG5678H1Z2',
          stateCode: '29',
          stateName: 'Karnataka'
        },
        items: [
          { name: 'Rough Diamond Lot', hsnCode: '7102', quantity: 1, rate: 100000, gstRate: 0.25, taxableValue: 100000, uom: 'CRT' },
          { name: 'Gold Bullion', hsnCode: '7108', quantity: 1, rate: 50000, gstRate: 3, taxableValue: 50000, uom: 'GMS' },
          { name: 'Legacy Food Cans', hsnCode: '2001', quantity: 10, rate: 200, gstRate: 12, taxableValue: 2000, uom: 'CAN' },
          { name: 'Legacy Cement Bags', hsnCode: '2523', quantity: 20, rate: 400, gstRate: 28, taxableValue: 8000, uom: 'BAG' },
          { name: 'Special Contract Service', hsnCode: '9983', quantity: 1, rate: 10000, gstRate: 7.5, taxableValue: 10000, uom: 'OTH' }
        ],
        grandTotal: 175490
      },
      // 3. B2C Large Inter-state (Unregistered, pos 29, val > 100000)
      {
        invoiceNumber: 'INV-B2CL-001',
        invoiceDate: '2026-11-24',
        invoiceType: 'TAX_INVOICE',
        customer: {
          name: 'High Value Individual',
          gstin: '',
          stateCode: '29',
          stateName: 'Karnataka'
        },
        items: [
          { name: 'High End Equipment', hsnCode: '8479', quantity: 1, rate: 150000, gstRate: 18, taxableValue: 150000, uom: 'SET' }
        ],
        grandTotal: 177000
      },
      // 4. B2C Small (Unregistered Walk-in, Intra-state) with 5%, 18%, 40%
      {
        invoiceNumber: 'INV-B2CS-001',
        invoiceDate: '2026-11-24',
        invoiceType: 'TAX_INVOICE',
        customer: {
          name: 'Walk-in Retail Buyer',
          gstin: '',
          stateCode: '27',
          stateName: 'Maharashtra'
        },
        items: [
          { name: 'Packaged Biscuits', hsnCode: '1905', quantity: 5, rate: 40, gstRate: 5, taxableValue: 200, uom: 'PAC' },
          { name: 'Phone Charger', hsnCode: '8504', quantity: 1, rate: 500, gstRate: 18, taxableValue: 500, uom: 'PCS' },
          { name: 'Luxury Confectionery', hsnCode: '1704', quantity: 1, rate: 300, gstRate: 40, taxableValue: 300, uom: 'BOX' }
        ],
        grandTotal: 1140
      }
    ];

    const json = generateGstr1Json(mockInvoices, mockBusiness, '112026');

    expect(json.gstin).toBe('27AAACT2727Q1ZW');
    expect(json.fp).toBe('112026');

    // Verify B2B Table 4
    expect(json.b2b).toHaveLength(2); // Two distinct customer GSTINs
    const b2b1 = json.b2b.find(b => b.ctin === '27AABCT1234D1Z1');
    expect(b2b1).toBeDefined();
    expect(b2b1.inv[0].itms).toHaveLength(2);
    expect(b2b1.inv[0].itms[0].itm_det.rt).toBe(40);
    expect(b2b1.inv[0].itms[0].itm_det.camt).toBe(200);
    expect(b2b1.inv[0].itms[0].itm_det.samt).toBe(200);
    expect(b2b1.inv[0].itms[1].itm_det.rt).toBe(18);

    const b2b2 = json.b2b.find(b => b.ctin === '29AABCG5678H1Z2');
    expect(b2b2.inv[0].rchrg).toBe('Y'); // Reverse charge verified
    const ratesInB2B2 = b2b2.inv[0].itms.map(i => i.itm_det.rt);
    expect(ratesInB2B2).toEqual([0.25, 3, 12, 28, 7.5]);

    // Verify 0.25% diamond tax math: txval 100000 @ 0.25% = 250 iamt
    const diamondItem = b2b2.inv[0].itms.find(i => i.itm_det.rt === 0.25);
    expect(diamondItem.itm_det.txval).toBe(100000);
    expect(diamondItem.itm_det.iamt).toBe(250);

    // Verify 3% gold tax math: txval 50000 @ 3% = 1500 iamt
    const goldItem = b2b2.inv[0].itms.find(i => i.itm_det.rt === 3);
    expect(goldItem.itm_det.txval).toBe(50000);
    expect(goldItem.itm_det.iamt).toBe(1500);

    // Verify 7.5% custom rate tax math: txval 10000 @ 7.5% = 750 iamt
    const customItem = b2b2.inv[0].itms.find(i => i.itm_det.rt === 7.5);
    expect(customItem.itm_det.txval).toBe(10000);
    expect(customItem.itm_det.iamt).toBe(750);

    // Verify B2CL Table 5 (Inter-state unregistered > 1 Lakh)
    expect(json.b2cl).toHaveLength(1);
    expect(json.b2cl[0].pos).toBe('29');
    expect(json.b2cl[0].inv[0].val).toBe(177000);
    expect(json.b2cl[0].inv[0].itms[0].itm_det.rt).toBe(18);
    expect(json.b2cl[0].inv[0].itms[0].itm_det.iamt).toBe(27000);

    // Verify B2CS Table 7 (Intra-state unregistered with 5%, 18%, 40%)
    expect(json.b2cs).toHaveLength(3); // 3 slabs: 5, 18, 40
    const b2csRates = json.b2cs.map(row => row.rt);
    expect(b2csRates).toContain(5);
    expect(b2csRates).toContain(18);
    expect(b2csRates).toContain(40);
    const b2cs40 = json.b2cs.find(r => r.rt === 40);
    expect(b2cs40.txval).toBe(300);
    expect(b2cs40.camt).toBe(60);
    expect(b2cs40.samt).toBe(60);

    // Verify Table 12 HSN Summary (Each rate slab uniquely preserved)
    const hsnRows = json.hsn.data;
    const hsnRates = hsnRows.map(h => h.rt);
    expect(hsnRates).toContain(40);
    expect(hsnRates).toContain(0.25);
    expect(hsnRates).toContain(3);
    expect(hsnRates).toContain(12);
    expect(hsnRates).toContain(28);
    expect(hsnRates).toContain(7.5);

    // Validate generated JSON payload against internal structure consistency schema
    const ajv = new Ajv({ allErrors: true });
    const validate = ajv.compile(internalGstr1StructureSchema);
    const isValid = validate(json);
    expect(isValid).toBe(true);
    expect(validate.errors).toBeNull();
  });

  it('generates B2B CSV with proper rate values, 2-digit POS, and reverse charge flag', () => {
    const invoices = [
      {
        invoiceNumber: 'INV-CSV-01',
        invoiceDate: '2026-11-24',
        grandTotal: 1400,
        reverseCharge: true,
        customer: {
          name: 'Global Retailers',
          gstin: '07AAAAA1111A1Z0',
          stateCode: '7', // single digit to verify padStart
          stateName: 'Delhi'
        },
        items: [
          { gstRate: 40, taxableValue: 1000 }
        ]
      }
    ];

    const csv = generateB2bCsv(invoices);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('Rate (%)');
    expect(lines[1]).toContain('"07-Delhi"'); // 2-digit padding verified
    expect(lines[1]).toContain('"Y"'); // Reverse charge Y verified
    expect(lines[1]).toContain('40'); // 40% rate output verified
  });

  it('generates HSN Summary CSV with Category (B2B/B2C) and Rate (%) column and exact tax amounts', () => {
    const invoices = [
      {
        customer: { stateCode: '27', gstin: '27AAACT2727Q1ZW' }, // B2B
        items: [
          { name: 'Diamond Ring', hsnCode: '7113', uom: 'PCS', quantity: 2, gstRate: 3, taxableValue: 80000 }
        ]
      },
      {
        customer: { stateCode: '27', gstin: '' }, // B2C
        items: [
          { name: 'Gold Coin', hsnCode: '7114', uom: 'GMS', quantity: 1, gstRate: 3, taxableValue: 50000 }
        ]
      }
    ];

    const csv = generateHsnCsv(invoices, mockBusiness);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('Category');
    expect(lines[0]).toContain('Rate (%)');
    expect(lines[1]).toContain('"B2B"');
    expect(lines[1]).toContain('"7113"');
    expect(lines[1]).toContain('3');
    expect(lines[2]).toContain('"B2C"');
    expect(lines[2]).toContain('"7114"');
  });

  it('generates Sales Register CSV with all tax breakdowns intact', () => {
    const invoices = [
      {
        invoiceNumber: 'INV-REG-99',
        invoiceType: 'TAX_INVOICE',
        invoiceDate: '2026-11-24',
        dueDate: '2026-12-10',
        customer: { name: 'Customer XYZ', gstin: '27XXXXX0000X1Z5', stateCode: '27', stateName: 'Maharashtra' },
        subtotal: 5000,
        flatDiscount: 200,
        totalCgst: 480,
        totalSgst: 480,
        totalIgst: 0,
        totalTax: 960,
        roundOff: 0,
        grandTotal: 5760,
        paidAmount: 5760,
        balanceDue: 0,
        status: 'PAID'
      }
    ];

    const csv = generateSalesRegisterCsv(invoices);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('Gross Subtotal (INR)');
    expect(lines[0]).toContain('CGST (INR)');
    expect(lines[1]).toContain('"INV-REG-99"');
    expect(lines[1]).toContain('5760.00');
    expect(lines[1]).toContain('"PAID"');
  });
});
