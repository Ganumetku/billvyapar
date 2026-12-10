/**
 * Pure black-and-white printer-friendly blank GST & Non-GST bill book PDF builder.
 * Uses only standard Helvetica PDF fonts and 'Rs.' prefix so it works cleanly
 * both in Node (static asset generation) and in the browser (Custom Bill Book tool).
 */

export const BLANK_BILL_VARIANTS = {
  A4_GST: 'gst-tax-invoice-blank-a4',
  A5_BOOK: 'gst-bill-book-a5-2-per-page',
  A4_NON_GST: 'non-gst-cash-memo-blank-a4',
  A4_BILL_OF_SUPPLY: 'bill-of-supply-blank-a4'
};

const BLACK = [20, 20, 20];
const DARK_GRAY = [70, 70, 70];
const MUTED = [110, 110, 110];
const BORDER = [55, 55, 55];
const LIGHT_BORDER = [155, 155, 155];
const HEADER_BG = [243, 244, 246];

function normalizeShop(shop = {}) {
  return {
    businessName: (shop.businessName || '').trim(),
    address: (shop.address || '').trim(),
    gstin: (shop.gstin || '').trim().toUpperCase(),
    phone: (shop.phone || '').trim(),
    upiId: (shop.upiId || '').trim()
  };
}

function drawFooter(doc, pageWidth, y) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.text('Free format by gstbillo.com', pageWidth / 2, y, { align: 'center' });
}

function drawLabeledWriteLine(doc, label, value, x, y, maxW) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  doc.text(label, x, y);
  const labelW = doc.getTextWidth(label) + 1.5;
  if (value) {
    doc.setFont('helvetica', 'normal');
    doc.text(value, x + labelW, y, { maxWidth: Math.max(10, maxW - labelW) });
  } else {
    doc.setDrawColor(...LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(x + labelW, y + 0.6, x + maxW, y + 0.6);
  }
}

function drawSupplierHeaderContent(doc, shop, x, y, w, isGst = true, compact = false) {
  const padX = x + 3;
  const maxW = w - 6;
  const stepY = compact ? 4.1 : 5.1;

  if (shop.businessName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(compact ? 10 : 12);
    doc.setTextColor(...BLACK);
    doc.text(shop.businessName, padX, y + (compact ? 4.5 : 5.5), { maxWidth: maxW });

    let curY = y + (compact ? 8.8 : 10.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(compact ? 6.8 : 7.8);
    doc.setTextColor(...DARK_GRAY);

    if (shop.address) {
      const lines = doc.splitTextToSize(shop.address, maxW).slice(0, 2);
      doc.text(lines, padX, curY);
      curY += lines.length * (compact ? 3.1 : 3.7);
    }

    const metaParts = [];
    if (isGst && shop.gstin) metaParts.push(`GSTIN: ${shop.gstin}`);
    if (shop.phone) metaParts.push(`Ph: ${shop.phone}`);
    if (metaParts.length > 0) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...BLACK);
      doc.text(metaParts.join('  |  '), padX, curY + 0.5, { maxWidth: maxW });
      curY += compact ? 3.5 : 4.2;
    }

    if (shop.upiId) {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...DARK_GRAY);
      doc.text(`UPI ID: ${shop.upiId}`, padX, curY + 0.5, { maxWidth: maxW });
    }
    return;
  }

  let curY = y + (compact ? 4.8 : 5.8);
  drawLabeledWriteLine(doc, compact ? 'Shop Name:' : 'Supplier Name:', '', padX, curY, maxW);
  curY += stepY;
  drawLabeledWriteLine(doc, 'Address:', '', padX, curY, maxW);
  curY += stepY;
  if (!compact) {
    doc.setDrawColor(...LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(padX, curY + 0.6, padX + maxW, curY + 0.6);
    curY += stepY;
  }
  if (isGst) {
    drawLabeledWriteLine(doc, 'GSTIN:', '', padX, curY, maxW * 0.58);
    drawLabeledWriteLine(doc, 'Ph:', '', padX + maxW * 0.61, curY, maxW * 0.39);
  } else {
    drawLabeledWriteLine(doc, 'Phone:', '', padX, curY, maxW * 0.48);
    drawLabeledWriteLine(doc, 'UPI ID:', '', padX + maxW * 0.52, curY, maxW * 0.48);
  }
}

