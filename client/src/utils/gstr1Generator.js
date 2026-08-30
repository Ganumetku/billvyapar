/**
 * GSTR-1 Official Portal JSON & Multi-Table CSV Generator
 * Generates Government of India GST Portal compliant GSTR-1 JSON schema and CSV tables.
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
 * Generate Official GSTR-1 JSON payload
 */
export function generateGstr1Json(invoices = [], business = {}, filingPeriod = '') {
  const fp = filingPeriod || getFilingPeriod();
  const sellerGstin = business.gstin || '27AAAAA0000A1Z5';
  const sellerStateCode = business.stateCode || '27';

  const b2bMap = {};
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
    const pos = inv.customer?.stateCode || sellerStateCode;
    const isInterState = String(pos) !== String(sellerStateCode);
    const inum = inv.invoiceNumber || 'INV-001';
    const idt = formatGstDate(inv.invoiceDate);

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
          rchrg: 'N',
          inv_typ: 'R',
          itms
        });
      } else {
        cdnurList.push({
          typ: 'B2CL',
          ntty,
          nt_num: inum,
          nt_dt: idt,
          inum: origInum,
          idt: origIdt,
          val: invTotal,
          pos,
          rchrg: 'N',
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
        rchrg: 'N',
        inv_typ: 'R',
        itms
      });
    } 
    // 4. B2C Small Supplies (Unregistered Customers)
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

    // 5. Aggregate HSN Summary (Table 12)
    (inv.items || []).forEach(it => {
      const hsn = (it.hsnCode || '9999').trim();
      const desc = it.name || 'Goods/Services';
      const uqc = (it.uom || 'PCS').toUpperCase();
      const qty = parseFloat(it.quantity) || 1;
      const rate = parseFloat(it.gstRate) || 0;
      const txval = parseFloat(it.taxableValue) || 0;
      const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
      const totalVal = txval + taxAmt;

      if (!hsnMap[hsn]) {
        hsnMap[hsn] = {
          hsn_sc: hsn,
          desc,
          uqc,
          qty: 0,
          val: 0,
          txval: 0,
          iamt: 0,
          camt: 0,
          samt: 0,
          csamt: 0
        };
      }

      hsnMap[hsn].qty += qty;
      hsnMap[hsn].val += totalVal;
      hsnMap[hsn].txval += txval;
      if (isInterState) {
        hsnMap[hsn].iamt += taxAmt;
      } else {
        hsnMap[hsn].camt += Math.round((taxAmt / 2) * 100) / 100;
        hsnMap[hsn].samt += Math.round((taxAmt / 2) * 100) / 100;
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
    .filter(inv => inv.customer?.gstin && inv.customer.gstin.length === 15)
    .forEach(inv => {
      (inv.items || []).forEach(it => {
        rows.push([
          `"${inv.customer.gstin}"`,
          `"${(inv.customer.name || '').replace(/"/g, '""')}"`,
          `"${inv.invoiceNumber}"`,
          `"${formatGstDate(inv.invoiceDate)}"`,
          parseFloat(inv.grandTotal || 0).toFixed(2),
          `"${inv.customer.stateCode || '27'}-${inv.customer.stateName || 'Maharashtra'}"`,
          '"N"',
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
 * Generate CSV for HSN Summary Table
 */
export function generateHsnCsv(invoices = [], business = {}) {
  const sellerStateCode = business.stateCode || '27';
  const headers = [
    'HSN',
    'Description',
    'UQC',
    'Total Quantity',
    'Total Value',
    'Taxable Value',
    'Integrated Tax Amount',
    'Central Tax Amount',
    'State/UT Tax Amount',
    'Cess Amount'
  ];

  const hsnMap = {};
  invoices.forEach(inv => {
    const pos = inv.customer?.stateCode || sellerStateCode;
    const isInterState = String(pos) !== String(sellerStateCode);

    (inv.items || []).forEach(it => {
      const hsn = (it.hsnCode || '9999').trim();
      const desc = (it.name || 'Goods').replace(/"/g, '""');
      const uqc = (it.uom || 'PCS').toUpperCase();
      const qty = parseFloat(it.quantity) || 1;
      const rate = parseFloat(it.gstRate) || 0;
      const txval = parseFloat(it.taxableValue) || 0;
      const taxAmt = Math.round(txval * (rate / 100) * 100) / 100;
      const totalVal = txval + taxAmt;

      if (!hsnMap[hsn]) {
        hsnMap[hsn] = { hsn, desc, uqc, qty: 0, val: 0, txval: 0, iamt: 0, camt: 0, samt: 0 };
      }

      hsnMap[hsn].qty += qty;
      hsnMap[hsn].val += totalVal;
      hsnMap[hsn].txval += txval;
      if (isInterState) {
        hsnMap[hsn].iamt += taxAmt;
      } else {
        hsnMap[hsn].camt += Math.round((taxAmt / 2) * 100) / 100;
        hsnMap[hsn].samt += Math.round((taxAmt / 2) * 100) / 100;
      }
    });
  });

  const rows = Object.values(hsnMap).map(row => [
    `"${row.hsn}"`,
    `"${row.desc}"`,
    `"${row.uqc}"`,
    row.qty,
    row.val.toFixed(2),
    row.txval.toFixed(2),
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
