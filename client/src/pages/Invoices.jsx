import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { generateInvoicePDF } from '../utils/pdfGenerator';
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
  Copy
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

export default function Invoices() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await api.get('/invoices');
      if (res.data.success) {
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

  const handleStatusChange = async (invoiceId, newStatus) => {
    try {
      const res = await api.put(`/invoices/${invoiceId}`, { status: newStatus });
      if (res.data.success) {
        setInvoices(prev => prev.map(inv => inv.id === invoiceId ? { ...inv, status: newStatus } : inv));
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
          setInvoices(prev => prev.filter(inv => inv.id !== invoiceId));
        }
      } catch (err) {
        console.error('Error deleting invoice:', err);
      }
    }
  };

  const handleDownloadPDF = (invoice) => {
    const doc = generateInvoicePDF(invoice);
    doc.save(`Invoice_${invoice.invoiceNumber}.pdf`);
  };

  const handleWhatsAppShare = (invoice) => {
    const totalVal = getInvoiceGrandTotal(invoice).toLocaleString('en-IN');
    const message = `Hello ${invoice.customer?.name || 'Customer'},\n\nHere is your Tax Invoice *#${invoice.invoiceNumber}* from *${invoice.business?.businessName || 'our business'}*.\n\n*Total Amount:* ₹${totalVal}.00\n*Date:* ${invoice.invoiceDate || ''}\n\nThank you for doing business with us!`;
    const encoded = encodeURIComponent(message);
    const phone = invoice.customer?.phone ? invoice.customer.phone.replace(/\D/g, '') : '';
    const url = phone ? `https://wa.me/91${phone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const filteredInvoices = invoices.filter(inv => {
    const invNum = inv?.invoiceNumber || '';
    const matchesSearch = invNum.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (inv.customer?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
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
          <div className="p-12 text-center text-slate-500">Loading invoices...</div>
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
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4">Invoice #</th>
                  <th className="py-3.5 px-4">Customer Name</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Grand Total (₹)</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id || inv.invoiceNumber} className="hover:bg-slate-50/80 transition-colors">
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
                        <button
                          onClick={() => handleWhatsAppShare(inv)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1"
                          title="Share on WhatsApp"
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
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invoice Details Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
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

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-slate-400 font-medium block">Billed To:</span>
                <span className="font-bold text-slate-900 text-sm block mt-0.5">{selectedInvoice.customer?.name || 'N/A'}</span>
                <span className="text-slate-600 block">{selectedInvoice.customer?.addressLine1 || ''}</span>
                <span className="text-slate-600 block">GSTIN: {selectedInvoice.customer?.gstin || 'N/A'}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 font-medium block">Grand Total:</span>
                <span className="font-extrabold text-slate-900 text-lg block mt-0.5">₹{(selectedInvoice.grandTotal || 0).toLocaleString('en-IN')}.00</span>
                <span className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-bold mt-1 ${
                  selectedInvoice.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }`}>{selectedInvoice.status || 'UNPAID'}</span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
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

    </div>
  );
}
