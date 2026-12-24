import {
  formatCurrencyIN,
  formatDateDDMMYYYY,
  formatSupplierAddress,
  formatGstRatePercent
} from './invoiceRule46';

export const THERMAL_WIDTHS = [
  { mm: 80, label: '3-inch (80mm)' },
  { mm: 58, label: '2-inch (58mm)' }
];

const DOC_TITLES = {
  TAX_INVOICE: 'TAX INVOICE',
  BILL_OF_SUPPLY: 'BILL OF SUPPLY',
  PROFORMA_INVOICE: 'ESTIMATE',
  CREDIT_NOTE: 'CREDIT NOTE',
  DEBIT_NOTE: 'DEBIT NOTE',
  EXPORT_INVOICE: 'EXPORT INVOICE'
};

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export function getReceiptUpiUri(invoice) {
  const upiVpa = String(invoice?.business?.upiId || '').trim();
  const balance = num(invoice?.balanceDue);
  const amount = balance > 0 ? balance : num(invoice?.grandTotal);
  if (!upiVpa || amount <= 0) return '';
  const payee = invoice?.business?.businessName || 'Merchant';
  return `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(payee)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Invoice ${invoice?.invoiceNumber || ''}`.trim())}`;
}

export function buildThermalReceiptHtml(invoice, { widthMm = 80, qrDataUrl = '' } = {}) {
  const narrow = widthMm < 70;
  const contentMm = narrow ? 48 : 72;
  const fontPx = narrow ? 10 : 11.5;
  const business = invoice?.business || {};
  const customer = invoice?.customer || {};
  const items = Array.isArray(invoice?.items) ? invoice.items.filter((it) => String(it?.name || '').trim()) : [];
  const isTaxInvoice = (invoice?.invoiceType || 'TAX_INVOICE') === 'TAX_INVOICE';
  const title = DOC_TITLES[invoice?.invoiceType] || String(invoice?.invoiceType || 'INVOICE').replace(/_/g, ' ');
  const money = (v) => formatCurrencyIN(num(v));
  const row = (label, value, cls = '') => `<div class="row ${cls}"><span>${label}</span><span>${value}</span></div>`;

  const itemRows = items.map((it) => {
    const qty = num(it.quantity) || 1;
    const lineTotal = it.itemTotal !== undefined ? num(it.itemTotal) : qty * num(it.rate);
    const meta = [
      it.hsnCode ? `HSN ${escapeHtml(it.hsnCode)}` : '',
      isTaxInvoice && num(it.gstRate) > 0 ? `GST ${escapeHtml(formatGstRatePercent(it.gstRate))}` : ''
    ].filter(Boolean).join(' · ');
    return `<div class="item">
      <div class="name">${escapeHtml(it.name)}</div>
      ${meta ? `<div class="muted">${meta}</div>` : ''}
      ${row(`${qty} ${escapeHtml(it.uom || 'Pcs')} x ${money(it.rate)}`, money(lineTotal))}
    </div>`;
  }).join('');

  const totals = [
    row('Taxable Value', money(invoice?.subtotal)),
    num(invoice?.totalCgst) > 0 ? row('CGST', money(invoice.totalCgst)) : '',
    num(invoice?.totalSgst) > 0 ? row('SGST', money(invoice.totalSgst)) : '',
    num(invoice?.totalIgst) > 0 ? row('IGST', money(invoice.totalIgst)) : '',
    num(invoice?.roundOff) !== 0 ? row('Round Off', money(invoice.roundOff)) : ''
  ].join('');

  const balance = num(invoice?.balanceDue);
  const paid = num(invoice?.paidAmount);
  const paymentLines = balance > 0
    ? `${paid > 0 ? row('Paid', money(paid)) : ''}${row('Balance Due', money(balance), 'bold')}`
    : row('Status', 'PAID');

  const shopAddress = formatSupplierAddress(business);
  const terms = String(invoice?.terms || '').split('\n').map((l) => l.trim()).filter(Boolean)[0] || '';

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapeHtml(title)} ${escapeHtml(invoice?.invoiceNumber || '')}</title>
<style>
  @page { size: ${widthMm}mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 3mm 0; color: #000; background: #fff; font: ${fontPx}px/1.35 "Courier New", Courier, monospace; }
  .paper { width: ${contentMm}mm; margin: 0 auto; }
  .center { text-align: center; }
  .shop { font-size: ${fontPx + 3}px; font-weight: 700; text-transform: uppercase; }
  .muted { font-size: ${fontPx - 1.5}px; }
  .title { font-weight: 700; letter-spacing: 1px; margin: 1.5mm 0; }
  .rule { border-top: 1px dashed #000; margin: 1.5mm 0; }
  .row { display: flex; justify-content: space-between; gap: 2mm; }
  .row span:last-child { text-align: right; white-space: nowrap; }
  .item { margin-bottom: 1.2mm; }
  .name { font-weight: 700; word-break: break-word; }
  .bold { font-weight: 700; }
  .grand { font-size: ${fontPx + 3}px; font-weight: 700; }
  .qr { display: block; margin: 1.5mm auto 0.5mm; width: ${narrow ? 30 : 36}mm; height: ${narrow ? 30 : 36}mm; image-rendering: pixelated; }
  @media screen { body { background: #f1f5f9; } .paper { background: #fff; padding: 3mm; box-shadow: 0 1px 4px rgba(0,0,0,.15); width: ${contentMm + 6}mm; } }
</style></head>
<body><div class="paper">
  <div class="center">
    <div class="shop">${escapeHtml(business.businessName || '')}</div>
    ${shopAddress ? `<div class="muted">${escapeHtml(shopAddress)}</div>` : ''}
    ${business.gstin ? `<div class="muted">GSTIN: ${escapeHtml(business.gstin)}</div>` : ''}
    ${business.phone ? `<div class="muted">Ph: ${escapeHtml(business.phone)}</div>` : ''}
    <div class="title">${escapeHtml(title)}</div>
  </div>
  ${row(`No: ${escapeHtml(invoice?.invoiceNumber || '')}`, escapeHtml(formatDateDDMMYYYY(invoice?.invoiceDate)))}
  ${customer.name ? `<div>To: ${escapeHtml(customer.name)}</div>` : ''}
  ${customer.gstin ? `<div class="muted">GSTIN: ${escapeHtml(customer.gstin)}</div>` : ''}
  <div class="rule"></div>
  ${itemRows}
  <div class="rule"></div>
  ${totals}
  <div class="rule"></div>
  ${row('TOTAL', `Rs. ${money(invoice?.grandTotal)}`, 'grand')}
  ${paymentLines}
  ${qrDataUrl ? `<div class="rule"></div><img class="qr" src="${qrDataUrl}" alt="UPI QR"><div class="center muted">Scan to pay: ${escapeHtml(business.upiId)}</div>` : ''}
  <div class="rule"></div>
  ${terms ? `<div class="center muted">${escapeHtml(terms)}</div>` : ''}
  <div class="center">Thank you! Visit again.</div>
</div>
<script>
  window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 150); };
</script>
</body></html>`;
}

