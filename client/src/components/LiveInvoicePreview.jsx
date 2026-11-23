import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { QrCode, Building2, User, Phone, Mail, MapPin, Receipt, ShieldCheck } from 'lucide-react';
import { numberToWordsINR } from '../utils/numberToWordsINR';

export default function LiveInvoicePreview({
  business = {},
  customer = {},
  invoiceNumber = 'INV-001',
  invoiceDate = '',
  dueDate = '',
  invoiceType = 'TAX_INVOICE',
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
            {business?.gstin && (
              <div className="font-mono text-slate-600 font-bold text-[10px]">
                GSTIN: <span className="text-slate-900">{business.gstin}</span>
              </div>
            )}
            {(business?.addressLine1 || business?.city) && (
              <p className="text-slate-500 text-[10px] leading-tight">
                {[business.addressLine1, business.city, business.stateName, business.pincode].filter(Boolean).join(', ')}
              </p>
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
              Date: <span className="font-medium text-slate-900">{invoiceDate || 'Today'}</span>
            </div>
            {dueDate && dueDate !== invoiceDate && (
              <div className="text-[10px] text-slate-500">
                Due: <span className="font-medium">{dueDate}</span>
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
            <div className="text-[11px] font-bold text-slate-800">
              {customer?.stateName || business?.stateName || 'Within State'} ({customer?.stateCode || business?.stateCode || '27'})
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {totalIgst > 0 ? (
                <span className="inline-block px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-bold">Inter-State (IGST)</span>
              ) : (
                <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">Intra-State (CGST + SGST)</span>
              )}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <table className="w-full text-[11px] text-left">
            <thead className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-bold text-[10px] uppercase tracking-wider">
              <tr>
                <th className="py-2 px-2.5 w-7 text-center">#</th>
                <th className="py-2 px-2.5">Item Description</th>
                <th className="py-2 px-2 text-center w-14">Qty</th>
                <th className="py-2 px-2 text-right w-16">Rate</th>
                <th className="py-2 px-2 text-center w-12">GST</th>
                <th className="py-2 px-2.5 text-right w-20">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items && items.length > 0 && items.some(i => i.name) ? (
                items.map((item, index) => {
                  if (!item.name && items.length > 1) return null;
                  const qty = parseFloat(item.quantity) || 0;
                  const rate = parseFloat(item.rate) || 0;
                  const gst = item.gstRate !== undefined ? item.gstRate : 18;
                  const lineTotal = item.itemTotal || (qty * rate * (1 + gst / 100));

                  return (
                    <tr key={index} className="hover:bg-slate-50/50">
                      <td className="py-2 px-2.5 text-center text-slate-400 font-mono text-[10px]">
                        {index + 1}
                      </td>
                      <td className="py-2 px-2.5">
                        <div className="font-bold text-slate-900 leading-tight">
                          {item.name || 'Sample Item'}
                        </div>
                        {item.hsnCode && (
                          <div className="text-[9px] text-slate-400 font-mono">
                            HSN: {item.hsnCode}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center font-mono font-medium">
                        {qty} <span className="text-[9px] text-slate-500">{item.uom || 'Pcs'}</span>
                      </td>
                      <td className="py-2 px-2 text-right font-mono text-slate-700">
                        {currencySymbol}{rate.toFixed(2)}
                      </td>
                      <td className="py-2 px-2 text-center text-slate-600 font-mono text-[10px]">
                        {gst}%
                      </td>
                      <td className="py-2 px-2.5 text-right font-bold font-mono text-slate-900">
                        {currencySymbol}{lineTotal.toFixed(2)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="py-6 text-center text-slate-400 italic">
                    Type item name on the left to see live preview
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Calculation Summary & Tax Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start pt-1">
          {/* Left: UPI QR Code & Bank Info */}
          <div className="space-y-3">
            {qrCodeDataUrl ? (
              <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center gap-3">
                <div className="bg-white p-1 rounded-lg border border-indigo-200/80 shadow-xs shrink-0">
                  <img src={qrCodeDataUrl} alt="UPI QR Code" className="w-20 h-20" />
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] font-extrabold text-indigo-900 flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Scan &amp; Pay via UPI</span>
                  </div>
                  <div className="text-[10px] text-slate-600">
                    Pay to: <span className="font-mono font-bold text-slate-800">{upiVpa}</span>
                  </div>
                  <div className="text-[9px] text-slate-500">
                    Supports Google Pay, PhonePe, Paytm, BHIM &amp; Banking apps.
                  </div>
                </div>
              </div>
            ) : business?.bankAccountNumber ? (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[10px] space-y-0.5">
                <div className="font-bold text-slate-700 uppercase tracking-wider text-[9px]">Bank Details</div>
                <div>Bank: <span className="font-semibold">{business.bankName || 'Bank'}</span></div>
                <div>A/C: <span className="font-mono font-semibold">{business.bankAccountNumber}</span></div>
                <div>IFSC: <span className="font-mono font-semibold">{business.bankIfsc}</span></div>
              </div>
            ) : (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-slate-400 text-[10px] text-center">
                Tip: Add your UPI ID in Profile to automatically show payment QR here!
              </div>
            )}

            {/* Amount In Words */}
            {grandTotal > 0 && (
              <div className="text-[10px] text-slate-600 italic bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-100">
                <span className="font-bold not-italic text-slate-700">In Words: </span>
                {numberToWordsINR(grandTotal)}
              </div>
            )}
          </div>

          {/* Right: Totals Breakdown */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-1.5 text-right font-mono">
            <div className="flex justify-between text-slate-600 text-[11px]">
              <span>Taxable Subtotal:</span>
              <span>{currencySymbol}{subtotal.toFixed(2)}</span>
            </div>

            {totalCgst > 0 && (
              <div className="flex justify-between text-slate-500 text-[10px]">
                <span>CGST:</span>
                <span>+{currencySymbol}{totalCgst.toFixed(2)}</span>
              </div>
            )}

            {totalSgst > 0 && (
              <div className="flex justify-between text-slate-500 text-[10px]">
                <span>SGST:</span>
                <span>+{currencySymbol}{totalSgst.toFixed(2)}</span>
              </div>
            )}

            {totalIgst > 0 && (
              <div className="flex justify-between text-slate-500 text-[10px]">
                <span>IGST:</span>
                <span>+{currencySymbol}{totalIgst.toFixed(2)}</span>
              </div>
            )}

            {roundOff !== 0 && (
              <div className="flex justify-between text-slate-400 text-[10px]">
                <span>Round Off:</span>
                <span>{roundOff > 0 ? `+${roundOff.toFixed(2)}` : roundOff.toFixed(2)}</span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-1.5 flex justify-between items-center text-sm font-black text-slate-900">
              <span className="font-sans font-extrabold text-xs">GRAND TOTAL:</span>
              <span className="text-indigo-600 text-base">{currencySymbol}{grandTotal.toFixed(2)}</span>
            </div>

            {paymentStatus !== 'PAID' && (
              <div className="border-t border-dashed border-slate-200 pt-1 flex justify-between text-amber-700 font-bold text-xs">
                <span>Balance Due:</span>
                <span>{currencySymbol}{balanceDue.toFixed(2)}</span>
              </div>
            )}
          </div>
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

