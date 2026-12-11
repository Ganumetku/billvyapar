import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { numberToWordsINR } from './numberToWordsINR.js';
import {
  formatCurrencyIN,
  formatSupplierAddress,
  formatCustomerAddress,
  formatDateDDMMYYYY,
  formatGstRatePercent
} from './invoiceRule46.js';

export async function generateInvoicePDF(invoice, businessOverride = null) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const business = invoice.business || businessOverride || {};
  const customer = invoice.customer || {};
  const items = invoice.items || [];
  const transport = invoice.transport || {};
  const invoiceType = invoice.invoiceType || 'TAX_INVOICE';
  const isIntraState = invoice.isIntraState !== undefined
    ? Boolean(invoice.isIntraState)
    : (
        parseFloat(invoice.totalIgst || 0) === 0 &&
        (
          parseFloat(invoice.totalCgst || 0) > 0 ||
          parseFloat(invoice.totalSgst || 0) > 0 ||
          String(business.stateCode || '27') === String(customer.stateCode || business.stateCode || '27')
        )
      );
  const currency = invoice.currency || 'INR';
  const currPrefix = currency === 'INR' ? 'Rs.' : `${currency}`;

  const isTaxInvoice = invoiceType === 'TAX_INVOICE';
  const billCopyLabel = isTaxInvoice && invoice.billCopyLabel
    ? String(invoice.billCopyLabel).trim().toUpperCase()
    : '';

  const isBillOfSupply = invoiceType === 'BILL_OF_SUPPLY';
  const isExport = invoiceType === 'EXPORT_INVOICE';
  const isProforma = invoiceType === 'PROFORMA_INVOICE';
  const isCreditNote = invoiceType === 'CREDIT_NOTE';
  const isDebitNote = invoiceType === 'DEBIT_NOTE';

  const primaryColor = [30, 41, 59];    // Slate 800 #1e293b
  const accentColor = isCreditNote ? [225, 29, 72] : (isDebitNote ? [217, 119, 6] : (isBillOfSupply ? [5, 150, 105] : [79, 70, 229]));
  const secondaryColor = [71, 85, 105];  // Slate 600 #475569
  const lightBg = [248, 250, 252];       // Slate 50 #f8fafc
  const borderColor = [226, 232, 240];   // Slate 200 #e2e8f0

  // 1. Top Decorative Brand Bar
  doc.setFillColor(...accentColor);
  doc.rect(0, 0, 210, 4, 'F');

  // 2. Header Section - Title Badge
  let badgeTitle = 'TAX INVOICE';
  if (isBillOfSupply) badgeTitle = 'BILL OF SUPPLY';
  else if (isExport) badgeTitle = 'EXPORT INVOICE';
  else if (isProforma) badgeTitle = 'PROFORMA INVOICE';
  else if (isCreditNote) badgeTitle = 'CREDIT NOTE';
  else if (isDebitNote) badgeTitle = 'DEBIT NOTE';

  const badgeWidth = Math.max(54, badgeTitle.length * 4.2);
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(14, 9, badgeWidth, 9.5, 2, 2, 'F');
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...accentColor);
  doc.text(badgeTitle, 14 + (badgeWidth / 2), 15.5, { align: 'center' });

  // Subtitle / Compliance Notice if applicable
  if (isBillOfSupply) {
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(5, 150, 105);
    doc.text('COMPOSITION TAXABLE PERSON - NOT ELIGIBLE TO COLLECT TAX', 14, 22.5);
  } else if (isProforma) {
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(...secondaryColor);
    doc.text('COMMERCIAL ESTIMATE / QUOTATION (NOT A TAX INVOICE)', 14, 22.5);
  } else if (isExport) {
    const isLUT = invoice.exportDetails?.exportType === 'LUT' || !invoice.exportDetails?.exportType;
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accentColor);
    const expNotice = isLUT 
      ? 'SUPPLY UNDER BOND / LUT WITHOUT PAYMENT OF INTEGRATED TAX' 
      : 'SUPPLY FOR EXPORT ON PAYMENT OF INTEGRATED TAX';
    doc.text(expNotice, 14, 22.5);
  }

  // Optional Tax Invoice Copy Label (top-right near header)
  if (billCopyLabel) {
    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...secondaryColor);
    doc.text(billCopyLabel, 196, 8.8, { align: 'right' });
  }

  const hasSeparateLegalName = Boolean(business.legalName && business.legalName !== business.businessName);
  const headerDividerY = (billCopyLabel && hasSeparateLegalName && !(business.logoUrl && business.logoUrl.startsWith('data:image')))
    ? 26.5
    : 25;

  // Business Name / Logo on Top Right
  let logoRendered = false;
  if (business.logoUrl && business.logoUrl.startsWith('data:image')) {
    try {
      if (billCopyLabel) {
        doc.addImage(business.logoUrl, 'PNG', 150, 10.5, 46, 13.5);
      } else {
        doc.addImage(business.logoUrl, 'PNG', 145, 7.5, 51, 16.5);
      }
      logoRendered = true;
    } catch (e) {
      console.warn('Could not render logo in PDF:', e);
    }
  }
  if (!logoRendered) {
    doc.setFontSize(14.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...primaryColor);
    doc.text(business.businessName || 'Business Name', 196, billCopyLabel ? 16 : 15, { align: 'right' });
    if (hasSeparateLegalName) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...secondaryColor);
      doc.text(`(${business.legalName})`, 196, billCopyLabel ? 21 : 20, { align: 'right' });
    }
  }

  // Divider Line
  doc.setLineWidth(0.4);
  doc.setDrawColor(...borderColor);
  doc.line(14, headerDividerY, 196, headerDividerY);

  // 3. Seller Details (Left) & Invoice Meta (Right)
  const sellerStartY = headerDividerY + 6;
  let leftY = sellerStartY;

  if (logoRendered && business.businessName) {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...primaryColor);
    doc.text(business.businessName, 14, leftY);
    leftY += 4.5;
  }

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...secondaryColor);

  const supplierAddr = formatSupplierAddress(business);
  if (supplierAddr) {
    const addrLines = doc.splitTextToSize(supplierAddr, 95);
    addrLines.forEach((line) => {
      doc.text(line, 14, leftY);
      leftY += 4;
    });
  }
  if (business.gstin && String(business.gstin).trim()) {
    doc.text(`GSTIN: ${String(business.gstin).trim()}`, 14, leftY);
    leftY += 4;
  }
  if (business.stateName || business.stateCode) {
    doc.text(`State: ${business.stateName || 'Maharashtra'} (Code: ${business.stateCode || '27'})`, 14, leftY);
    leftY += 4;
  }
  if (business.phone && String(business.phone).trim()) {
    doc.text(`Phone: ${String(business.phone).trim()}`, 14, leftY);
    leftY += 4;
  }
  if (business.email && String(business.email).trim()) {
    doc.text(`Email: ${String(business.email).trim()}`, 14, leftY);
    leftY += 4;
  }

  // Right: Document Meta
  let rightY = sellerStartY;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(`Doc No: ${invoice.invoiceNumber || ''}`, 196, rightY, { align: 'right' });
  rightY += 4.5;

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...secondaryColor);
  if (invoice.invoiceDate) {
    doc.text(`Date: ${formatDateDDMMYYYY(invoice.invoiceDate)}`, 196, rightY, { align: 'right' });
    rightY += 4;
  }
  if (invoice.status !== 'PAID' && (invoice.dueDate || invoice.invoiceDate)) {
    doc.text(`Due Date: ${formatDateDDMMYYYY(invoice.dueDate || invoice.invoiceDate)}`, 196, rightY, { align: 'right' });
    rightY += 4;
  }
  doc.text(`Place of Supply: ${customer.stateName || business.stateName || 'Maharashtra'} (${customer.stateCode || business.stateCode || '27'})`, 196, rightY, { align: 'right' });
  rightY += 4;
  doc.text(`Reverse Charge (RCM): ${invoice.reverseCharge ? 'Yes' : 'No'}`, 196, rightY, { align: 'right' });
  rightY += 4;

  // Status Badge in Meta
  if (invoice.status) {
    const isPaid = invoice.status === 'PAID';
    const isPartial = invoice.status === 'PARTIALLY PAID';
    doc.setFont('helvetica', 'bold');
    if (isPaid) {
      doc.setTextColor(22, 101, 52);
      doc.text('Status: PAID', 196, rightY, { align: 'right' });
    } else if (isPartial) {
      doc.setTextColor(30, 64, 175);
      doc.text('Status: PARTIALLY PAID', 196, rightY, { align: 'right' });
    } else {
      doc.setTextColor(180, 83, 9);
      doc.text('Status: UNPAID', 196, rightY, { align: 'right' });
    }
    rightY += 4;
  }

  // 4. Billed To (Customer Details Box)
  const customerLines = [];
  if (customer.gstin && String(customer.gstin).trim()) {
    customerLines.push(`GSTIN: ${String(customer.gstin).trim()}`);
  }
  const custAddr = formatCustomerAddress(customer);
  const custStateLine = `State: ${customer.stateName || 'Maharashtra'} (${customer.stateCode || '27'})`;
  if (custAddr) {
    const wrappedAddr = doc.splitTextToSize(`Address: ${custAddr} | ${custStateLine}`, 174);
    customerLines.push(...wrappedAddr);
  } else {
    customerLines.push(custStateLine);
  }
  const custContactParts = [
    customer.phone && String(customer.phone).trim() ? `Phone: ${String(customer.phone).trim()}` : '',
    customer.email && String(customer.email).trim() ? `Email: ${String(customer.email).trim()}` : ''
  ].filter(Boolean);
  if (custContactParts.length > 0) {
    customerLines.push(custContactParts.join(' | '));
  }

  const custBoxY = Math.max(leftY, rightY) + 2;
  const custBoxHeight = Math.max(22, 14 + customerLines.length * 4 + 1.5);
  doc.setFillColor(...lightBg);
  doc.roundedRect(14, custBoxY, 182, custBoxHeight, 2, 2, 'F');
  doc.setDrawColor(...borderColor);
  doc.setLineWidth(0.3);
  doc.roundedRect(14, custBoxY, 182, custBoxHeight, 2, 2, 'S');

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...accentColor);
  doc.text('BILLED TO (CUSTOMER DETAILS)', 18, custBoxY + 5.5);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(customer.name || 'Cash Customer / Unregistered', 18, custBoxY + 10.5);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...secondaryColor);

  let cLineY = custBoxY + 15;
  customerLines.forEach((line) => {
    doc.text(line, 18, cLineY);
    cLineY += 4;
  });

  const subBoxY = custBoxY + custBoxHeight + 2;
  let tableStartY = custBoxY + custBoxHeight + 5;

  // 5. Context Specific Sub-Box (Credit/Debit Note Reference or Export Details)
  if ((isCreditNote || isDebitNote) && invoice.originalInvoiceReference) {
    doc.setFillColor(255, 241, 242);
    doc.roundedRect(14, subBoxY, 182, 11, 1.5, 1.5, 'F');
    doc.setDrawColor(254, 205, 211);
    doc.roundedRect(14, subBoxY, 182, 11, 1.5, 1.5, 'S');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(190, 18, 60);
    doc.text('ORIGINAL INVOICE REF:', 18, subBoxY + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...secondaryColor);
    const origParts = [
      invoice.originalInvoiceReference.invoiceNumber ? `Original Inv #: ${invoice.originalInvoiceReference.invoiceNumber}` : '',
      invoice.originalInvoiceReference.invoiceDate ? `Date: ${formatDateDDMMYYYY(invoice.originalInvoiceReference.invoiceDate)}` : '',
      invoice.originalInvoiceReference.reason ? `Reason: ${invoice.originalInvoiceReference.reason}` : ''
    ].filter(Boolean);
    doc.text(origParts.join(' | '), 58, subBoxY + 6.5);
    tableStartY = subBoxY + 14;
  } else if (isExport && invoice.exportDetails) {
    doc.setFillColor(236, 254, 255);
    doc.roundedRect(14, subBoxY, 182, 11, 1.5, 1.5, 'F');
    doc.setDrawColor(165, 243, 252);
    doc.roundedRect(14, subBoxY, 182, 11, 1.5, 1.5, 'S');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(14, 116, 144);
    doc.text('EXPORT DETAILS:', 18, subBoxY + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...secondaryColor);
    const expParts = [
      invoice.exportDetails.countryOfDestination ? `Country: ${invoice.exportDetails.countryOfDestination}` : '',
      invoice.exportDetails.portOfLoading ? `Port: ${invoice.exportDetails.portOfLoading}` : '',
      invoice.exportDetails.shippingBillNo ? `SB No: ${invoice.exportDetails.shippingBillNo}` : '',
      `Currency: ${currency}`
    ].filter(Boolean);
    doc.text(expParts.join(' | '), 48, subBoxY + 6.5);
    tableStartY = subBoxY + 14;
  } else if (transport.vehicleNumber || transport.transporterName || transport.lrNumber) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, subBoxY, 182, 10, 1.5, 1.5, 'F');
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accentColor);
    doc.text('TRANSPORT & E-WAY:', 18, subBoxY + 6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...secondaryColor);
    const transParts = [
      transport.vehicleNumber ? `Vehicle: ${transport.vehicleNumber}` : '',
      transport.transporterName ? `Transporter: ${transport.transporterName}` : '',
      transport.lrNumber ? `L.R./E-Way: ${transport.lrNumber}` : ''
    ].filter(Boolean);
    doc.text(transParts.join(' | '), 62, subBoxY + 6.5);
    tableStartY = subBoxY + 13;
  }

  // 6. Line Items Table (Clean, Professional formatting with Rs. / Foreign currency headers)
  let tableHeaders;
  if (isBillOfSupply) {
    tableHeaders = [['#', 'Item Description', 'HSN/SAC', 'Qty', `Rate (${currPrefix})`, 'Disc %', `Total (${currPrefix})`]];
  } else if (isIntraState && !isExport) {
    tableHeaders = [['#', 'Item Description', 'HSN/SAC', 'Qty', `Rate (${currPrefix})`, `Taxable (${currPrefix})`, 'CGST', 'SGST', `Total (${currPrefix})`]];
  } else {
    tableHeaders = [['#', 'Item Description', 'HSN/SAC', 'Qty', `Rate (${currPrefix})`, `Taxable (${currPrefix})`, 'IGST', `Total (${currPrefix})`]];
  }

  const tableRows = items.map((item, index) => {
    const qty = parseFloat(item.quantity) || 1;
    const itemRate = parseFloat(item.rate) || 0;
    const discPct = parseFloat(item.discountPercent) || 0;
    const gstRate = (isBillOfSupply || (isExport && invoice.exportDetails?.exportType === 'LUT')) ? 0 : (parseFloat(item.gstRate) || 0);
    const taxableVal = item.taxableValue !== undefined && item.taxableValue !== null ? parseFloat(item.taxableValue) : ((qty * itemRate) * (1 - discPct / 100));
    const itemTotalVal = item.itemTotal !== undefined && item.itemTotal !== null ? parseFloat(item.itemTotal) : (taxableVal * (1 + gstRate / 100));

    const rateStr = formatCurrencyIN(itemRate);
    const taxableStr = formatCurrencyIN(taxableVal);
    const totalStr = formatCurrencyIN(itemTotalVal);
    const lineTaxTotal = gstRate === 0 ? 0 : Math.round(taxableVal * (gstRate / 100) * 100) / 100;
    const lineCgst = gstRate === 0
      ? 0
      : ((item.cgst !== undefined && item.cgst !== null) ? (parseFloat(item.cgst) || 0) : Math.round((lineTaxTotal / 2) * 100) / 100);
    const lineSgst = gstRate === 0
      ? 0
      : ((item.sgst !== undefined && item.sgst !== null) ? (parseFloat(item.sgst) || 0) : Math.round((lineTaxTotal / 2) * 100) / 100);
    const lineIgst = gstRate === 0
      ? 0
      : ((item.igst !== undefined && item.igst !== null) ? (parseFloat(item.igst) || 0) : lineTaxTotal);

    if (isBillOfSupply) {
      return [
        index + 1,
        item.name || 'Item',
        item.hsnCode || '-',
        `${qty} ${item.uom || 'Pcs'}`,
        rateStr,
        discPct > 0 ? `${formatGstRatePercent(discPct)}` : '-',
        totalStr
      ];
    } else if (isIntraState && !isExport) {
      const halfRateStr = formatGstRatePercent(gstRate / 2);
      return [
        index + 1,
        (item.name || 'Item') + (discPct > 0 ? ` (${formatGstRatePercent(discPct)} OFF)` : ''),
        item.hsnCode || '-',
        `${qty} ${item.uom || 'Pcs'}`,
        rateStr,
        taxableStr,
        `${halfRateStr}\n${formatCurrencyIN(lineCgst)}`,
        `${halfRateStr}\n${formatCurrencyIN(lineSgst)}`,
        totalStr
      ];
    } else {
      const fullRateStr = formatGstRatePercent(gstRate);
      return [
        index + 1,
        (item.name || 'Item') + (discPct > 0 ? ` (${formatGstRatePercent(discPct)} OFF)` : ''),
        item.hsnCode || '-',
        `${qty} ${item.uom || 'Pcs'}`,
        rateStr,
        taxableStr,
        `${fullRateStr}\n${formatCurrencyIN(lineIgst)}`,
        totalStr
      ];
    }
  });

  const numericColStyles = isBillOfSupply
    ? {
        0: { halign: 'center', cellWidth: 8 },
        1: { cellWidth: 68, overflow: 'linebreak' },
        2: { halign: 'center', cellWidth: 18 },
        3: { halign: 'center', cellWidth: 16 },
        4: { halign: 'right', cellWidth: 24 },
        5: { halign: 'center', cellWidth: 16 },
        6: { halign: 'right', cellWidth: 32 }
      }
    : isIntraState && !isExport
    ? {
        0: { halign: 'center', cellWidth: 8 },
        1: { cellWidth: 38, overflow: 'linebreak' },
        2: { halign: 'center', cellWidth: 16 },
        3: { halign: 'center', cellWidth: 14 },
        4: { halign: 'right', cellWidth: 21 },
        5: { halign: 'right', cellWidth: 23 },
        6: { halign: 'right', cellWidth: 19 },
        7: { halign: 'right', cellWidth: 19 },
        8: { halign: 'right', cellWidth: 24 }
      }
    : {
        0: { halign: 'center', cellWidth: 8 },
        1: { cellWidth: 52, overflow: 'linebreak' },
        2: { halign: 'center', cellWidth: 17 },
        3: { halign: 'center', cellWidth: 15 },
        4: { halign: 'right', cellWidth: 22 },
        5: { halign: 'right', cellWidth: 24 },
        6: { halign: 'right', cellWidth: 20 },
        7: { halign: 'right', cellWidth: 24 }
      };

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: 14, right: 14 },
    head: tableHeaders,
    body: tableRows,
    theme: 'grid',
    columnStyles: numericColStyles,
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 7.5,
      fontStyle: 'bold',
      halign: 'center',
      cellPadding: 1.8
    },
    bodyStyles: {
      fontSize: 7.3,
      textColor: [51, 65, 85],
      cellPadding: 1.8,
      valign: 'middle'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    styles: {
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      overflow: 'linebreak'
    }
  });

  let finalY = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? (doc.lastAutoTable.finalY + 5) : 140;
  const pageHeight = doc.internal.pageSize.getHeight(); // 297 mm for A4

  // Multi-Page Protection (PDF-01):
  // Check if remaining vertical space is enough for Totals block + Bank card + Signatory (~78mm).
  // If table spans near bottom, cleanly add a new page for the totals & closing signature block.
  if (finalY + 78 > pageHeight - 15) {
    doc.addPage();
    finalY = 22; // Start fresh at the top of the new page
  }

  // 7. Summary & Totals Block
  const sumWidth = 84;
  const sumX = 196 - sumWidth;
  let sY = finalY;

  const subtotalVal = parseFloat(invoice.subtotal) || 0;
  const flatDiscVal = parseFloat(invoice.flatDiscount) || 0;
  const cgstVal = parseFloat(invoice.totalCgst) || 0;
  const sgstVal = parseFloat(invoice.totalSgst) || 0;
  const igstVal = parseFloat(invoice.totalIgst) || 0;
  const roundOffVal = parseFloat(invoice.roundOff) || 0;
  const grandTotalVal = parseFloat(invoice.grandTotal) || 0;
  const paidVal = parseFloat(invoice.paidAmount) || 0;
  const balanceVal = invoice.balanceDue !== undefined && invoice.balanceDue !== null ? parseFloat(invoice.balanceDue) : (invoice.status === 'PAID' ? 0 : grandTotalVal);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...secondaryColor);

  doc.text('Gross Subtotal:', sumX, sY);
  doc.text(`${currPrefix} ${formatCurrencyIN(subtotalVal + flatDiscVal)}`, 196, sY, { align: 'right' });
  sY += 4.5;

  if (flatDiscVal > 0) {
    doc.text('Discount (Flat):', sumX, sY);
    doc.text(`-${currPrefix} ${formatCurrencyIN(flatDiscVal)}`, 196, sY, { align: 'right' });
    sY += 4.5;
  }

  if (!isBillOfSupply && !(isExport && invoice.exportDetails?.exportType === 'LUT')) {
    if (isIntraState && !isExport) {
      doc.text('CGST:', sumX, sY);
      doc.text(`${currPrefix} ${formatCurrencyIN(cgstVal)}`, 196, sY, { align: 'right' });
      sY += 4.5;

      doc.text('SGST:', sumX, sY);
      doc.text(`${currPrefix} ${formatCurrencyIN(sgstVal)}`, 196, sY, { align: 'right' });
      sY += 4.5;
    } else {
      doc.text('IGST:', sumX, sY);
      doc.text(`${currPrefix} ${formatCurrencyIN(igstVal)}`, 196, sY, { align: 'right' });
      sY += 4.5;
    }
  }

  if (roundOffVal !== 0) {
    doc.text('Round Off:', sumX, sY);
    doc.text(`${currPrefix} ${formatCurrencyIN(roundOffVal)}`, 196, sY, { align: 'right' });
    sY += 4.5;
  }

  // Grand Total Highlight Card
  doc.setFillColor(238, 242, 255);
  doc.roundedRect(sumX - 2, sY - 1, sumWidth + 2, 8, 1.5, 1.5, 'F');
  doc.setDrawColor(...accentColor);
  doc.setLineWidth(0.3);
  doc.roundedRect(sumX - 2, sY - 1, sumWidth + 2, 8, 1.5, 1.5, 'S');

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(isCreditNote ? 'Credit Total:' : (isDebitNote ? 'Debit Total:' : 'Grand Total:'), sumX + 2, sY + 4.5);
  doc.setTextColor(...accentColor);
  doc.text(`${currPrefix} ${formatCurrencyIN(grandTotalVal)}`, 194, sY + 4.5, { align: 'right' });
  sY += 11;

  // Paid / Balance Breakdown
  if (invoice.status === 'PARTIALLY PAID' || (paidVal > 0 && paidVal < grandTotalVal)) {
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 101, 52);
    doc.text('Amount Paid:', sumX, sY);
    doc.text(`${currPrefix} ${formatCurrencyIN(paidVal)}`, 196, sY, { align: 'right' });
    sY += 4.5;

    doc.setTextColor(180, 83, 9);
    doc.text('Balance Due:', sumX, sY);
    doc.text(`${currPrefix} ${formatCurrencyIN(balanceVal)}`, 196, sY, { align: 'right' });
    sY += 6;
  }

  // 8. Amount in Words Block
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(`Amount in Words (${currency}):`, 14, finalY);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(...secondaryColor);
  const words = numberToWordsINR(grandTotalVal);
  doc.text(words, 14, finalY + 4.5, { maxWidth: 90 });

  // 9. Terms & Bank Details Footer
  const footerY = Math.max(sY + 4, finalY + 20);

  // Bank Details Card
  if (business.bankName || business.accountNumber) {
    doc.setFillColor(...lightBg);
    doc.roundedRect(14, footerY - 4, 90, 24, 2, 2, 'F');
    doc.setDrawColor(...borderColor);
    doc.setLineWidth(0.2);
    doc.roundedRect(14, footerY - 4, 90, 24, 2, 2, 'S');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accentColor);
    doc.text('BANK ACCOUNT DETAILS:', 18, footerY + 1);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...secondaryColor);
    const bankLine1 = [
      business.bankName ? `Bank: ${business.bankName}` : '',
      business.accountNumber ? `A/c: ${business.accountNumber}` : ''
    ].filter(Boolean).join(' | ');
    const bankLine2 = [
      business.ifscCode ? `IFSC: ${business.ifscCode}` : '',
      business.branchName ? `Branch: ${business.branchName}` : ''
    ].filter(Boolean).join(' | ');
    let bankLineY = footerY + 6;
    if (bankLine1) {
      doc.text(bankLine1, 18, bankLineY);
      bankLineY += 5;
    }
    if (bankLine2) {
      doc.text(bankLine2, 18, bankLineY);
      bankLineY += 5;
    }
    if (business.accountName) {
      doc.text(`Account Name: ${business.accountName}`, 18, bankLineY);
    }
  }

  // Dynamic UPI QR Code (if in INR and not Credit Note)
  const upiVpa = business.upiId ? business.upiId.trim() : '';
  if (upiVpa && currency === 'INR' && !isCreditNote) {
    try {
      const amountToPay = (balanceVal > 0 ? balanceVal : grandTotalVal).toFixed(2);
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(business.businessName || 'Merchant')}&am=${amountToPay}&tn=${encodeURIComponent(invoice.invoiceNumber || 'Invoice')}`;
      const qrDataUrl = await QRCode.toDataURL(upiUrl, { margin: 1, width: 120 });
      doc.addImage(qrDataUrl, 'PNG', 114, footerY - 4, 22, 22);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...accentColor);
      doc.text('Scan to Pay via UPI', 125, footerY + 21, { align: 'center' });
    } catch (err) {
      console.warn('Could not generate UPI QR Code in PDF:', err);
    }
  }

  // Authorized Signatory Block
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(`For ${business.businessName || 'Business'}`, 196, footerY + 2, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...secondaryColor);
  doc.text('Authorized Signatory', 196, footerY + 18, { align: 'right' });

  // 10. Multi-Page Footer & Numbering ("Page X of Y")
  const totalPages = doc.internal.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('Generated via GSTBillo (gstbillo.com)', 105, 290, { align: 'center' });
    doc.text(`Page ${p} of ${totalPages}`, 196, 290, { align: 'right' });
  }

  return doc;
}
