/**
 * GSTR-1 Helper JSON & Multi-Table CSV Generator
 * Generates helper GSTR-1 JSON structure and CSV tables.
 */

// Helper to format date into DD-MM-YYYY required by GST Portal
export function formatGstDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

// Helper to get filing period MMYYYY (e.g., 082026 for Aug 2026)
export function getFilingPeriod(dateObj = new Date()) {
  const d = new Date(dateObj);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${mm}${yyyy}`;
}

/**
 * Generate GSTR-1 Helper JSON payload
 */
export function generateGstr1Json(invoices = [], business = {}, filingPeriod = '') {
  const fp = filingPeriod || getFilingPeriod();
  const sellerGstin = (business.gstin || '27AAAAA0000A1Z5').trim().toUpperCase();
  const sellerStateCode = String(business.stateCode || '27').padStart(2, '0');

  const b2bMap = {};
  const b2clMap = {};
  const b2csMap = {};
  const hsnMap = {};
  const cdnrMap = {};
  const cdnurList = [];
  const expList = [];

  let curGt = 0;

  invoices.forEach(inv => {
    const invTotal = parseFloat(inv.grandTotal) || 0;
    curGt += invTotal;

    const invType = inv.invoiceType || 'TAX_INVOICE';
    const custGstin = inv.customer?.gstin ? inv.customer.gstin.trim().toUpperCase() : '';
    const pos = String(inv.customer?.stateCode || sellerStateCode).padStart(2, '0');
    const isInterState = String(pos) !== String(sellerStateCode);
    const inum = inv.invoiceNumber || 'INV-001';
    const idt = formatGstDate(inv.invoiceDate);
    const rchrg = inv.reverseCharge ? 'Y' : 'N';

    // 1. Credit / Debit Notes
    if (invType === 'CREDIT_NOTE' || invType === 'DEBIT_NOTE') {
      const ntty = invType === 'CREDIT_NOTE' ? 'C' : 'D';
      const origRef = inv.originalInvoiceReference || {};
      const origInum = origRef.invoiceNumber || inum;
      const origIdt = formatGstDate(origRef.invoiceDate || inv.invoiceDate);

      const itms = (inv.items || []).map((it, idx) => {
        const rate = parseFloat(it.gstRate) || 0;
        const txval = parseFloat(it.taxableValue) || 0;
        const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
        return {
          num: idx + 1,
          itm_det: {
            rt: rate,
            txval: txval,
            iamt: isInterState ? taxAmt : 0,
            camt: isInterState ? 0 : Math.round((taxAmt / 2) * 100) / 100,
            samt: isInterState ? 0 : Math.round((taxAmt / 2) * 100) / 100,
            csamt: 0
          }
        };
      });

      if (custGstin && custGstin.length === 15) {
        if (!cdnrMap[custGstin]) cdnrMap[custGstin] = [];
        cdnrMap[custGstin].push({
          ntty,
          nt_num: inum,
          nt_dt: idt,
          inum: origInum,
          idt: origIdt,
          val: invTotal,
          pos,
          rchrg,
          inv_typ: 'R',
          itms
        });
      } else {
        const isB2cl = isInterState && invTotal > 100000;
        cdnurList.push({
          typ: isB2cl ? 'B2CL' : 'B2CS',
          ntty,
          nt_num: inum,
          nt_dt: idt,
          inum: origInum,
          idt: origIdt,
          val: invTotal,
          pos,
          rchrg,
          itms
        });
      }
      return;
    }

    // 2. Export Invoices (Table 6A)
    if (invType === 'EXPORT_INVOICE') {
      const isLUT = inv.exportDetails?.exportType === 'LUT' || !inv.exportDetails?.exportType;
      const exp_typ = isLUT ? 'WOPAY' : 'WPAY';
      const itms = (inv.items || []).map((it, idx) => ({
        num: idx + 1,
        itm_det: {
          rt: isLUT ? 0 : (parseFloat(it.gstRate) || 0),
          txval: parseFloat(it.taxableValue) || 0,
          iamt: isLUT ? 0 : (parseFloat(it.itemTotal || 0) - parseFloat(it.taxableValue || 0)),
          csamt: 0
        }
      }));

      expList.push({
        exp_typ,
        inv: [{
          inum,
          idt,
          val: invTotal,
          sbnum: inv.exportDetails?.shippingBillNo || '',
          sbdt: formatGstDate(inv.exportDetails?.shippingBillDate),
          itms
        }]
      });
      return;
    }

    // 3. B2B Invoices (Registered Customer with 15-char GSTIN)
    if (custGstin && custGstin.length === 15) {
      if (!b2bMap[custGstin]) b2bMap[custGstin] = [];

      const itms = (inv.items || []).map((it, idx) => {
        const rate = parseFloat(it.gstRate) || 0;
        const txval = parseFloat(it.taxableValue) || 0;
        const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
        return {
          num: idx + 1,
          itm_det: {
            rt: rate,
            txval: txval,
            iamt: isInterState ? taxAmt : 0,
            camt: isInterState ? 0 : Math.round((taxAmt / 2) * 100) / 100,
            samt: isInterState ? 0 : Math.round((taxAmt / 2) * 100) / 100,
            csamt: 0
          }
        };
      });

      b2bMap[custGstin].push({
        inum,
        idt,
        val: invTotal,
        pos,
        rchrg,
        inv_typ: 'R',
        itms
      });
    } 
    // 4. B2C Large Supplies (Unregistered Customers, Inter-state > Rs 1,00,000 threshold)
    else if (isInterState && invTotal > 100000) {
      if (!b2clMap[pos]) b2clMap[pos] = [];

      const itms = (inv.items || []).map((it, idx) => {
        const rate = parseFloat(it.gstRate) || 0;
        const txval = parseFloat(it.taxableValue) || 0;
        const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
        return {
          num: idx + 1,
          itm_det: {
            rt: rate,
            txval: txval,
            iamt: taxAmt,
            csamt: 0
          }
        };
      });

      b2clMap[pos].push({
        inum,
        idt,
        val: invTotal,
        itms
      });
    }
    // 5. B2C Small Supplies (Unregistered Customers, Intra-state OR Inter-state <= Rs 1,00,000)
    else {
      (inv.items || []).forEach(it => {
        const rate = parseFloat(it.gstRate) || 0;
        const txval = parseFloat(it.taxableValue) || 0;
        const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
        const sply_ty = isInterState ? 'INTER' : 'INTRA';
        const key = `${sply_ty}_${pos}_${rate}`;

        if (!b2csMap[key]) {
          b2csMap[key] = {
            sply_ty,
            pos,
            rt: rate,
            txval: 0,
            iamt: 0,
            camt: 0,
            samt: 0,
            csamt: 0
          };
        }

        b2csMap[key].txval += txval;
        if (isInterState) {
          b2csMap[key].iamt += taxAmt;
        } else {
          b2csMap[key].camt += Math.round((taxAmt / 2) * 100) / 100;
          b2csMap[key].samt += Math.round((taxAmt / 2) * 100) / 100;
        }
      });
    }

    // 6. Aggregate HSN Summary (Table 12 - unique by HSN, UQC, and Rate)
    (inv.items || []).forEach(it => {
      const hsn = (it.hsnCode || '9999').trim();
      const desc = it.name || 'Goods/Services';
      const uqc = (it.uom || 'PCS').toUpperCase();
      const qty = parseFloat(it.quantity) || 1;
      const rate = parseFloat(it.gstRate) || 0;
      const txval = parseFloat(it.taxableValue) || 0;
      const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
      const totalVal = txval + taxAmt;
      const hsnKey = `${hsn}_${uqc}_${rate}`;

      if (!hsnMap[hsnKey]) {
        hsnMap[hsnKey] = {
          hsn_sc: hsn,
          desc,
          uqc,
          rt: rate,
          qty: 0,
          val: 0,
          txval: 0,
          iamt: 0,
          camt: 0,
          samt: 0,
          csamt: 0
        };
      }
      hsnMap[hsnKey].qty += qty;
      hsnMap[hsnKey].val += totalVal;
      hsnMap[hsnKey].txval += txval;
      if (isInterState) {
        hsnMap[hsnKey].iamt += taxAmt;
      } else {
        hsnMap[hsnKey].camt += Math.round((taxAmt / 2) * 100) / 100;
        hsnMap[hsnKey].samt += Math.round((taxAmt / 2) * 100) / 100;
      }
    });
  });

  // Construct Final GSTR-1 JSON structure
  const gstr1Payload = {
    gstin: sellerGstin,
    fp,
    version: 'GST_1.0',
    cur_gt: Math.round(curGt * 100) / 100,
    b2b: Object.keys(b2bMap).map(ctin => ({
      ctin,
      inv: b2bMap[ctin]
    })),
    b2cl: Object.keys(b2clMap).map(pos => ({
      pos,
      inv: b2clMap[pos]
    })),
    b2cs: Object.values(b2csMap).map(row => ({
      ...row,
      txval: Math.round(row.txval * 100) / 100,
      iamt: Math.round(row.iamt * 100) / 100,
      camt: Math.round(row.camt * 100) / 100,
      samt: Math.round(row.samt * 100) / 100
    })),
    hsn: {
      data: Object.values(hsnMap).map((row, idx) => ({
        num: idx + 1,
        hsn_sc: row.hsn_sc,
        desc: row.desc,
        uqc: row.uqc,
        rt: row.rt,
        qty: row.qty,
        val: Math.round(row.val * 100) / 100,
        txval: Math.round(row.txval * 100) / 100,
        iamt: Math.round(row.iamt * 100) / 100,
        camt: Math.round(row.camt * 100) / 100,
        samt: Math.round(row.samt * 100) / 100,
        csamt: 0
      }))
    },
    cdnr: Object.keys(cdnrMap).map(ctin => ({
      ctin,
      nt: cdnrMap[ctin]
    })),
    cdnur: cdnurList,
    exp: expList
  };

  return gstr1Payload;
}

/**
 * Generate CSV for Complete Sales Register
 */
export function generateSalesRegisterCsv(invoices = []) {
  const headers = [
    'Invoice Number',
    'Document Type',
    'Invoice Date',
    'Due Date',
    'Customer Name',
    'Customer GSTIN',
    'Place of Supply',
    'Gross Subtotal (INR)',
    'Discount (INR)',
    'CGST (INR)',
    'SGST (INR)',
    'IGST (INR)',
    'Total Tax (INR)',
    'Round Off',
    'Grand Total (INR)',
    'Paid Amount (INR)',
    'Balance Due (INR)',
    'Payment Status'
  ];

  const rows = invoices.map(inv => [
    `"${inv.invoiceNumber || ''}"`,
    `"${inv.invoiceType || 'TAX_INVOICE'}"`,
    `"${inv.invoiceDate || ''}"`,
    `"${inv.dueDate || ''}"`,
    `"${(inv.customer?.name || '').replace(/"/g, '""')}"`,
    `"${inv.customer?.gstin || ''}"`,
    `"${inv.customer?.stateName || ''} (${inv.customer?.stateCode || ''})"`,
    (parseFloat(inv.subtotal || 0) + parseFloat(inv.flatDiscount || 0)).toFixed(2),
    parseFloat(inv.flatDiscount || 0).toFixed(2),
    parseFloat(inv.totalCgst || 0).toFixed(2),
    parseFloat(inv.totalSgst || 0).toFixed(2),
    parseFloat(inv.totalIgst || 0).toFixed(2),
    parseFloat(inv.totalTax || 0).toFixed(2),
    parseFloat(inv.roundOff || 0).toFixed(2),
    parseFloat(inv.grandTotal || 0).toFixed(2),
    parseFloat(inv.paidAmount || 0).toFixed(2),
    parseFloat(inv.balanceDue || 0).toFixed(2),
    `"${inv.status || 'UNPAID'}"`
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

