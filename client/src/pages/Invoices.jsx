import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import api from '../services/api';
import SEO from '../components/SEO';
import { generateInvoicePDF } from '../utils/pdfGenerator';
import { getTenantId } from '../utils/tenant';
import { 
  FileText, 
  Plus, 
  Search, 
  Trash2, 
  Eye, 
  Download, 
  Share2, 
  X, 
  Filter,
  CheckCircle2,
  Building2,
  User,
  Calendar,
  Layers,
  Copy,
  Bell,
  Printer,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

function getInvoiceGrandTotal(inv) {
  if (!inv) return 0;
  if (inv.grandTotal !== undefined && inv.grandTotal !== null && !isNaN(inv.grandTotal) && Number(inv.grandTotal) > 0) {
    return Number(inv.grandTotal);
  }
  let sum = 0;
  if (inv.items && Array.isArray(inv.items)) {
    inv.items.forEach(item => {
      const qty = parseFloat(item.quantity) || 0;
      const rate = parseFloat(item.rate) || 0;
      const gstRate = parseFloat(item.gstRate) || 0;
      const taxable = item.taxableValue !== undefined ? parseFloat(item.taxableValue) : (qty * rate);
      const tax = item.itemTotal !== undefined ? (parseFloat(item.itemTotal) - taxable) : (taxable * (gstRate / 100));
      const total = item.itemTotal !== undefined ? parseFloat(item.itemTotal) : (taxable + tax);
      sum += total;
    });
  }
  return Math.round(sum);
}

function getCachedInvoices() {
  try {
    const tenantId = getTenantId();
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      const doublePrefixed = 'user_' + tenantId;
      if (parsed.invoices) {
        if (parsed.invoices[tenantId] && parsed.invoices[tenantId].length > 0) {
          return parsed.invoices[tenantId];
        }
        if (parsed.invoices[doublePrefixed] && parsed.invoices[doublePrefixed].length > 0) {
          return parsed.invoices[doublePrefixed];
        }
        if (parsed.invoices['default_tenant'] && parsed.invoices['default_tenant'].length > 0) {
          return parsed.invoices['default_tenant'];
        }
      }
    }
  } catch (e) {}
  return [];
}