// Opens the receipt in a new window and triggers the print dialog.
// The window is opened synchronously so browsers treat it as part of the user's click.
export async function printThermalReceipt(invoice, widthMm = 80) {
  const win = window.open('', '_blank', 'width=420,height=720');
  if (!win) {
    throw new Error('Popup blocked. Please allow popups for this site to print receipts.');
  }
  win.document.write('<p style="font-family:sans-serif;padding:16px">Preparing receipt…</p>');

  let qrDataUrl = '';
  const upiUri = getReceiptUpiUri(invoice);
  if (upiUri) {
    try {
      const QRCode = (await import('qrcode')).default;
      qrDataUrl = await QRCode.toDataURL(upiUri, { margin: 1, width: 240 });
    } catch (err) {
      console.warn('Receipt QR generation failed:', err);
    }
  }

  win.document.open();
  win.document.write(buildThermalReceiptHtml(invoice, { widthMm, qrDataUrl }));
  win.document.close();
}

// Opens the A4 PDF in a new tab for printing; falls back to download if the tab is blocked.
export async function printA4Invoice(invoice, generatePdf) {
  const win = window.open('', '_blank');
  const doc = await generatePdf(invoice);
  const fileName = `${invoice?.invoiceType || 'Invoice'}_${invoice?.invoiceNumber || ''}.pdf`;
  if (win) {
    win.location.href = doc.output('bloburl');
  } else {
    doc.save(fileName);
  }
}