/**
 * Generate CSV for B2B Invoices Table
 */
export function generateB2bCsv(invoices = []) {
  const headers = [
    'GSTIN/UIN of Recipient',
    'Receiver Name',
    'Invoice Number',
    'Invoice Date',
    'Invoice Value',
    'Place Of Supply',
    'Reverse Charge',
    'Invoice Type',
    'Rate (%)',
    'Taxable Value',
    'Cess Amount'
  ];

  const rows = [];
  invoices
    .filter(inv => inv.customer?.gstin && inv.customer.gstin.trim().length === 15)
    .forEach(inv => {
      const rchrg = inv.reverseCharge ? '"Y"' : '"N"';
      (inv.items || []).forEach(it => {
        rows.push([
          `"${inv.customer.gstin.trim().toUpperCase()}"`,
          `"${(inv.customer.name || '').replace(/"/g, '""')}"`,
          `"${inv.invoiceNumber}"`,
          `"${formatGstDate(inv.invoiceDate)}"`,
          parseFloat(inv.grandTotal || 0).toFixed(2),
          `"${String(inv.customer.stateCode || '27').padStart(2, '0')}-${inv.customer.stateName || 'Maharashtra'}"`,
          rchrg,
          '"Regular"',
          parseFloat(it.gstRate || 0),
          parseFloat(it.taxableValue || 0).toFixed(2),
          '0.00'
        ]);
      });
    });

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

/**
 * Generate CSV for HSN Summary Table (Table 12)
 */
export function generateHsnCsv(invoices = [], business = {}) {
  const sellerStateCode = String(business.stateCode || '27').padStart(2, '0');
  const headers = [
    'Category',
    'HSN',
    'Description',
    'UQC',
    'Total Quantity',
    'Total Value',
    'Taxable Value',
    'Rate (%)',
    'Integrated Tax Amount',
    'Central Tax Amount',
    'State/UT Tax Amount',
    'Cess Amount'
  ];

  const hsnMap = {};
  invoices.forEach(inv => {
    const pos = String(inv.customer?.stateCode || sellerStateCode).padStart(2, '0');
    const isInterState = String(pos) !== String(sellerStateCode);
    const category = inv.customer?.gstin && inv.customer.gstin.trim().length === 15 ? 'B2B' : 'B2C';

    (inv.items || []).forEach(it => {
      const hsn = (it.hsnCode || '9999').trim();
      const desc = (it.name || 'Goods').replace(/"/g, '""');
      const uqc = (it.uom || 'PCS').toUpperCase();
      const qty = parseFloat(it.quantity) || 1;
      const rate = parseFloat(it.gstRate) || 0;
      const txval = parseFloat(it.taxableValue) || 0;
      const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
      const totalVal = txval + taxAmt;
      const key = `${category}_${hsn}_${uqc}_${rate}`;

      if (!hsnMap[key]) {
        hsnMap[key] = { category, hsn, desc, uqc, rt: rate, qty: 0, val: 0, txval: 0, iamt: 0, camt: 0, samt: 0 };
      }

      hsnMap[key].qty += qty;
      hsnMap[key].val += totalVal;
      hsnMap[key].txval += txval;
      if (isInterState) {
        hsnMap[key].iamt += taxAmt;
      } else {
        hsnMap[key].camt += Math.round((taxAmt / 2) * 100) / 100;
        hsnMap[key].samt += Math.round((taxAmt / 2) * 100) / 100;
      }
    });
  });

  const rows = Object.values(hsnMap).map(row => [
    `"${row.category}"`,
    `"${row.hsn}"`,
    `"${row.desc}"`,
    `"${row.uqc}"`,
    row.qty,
    row.val.toFixed(2),
    row.txval.toFixed(2),
    row.rt,
    row.iamt.toFixed(2),
    row.camt.toFixed(2),
    row.samt.toFixed(2),
    '0.00'
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

/**
 * Trigger browser file download
 */
export function downloadFile(content, fileName, mimeType = 'text/plain;charset=utf-8;') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