export default function Invoices() {
  const navigate = useNavigate();
  const initialCache = getCachedInvoices();
  const [invoices, setInvoices] = useState(initialCache);
  const [loading, setLoading] = useState(initialCache.length === 0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [modalQrCodeUrl, setModalQrCodeUrl] = useState('');
  const [posReceiptInvoice, setPosReceiptInvoice] = useState(null);

  const fetchInvoices = async () => {
    try {
      const res = await api.get('/invoices');
      if (res.data?.success && res.data?.data) {
        setInvoices(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    if (selectedInvoice) {
      const upiVpa = selectedInvoice.business?.upiId || 'shop@okicici';
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(selectedInvoice.business?.businessName || 'Merchant')}&am=${getInvoiceGrandTotal(selectedInvoice)}&tn=${encodeURIComponent(selectedInvoice.invoiceNumber || 'Invoice')}`;
      QRCode.toDataURL(upiUrl, { margin: 1, width: 140 })
        .then(url => setModalQrCodeUrl(url))
        .catch(err => console.warn('Modal QR Code error:', err));
    } else {
      setModalQrCodeUrl('');
    }
  }, [selectedInvoice]);

  const handleStatusChange = async (invoiceId, newStatus) => {
    try {
      const res = await api.put(`/invoices/${invoiceId}`, { status: newStatus });
      if (res.data.success) {
        setInvoices(prev => prev.map(inv => (inv.id === invoiceId || inv.invoiceNumber === invoiceId) ? { ...inv, status: newStatus } : inv));
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const handleDelete = async (invoiceId, invoiceNumber) => {
    if (window.confirm(`Are you sure you want to delete Invoice #${invoiceNumber}?`)) {
      try {
        const res = await api.delete(`/invoices/${invoiceId}`);
        if (res.data.success) {
          setInvoices(prev => prev.filter(inv => inv.id !== invoiceId && inv.invoiceNumber !== invoiceId));
        }
      } catch (err) {
        console.error('Error deleting invoice:', err);
      }
    }
  };

  const handleDownloadPDF = async (invoice) => {
    try {
      const doc = await generateInvoicePDF(invoice);
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `Invoice_${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error('PDF Download Error:', err);
      alert('Failed to generate PDF: ' + (err?.message || 'Unknown error'));
    }
  };

  const handleWhatsAppShare = async (invoice) => {
    try {
      const doc = await generateInvoicePDF(invoice);
      const pdfBlob = doc.output('blob');
      const fileName = `Invoice_${invoice.invoiceNumber}.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      // If Mobile browser supports file sharing via Web Share API
      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Invoice #${invoice.invoiceNumber}`,
          text: `Tax Invoice #${invoice.invoiceNumber} from ${invoice.business?.businessName || 'our business'}`,
          files: [pdfFile]
        });
        return;
      }
    } catch (err) {
      console.warn('Web share file failed or cancelled by user:', err);
    }

    // Fallback for desktop browsers: Download PDF and open WhatsApp Web with text
    try {
      const doc = await generateInvoicePDF(invoice);
      doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
    } catch (e) {}

    const totalVal = getInvoiceGrandTotal(invoice).toLocaleString('en-IN');
    const message = `Hello ${invoice.customer?.name || 'Customer'},\n\nHere is your Tax Invoice *#${invoice.invoiceNumber}* from *${invoice.business?.businessName || 'our business'}*.\n\n*Total Amount:* ₹${totalVal}.00\n*Date:* ${invoice.invoiceDate || ''}\n\n(PDF file downloaded to your device)\n\nThank you for doing business with us!`;
    const encoded = encodeURIComponent(message);
    const phone = invoice.customer?.phone ? invoice.customer.phone.replace(/\D/g, '') : '';
    const url = phone ? `https://wa.me/91${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const handleWhatsAppReminder = (invoice) => {
    const grandTotal = getInvoiceGrandTotal(invoice).toLocaleString('en-IN');
    const upiVpa = invoice.business?.upiId || 'shop@okicici';
    const message = `Dear *${invoice.customer?.name || 'Customer'}*,\n\nThis is a friendly payment reminder for Invoice *#${invoice.invoiceNumber}* from *${invoice.business?.businessName || 'our business'}*.\n\n*Amount Due:* ₹${grandTotal}.00\n*Due Date:* ${invoice.dueDate || invoice.invoiceDate || 'Immediate'}\n*Pay via UPI:* ${upiVpa}\n\nKindly complete the payment at your earliest convenience. Thank you!`;
    const encoded = encodeURIComponent(message);
    const phone = invoice.customer?.phone ? invoice.customer.phone.replace(/\D/g, '') : '';
    const url = phone ? `https://wa.me/91${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredInvoices = invoices.filter(inv => {
    const invNum = inv?.invoiceNumber || '';
    const matchesSearch = invNum.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (inv.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedInvoices = filteredInvoices.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Invoices Ledger - BillVyapar" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <FileText className="w-7 h-7 text-indigo-600" />
            Invoices Management
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            View, search, print PDF invoices, and send WhatsApp summaries to clients
          </p>
        </div>

        <button
          onClick={() => navigate('/invoices/new')}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Invoice</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-2 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="UNPAID">UNPAID</option>
            <option value="PAID">PAID</option>
            <option value="PARTIALLY PAID">PARTIALLY PAID</option>
          </select>
        </div>
      </div>

      {/* Invoices List Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-slate-600 font-semibold text-sm">No invoices found</p>
            <button
              onClick={() => navigate('/invoices/new')}
              className="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-600 text-xs font-bold hover:bg-indigo-100 transition-colors"
            >
              + Create First GST Invoice
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4">Invoice #</th>
                    <th className="py-3.5 px-4">Customer Name</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4 text-right">Grand Total (₹)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedInvoices.map((inv, index) => {
                    const serialNo = startIndex + index + 1;
                    return (
                      <tr key={inv.id || inv.invoiceNumber} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-center font-bold text-slate-400 text-xs">
                          {serialNo}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-indigo-600">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-800">
                          {inv.customer?.name || 'Unknown'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-500">
                          {inv.invoiceDate || ''}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                          ₹{getInvoiceGrandTotal(inv).toLocaleString('en-IN')}.00
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            value={inv.status || 'UNPAID'}
                            onChange={(e) => handleStatusChange(inv.id, e.target.value)}
                            className={`text-xs font-bold px-2.5 py-1 rounded-lg border focus:outline-none ${
                              inv.status === 'PAID'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : inv.status === 'UNPAID'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            <option value="UNPAID">UNPAID</option>
                            <option value="PAID">PAID</option>
                            <option value="PARTIALLY PAID">PARTIALLY PAID</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedInvoice(inv)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setPosReceiptInvoice(inv)}
                              className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1"
                              title="Print 80mm POS Receipt"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>POS</span>
                            </button>
                            <button
                              onClick={() => navigate('/invoices/new', { state: { duplicateFrom: inv } })}
                              className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                              title="Duplicate Invoice"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDownloadPDF(inv)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 flex items-center gap-1"
                              title="Download PDF Invoice"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                            {inv.status !== 'PAID' && (
                              <button
                                onClick={() => handleWhatsAppReminder(inv)}
                                className="px-2 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 flex items-center gap-1"
                                title="Send Payment Reminder on WhatsApp"
                              >
                                <Bell className="w-3.5 h-3.5 text-amber-600" />
                                <span>Remind</span>
                              </button>
                            )}
                            <button
                              onClick={() => handleWhatsAppShare(inv)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1"
                              title="Share Invoice on WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </button>
                            <button
                              onClick={() => handleDelete(inv.id, inv.invoiceNumber)}
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600"
                              title="Delete Invoice"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Bottom Bar */}
            {filteredInvoices.length > 0 && (
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
                <div className="font-medium">
                  Showing <span className="font-bold text-slate-900">{startIndex + 1}</span> to <span className="font-bold text-slate-900">{Math.min(startIndex + itemsPerPage, filteredInvoices.length)}</span> of <span className="font-bold text-slate-900">{filteredInvoices.length}</span> invoices
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-auto">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold transition-colors shadow-xs flex items-center gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(page => page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1)
                      .map((page, idx, arr) => {
                        const showEllipsis = idx > 0 && page - arr[idx - 1] > 1;
                        return (
                          <React.Fragment key={page}>
                            {showEllipsis && <span className="px-1 text-slate-400 font-bold">...</span>}
                            <button
                              onClick={() => setCurrentPage(page)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                                currentPage === page
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 font-semibold transition-colors shadow-xs flex items-center gap-1"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Invoice Details Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-slate-200 shadow-xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Invoice #{selectedInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500">{selectedInvoice.invoiceDate}</p>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-medium block">Billed To:</span>
                <span className="font-bold text-slate-900 text-sm block mt-0.5">{selectedInvoice.customer?.name || 'N/A'}</span>
                <span className="text-slate-600 block">{selectedInvoice.customer?.addressLine1 || ''}</span>
                <span className="text-slate-600 block">GSTIN: {selectedInvoice.customer?.gstin || 'N/A'}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 font-medium block">Grand Total:</span>
                <span className="font-extrabold text-slate-900 text-lg block mt-0.5">₹{(getInvoiceGrandTotal(selectedInvoice)).toLocaleString('en-IN')}.00</span>
                <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold mt-1 ${
                  selectedInvoice.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}>{selectedInvoice.status || 'UNPAID'}</span>
              </div>
            </div>

            {/* UPI QR Code Section */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-900 block">UPI Scan & Pay</span>
                <span className="text-[11px] text-slate-500 block">VPA: {selectedInvoice.business?.upiId || 'shop@okicici'}</span>
                <span className="text-[10px] text-indigo-600 font-bold block mt-1">Accept PhonePe, GPay, Paytm</span>
              </div>
              {modalQrCodeUrl && (
                <img src={modalQrCodeUrl} alt="UPI QR Code" className="w-24 h-24 rounded-xl border border-slate-300 shadow-xs" />
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-4 border-t border-slate-100">
              <button
                onClick={() => { setPosReceiptInvoice(selectedInvoice); setSelectedInvoice(null); }}
                className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 border border-slate-200"
              >
                <Printer className="w-4 h-4" /> POS Receipt
              </button>
              {selectedInvoice.status !== 'PAID' && (
                <button
                  onClick={() => handleWhatsAppReminder(selectedInvoice)}
                  className="px-3 py-2 rounded-xl bg-amber-50 text-amber-800 font-bold text-xs flex items-center gap-1.5 border border-amber-200"
                >
                  <Bell className="w-4 h-4 text-amber-600" /> Remind Payment
                </button>
              )}
              <button
                onClick={() => handleDownloadPDF(selectedInvoice)}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Download PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 80mm Thermal POS Receipt Modal */}
      {posReceiptInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Printer className="w-4 h-4 text-indigo-600" />
                Thermal POS Receipt (80mm)
              </h3>
              <button onClick={() => setPosReceiptInvoice(null)} className="p-1 rounded-lg bg-slate-100 text-slate-500">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Printable 80mm Receipt layout */}
            <div id="pos-receipt-print" className="p-4 bg-slate-50 rounded-xl border border-slate-200 font-mono text-[11px] text-slate-900 space-y-3">
              <div className="text-center space-y-0.5">
                <p className="font-bold text-xs uppercase">{posReceiptInvoice.business?.businessName || 'MY SHOP'}</p>
                {posReceiptInvoice.business?.gstin && <p className="text-[10px]">GSTIN: {posReceiptInvoice.business.gstin}</p>}
                <p className="text-[10px]">{posReceiptInvoice.business?.phone || ''}</p>
                <div className="border-b border-dashed border-slate-400 my-1"></div>
                <p className="font-bold">TAX INVOICE #{posReceiptInvoice.invoiceNumber}</p>
                <p className="text-[10px]">Date: {posReceiptInvoice.invoiceDate}</p>
              </div>

              <div className="space-y-1">
                <p><span className="font-bold">Customer:</span> {posReceiptInvoice.customer?.name || 'Cash Customer'}</p>
                <div className="border-b border-dashed border-slate-400 my-1"></div>
              </div>

              <table className="w-full text-left text-[10px]">
                <thead>
                  <tr className="border-b border-slate-300">
                    <th className="py-1">Item</th>
                    <th className="py-1 text-center">Qty</th>
                    <th className="py-1 text-right">Amt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(posReceiptInvoice.items || []).map((item, i) => (
                    <tr key={i}>
                      <td className="py-1">{item.name}</td>
                      <td className="py-1 text-center">{item.quantity}</td>
                      <td className="py-1 text-right">₹{((item.taxableValue || (item.quantity * item.rate)) + (item.cgst || 0) + (item.sgst || 0) + (item.igst || 0)).toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-dashed border-slate-400 pt-2 space-y-1 text-right font-bold text-xs">
                <div className="flex justify-between">
                  <span>Grand Total:</span>
                  <span>₹{getInvoiceGrandTotal(posReceiptInvoice)}.00</span>
                </div>
                <p className="text-[9px] text-center text-slate-500 font-normal pt-2">Thank you! Visit Again 🙏</p>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2"
              >
                <Printer className="w-4 h-4" /> Print POS Receipt
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