function drawGstSlip(doc, { x, y, w, h, shop, rowsCount, compact }) {
  const halfX = x + w * 0.58;
  const topTitleH = compact ? 6.5 : 7.5;
  const supplierH = compact ? 18 : 25;
  const buyerH = compact ? 12 : 18;
  const tableHeaderH = compact ? 8 : 9.5;
  const bottomBlockH = compact ? 27 : 38;
  const sigH = compact ? 11.5 : 17;
  const tableRowsH = h - topTitleH - supplierH - buyerH - tableHeaderH - bottomBlockH - sigH;
  const rowH = tableRowsH / rowsCount;

  // Outer Box
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.rect(x, y, w, h);

  // Top Title Strip
  doc.setFillColor(...HEADER_BG);
  doc.rect(x, y, w, topTitleH, 'F');
  doc.line(x, y + topTitleH, x + w, y + topTitleH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 9.5 : 11);
  doc.setTextColor(...BLACK);
  doc.text('TAX INVOICE', x + 3, y + topTitleH - (compact ? 1.8 : 2.2));

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(compact ? 6.2 : 6.8);
  doc.setTextColor(...DARK_GRAY);
  doc.text('[ ] Original for Recipient   [ ] Duplicate for Transporter   [ ] Triplicate for Supplier', x + w - 3, y + topTitleH - (compact ? 2.0 : 2.4), { align: 'right' });

  // Supplier & Meta Row
  const supY = y + topTitleH;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, supY + supplierH, x + w, supY + supplierH);
  doc.line(halfX, supY, halfX, supY + supplierH);

  drawSupplierHeaderContent(doc, shop, x, supY, halfX - x, true, compact);

  // Invoice Meta (Right box)
  const metaW = x + w - halfX;
  const metaRows = 4;
  const metaRowH = supplierH / metaRows;
  for (let i = 1; i < metaRows; i++) {
    doc.setDrawColor(...LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(halfX, supY + i * metaRowH, x + w, supY + i * metaRowH);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 6.8 : 7.5);
  doc.setTextColor(...BLACK);
  const mOff = compact ? 3.1 : 4.2;
  doc.text('Invoice No.:', halfX + 2.5, supY + mOff);
  doc.text('Invoice Date:', halfX + 2.5, supY + metaRowH + mOff);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text('____ / ____ / 20____', x + w - 2.5, supY + metaRowH + mOff, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BLACK);
  doc.text('Place of Supply:', halfX + 2.5, supY + 2 * metaRowH + mOff);
  doc.text('Reverse Charge:', halfX + 2.5, supY + 3 * metaRowH + mOff);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK_GRAY);
  doc.text('[ ] Yes    [ ] No', x + w - 2.5, supY + 3 * metaRowH + mOff, { align: 'right' });

  // Buyer Row
  const buyY = supY + supplierH;
  const buySplitX = x + w * 0.60;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, buyY + buyerH, x + w, buyY + buyerH);
  doc.line(buySplitX, buyY, buySplitX, buyY + buyerH);

  const bStep = compact ? 4.2 : 5.2;
  drawLabeledWriteLine(doc, 'Buyer Name:', '', x + 3, buyY + (compact ? 4.2 : 5), buySplitX - x - 6);
  drawLabeledWriteLine(doc, 'Address:', '', x + 3, buyY + (compact ? 4.2 : 5) + bStep, buySplitX - x - 6);
  if (!compact) {
    doc.setDrawColor(...LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(x + 3, buyY + 15.6, buySplitX - 3, buyY + 15.6);
  }
  drawLabeledWriteLine(doc, 'Buyer GSTIN:', '', buySplitX + 2.5, buyY + (compact ? 4.2 : 5), x + w - buySplitX - 5);
  drawLabeledWriteLine(doc, compact ? 'State/Code:' : 'Buyer State & Code:', '', buySplitX + 2.5, buyY + (compact ? 4.2 : 5) + bStep, x + w - buySplitX - 5);

  // 12-Column Rule 46 Items Table
  const tblY = buyY + buyerH;
  const scale = w / 190;
  const cols = [
    { key: 'sno', label: 'S.No', w: 7 * scale, align: 'center' },
    { key: 'desc', label: 'Description', w: 39 * scale, align: 'left' },
    { key: 'hsn', label: 'HSN/SAC', w: 14 * scale, align: 'center' },
    { key: 'qty', label: 'Qty', w: 10 * scale, align: 'center' },
    { key: 'unit', label: 'Unit', w: 10 * scale, align: 'center' },
    { key: 'rate', label: 'Rate', w: 15 * scale, align: 'right' },
    { key: 'disc', label: 'Disc.', w: 12 * scale, align: 'right' },
    { key: 'taxable', label: 'Taxable Val', w: 19 * scale, align: 'right' },
    { key: 'cgst', label: 'CGST', split: true, pctW: 5.5 * scale, w: 16 * scale },
    { key: 'sgst', label: 'SGST', split: true, pctW: 5.5 * scale, w: 16 * scale },
    { key: 'igst', label: 'IGST', split: true, pctW: 5.5 * scale, w: 15 * scale },
    { key: 'total', label: 'Total', w: 17 * scale, align: 'right' }
  ];

  // Header background
  doc.setFillColor(...HEADER_BG);
  doc.rect(x, tblY, w, tableHeaderH, 'F');
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, tblY + tableHeaderH, x + w, tblY + tableHeaderH);

  const subRowY = tblY + tableHeaderH * 0.52;
  let curX = x;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 5.6 : 6.2);
  doc.setTextColor(...BLACK);

  for (let i = 0; i < cols.length; i++) {
    const col = cols[i];
    if (i > 0) {
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.22);
      doc.line(curX, tblY, curX, tblY + tableHeaderH + tableRowsH);
    }

    if (col.split) {
      doc.text(col.label, curX + col.w / 2, tblY + (compact ? 2.9 : 3.4), { align: 'center' });
      doc.setDrawColor(...LIGHT_BORDER);
      doc.setLineWidth(0.18);
      doc.line(curX, subRowY, curX + col.w, subRowY);
      // % | Amt vertical sub-divider extending through all item rows
      doc.setDrawColor(195, 195, 195);
      doc.line(curX + col.pctW, subRowY, curX + col.pctW, tblY + tableHeaderH + tableRowsH);

      doc.setFontSize(compact ? 5.0 : 5.4);
      doc.text('%', curX + col.pctW / 2, subRowY + (compact ? 2.7 : 3.2), { align: 'center' });
      doc.text('Amt', curX + col.pctW + (col.w - col.pctW) / 2, subRowY + (compact ? 2.7 : 3.2), { align: 'center' });
      doc.setFontSize(compact ? 5.6 : 6.2);
    } else {
      doc.text(col.label, curX + col.w / 2, tblY + tableHeaderH / 2 + 1.1, { align: 'center' });
    }
    curX += col.w;
  }

  // Empty item rows
  const rowsTop = tblY + tableHeaderH;
  for (let r = 1; r <= rowsCount; r++) {
    const rowY = rowsTop + r * rowH;
    doc.setDrawColor(...(r === rowsCount ? BORDER : LIGHT_BORDER));
    doc.setLineWidth(r === rowsCount ? 0.28 : 0.18);
    doc.line(x, rowY, x + w, rowY);
  }

  // Bottom Totals + Words Block
  const botY = rowsTop + tableRowsH;
  const totX = x + w * 0.62;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(totX, botY, totX, botY + bottomBlockH);
  doc.line(x, botY + bottomBlockH, x + w, botY + bottomBlockH);

  // Left: Amount in words & Payment / UPI
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 6.6 : 7.5);
  doc.setTextColor(...BLACK);
  doc.text('Total Invoice Amount (in Words):', x + 3, botY + (compact ? 4.2 : 5));
  doc.setDrawColor(...LIGHT_BORDER);
  doc.setLineWidth(0.2);
  doc.line(x + 3, botY + (compact ? 9.2 : 11.5), totX - 3, botY + (compact ? 9.2 : 11.5));
  doc.line(x + 3, botY + (compact ? 14.0 : 17.5), totX - 3, botY + (compact ? 14.0 : 17.5));

  const upiY = botY + (compact ? 19.5 : 25.5);
  drawLabeledWriteLine(doc, 'Bank / UPI ID:', shop.upiId, x + 3, upiY, totX - x - 6);
  if (!compact) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...DARK_GRAY);
    doc.text('Note: All amounts in INR (Rs.). Confirm HSN & GST slab on delivery.', x + 3, botY + 33.5);
  }

  // Right: Empty Totals Box Rows
  const sumLabels = [
    'Total Taxable Value:',
    'Add: Total CGST:',
    'Add: Total SGST:',
    'Add: Total IGST:',
    'Round Off (+/-):',
    'Grand Total (Rs.):'
  ];
  const sumRowH = bottomBlockH / sumLabels.length;
  for (let i = 0; i < sumLabels.length; i++) {
    const sy = botY + i * sumRowH;
    const isGrand = i === sumLabels.length - 1;
    if (isGrand) {
      doc.setFillColor(...HEADER_BG);
      doc.rect(totX, sy, x + w - totX, sumRowH, 'F');
    }
    if (i > 0) {
      doc.setDrawColor(...(isGrand ? BORDER : LIGHT_BORDER));
      doc.setLineWidth(isGrand ? 0.28 : 0.18);
      doc.line(totX, sy, x + w, sy);
    }
    doc.setFont('helvetica', isGrand ? 'bold' : 'normal');
    doc.setFontSize(compact ? (isGrand ? 7.0 : 6.2) : (isGrand ? 8.2 : 7.0));
    doc.setTextColor(...BLACK);
    doc.text(sumLabels[i], totX + 2.5, sy + sumRowH * 0.67);
  }

  // Signature Footer Strip
  const sigY = botY + bottomBlockH;
  const sigSplitX = x + w * 0.62;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(sigSplitX, sigY, sigSplitX, y + h);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 6.2 : 7.0);
  doc.setTextColor(...BLACK);
  doc.text('Declaration:', x + 3, sigY + (compact ? 4 : 5));
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(compact ? 5.8 : 6.5);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Certified that the particulars given above are true and correct.', x + 3, sigY + (compact ? 8 : 10));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(compact ? 6.4 : 7.2);
  doc.setTextColor(...BLACK);
  const signCompany = shop.businessName ? `For ${shop.businessName}` : 'For ________________________';
  doc.text(signCompany, x + w - 3, sigY + (compact ? 3.8 : 4.6), { align: 'right', maxWidth: x + w - sigSplitX - 5 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(compact ? 6.0 : 6.8);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Authorized Signatory', x + w - 3, y + h - (compact ? 1.8 : 2.5), { align: 'right' });
}

function drawNonGstCashMemo(doc, shop) {
  const x = 10;
  const y = 10;
  const w = 190;
  const h = 271;
  const topTitleH = 8.5;
  const supplierH = 26;
  const custH = 17;
  const tableHeaderH = 8.5;
  const rowsCount = 15;
  const bottomH = 38;
  const sigH = 18;
  const rowsAreaH = h - topTitleH - supplierH - custH - tableHeaderH - bottomH - sigH;
  const rowH = rowsAreaH / rowsCount;

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.rect(x, y, w, h);

  // Title Row
  doc.setFillColor(...HEADER_BG);
  doc.rect(x, y, w, topTitleH, 'F');
  doc.line(x, y + topTitleH, x + w, y + topTitleH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...BLACK);
  doc.text('CASH MEMO', x + 3, y + 5.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.0);
  doc.setTextColor(...DARK_GRAY);
  doc.text('(For Shops Without GST Registration - No GST Charged)', x + w - 3, y + 5.8, { align: 'right' });

  // Shop & Bill Meta Row
  const supY = y + topTitleH;
  const metaX = x + 122;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, supY + supplierH, x + w, supY + supplierH);
  doc.line(metaX, supY, metaX, supY + supplierH);

  drawSupplierHeaderContent(doc, shop, x, supY, metaX - x, false, false);

  const metaRowH = supplierH / 3;
  for (let i = 1; i < 3; i++) {
    doc.setDrawColor(...LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(metaX, supY + i * metaRowH, x + w, supY + i * metaRowH);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  doc.text('Bill No.:', metaX + 3, supY + 5.5);
  doc.text('Date:', metaX + 3, supY + metaRowH + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text('____ / ____ / 20____', x + w - 3, supY + metaRowH + 5.5, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BLACK);
  doc.text('Mode:', metaX + 3, supY + 2 * metaRowH + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK_GRAY);
  doc.text('[ ] Cash   [ ] UPI   [ ] Udhaar', x + w - 3, supY + 2 * metaRowH + 5.5, { align: 'right' });

  // Customer Details Row
  const custY = supY + supplierH;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, custY + custH, x + w, custY + custH);
  drawLabeledWriteLine(doc, 'Customer Name:', '', x + 3, custY + 6, 114);
  drawLabeledWriteLine(doc, 'Mobile:', '', x + 121, custY + 6, 66);
  drawLabeledWriteLine(doc, 'Address:', '', x + 3, custY + 13, 184);

  // Table (No Tax Columns)
  const tblY = custY + custH;
  const cols = [
    { label: 'S.No', w: 12 },
    { label: 'Item Description', w: 94 },
    { label: 'Qty', w: 18 },
    { label: 'Unit', w: 16 },
    { label: 'Rate (Rs.)', w: 24 },
    { label: 'Amount (Rs.)', w: 26 }
  ];

  doc.setFillColor(...HEADER_BG);
  doc.rect(x, tblY, w, tableHeaderH, 'F');
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, tblY + tableHeaderH, x + w, tblY + tableHeaderH);

  let curX = x;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  for (let i = 0; i < cols.length; i++) {
    const col = cols[i];
    if (i > 0) {
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.22);
      doc.line(curX, tblY, curX, tblY + tableHeaderH + rowsAreaH);
    }
    doc.text(col.label, curX + col.w / 2, tblY + 5.5, { align: 'center' });
    curX += col.w;
  }

  const rowsTop = tblY + tableHeaderH;
  for (let r = 1; r <= rowsCount; r++) {
    const ry = rowsTop + r * rowH;
    doc.setDrawColor(...(r === rowsCount ? BORDER : LIGHT_BORDER));
    doc.setLineWidth(r === rowsCount ? 0.28 : 0.18);
    doc.line(x, ry, x + w, ry);
  }

  // Bottom Totals + Words
  const botY = rowsTop + rowsAreaH;
  const totX = x + 122;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(totX, botY, totX, botY + bottomH);
  doc.line(x, botY + bottomH, x + w, botY + bottomH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  doc.text('Total Amount (in Words):', x + 3, botY + 5.5);
  doc.setDrawColor(...LIGHT_BORDER);
  doc.setLineWidth(0.2);
  doc.line(x + 3, botY + 12, totX - 3, botY + 12);
  doc.line(x + 3, botY + 18.5, totX - 3, botY + 18.5);
  drawLabeledWriteLine(doc, 'Pay via UPI ID:', shop.upiId, x + 3, botY + 26.5, totX - x - 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Goods once sold will not be taken back without original cash memo.', x + 3, botY + 34);

  const memLabels = ['Sub Total (Rs.):', 'Discount (-):', 'Grand Total (Rs.):', 'Amount Paid:', 'Balance / Udhaar:'];
  const mH = bottomH / memLabels.length;
  for (let i = 0; i < memLabels.length; i++) {
    const sy = botY + i * mH;
    const isGrand = i === 2;
    if (isGrand) {
      doc.setFillColor(...HEADER_BG);
      doc.rect(totX, sy, x + w - totX, mH, 'F');
    }
    if (i > 0) {
      doc.setDrawColor(...(isGrand ? BORDER : LIGHT_BORDER));
      doc.setLineWidth(isGrand ? 0.28 : 0.18);
      doc.line(totX, sy, x + w, sy);
    }
    doc.setFont('helvetica', isGrand ? 'bold' : 'normal');
    doc.setFontSize(isGrand ? 8.2 : 7.2);
    doc.setTextColor(...BLACK);
    doc.text(memLabels[i], totX + 3, sy + mH * 0.67);
  }

  // Signature Footer
  const sigY = botY + bottomH;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Receiver / Customer Signature', x + 3, y + h - 3);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  const forLabel = shop.businessName ? `For ${shop.businessName}` : 'For ________________________';
  doc.text(forLabel, x + w - 3, sigY + 5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Authorized Signatory', x + w - 3, y + h - 3, { align: 'right' });
}

function drawBillOfSupply(doc, shop) {
  const x = 10;
  const y = 10;
  const w = 190;
  const h = 271;
  const topTitleH = 8.5;
  const declBannerH = 10.5;
  const supplierH = 24;
  const buyerH = 17;
  const tableHeaderH = 8.5;
  const rowsCount = 13;
  const bottomH = 38;
  const sigH = 18.5;
  const rowsAreaH = h - topTitleH - declBannerH - supplierH - buyerH - tableHeaderH - bottomH - sigH;
  const rowH = rowsAreaH / rowsCount;

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.35);
  doc.rect(x, y, w, h);

  // Title Row
  doc.setFillColor(...HEADER_BG);
  doc.rect(x, y, w, topTitleH, 'F');
  doc.line(x, y + topTitleH, x + w, y + topTitleH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(...BLACK);
  doc.text('BILL OF SUPPLY', x + 3, y + 5.8);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.0);
  doc.setTextColor(...DARK_GRAY);
  doc.text('(Composition Scheme / Exempt Supplies - No Tax Charged)', x + w - 3, y + 5.8, { align: 'right' });

  // Mandatory Composition Declaration Strip
  const declY = y + topTitleH;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(x, declY + declBannerH, x + w, declY + declBannerH);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.0);
  doc.setTextColor(...BLACK);
  doc.text('Composition taxable person, not eligible to collect tax on supplies', x + w / 2, declY + 4.6, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...DARK_GRAY);
  doc.text('(Note: Only for composition dealers; exempt-goods sellers can strike off this line)', x + w / 2, declY + 8.6, { align: 'center' });

  // Supplier & Meta Row
  const supY = declY + declBannerH;
  const metaX = x + 118;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, supY + supplierH, x + w, supY + supplierH);
  doc.line(metaX, supY, metaX, supY + supplierH);

  drawSupplierHeaderContent(doc, shop, x, supY, metaX - x, true, false);

  const metaRowH = supplierH / 3;
  for (let i = 1; i < 3; i++) {
    doc.setDrawColor(...LIGHT_BORDER);
    doc.setLineWidth(0.2);
    doc.line(metaX, supY + i * metaRowH, x + w, supY + i * metaRowH);
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  doc.text('Bill No.:', metaX + 3, supY + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(...MUTED);
  doc.text('(Serial, max 16 chars)', x + w - 2.5, supY + 5.2, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  doc.text('Date:', metaX + 3, supY + metaRowH + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...MUTED);
  doc.text('____ / ____ / 20____', x + w - 2.5, supY + metaRowH + 5.2, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BLACK);
  doc.text('Payment:', metaX + 3, supY + 2 * metaRowH + 5.2);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK_GRAY);
  doc.text('[ ] Cash   [ ] UPI   [ ] Bank', x + w - 2.5, supY + 2 * metaRowH + 5.2, { align: 'right' });

  // Buyer Details Row
  const buyY = supY + supplierH;
  const buySplitX = x + 114;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, buyY + buyerH, x + w, buyY + buyerH);
  doc.line(buySplitX, buyY, buySplitX, buyY + buyerH);

  drawLabeledWriteLine(doc, 'Buyer Name:', '', x + 3, buyY + 5.2, buySplitX - x - 6);
  drawLabeledWriteLine(doc, 'Address:', '', x + 3, buyY + 12.2, buySplitX - x - 6);
  drawLabeledWriteLine(doc, 'Buyer GSTIN (if regd.):', '', buySplitX + 2.5, buyY + 5.2, x + w - buySplitX - 5);
  drawLabeledWriteLine(doc, 'State / Code:', '', buySplitX + 2.5, buyY + 12.2, x + w - buySplitX - 5);

  // Table (S.No, Description, HSN/SAC, Qty, Unit, Rate, Amount — NO tax columns)
  const tblY = buyY + buyerH;
  const cols = [
    { label: 'S.No', w: 10 },
    { label: 'Description', w: 74 },
    { label: 'HSN/SAC', w: 20 },
    { label: 'Qty', w: 14 },
    { label: 'Unit', w: 14 },
    { label: 'Rate (Rs.)', w: 28 },
    { label: 'Amount (Rs.)', w: 30 }
  ];

  doc.setFillColor(...HEADER_BG);
  doc.rect(x, tblY, w, tableHeaderH, 'F');
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(x, tblY + tableHeaderH, x + w, tblY + tableHeaderH);

  let curX = x;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(...BLACK);
  for (let i = 0; i < cols.length; i++) {
    const col = cols[i];
    if (i > 0) {
      doc.setDrawColor(...BORDER);
      doc.setLineWidth(0.22);
      doc.line(curX, tblY, curX, tblY + tableHeaderH + rowsAreaH);
    }
    doc.text(col.label, curX + col.w / 2, tblY + 5.5, { align: 'center' });
    curX += col.w;
  }

  const rowsTop = tblY + tableHeaderH;
  for (let r = 1; r <= rowsCount; r++) {
    const ry = rowsTop + r * rowH;
    doc.setDrawColor(...(r === rowsCount ? BORDER : LIGHT_BORDER));
    doc.setLineWidth(r === rowsCount ? 0.28 : 0.18);
    doc.line(x, ry, x + w, ry);
  }

  // Bottom Totals + Words Block
  const botY = rowsTop + rowsAreaH;
  const totX = x + 118;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.28);
  doc.line(totX, botY, totX, botY + bottomH);
  doc.line(x, botY + bottomH, x + w, botY + bottomH);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  doc.text('Total Amount (in Words):', x + 3, botY + 5.5);
  doc.setDrawColor(...LIGHT_BORDER);
  doc.setLineWidth(0.2);
  doc.line(x + 3, botY + 12, totX - 3, botY + 12);
  doc.line(x + 3, botY + 18.5, totX - 3, botY + 18.5);
  drawLabeledWriteLine(doc, 'Bank / UPI ID:', shop.upiId, x + 3, botY + 26.5, totX - x - 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Note: All amounts in INR (Rs.). Exempt / Composition supply without GST collection.', x + 3, botY + 34);

  const totLabels = ['Total Value (Rs.):', 'Discount (-):', 'Grand Total (Rs.):', 'Amount Paid:', 'Balance Due:'];
  const tH = bottomH / totLabels.length;
  for (let i = 0; i < totLabels.length; i++) {
    const sy = botY + i * tH;
    const isGrand = i === 2;
    if (isGrand) {
      doc.setFillColor(...HEADER_BG);
      doc.rect(totX, sy, x + w - totX, tH, 'F');
    }
    if (i > 0) {
      doc.setDrawColor(...(isGrand ? BORDER : LIGHT_BORDER));
      doc.setLineWidth(isGrand ? 0.28 : 0.18);
      doc.line(totX, sy, x + w, sy);
    }
    doc.setFont('helvetica', isGrand ? 'bold' : 'normal');
    doc.setFontSize(isGrand ? 8.2 : 7.2);
    doc.setTextColor(...BLACK);
    doc.text(totLabels[i], totX + 3, sy + tH * 0.67);
  }

  // Signature Footer
  const sigY = botY + bottomH;
  const sigSplitX = x + 118;
  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.25);
  doc.line(sigSplitX, sigY, sigSplitX, y + h);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.0);
  doc.setTextColor(...BLACK);
  doc.text('Declaration:', x + 3, sigY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Certified that the particulars given above are true and correct.', x + 3, sigY + 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...BLACK);
  const forLabel = shop.businessName ? `For ${shop.businessName}` : 'For ________________________';
  doc.text(forLabel, x + w - 3, sigY + 5, { align: 'right', maxWidth: x + w - sigSplitX - 5 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...DARK_GRAY);
  doc.text('Authorized Signatory', x + w - 3, y + h - 3, { align: 'right' });
}

/**
 * Generates one of the four printable blank bill formats using the passed jsPDF constructor.
 * @param {typeof import('jspdf').jsPDF} JsPDFCtor
 * @param {{ variant?: string, shopDetails?: Object }} options
 */
export function buildBlankGstPdf(JsPDFCtor, { variant = BLANK_BILL_VARIANTS.A4_GST, shopDetails = {} } = {}) {
  const doc = new JsPDFCtor({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const shop = normalizeShop(shopDetails);

  if (variant === BLANK_BILL_VARIANTS.A5_BOOK) {
    // Slip 1 (Top A5 landscape half)
    drawGstSlip(doc, { x: 8, y: 8, w: 194, h: 132, shop, rowsCount: 7, compact: true });
    drawFooter(doc, 210, 144.2);

    // Scissor cut guide down center of A4 sheet
    doc.setDrawColor(140, 140, 140);
    doc.setLineWidth(0.25);
    doc.setLineDashPattern([2, 2], 0);
    doc.line(6, 148.5, 204, 148.5);
    doc.setLineDashPattern([], 0);
    doc.setFillColor(255, 255, 255);
    doc.rect(79, 146.2, 52, 4.2, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTED);
    doc.text('Cut Here (2 x A5 Bill Book)', 105, 149.2, { align: 'center' });

    // Slip 2 (Bottom A5 landscape half)
    drawGstSlip(doc, { x: 8, y: 154, w: 194, h: 132, shop, rowsCount: 7, compact: true });
    drawFooter(doc, 210, 290.5);
    return doc;
  }

  if (variant === BLANK_BILL_VARIANTS.A4_NON_GST) {
    drawNonGstCashMemo(doc, shop);
    drawFooter(doc, 210, 286);
    return doc;
  }

  if (variant === BLANK_BILL_VARIANTS.A4_BILL_OF_SUPPLY) {
    drawBillOfSupply(doc, shop);
    drawFooter(doc, 210, 286);
    return doc;
  }

  // Default: Blank A4 GST Tax Invoice with 12 empty rows
  drawGstSlip(doc, { x: 10, y: 10, w: 190, h: 271, shop, rowsCount: 12, compact: false });
  drawFooter(doc, 210, 286);
  return doc;
}
