import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { numberToWordsINR } from './numberToWordsINR';

export async function generateInvoicePDF(invoice) {
  const doc = new jsPDF();

  const business = invoice.business || {};
  const customer = invoice.customer || {};
  const items = invoice.items || [];
  const transport = invoice.transport || {};
  const isIntraState = invoice.isIntraState;

  const primaryColor = [30, 41, 59]; // Dark Slate #1e293b
  const accentColor = [79, 70, 229];  // Indigo #4f46e5

  // Header Title
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('TAX INVOICE', 14, 20);

  // Business Logo or Trade Name Header
  if (business.logoUrl && business.logoUrl.startsWith('data:image')) {
    try {
      doc.addImage(business.logoUrl, 'PNG', 140, 10, 55, 25);
    } catch (e) {
      console.warn('Could not render logo image in PDF:', e);
    }
  } else {
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accentColor);
    doc.text(business.businessName || 'Business Name', 200, 20, { align: 'right' });
  }

  // Divider line
  doc.setLineWidth(0.5);
  doc.setDrawColor(226, 232, 240); // Slate 200
  doc.line(14, 38, 196, 38);

  // Business Details Left Column
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(business.businessName || 'Business Name', 14, 46);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  let yPos = 51;
  if (business.gstin) {
    doc.text(`GSTIN: ${business.gstin}`, 14, yPos);
    yPos += 4.5;
  }
  if (business.addressLine1) {
    doc.text(`${business.addressLine1}${business.city ? ', ' + business.city : ''}`, 14, yPos);
    yPos += 4.5;
  }
  doc.text(`State: ${business.stateName || 'Maharashtra'} (Code: ${business.stateCode || '27'})`, 14, yPos);
  yPos += 4.5;
  if (business.phone) {
    doc.text(`Mobile: ${business.phone}`, 14, yPos);
    yPos += 4.5;
  }
  if (business.email) {
    doc.text(`Email: ${business.email}`, 14, yPos);
  }

  // Invoice Details Right Column
  let rightY = 46;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 196, rightY, { align: 'right' }); rightY += 5;
  
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(`Date: ${invoice.invoiceDate || ''}`, 196, rightY, { align: 'right' }); rightY += 4.5;
  doc.text(`Due Date: ${invoice.dueDate || ''}`, 196, rightY, { align: 'right' }); rightY += 4.5;
  doc.text(`Place of Supply: ${customer.stateName || 'Maharashtra'} (${customer.stateCode || '27'})`, 196, rightY, { align: 'right' });

  // Customer Details Block
  const custY = Math.max(yPos + 6, 75);

  doc.setFillColor(248, 250, 252); // Slate 50
  doc.roundedRect(14, custY, 182, 28, 2, 2, 'F');
  doc.rect(14, custY, 182, 28, 'S');

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('BILLED TO (CUSTOMER DETAILS)', 18, custY + 6);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(customer.name || 'Customer Name', 18, custY + 12);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  let cY = custY + 17;
  if (customer.gstin) {
    doc.text(`GSTIN: ${customer.gstin}`, 18, cY);
    cY += 4;
  }
  doc.text(`Address: ${customer.addressLine1 || ''} ${customer.city || ''} | State Code: ${customer.stateCode || '27'}`, 18, cY);

  // Optional Transport / E-Way Details Box
  let tableStartY = custY + 34;
  if (transport.vehicleNumber || transport.transporterName || transport.lrNumber) {
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, custY + 30, 182, 12, 1, 1, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accentColor);
    doc.text('TRANSPORT & E-WAY DETAILS:', 18, custY + 37);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const transText = `Vehicle: ${transport.vehicleNumber || '-'} | Transporter: ${transport.transporterName || '-'} | L.R. / E-Way: ${transport.lrNumber || '-'}`;
    doc.text(transText, 70, custY + 37);
    tableStartY = custY + 46;
  }

  // Line Items Table
  const tableHeaders = isIntraState 
    ? [['#', 'Item Description', 'HSN/SAC', 'Qty', 'Rate (₹)', 'Taxable (₹)', 'CGST', 'SGST', 'Total (₹)']]
    : [['#', 'Item Description', 'HSN/SAC', 'Qty', 'Rate (₹)', 'Taxable (₹)', 'IGST', 'Total (₹)']];

  const tableRows = items.map((item, index) => {
    const qty = parseFloat(item.quantity) || 1;
    const itemRate = parseFloat(item.rate) || 0;
    const discPct = parseFloat(item.discountPercent) || 0;
    const gstRate = parseFloat(item.gstRate) || 0;
    const taxableVal = item.taxableValue !== undefined && item.taxableValue !== null ? parseFloat(item.taxableValue) : ((qty * itemRate) * (1 - discPct / 100));
    const itemTotalVal = item.itemTotal !== undefined && item.itemTotal !== null ? parseFloat(item.itemTotal) : (taxableVal * (1 + gstRate / 100));

    const rateStr = itemRate.toFixed(2);
    const taxableStr = taxableVal.toFixed(2);
    const totalStr = itemTotalVal.toFixed(2);

    if (isIntraState) {
      const halfRate = (gstRate / 2).toFixed(1) + '%';
      return [
        index + 1,
        (item.name || 'Item') + (discPct > 0 ? ` (${discPct}% OFF)` : ''),
        item.hsnCode || '-',
        `${qty} ${item.uom || ''}`,
        rateStr,
        taxableStr,
        `${halfRate}`,
        `${halfRate}`,
        totalStr
      ];
    } else {
      return [
        index + 1,
        (item.name || 'Item') + (discPct > 0 ? ` (${discPct}% OFF)` : ''),
        item.hsnCode || '-',
        `${qty} ${item.uom || ''}`,
        rateStr,
        taxableStr,
        `${gstRate}%`,
        totalStr
      ];
    }
  });

  autoTable(doc, {
    startY: tableStartY,
    head: tableHeaders,
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [51, 65, 85]
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 10 },
      1: { cellWidth: isIntraState ? 45 : 55 },
      2: { halign: 'center', cellWidth: 18 },
      3: { halign: 'center', cellWidth: 16 },
      4: { halign: 'right', cellWidth: 20 },
      5: { halign: 'right', cellWidth: 22 },
      6: { halign: 'center', cellWidth: 16 },
      7: isIntraState ? { halign: 'center', cellWidth: 16 } : { halign: 'right', cellWidth: 25 },
      8: isIntraState ? { halign: 'right', cellWidth: 22 } : undefined
    },
    styles: {
      lineColor: [226, 232, 240],
      lineWidth: 0.2
    }
  });

  const finalY = (doc.lastAutoTable && doc.lastAutoTable.finalY) ? (doc.lastAutoTable.finalY + 6) : 140;

  // Summary Box (Right Aligned)
  const sumWidth = 85;
  const sumX = 196 - sumWidth;
  let sY = finalY;

  const subtotalVal = parseFloat(invoice.subtotal) || 0;
  const flatDiscVal = parseFloat(invoice.flatDiscount) || 0;
  const cgstVal = parseFloat(invoice.totalCgst) || 0;
  const sgstVal = parseFloat(invoice.totalSgst) || 0;
  const igstVal = parseFloat(invoice.totalIgst) || 0;
  const roundOffVal = parseFloat(invoice.roundOff) || 0;
  const grandTotalVal = parseFloat(invoice.grandTotal) || 0;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  doc.text('Gross Subtotal:', sumX, sY);
  doc.text(`₹${(subtotalVal + flatDiscVal).toFixed(2)}`, 196, sY, { align: 'right' });
  sY += 5;

  if (flatDiscVal > 0) {
    doc.text('Discount (Flat):', sumX, sY);
    doc.text(`-₹${flatDiscVal.toFixed(2)}`, 196, sY, { align: 'right' });
    sY += 5;
  }

  if (isIntraState) {
    doc.text('CGST:', sumX, sY);
    doc.text(`₹${cgstVal.toFixed(2)}`, 196, sY, { align: 'right' });
    sY += 5;

    doc.text('SGST:', sumX, sY);
    doc.text(`₹${sgstVal.toFixed(2)}`, 196, sY, { align: 'right' });
    sY += 5;
  } else {
    doc.text('IGST:', sumX, sY);
    doc.text(`₹${igstVal.toFixed(2)}`, 196, sY, { align: 'right' });
    sY += 5;
  }

  if (roundOffVal !== 0) {
    doc.text('Round Off:', sumX, sY);
    doc.text(`₹${roundOffVal.toFixed(2)}`, 196, sY, { align: 'right' });
    sY += 5;
  }

  doc.setLineWidth(0.3);
  doc.setDrawColor(203, 213, 225);
  doc.line(sumX, sY, 196, sY);
  sY += 5;

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('Grand Total:', sumX, sY);
  doc.text(`₹${grandTotalVal.toLocaleString('en-IN')}.00`, 196, sY, { align: 'right' });
  sY += 8;

  // Amount in Words
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text('Amount in Words:', 14, finalY);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  const words = numberToWordsINR(grandTotalVal);
  doc.text(words, 14, finalY + 4.5);

  // Bank Details & Signatory
  const footerY = Math.max(sY + 10, finalY + 20);

  if (business.bankName || business.accountNumber) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...primaryColor);
    doc.text('Bank Account Details:', 14, footerY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(`Bank Name: ${business.bankName || '-'} | A/c No: ${business.accountNumber || '-'}`, 14, footerY + 4.5);
    doc.text(`IFSC Code: ${business.ifscCode || '-'} | Branch: ${business.branchName || '-'}`, 14, footerY + 9);
  }

  // Dynamic UPI Scan & Pay QR Code
  const upiVpa = business.upiId || 'shop@okicici';
  try {
    const upiUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(business.businessName || 'Merchant')}&am=${invoice.grandTotal || 0}&tn=${encodeURIComponent(invoice.invoiceNumber || 'Invoice')}`;
    const qrDataUrl = await QRCode.toDataURL(upiUrl, { margin: 1, width: 120 });
    doc.addImage(qrDataUrl, 'PNG', 115, footerY - 5, 26, 26);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...accentColor);
    doc.text('Scan to Pay via UPI', 128, footerY + 24, { align: 'center' });
  } catch (err) {
    console.warn('Could not generate UPI QR Code:', err);
  }

  // Authorized Signatory
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...primaryColor);
  doc.text(`For ${business.businessName || 'Business'}`, 196, footerY, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Authorized Signatory', 196, footerY + 16, { align: 'right' });

  return doc;
}
