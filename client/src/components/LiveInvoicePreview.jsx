import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { QrCode, Building2, User, Phone, Mail, MapPin, Receipt, ShieldCheck } from 'lucide-react';
import { numberToWordsINR } from '../utils/numberToWordsINR';
import { formatDateDDMMYYYY, formatGstRatePercent } from '../utils/invoiceRule46';

export default function LiveInvoicePreview({
  business = {},
  customer = {},
  invoiceNumber = 'INV-001',
  invoiceDate = '',
  dueDate = '',
  invoiceType = 'TAX_INVOICE',
  billCopyLabel = '',
  taxPendingState = false,
  supplyIntent = '',
  items = [],
  subtotal = 0,
  totalTax = 0,
  totalCgst = 0,
  totalSgst = 0,
  totalIgst = 0,
  roundOff = 0,
  grandTotal = 0,
  paidAmount = 0,
  balanceDue = 0,
  paymentStatus = 'UNPAID',
  notes = '',
  terms = '',
  currency = 'INR'
}) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');

  const upiVpa = business?.upiId ? business.upiId.trim() : '';
  const businessName = business?.businessName || 'Your Business Name';
  const amountToCollect = balanceDue > 0 ? balanceDue : grandTotal;

  useEffect(() => {
    let isMounted = true;

    async function generateUPIQR() {
      if (!upiVpa || amountToCollect <= 0) {
        setQrCodeDataUrl('');
        return;
      }

      try {
        const upiUri = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(businessName)}&am=${amountToCollect.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Invoice ${invoiceNumber}`)}`;
        const url = await QRCode.toDataURL(upiUri, {
          margin: 1,
          width: 140,
          color: {
            dark: '#0f172a',
            light: '#ffffff'
          }
        });
        if (isMounted) setQrCodeDataUrl(url);
      } catch (err) {
        console.warn('QR Code generation failed:', err);
        if (isMounted) setQrCodeDataUrl('');
      }
    }

    generateUPIQR();

    return () => {
      isMounted = false;
    };
  }, [upiVpa, amountToCollect, businessName, invoiceNumber]);

  const currencySymbol = currency === 'INR' ? '₹' : (currency || '₹');
  const formatAmount = (val) => {
    const num = Number(val) || 0;
    return num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  };
  const typeTitles = {
    TAX_INVOICE: 'TAX INVOICE',
    BILL_OF_SUPPLY: 'BILL OF SUPPLY',
    EXPORT_INVOICE: 'EXPORT INVOICE',
    PROFORMA_INVOICE: 'PROFORMA INVOICE',
    CREDIT_NOTE: 'CREDIT NOTE',
    DEBIT_NOTE: 'DEBIT NOTE'
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xl overflow-hidden text-slate-800 text-[11px] leading-relaxed select-none">
      {/* Visual Top Status Strip */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-slate-900 text-white px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-indigo-200" />
          <span className="font-extrabold uppercase tracking-wider text-xs">
            {typeTitles[invoiceType] || 'TAX INVOICE'}
          </span>
          <span className="bg-white/20 text-white text-[10px] font-mono px-2 py-0.5 rounded-full">
            #{invoiceNumber || 'NEW'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {invoiceType === 'TAX_INVOICE' && billCopyLabel && (
            <span className="hidden sm:inline-block text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-white/15 text-indigo-100 border border-white/20">
              {billCopyLabel}
            </span>
          )}
          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider ${
            paymentStatus === 'PAID'
              ? 'bg-emerald-500 text-white'
              : paymentStatus === 'PARTIALLY PAID'
              ? 'bg-blue-500 text-white'
              : 'bg-amber-400 text-slate-950 font-black'
          }`}>
            {paymentStatus}
          </span>
        </div>
      </div>

      {/* Invoice Body Content */}
      <div className="p-5 sm:p-6 space-y-5">
        {/* Header: Business & Invoice Meta */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-4 border-b border-slate-200">
          <div className="space-y-1 max-w-[65%]">
            <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight leading-tight">
              {businessName}
            </h2>
            {(business?.addressLine1 || business?.city) && (
              <p className="text-slate-500 text-[10px] leading-tight">
                {[business.addressLine1, business.city, business.stateName, business.pincode].filter(Boolean).join(', ')}
              </p>
            )}
            {business?.gstin && (
              <div className="font-mono text-slate-600 font-bold text-[10px]">
                GSTIN: <span className="text-slate-900">{business.gstin}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-x-3 text-[10px] text-slate-500 pt-0.5">
              {business?.phone && <span>Ph: {business.phone}</span>}
              {business?.email && <span>Email: {business.email}</span>}
            </div>
          </div>

          <div className="sm:text-right space-y-1 shrink-0 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Invoice Details</div>
            <div className="text-xs font-mono font-bold text-slate-900">
              No: <span className="text-indigo-600">{invoiceNumber}</span>
            </div>
            <div className="text-[10px] text-slate-600">
              Date: <span className="font-medium text-slate-900">{invoiceDate ? formatDateDDMMYYYY(invoiceDate) : 'Today'}</span>
            </div>
            {paymentStatus !== 'PAID' && dueDate && dueDate !== invoiceDate && (
              <div className="text-[10px] text-slate-500">
                Due: <span className="font-medium">{formatDateDDMMYYYY(dueDate)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Bill To & Ship To */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100">
          <div>
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1 mb-1">
              <User className="w-3 h-3 text-indigo-500" /> Bill To (Grahak):
            </div>
            <div className="font-bold text-slate-900 text-xs">
              {customer?.name?.trim() || <span className="text-slate-400 italic font-normal">Cash / Walk-in Customer</span>}
            </div>
            {customer?.phone && (
              <div className="text-slate-600 text-[10px] font-mono">Ph: {customer.phone}</div>
            )}
            {customer?.gstin && (
              <div className="text-indigo-700 font-mono font-bold text-[10px]">
                GSTIN: {customer.gstin}
              </div>
            )}
            {customer?.addressLine1 && (
              <div className="text-slate-500 text-[10px] line-clamp-2">
                {[customer.addressLine1, customer.city, customer.stateName].filter(Boolean).join(', ')}
              </div>
            )}
          </div>

          <div className="sm:text-right">
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">
              Place of Supply:
            </div>
            {customer?.stateCode ? (
              <div className="text-[11px] font-bold text-slate-800">
                {customer.stateName || 'Selected State'} ({customer.stateCode})
              </div>
            ) : (
              <div className="text-[11px] font-bold text-amber-700">
                Customer ka state chunein
              </div>
            )}
            <div className="text-[10px] text-slate-500 mt-1">
              {taxPendingState || !customer?.stateCode ? (
                <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                  {supplyIntent === 'inter' ? 'IGST Intent — State Pending' : 'State Pending (No GST yet)'}
                </span>
              ) : totalIgst > 0 ? (
                <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">Inter-State (IGST)</span>
              ) : (
                <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">Intra-State (CGST + SGST)</span>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-[10px] sm:text-[11px] text-left">
            <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-bold text-[9px] sm:text-[10px] uppercase tracking-wider">
              <tr>
                <th className="py-2 px-1.5 w-5 text-center">#</th>
                <th className="py-2 px-1.5 min-w-[72px]">Item</th>
                <th className="py-2 px-1.5 text-center whitespace-nowrap">Qty</th>
                <th className="py-2 px-1.5 text-right whitespace-nowrap">Rate</th>
                <th className="py-2 px-1 text-center whitespace-nowrap">GST</th>
                <th className="py-2 px-2 text-right whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items && items.length > 0 && items.some(i => i.name) ? (
                items.map((item, index) => {
                  if (!item.name && items.length > 1) return null;
                  const qty = parseFloat(item.quantity) || 0;
                  const rate = parseFloat(item.rate) || 0;
                  const gst = item.gstRate !== undefined ? item.gstRate : 18;
                  const lineTotal = item.itemTotal !== undefined && item.itemTotal !== null
                    ? item.itemTotal
                    : (qty * rate * (1 + gst / 100));

                  return (
                    <tr key={index} className="hover:bg-slate-50/50">
                      <td className="py-2 px-1.5 text-center text-slate-400 font-mono text-[10px]">
                        {index + 1}
                      </td>
                      <td className="py-2 px-1.5">
                        <div className="font-bold text-slate-900 leading-tight">
                          {item.name || 'Sample Item'}
                        </div>
                        {item.hsnCode && (
                          <div className="text-[9px] text-slate-400 font-mono">
                            HSN: {item.hsnCode}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-1.5 text-center font-medium text-slate-700 whitespace-nowrap tabular-nums">
                        {qty} <span className="text-[9px] text-slate-500">{item.uom || 'Pcs'}</span>
                      </td>
                      <td className="py-2 px-1.5 text-right font-medium text-slate-700 whitespace-nowrap tabular-nums">
                        {currencySymbol}{formatAmount(rate)}
                      </td>
                      <td className="py-2 px-1 text-center text-slate-600 text-[10px] whitespace-nowrap tabular-nums">
                        {formatGstRatePercent(gst)}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-slate-900 whitespace-nowrap tabular-nums">
                        {currencySymbol}{formatAmount(lineTotal)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-slate-400 italic">
                    Add an item in Bill Entry to see the live preview
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Summary Section: Left Column (Grand Total + Words) & Right Column (Tax Breakdown) */}
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
            {/* Left Column: Grand Total Hero + Amount in Words */}
            <div className="sm:col-span-6 min-w-0 flex flex-col justify-between rounded-xl bg-gradient-to-br from-indigo-50/90 via-blue-50/50 to-white border border-indigo-200/80 p-3.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                    Grand Total
                  </span>
                  {paymentStatus === 'PAID' ? (
                    <span className="text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      Paid
                    </span>
                  ) : null}
                </div>
                <div className="text-xl sm:text-[22px] font-extrabold text-slate-950 tracking-tight tabular-nums leading-tight break-all">
                  {currencySymbol}{formatAmount(grandTotal)}
                </div>
              </div>

              {grandTotal > 0 ? (
                <div className="mt-2.5 pt-2 border-t border-indigo-100/90 text-[10px] text-slate-600 leading-snug break-words">
                  <span className="font-semibold text-slate-700">In Words: </span>
                  <span className="italic">{numberToWordsINR(grandTotal)}</span>
                </div>
              ) : (
                <div className="mt-2.5 pt-2 border-t border-indigo-100/90 text-[10px] text-slate-400 italic">
                  Add items to compute invoice total
                </div>
              )}
            </div>

            {/* Right Column: Subtotal & Tax Breakdown */}
            <div className="sm:col-span-6 min-w-0 bg-slate-50/90 p-3.5 rounded-xl border border-slate-200/90 flex flex-col justify-between space-y-2">
              <div className="space-y-1.5">
                <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-slate-700 text-[11px]">
                  <span className="font-medium text-slate-600 whitespace-nowrap shrink-0">Taxable Subtotal</span>
                  <span className="font-semibold text-slate-900 text-right ml-auto tabular-nums">{currencySymbol}{formatAmount(subtotal)}</span>
                </div>

                {taxPendingState ? (
                  <div className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1">
                    GST bill tax tabhi calculate hoga jab customer ka state select hoga.
                  </div>
                ) : totalCgst > 0 && (
                  <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-[10.5px]">
                    <span className="text-slate-500 whitespace-nowrap shrink-0">CGST</span>
                    <span className="font-medium text-slate-700 text-right ml-auto tabular-nums">+{currencySymbol}{formatAmount(totalCgst)}</span>
                  </div>
                )}

                {totalSgst > 0 && (
                  <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-[10.5px]">
                    <span className="text-slate-500 whitespace-nowrap shrink-0">SGST</span>
                    <span className="font-medium text-slate-700 text-right ml-auto tabular-nums">+{currencySymbol}{formatAmount(totalSgst)}</span>
                  </div>
                )}

                {totalIgst > 0 && (
                  <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-[10.5px]">
                    <span className="text-slate-500 whitespace-nowrap shrink-0">IGST</span>
                    <span className="font-medium text-slate-700 text-right ml-auto tabular-nums">+{currencySymbol}{formatAmount(totalIgst)}</span>
                  </div>
                )}

                {roundOff !== 0 && (
                  <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-[10px]">
                    <span className="text-slate-400 whitespace-nowrap shrink-0">Round Off</span>
                    <span className="text-slate-500 text-right ml-auto tabular-nums">{roundOff > 0 ? `+${roundOff.toFixed(2)}` : roundOff.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 pt-2">
                {paymentStatus !== 'PAID' ? (
                  <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-amber-700 font-bold text-[11.5px]">
                    <span className="whitespace-nowrap shrink-0">Balance Due</span>
                    <span className="text-right ml-auto tabular-nums">{currencySymbol}{formatAmount(balanceDue)}</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 text-[10.5px]">
                    <span className="text-slate-500 whitespace-nowrap shrink-0">Total Tax (GST)</span>
                    <span className="font-semibold text-slate-800 text-right ml-auto tabular-nums">{currencySymbol}{formatAmount(totalTax)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full-width Payment / UPI QR Bar */}
          {qrCodeDataUrl ? (
            <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 flex items-center gap-3 min-w-0">
              <div className="bg-white p-1 rounded-lg border border-indigo-200/80 shadow-xs shrink-0">
                <img src={qrCodeDataUrl} alt="UPI QR Code" className="w-16 h-16" />
              </div>
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="text-[11px] font-bold text-indigo-950 flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Scan &amp; Pay via UPI</span>
                </div>
                <div className="text-[10.5px] text-slate-700 break-words">
                  Pay to: <span className="font-mono font-bold text-slate-900 break-all">{upiVpa}</span>
                </div>
                <div className="text-[9.5px] text-slate-500 leading-snug">
                  Supports Google Pay, PhonePe, Paytm, BHIM &amp; Banking apps.
                </div>
              </div>
            </div>
          ) : business?.bankAccountNumber ? (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[10px] flex flex-wrap gap-x-5 gap-y-1 items-center min-w-0">
              <span className="font-bold text-slate-700 uppercase tracking-wider text-[9px]">Bank Details:</span>
              <span>Bank: <span className="font-semibold text-slate-900">{business.bankName || 'Bank'}</span></span>
              <span>A/C: <span className="font-mono font-semibold text-slate-900 break-all">{business.bankAccountNumber}</span></span>
              <span>IFSC: <span className="font-mono font-semibold text-slate-900">{business.bankIfsc}</span></span>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-[10px] text-center">
              Tip: Add your UPI ID in Shop Details / Profile to display instant Scan &amp; Pay QR on bills.
            </div>
          )}
        </div>

        {/* Footer Notes & Signature */}
        <div className="pt-3 border-t border-slate-200 flex justify-between items-end text-[10px] text-slate-500">
          <div className="max-w-[65%] space-y-0.5">
            <div className="font-bold text-slate-700">Terms &amp; Conditions:</div>
            <div className="text-slate-500 text-[9px] line-clamp-2">
              {terms || 'Goods once sold will not be taken back or exchanged.'}
            </div>
          </div>
          <div className="text-right space-y-4">
            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
              For {businessName}
            </div>
            <div className="text-[9px] text-slate-400 border-t border-slate-300 pt-1">
              Authorized Signatory
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

