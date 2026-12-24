import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, Link } from 'react-router-dom';
import QRCode from 'qrcode';
import api, { getCachedWorkspaceData } from '../services/api';
import SEO from '../components/SEO';
import { generateInvoicePDFLazy } from '../utils/pdfLoader';
import { generateEwayBillJson } from '../utils/ewayBillGenerator';
import { downloadFile } from '../utils/gstr1Generator';
import { getTenantId } from '../utils/tenant';
import { computeFloatingMenuPosition } from '../utils/dropdownPosition';
import { toLocalISODate } from '../utils/localDate';
import {
  formatCurrencyIN,
  formatSupplierAddress,
  formatCustomerAddress,
  formatDateDDMMYYYY,
  formatGstRatePercent
} from '../utils/invoiceRule46';
import { THERMAL_WIDTHS, printThermalReceipt } from '../utils/thermalReceipt';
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
  ChevronRight, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  CreditCard, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ArrowUpDown, 
  RotateCcw, 
  IndianRupee,
  Mail,
  Check,
  QrCode,
  ExternalLink,
  Send,
  Tag,
  Globe,
  Truck,
  FileCode,
  Sparkles,
  ArrowRight,
  Receipt,
  FileSpreadsheet,
  MoreVertical,
  MoreHorizontal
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

function getInvoicePaidAmount(inv) {
  if (!inv) return 0;
  const total = getInvoiceGrandTotal(inv);
  if (inv.status === 'PAID') return total;
  if (inv.status === 'UNPAID') return 0;
  if (inv.paidAmount !== undefined && inv.paidAmount !== null && !isNaN(inv.paidAmount)) {
    return Math.min(total, parseFloat(inv.paidAmount));
  }
  return 0;
}

function getInvoiceBalanceDue(inv) {
  if (!inv) return 0;
  const total = getInvoiceGrandTotal(inv);
  if (inv.status === 'PAID') return 0;
  if (inv.status === 'UNPAID') return total;
  if (inv.balanceDue !== undefined && inv.balanceDue !== null && !isNaN(inv.balanceDue)) {
    return parseFloat(inv.balanceDue);
  }
  const paid = getInvoicePaidAmount(inv);
  return Math.max(0, total - paid);
}

function getCachedInvoices() {
  try {
    const cached = getCachedWorkspaceData();
    if (cached.invoices && cached.invoices.length > 0) {
      return cached.invoices;
    }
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

const TYPE_LABELS = {
  TAX_INVOICE: { label: 'Tax Invoice', color: 'bg-indigo-50 text-indigo-700 border-indigo-200/80', dot: 'bg-indigo-500' },
  BILL_OF_SUPPLY: { label: 'Bill of Supply', color: 'bg-emerald-50 text-emerald-700 border-emerald-200/80', dot: 'bg-emerald-500' },
  EXPORT_INVOICE: { label: 'Export', color: 'bg-cyan-50 text-cyan-700 border-cyan-200/80', dot: 'bg-cyan-500' },
  PROFORMA_INVOICE: { label: 'Proforma', color: 'bg-purple-50 text-purple-700 border-purple-200/80', dot: 'bg-purple-500' },
  CREDIT_NOTE: { label: 'Credit Note', color: 'bg-rose-50 text-rose-700 border-rose-200/80', dot: 'bg-rose-500' },
  DEBIT_NOTE: { label: 'Debit Note', color: 'bg-amber-50 text-amber-700 border-amber-200/80', dot: 'bg-amber-500' }
};

export default function Invoices() {
  const navigate = useNavigate();
  const initialCache = getCachedInvoices();
  const [invoices, setInvoices] = useState(initialCache);
  const [customersList, setCustomersList] = useState([]);
  const [businessProfile, setBusinessProfile] = useState(null);
  const [loading, setLoading] = useState(initialCache.length === 0);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'UNPAID' | 'PAID' | 'PARTIALLY PAID'
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'TAX_INVOICE' | 'BILL_OF_SUPPLY' | 'EXPORT_INVOICE' | 'PROFORMA_INVOICE' | 'CREDIT_NOTE' | 'DEBIT_NOTE'
  const [dateRangeFilter, setDateRangeFilter] = useState('ALL'); // 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'CUSTOM'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [clientFilter, setClientFilter] = useState('ALL');

  // Action Menu Dropdown State (Portal-positioned so table/card overflow never clips it)
  const [openActionMenu, setOpenActionMenu] = useState(null);

  // Modals State
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [modalQrCodeUrl, setModalQrCodeUrl] = useState('');
  const [posReceiptInvoice, setPosReceiptInvoice] = useState(null);

  // Payment Recording Modal State
  const [paymentModalInvoice, setPaymentModalInvoice] = useState(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isUpdatingPayment, setIsUpdatingPayment] = useState(false);

  // Email Sharing Modal State
  const [emailModalInvoice, setEmailModalInvoice] = useState(null);
  const [emailRecipient, setEmailRecipient] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailCopied, setEmailCopied] = useState(false);
  const [upiCopied, setUpiCopied] = useState(false);

  // E-Way Bill JSON Modal State
  const [ewbModalInvoice, setEwbModalInvoice] = useState(null);
  const [ewbVehicleNo, setEwbVehicleNo] = useState('');
  const [ewbDistance, setEwbDistance] = useState('100');
  const [ewbTransporterId, setEwbTransporterId] = useState('');
  const [ewbTransporterName, setEwbTransporterName] = useState('');
  const [ewbLrNo, setEwbLrNo] = useState('');
  const [ewbTransMode, setEwbTransMode] = useState('1');
  const [ewbVehicleType, setEwbVehicleType] = useState('R');
  const [ewbCopied, setEwbCopied] = useState(false);

  // Close floating action menu on click outside, Escape, scroll, or resize
  useEffect(() => {
    const closeMenu = () => setOpenActionMenu(null);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeMenu();
    };
    document.addEventListener('click', closeMenu);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);
    return () => {
      document.removeEventListener('click', closeMenu);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, []);

  const fetchInvoices = async () => {
    try {
      const [invRes, custRes, profRes] = await Promise.all([
        api.get('/invoices'),
        api.get('/customers'),
        api.get('/profile')
      ]);
      if (invRes.data?.success && invRes.data?.data) {
        setInvoices(invRes.data.data);
      }
      if (custRes.data?.success && custRes.data?.data) {
        setCustomersList(custRes.data.data);
      }
      if (profRes.data?.success && profRes.data?.data) {
        setBusinessProfile(profRes.data.data);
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
    if (selectedInvoice && selectedInvoice.business?.upiId && (selectedInvoice.currency === 'INR' || !selectedInvoice.currency)) {
      const balance = getInvoiceBalanceDue(selectedInvoice);
      const amountToPay = (balance > 0 ? balance : getInvoiceGrandTotal(selectedInvoice)).toFixed(2);
      const upiVpa = selectedInvoice.business.upiId.trim();
      const upiUrl = `upi://pay?pa=${encodeURIComponent(upiVpa)}&pn=${encodeURIComponent(selectedInvoice.business?.businessName || 'Merchant')}&am=${amountToPay}&tn=${encodeURIComponent(selectedInvoice.invoiceNumber || 'Invoice')}`;
      QRCode.toDataURL(upiUrl, { margin: 1, width: 140 })
        .then(url => setModalQrCodeUrl(url))
        .catch(err => console.warn('Modal QR Code error:', err));
    } else {
      setModalQrCodeUrl('');
    }
  }, [selectedInvoice]);

  const handleStatusChange = async (invoiceId, newStatus) => {
    const inv = invoices.find(i => i.id === invoiceId || i.invoiceNumber === invoiceId);
    if (!inv) return;

    if (newStatus === 'PARTIALLY PAID') {
      openPaymentModal(inv);
      return;
    }

    const total = getInvoiceGrandTotal(inv);
    const paidAmount = newStatus === 'PAID' ? total : 0;
    const balanceDue = newStatus === 'PAID' ? 0 : total;

    try {
      const res = await api.put(`/invoices/${invoiceId}`, { 
        status: newStatus,
        paidAmount,
        balanceDue
      });
      if (res.data.success) {
        setInvoices(prev => prev.map(item => 
          (item.id === invoiceId || item.invoiceNumber === invoiceId) 
            ? { ...item, status: newStatus, paidAmount, balanceDue } 
            : item
        ));
        if (selectedInvoice && (selectedInvoice.id === invoiceId || selectedInvoice.invoiceNumber === invoiceId)) {
          setSelectedInvoice(prev => ({ ...prev, status: newStatus, paidAmount, balanceDue }));
        }
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  const openPaymentModal = (inv) => {
    const balance = getInvoiceBalanceDue(inv);
    setPaymentModalInvoice(inv);
    setPaymentAmountInput(String(balance > 0 ? balance : getInvoiceGrandTotal(inv)));
    setPaymentMethod('UPI');
    setPaymentNotes('');
  };

  const closePaymentModal = () => {
    setPaymentModalInvoice(null);
  };

  const handleRecordPaymentSubmit = async (e) => {
    e.preventDefault();
    if (!paymentModalInvoice) return;

    const enteredAmount = parseFloat(paymentAmountInput);
    if (isNaN(enteredAmount) || enteredAmount <= 0) {
      alert('Please enter a valid payment amount greater than zero.');
      return;
    }

    const invoiceId = paymentModalInvoice.id || paymentModalInvoice.invoiceNumber;
    const grandTotal = getInvoiceGrandTotal(paymentModalInvoice);
    const previousPaid = getInvoicePaidAmount(paymentModalInvoice);
    const totalPaidNow = Math.min(grandTotal, previousPaid + enteredAmount);
    const remainingBalance = Math.max(0, grandTotal - totalPaidNow);
    const nextStatus = remainingBalance === 0 ? 'PAID' : 'PARTIALLY PAID';

    try {
      setIsUpdatingPayment(true);
      const res = await api.put(`/invoices/${invoiceId}`, {
        status: nextStatus,
        paidAmount: totalPaidNow,
        balanceDue: remainingBalance,
        paymentNotes: paymentNotes || `${paymentMethod} payment on ${new Date().toLocaleDateString()}`,
        paymentDate: toLocalISODate()
      });

      if (res.data.success) {
        setInvoices(prev => prev.map(inv => 
          (inv.id === invoiceId || inv.invoiceNumber === invoiceId)
            ? { ...inv, status: nextStatus, paidAmount: totalPaidNow, balanceDue: remainingBalance }
            : inv
        ));

        if (selectedInvoice && (selectedInvoice.id === invoiceId || selectedInvoice.invoiceNumber === invoiceId)) {
          setSelectedInvoice(prev => ({ ...prev, status: nextStatus, paidAmount: totalPaidNow, balanceDue: remainingBalance }));
        }

        closePaymentModal();
      }
    } catch (err) {
      console.error('Error recording payment:', err);
      alert('Failed to record payment');
    } finally {
      setIsUpdatingPayment(false);
    }
  };

  // E-Way Bill Handlers
  const openEwbModal = (inv) => {
    const t = inv.transport || {};
    setEwbModalInvoice(inv);
    setEwbVehicleNo(t.vehicleNumber || '');
    setEwbDistance(t.transDistance || t.distance || '100');
    setEwbTransporterId(t.transporterId || '');
    setEwbTransporterName(t.transporterName || '');
    setEwbLrNo(t.lrNumber || '');
    setEwbTransMode(t.transMode || '1');
    setEwbVehicleType(t.vehicleType || 'R');
    setEwbCopied(false);
  };

  const closeEwbModal = () => {
    setEwbModalInvoice(null);
  };

  const handleDownloadEwbJson = () => {
    if (!ewbModalInvoice) return;
    const jsonPayload = generateEwayBillJson([ewbModalInvoice], ewbModalInvoice.business || businessProfile || {}, {
      vehicleNumber: ewbVehicleNo,
      transDistance: ewbDistance,
      transporterId: ewbTransporterId,
      transporterName: ewbTransporterName,
      lrNumber: ewbLrNo,
      transMode: ewbTransMode,
      vehicleType: ewbVehicleType
    });
    const jsonStr = JSON.stringify(jsonPayload, null, 2);
    downloadFile(jsonStr, `EWB_${ewbModalInvoice.invoiceNumber || 'INV'}.json`, 'application/json');
  };

  const handleCopyEwbJson = () => {
    if (!ewbModalInvoice) return;
    const jsonPayload = generateEwayBillJson([ewbModalInvoice], ewbModalInvoice.business || businessProfile || {}, {
      vehicleNumber: ewbVehicleNo,
      transDistance: ewbDistance,
      transporterId: ewbTransporterId,
      transporterName: ewbTransporterName,
      lrNumber: ewbLrNo,
      transMode: ewbTransMode,
      vehicleType: ewbVehicleType
    });
    navigator.clipboard.writeText(JSON.stringify(jsonPayload, null, 2));
    setEwbCopied(true);
    setTimeout(() => setEwbCopied(false), 2000);
  };

  const handleDelete = async (invoiceId, invoiceNumber) => {
    if (window.confirm(`Are you sure you want to delete Invoice #${invoiceNumber}?`)) {
      try {
        const res = await api.delete(`/invoices/${invoiceId}`);
        if (res.data.success) {
          setInvoices(prev => prev.filter(i => (i.id !== invoiceId && i.invoiceNumber !== invoiceId)));
          if (selectedInvoice && (selectedInvoice.id === invoiceId || selectedInvoice.invoiceNumber === invoiceId)) {
            setSelectedInvoice(null);
          }
        }
      } catch (err) {
        console.error('Error deleting invoice:', err);
      }
    }
  };

  const handleDownloadPDF = async (invoice) => {
    try {
      const doc = await generateInvoicePDFLazy(invoice);
      const pdfBlob = doc.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${invoice.invoiceType || 'Invoice'}_${invoice.invoiceNumber}.pdf`;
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
      const doc = await generateInvoicePDFLazy(invoice);
      const pdfBlob = doc.output('blob');
      const fileName = `${invoice.invoiceType || 'Invoice'}_${invoice.invoiceNumber}.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `${TYPE_LABELS[invoice.invoiceType]?.label || 'Invoice'} #${invoice.invoiceNumber}`,
          text: `Tax Invoice #${invoice.invoiceNumber} from ${invoice.business?.businessName || 'our business'}`,
          files: [pdfFile]
        });
        return;
      }
    } catch (err) {
      console.warn('Web share file skipped/failed:', err);
    }

    try {
      const doc = await generateInvoicePDFLazy(invoice);
      doc.save(`${invoice.invoiceType || 'Invoice'}_${invoice.invoiceNumber}.pdf`);
    } catch (e) {}

    const totalVal = formatCurrencyIN(getInvoiceGrandTotal(invoice));
    const balance = formatCurrencyIN(getInvoiceBalanceDue(invoice));
    const upiVpa = invoice.business?.upiId || '';
    const typeTitle = TYPE_LABELS[invoice.invoiceType]?.label || 'Tax Invoice';
    const statusText = invoice.status === 'PAID' ? 'PAID ✅' : (invoice.status === 'PARTIALLY PAID' ? `PARTIALLY PAID (Balance: ₹${balance})` : `UNPAID (Due: ₹${totalVal})`);

    let message = `Hello *${invoice.customer?.name || 'Customer'}*,\n\nHere is your ${typeTitle} *#${invoice.invoiceNumber}* from *${invoice.business?.businessName || 'our business'}*.\n\n📄 *Doc No:* #${invoice.invoiceNumber}\n💰 *Grand Total:* ₹${totalVal}\n💳 *Payment Status:* ${statusText}\n🗓️ *Date:* ${formatDateDDMMYYYY(invoice.invoiceDate)}`;

    if (invoice.status !== 'PAID') {
      message += `\n⏳ *Balance Due:* ₹${balance}.00\n📅 *Due Date:* ${invoice.dueDate || invoice.invoiceDate || 'Immediate'}`;
      if (upiVpa) {
        message += `\n📱 *Pay via UPI:* ${upiVpa}`;
      }
    }

    message += `\n\n(PDF file downloaded to your device)\n\nThank you for doing business with us!`;

    const encoded = encodeURIComponent(message);
    const rawPhone = invoice.customer?.phone ? invoice.customer.phone.replace(/\D/g, '') : '';
    const formattedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const url = formattedPhone ? `https://wa.me/${formattedPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  const handleWhatsAppReminder = (invoice) => {
    const grandTotal = getInvoiceGrandTotal(invoice).toLocaleString('en-IN');
    const balanceVal = getInvoiceBalanceDue(invoice).toLocaleString('en-IN');
    const upiVpa = invoice.business?.upiId || '';

    let message = `Dear *${invoice.customer?.name || 'Customer'}*,\n\nThis is a friendly payment reminder for Invoice *#${invoice.invoiceNumber}* from *${invoice.business?.businessName || 'our business'}*.\n\n*Total Invoice Amount:* ₹${grandTotal}.00\n*Outstanding Balance Due:* ₹${balanceVal}.00\n*Due Date:* ${invoice.dueDate || invoice.invoiceDate || 'Immediate'}`;

    if (upiVpa) {
      message += `\n*Pay via UPI:* ${upiVpa}`;
    }

    message += `\n\nKindly complete the payment at your earliest convenience. Thank you!`;

    const encoded = encodeURIComponent(message);
    const rawPhone = invoice.customer?.phone ? invoice.customer.phone.replace(/\D/g, '') : '';
    const formattedPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const url = formattedPhone ? `https://wa.me/${formattedPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    window.open(url, '_blank');
  };

  // Open Email Sharing Modal
  const openEmailModal = (inv) => {
    const totalVal = getInvoiceGrandTotal(inv).toLocaleString('en-IN');
    const balance = getInvoiceBalanceDue(inv).toLocaleString('en-IN');
    const bizName = inv.business?.businessName || 'Our Business';
    const custName = inv.customer?.name || 'Customer';
    const upiVpa = inv.business?.upiId || '';
    const typeTitle = TYPE_LABELS[inv.invoiceType]?.label || 'Tax Invoice';

    const subject = `${typeTitle} #${inv.invoiceNumber} - ${bizName}`;
    let body = `Dear ${custName},\n\nPlease find the details for your ${typeTitle} #${inv.invoiceNumber} from ${bizName}.\n\n--- DOCUMENT SUMMARY ---\nDocument Type: ${typeTitle}\nDocument Number: ${inv.invoiceNumber}\nDate: ${inv.invoiceDate || ''}\nDue Date: ${inv.dueDate || 'Immediate'}\nTotal Amount: INR ${totalVal}.00\nPayment Status: ${inv.status || 'UNPAID'}\nBalance Due: INR ${balance}.00\n\n`;

    if (upiVpa || inv.business?.accountNumber) {
      body += `--- PAYMENT INFORMATION ---\n`;
      if (upiVpa) body += `Pay via UPI VPA: ${upiVpa}\n`;
      if (inv.business?.bankName) body += `Bank Name: ${inv.business.bankName}\n`;
      if (inv.business?.accountNumber) body += `Account No: ${inv.business.accountNumber}\n`;
      if (inv.business?.ifscCode) body += `IFSC Code: ${inv.business.ifscCode}\n`;
      body += `\n`;
    }

    body += `Thank you for your business!\n\nBest regards,\n${bizName}\nPhone: ${inv.business?.phone || '-'}\nEmail: ${inv.business?.email || '-'}`;

    setEmailModalInvoice(inv);
    setEmailRecipient(inv.customer?.email || '');
    setEmailSubject(subject);
    setEmailBody(body);
    setEmailCopied(false);
  };

  const closeEmailModal = () => {
    setEmailModalInvoice(null);
  };

  const handleSendViaMailto = () => {
    if (!emailModalInvoice) return;
    const url = `mailto:${encodeURIComponent(emailRecipient)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(url, '_blank');
  };

  const handleCopyEmailContent = () => {
    navigator.clipboard.writeText(`To: ${emailRecipient}\nSubject: ${emailSubject}\n\n${emailBody}`);
    setEmailCopied(true);
    setTimeout(() => setEmailCopied(false), 2000);
  };

  // Metric Totals with collection rate computation
  const metrics = useMemo(() => {
    let totalGrossBilled = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let paidCount = 0;
    let unpaidCount = 0;
    let partialCount = 0;

    invoices.forEach(inv => {
      const gTotal = getInvoiceGrandTotal(inv);
      const paid = getInvoicePaidAmount(inv);
      const bal = getInvoiceBalanceDue(inv);

      totalGrossBilled += gTotal;
      totalCollected += paid;
      totalOutstanding += bal;

      if (inv.status === 'PAID') paidCount++;
      else if (inv.status === 'PARTIALLY PAID') partialCount++;
      else unpaidCount++;
    });

    const collectionRatio = totalGrossBilled > 0 ? Math.round((totalCollected / totalGrossBilled) * 100) : 100;

    return {
      totalCount: invoices.length,
      totalGrossBilled,
      totalCollected,
      totalOutstanding,
      paidCount,
      unpaidCount,
      partialCount,
      collectionRatio
    };
  }, [invoices]);

  // Filtering
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      // 1. Search Query
      const q = searchQuery.toLowerCase();
      const matchesSearch = !q || 
        (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(q)) ||
        (inv.customer?.name && inv.customer.name.toLowerCase().includes(q)) ||
        (inv.customer?.gstin && inv.customer.gstin.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      // 2. Status Filter
      if (statusFilter !== 'ALL') {
        const invStatus = inv.status || 'UNPAID';
        if (statusFilter === 'UNPAID' && invStatus !== 'UNPAID') return false;
        if (statusFilter === 'PAID' && invStatus !== 'PAID') return false;
        if (statusFilter === 'PARTIALLY PAID' && invStatus !== 'PARTIALLY PAID') return false;
      }

      // 3. Document Type Filter
      if (typeFilter !== 'ALL') {
        const currentType = inv.invoiceType || 'TAX_INVOICE';
        if (currentType !== typeFilter) return false;
      }

      // 4. Customer Filter
      if (clientFilter !== 'ALL') {
        if ((inv.customer?.id || inv.customer?.name) !== clientFilter) return false;
      }

      // 5. Date Range Filter
      if (dateRangeFilter !== 'ALL') {
        const invDate = new Date(inv.invoiceDate || inv.createdAt);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (dateRangeFilter === 'TODAY') {
          const checkDate = new Date(invDate);
          checkDate.setHours(0, 0, 0, 0);
          if (checkDate.getTime() !== today.getTime()) return false;
        } else if (dateRangeFilter === 'THIS_WEEK') {
          const weekAgo = new Date(today);
          weekAgo.setDate(today.getDate() - 7);
          if (invDate < weekAgo) return false;
        } else if (dateRangeFilter === 'THIS_MONTH') {
          if (invDate.getMonth() !== today.getMonth() || invDate.getFullYear() !== today.getFullYear()) {
            return false;
          }
        } else if (dateRangeFilter === 'CUSTOM') {
          if (startDate) {
            const sDate = new Date(startDate);
            sDate.setHours(0, 0, 0, 0);
            if (invDate < sDate) return false;
          }
          if (endDate) {
            const eDate = new Date(endDate);
            eDate.setHours(23, 59, 59, 999);
            if (invDate > eDate) return false;
          }
        }
      }

      return true;
    });
  }, [invoices, searchQuery, statusFilter, typeFilter, clientFilter, dateRangeFilter, startDate, endDate]);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, typeFilter, clientFilter, dateRangeFilter, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredInvoices.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedInvoices = filteredInvoices.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 text-slate-900 font-sans">
      <SEO 
        title="Invoices &amp; Documents Ledger - GSTBillo" 
        noindex={true} 
      />
      
      {/* Header with Title & Primary Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">
            <Receipt className="w-4 h-4" />
            <span>Sales &amp; Document Ledger</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Invoices &amp; Billing Master
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Real-time sales ledger, payment collection tracking, WhatsApp sharing, and e-compliance exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/reports"
            className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs shadow-xs flex items-center gap-2 transition-all hover:border-slate-300"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>GSTR-1 Reports</span>
          </Link>

          <Link
            to="/invoices/new"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-indigo-200 flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create New Invoice</span>
          </Link>
        </div>
      </div>

      {/* 4 Summary Metric Cards with Clean Visual Hierarchy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Gross Invoiced */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-md border border-indigo-900/50 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-200/90">
              Total Invoiced (Gross)
            </span>
            <div className="w-8 h-8 rounded-xl bg-white/10 text-indigo-300 backdrop-blur-xs flex items-center justify-center font-bold">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>

          <div>
            <p className="text-2xl sm:text-3xl font-extrabold tracking-tight font-mono">
              ₹{metrics.totalGrossBilled.toLocaleString('en-IN')}.00
            </p>
            <div className="flex items-center justify-between text-xs text-indigo-200/80 mt-1.5 font-medium">
              <span>{metrics.totalCount} Documents</span>
              <span className="text-emerald-400 font-bold">{metrics.collectionRatio}% Collected</span>
            </div>
          </div>

          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-emerald-400 rounded-full transition-all duration-500" 
              style={{ width: `${Math.min(100, metrics.collectionRatio)}%` }}
            />
          </div>
        </div>

        {/* Card 2: Total Outstanding (High Attention Urgent Metric) */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'UNPAID' ? 'ALL' : 'UNPAID')}
          className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between ${
            statusFilter === 'UNPAID' 
              ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-200 shadow-sm' 
              : 'bg-white border-slate-200 hover:border-amber-300 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Total Outstanding
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-2">
            <p className="text-2xl font-extrabold text-amber-700 font-mono tracking-tight">
              ₹{metrics.totalOutstanding.toLocaleString('en-IN')}.00
            </p>
            <p className="text-xs text-amber-900/80 mt-1 font-medium">
              {metrics.unpaidCount + metrics.partialCount} pending invoice(s)
            </p>
          </div>
        </div>

        {/* Card 3: Total Collected (Emerald) */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'PAID' ? 'ALL' : 'PAID')}
          className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between ${
            statusFilter === 'PAID' 
              ? 'bg-emerald-50/80 border-emerald-400 ring-2 ring-emerald-200 shadow-sm' 
              : 'bg-white border-slate-200 hover:border-emerald-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Total Collected
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-2">
            <p className="text-2xl font-extrabold text-emerald-600 font-mono tracking-tight">
              ₹{metrics.totalCollected.toLocaleString('en-IN')}.00
            </p>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              {metrics.paidCount} fully settled
            </p>
          </div>
        </div>

        {/* Card 4: Partially Paid Balances */}
        <div 
          onClick={() => setStatusFilter(statusFilter === 'PARTIALLY PAID' ? 'ALL' : 'PARTIALLY PAID')}
          className={`cursor-pointer rounded-2xl p-5 border transition-all flex flex-col justify-between ${
            statusFilter === 'PARTIALLY PAID' 
              ? 'bg-blue-50/80 border-blue-400 ring-2 ring-blue-200 shadow-sm' 
              : 'bg-white border-slate-200 hover:border-blue-200 shadow-sm'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
              Partially Paid
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-2">
            <p className="text-2xl font-extrabold text-blue-700 font-mono tracking-tight">
              {metrics.partialCount} Invoices
            </p>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Partially settled balances
            </p>
          </div>
        </div>

      </div>

      {/* Upgraded Outstanding Balance Action Banner */}
      {metrics.totalOutstanding > 0 && (
        <div className="rounded-2xl p-4 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-300/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm font-bold">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <div className="font-extrabold text-slate-900 text-xs sm:text-sm">
                ⚡ Action Required: ₹{metrics.totalOutstanding.toLocaleString('en-IN')}.00 in Pending Payments
              </div>
              <p className="text-slate-600 text-xs mt-0.5">
                {metrics.unpaidCount + metrics.partialCount} client invoice(s) are awaiting payment. Send 1-click reminders or record settlements.
              </p>
            </div>
          </div>

          <button
            onClick={() => setStatusFilter('UNPAID')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all shadow-xs shrink-0 flex items-center justify-center gap-1.5 self-start sm:self-auto"
          >
            <span>Review Pending ({metrics.unpaidCount + metrics.partialCount})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Cohesive Search & Segmented Filter Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3.5">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice #, party name, or GSTIN..."
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-medium focus:outline-none focus:border-indigo-500 focus:bg-white transition-all placeholder:text-slate-400"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs p-1"
              >
                ✕
              </button>
            )}
          </div>

          {/* Segmented Pill Filter for Payment Status */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({invoices.length})
            </button>
            <button
              onClick={() => setStatusFilter('UNPAID')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'UNPAID'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-amber-800 hover:bg-amber-100/60'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              <span>Unpaid ({metrics.unpaidCount})</span>
            </button>
            <button
              onClick={() => setStatusFilter('PARTIALLY PAID')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'PARTIALLY PAID'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-blue-800 hover:bg-blue-100/60'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
              <span>Partial ({metrics.partialCount})</span>
            </button>
            <button
              onClick={() => setStatusFilter('PAID')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'PAID'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-800 hover:bg-emerald-100/60'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
              <span>Paid ({metrics.paidCount})</span>
            </button>
          </div>
        </div>

        {/* Secondary Filter Row */}
        <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 text-xs">
          
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer text-xs"
            >
              <option value="ALL">All Document Types</option>
              <option value="TAX_INVOICE">Tax Invoices</option>
              <option value="BILL_OF_SUPPLY">Bills of Supply</option>
              <option value="EXPORT_INVOICE">Export Invoices</option>
              <option value="PROFORMA_INVOICE">Proforma Invoices</option>
              <option value="CREDIT_NOTE">Credit Notes</option>
              <option value="DEBIT_NOTE">Debit Notes</option>
            </select>
          </div>

          {customersList.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Party:</span>
              <select
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer text-xs max-w-[160px] truncate"
              >
                <option value="ALL">All Parties</option>
                {customersList.map(c => (
                  <option key={c.id || c.name} value={c.id || c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Period:</span>
            <select
              value={dateRangeFilter}
              onChange={(e) => setDateRangeFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none focus:border-indigo-500 cursor-pointer text-xs"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="THIS_WEEK">Last 7 Days</option>
              <option value="THIS_MONTH">This Month</option>
              <option value="CUSTOM">Custom Range</option>
            </select>
          </div>

          {dateRangeFilter === 'CUSTOM' && (
            <div className="flex items-center gap-1.5 animate-fadeIn">
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-mono text-xs focus:outline-none"
              />
              <span className="text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-mono text-xs focus:outline-none"
              />
            </div>
          )}

          {(searchQuery || statusFilter !== 'ALL' || typeFilter !== 'ALL' || clientFilter !== 'ALL' || dateRangeFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setTypeFilter('ALL');
                setClientFilter('ALL');
                setDateRangeFilter('ALL');
                setStartDate('');
                setEndDate('');
              }}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 ml-auto"
            >
              Reset Filters
            </button>
          )}

        </div>
      </div>

      {/* Upgraded Invoices Ledger Table with No Column Wrapping */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
              <FileText className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-slate-900 font-bold text-base">No invoices found</p>
              <p className="text-slate-500 text-xs">
                {searchQuery || statusFilter !== 'ALL' || typeFilter !== 'ALL' 
                  ? 'Try adjusting your search query or filters' 
                  : 'Start issuing professional GST invoices with instant PDF download'}
              </p>
            </div>
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Invoice</span>
            </Link>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4 w-10 text-center whitespace-nowrap">#</th>
                    <th className="py-3 px-4 min-w-[150px] whitespace-nowrap">Document # &amp; Type</th>
                    <th className="py-3 px-4 min-w-[180px] whitespace-nowrap">Customer / Party</th>
                    <th className="py-3 px-4 min-w-[120px] whitespace-nowrap">Date &amp; Due</th>
                    <th className="py-3 px-4 min-w-[120px] text-right whitespace-nowrap">Grand Total</th>
                    <th className="py-3 px-4 min-w-[120px] text-right whitespace-nowrap">Balance Due</th>
                    <th className="py-3 px-4 min-w-[130px] text-center whitespace-nowrap">Payment Status</th>
                    <th className="py-3 px-4 min-w-[200px] text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedInvoices.map((inv, index) => {
                    const serialNo = startIndex + index + 1;
                    const grandTotal = getInvoiceGrandTotal(inv);
                    const paidAmount = getInvoicePaidAmount(inv);
                    const balanceDue = getInvoiceBalanceDue(inv);
                    const isPaid = inv.status === 'PAID';
                    const isPartial = inv.status === 'PARTIALLY PAID';
                    const typeConfig = TYPE_LABELS[inv.invoiceType] || TYPE_LABELS.TAX_INVOICE;
                    const curr = inv.currency || 'INR';
                    const currSymbol = curr === 'INR' ? '₹' : `${curr} `;
                    const invoiceKey = inv.id || inv.invoiceNumber;
                    const isMenuOpen = openActionMenu?.invoiceKey === invoiceKey;

                    return (
                      <tr key={invoiceKey} className="hover:bg-slate-50/80 transition-colors">
                        {/* 1. Index */}
                        <td className="py-3.5 px-4 text-center font-bold text-slate-400 text-xs whitespace-nowrap">
                          {serialNo}
                        </td>

                        {/* 2. Document # & Type (Protected against multi-line wrapping) */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            onClick={() => setSelectedInvoice(inv)}
                            className="font-extrabold text-indigo-600 hover:text-indigo-800 text-left transition-colors font-mono text-sm block"
                          >
                            #{inv.invoiceNumber}
                          </button>
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border mt-0.5 ${typeConfig.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${typeConfig.dot}`}></span>
                            <span>{typeConfig.label}</span>
                          </span>
                        </td>

                        {/* 3. Customer Name & GSTIN */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-bold text-slate-900 text-xs sm:text-sm">{inv.customer?.name || 'Cash Sale / Retail'}</div>
                          {inv.customer?.gstin ? (
                            <div className="text-[11px] text-slate-500 font-mono">GSTIN: {inv.customer.gstin}</div>
                          ) : inv.customer?.phone ? (
                            <div className="text-[11px] text-slate-400">Ph: {inv.customer.phone}</div>
                          ) : null}
                        </td>

                        {/* 4. Date & Due (Protected against multi-line wrapping) */}
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                          <div className="text-slate-900 font-bold font-mono">{inv.invoiceDate || '-'}</div>
                          {inv.dueDate && (
                            <div className="text-[10px] text-slate-400 font-mono">Due: {inv.dueDate}</div>
                          )}
                        </td>

                        {/* 5. Grand Total (Numeric Right Aligned) */}
                        <td className="py-3.5 px-4 text-right font-extrabold text-slate-900 font-mono text-sm whitespace-nowrap">
                          {currSymbol}{grandTotal.toLocaleString('en-IN')}.00
                        </td>

                        {/* 6. Balance Due (Numeric Right Aligned) */}
                        <td className="py-3.5 px-4 text-right font-extrabold font-mono text-sm whitespace-nowrap">
                          {balanceDue > 0 ? (
                            <span className="text-amber-600">{currSymbol}{balanceDue.toLocaleString('en-IN')}.00</span>
                          ) : (
                            <span className="text-emerald-600">{currSymbol}0.00</span>
                          )}
                        </td>

                        {/* 7. Payment Status Pill */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            <select
                              value={inv.status || 'UNPAID'}
                              onChange={(e) => handleStatusChange(invoiceKey, e.target.value)}
                              className={`text-xs font-bold px-2.5 py-1 rounded-xl border focus:outline-none cursor-pointer transition-colors ${
                                isPaid
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isPartial
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              <option value="UNPAID">UNPAID</option>
                              <option value="PARTIALLY PAID">PARTIAL</option>
                              <option value="PAID">PAID</option>
                            </select>

                            {isPartial && (
                              <button
                                onClick={() => openPaymentModal(inv)}
                                title="Record Partial Payment"
                                className="p-1 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 transition-colors"
                              >
                                <CreditCard className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>

                        {/* 8. Streamlined Action Buttons */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            
                            {/* View Modal */}
                            <button
                              onClick={() => setSelectedInvoice(inv)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                              title="View Document Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Download PDF */}
                            <button
                              onClick={() => handleDownloadPDF(inv)}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold border border-indigo-200 flex items-center gap-1 transition-colors"
                              title="Download PDF Invoice"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>

                            {/* WhatsApp Share */}
                            <button
                              onClick={() => handleWhatsAppShare(inv)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold border border-emerald-200 flex items-center gap-1 transition-colors"
                              title="Share on WhatsApp"
                            >
                              <Share2 className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </button>

                            {/* More Actions Dropdown Trigger */}
                            <div className="relative">
                              <button
                                type="button"
                                aria-haspopup="menu"
                                aria-expanded={isMenuOpen}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isMenuOpen) {
                                    setOpenActionMenu(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const style = computeFloatingMenuPosition(
                                    rect,
                                    window.innerWidth,
                                    window.innerHeight,
                                    208,
                                    260
                                  );
                                  setOpenActionMenu({ invoiceKey, inv, isPaid, style });
                                }}
                                className={`p-1.5 rounded-lg border transition-colors ${
                                  isMenuOpen ? 'bg-slate-200 text-slate-900 border-slate-300' : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                                title="More Actions (E-Way Bill, Email, POS, Duplicate)"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </div>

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
                  Showing <span className="font-bold text-slate-900">{startIndex + 1}</span> to <span className="font-bold text-slate-900">{Math.min(startIndex + itemsPerPage, filteredInvoices.length)}</span> of <span className="font-bold text-slate-900">{filteredInvoices.length}</span> documents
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

      {/* Record Payment Modal */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Record Payment Received</h3>
                  <p className="text-xs text-slate-500">Invoice #{paymentModalInvoice.invoiceNumber}</p>
                </div>
              </div>
              <button onClick={closePaymentModal} className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex justify-between text-slate-600">
                <span>Invoice Grand Total:</span>
                <span className="font-extrabold text-slate-900 font-mono">
                  {paymentModalInvoice.currency || 'INR'} {getInvoiceGrandTotal(paymentModalInvoice).toLocaleString('en-IN')}.00
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Previously Paid:</span>
                <span className="font-bold text-emerald-600 font-mono">
                  {paymentModalInvoice.currency || 'INR'} {getInvoicePaidAmount(paymentModalInvoice).toLocaleString('en-IN')}.00
                </span>
              </div>
              <div className="flex justify-between text-slate-700 font-bold border-t border-slate-200 pt-1.5">
                <span>Current Balance Due:</span>
                <span className="text-amber-600 font-mono">
                  {paymentModalInvoice.currency || 'INR'} {getInvoiceBalanceDue(paymentModalInvoice).toLocaleString('en-IN')}.00
                </span>
              </div>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Amount Received ({paymentModalInvoice.currency || 'INR'}) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={getInvoiceBalanceDue(paymentModalInvoice)}
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-base font-extrabold focus:outline-none focus:border-indigo-500 font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 font-semibold focus:outline-none"
                >
                  <option value="UPI">UPI (Google Pay / PhonePe / Paytm)</option>
                  <option value="Bank Transfer">Bank Transfer / NEFT / RTGS / IMPS</option>
                  <option value="Cash">Cash Payment</option>
                  <option value="Cheque">Cheque</option>
                  <option value="Card">Debit / Credit Card</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Payment Notes / UTR Ref (Optional)</label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="e.g. UTR #12345678 or cash received"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closePaymentModal}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPayment}
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50"
                >
                  {isUpdatingPayment ? 'Saving...' : 'Save Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Email Sharing Modal */}
      {emailModalInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Send Invoice via Email</h3>
                  <p className="text-xs text-slate-500">Invoice #{emailModalInvoice.invoiceNumber}</p>
                </div>
              </div>
              <button onClick={closeEmailModal} className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Recipient Email</label>
                <input
                  type="email"
                  value={emailRecipient}
                  onChange={(e) => setEmailRecipient(e.target.value)}
                  placeholder="customer@example.com"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Subject</label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Message Body</label>
                <textarea
                  rows={6}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-[11px] focus:outline-none focus:border-indigo-500 resize-none leading-relaxed"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={handleCopyEmailContent}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                {emailCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{emailCopied ? 'Copied Message!' : 'Copy Message Text'}</span>
              </button>

              <button
                type="button"
                onClick={handleSendViaMailto}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Open Email Client (mailto:)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* E-Way Bill JSON Modal */}
      {ewbModalInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">E-Way Bill NIC JSON Generator</h3>
                  <p className="text-xs text-slate-500">Official Portal Bulk Upload Schema v1.0.0621</p>
                </div>
              </div>
              <button onClick={closeEwbModal} className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Vehicle Number</label>
                  <input
                    type="text"
                    value={ewbVehicleNo}
                    onChange={(e) => setEwbVehicleNo(e.target.value.toUpperCase())}
                    placeholder="e.g. MH04AB1234"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Estimated Distance (KM)</label>
                  <input
                    type="number"
                    value={ewbDistance}
                    onChange={(e) => setEwbDistance(e.target.value)}
                    placeholder="e.g. 150"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Transporter Name</label>
                  <input
                    type="text"
                    value={ewbTransporterName}
                    onChange={(e) => setEwbTransporterName(e.target.value)}
                    placeholder="e.g. VRL Logistics"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Transporter ID (15-Digit GSTIN)</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={ewbTransporterId}
                    onChange={(e) => setEwbTransporterId(e.target.value.toUpperCase())}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">L.R. / Consignment / Transport Doc No</label>
                <input
                  type="text"
                  value={ewbLrNo}
                  onChange={(e) => setEwbLrNo(e.target.value)}
                  placeholder="e.g. LR-99881122"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none"
                />
              </div>
            </div>

            {/* Consignment Summary */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>From Pincode:</span>
                <span className="font-mono font-bold text-slate-900">{ewbModalInvoice.business?.pincode || businessProfile?.pincode || '400001'} ({ewbModalInvoice.business?.stateCode || businessProfile?.stateCode || '27'})</span>
              </div>
              <div className="flex justify-between">
                <span>To Pincode:</span>
                <span className="font-mono font-bold text-slate-900">{ewbModalInvoice.customer?.shippingPincode || ewbModalInvoice.customer?.pincode || '411001'} ({ewbModalInvoice.customer?.stateCode || '27'})</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1 font-bold">
                <span>Total Consignment Invoice Value:</span>
                <span className="text-indigo-600">₹{getInvoiceGrandTotal(ewbModalInvoice).toLocaleString('en-IN')}.00</span>
              </div>
            </div>

            {/* Experimental Helper Notice */}
            <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs flex items-start gap-2 text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Notice:</strong> E-Way Bill JSON export is an experimental helper format that has <strong>NOT been validated</strong> with the official NIC offline tool. Please test with your transporter or accountant first.
              </span>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={handleCopyEwbJson}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                {ewbCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{ewbCopied ? 'Copied JSON!' : 'Copy JSON Payload'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadEwbJson}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download E-Way Bill JSON</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Details View Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-slate-200 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-extrabold text-slate-900 font-mono">
                    #{selectedInvoice.invoiceNumber}
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded text-xs font-bold border ${TYPE_LABELS[selectedInvoice.invoiceType]?.color || TYPE_LABELS.TAX_INVOICE.color}`}>
                    {TYPE_LABELS[selectedInvoice.invoiceType]?.label || 'Tax Invoice'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">Date: {selectedInvoice.invoiceDate} | Due: {selectedInvoice.dueDate || selectedInvoice.invoiceDate}</p>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Reference Details if Present */}
            {selectedInvoice.originalInvoiceReference && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-0.5">
                <span className="font-bold block">Original Invoice Reference:</span>
                <span>Invoice #{selectedInvoice.originalInvoiceReference.invoiceNumber} ({selectedInvoice.originalInvoiceReference.invoiceDate || 'N/A'}) - Reason: {selectedInvoice.originalInvoiceReference.reason || 'Sales Return'}</span>
              </div>
            )}

            {selectedInvoice.exportDetails && (
              <div className="p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-xs text-cyan-900 space-y-0.5">
                <span className="font-bold block">Export Invoicing Details:</span>
                <span>Type: {selectedInvoice.exportDetails.exportType || 'LUT'} | Country: {selectedInvoice.exportDetails.countryOfDestination || '-'} | Port: {selectedInvoice.exportDetails.portOfLoading || '-'} | SB No: {selectedInvoice.exportDetails.shippingBillNo || '-'}</span>
              </div>
            )}

            {/* Transport Details if Present */}
            {selectedInvoice.transport && (selectedInvoice.transport.vehicleNumber || selectedInvoice.transport.transporterName || selectedInvoice.transport.lrNumber) && (
              <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-900 space-y-0.5">
                <span className="font-bold block">Transport &amp; Consignment Details:</span>
                <span>Vehicle: {selectedInvoice.transport.vehicleNumber || '-'} | Transporter: {selectedInvoice.transport.transporterName || '-'} | L.R. No: {selectedInvoice.transport.lrNumber || '-'}</span>
              </div>
            )}

            {/* Billed To & Status Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="space-y-1">
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block">Customer Details</span>
                <span className="font-bold text-slate-900 text-sm block">{selectedInvoice.customer?.name || 'N/A'}</span>
                {selectedInvoice.customer?.gstin && <span className="text-slate-600 block font-mono">GSTIN: {selectedInvoice.customer.gstin}</span>}
                {selectedInvoice.customer?.phone && <span className="text-slate-600 block">Phone: {selectedInvoice.customer.phone}</span>}
                {selectedInvoice.customer?.email && <span className="text-slate-600 block">Email: {selectedInvoice.customer.email}</span>}
                {selectedInvoice.customer?.addressLine1 && <span className="text-slate-500 block">{selectedInvoice.customer.addressLine1} {selectedInvoice.customer.city || ''}</span>}
              </div>

              <div className="sm:text-right space-y-1">
                <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block">Payment Status</span>
                <div className="flex sm:justify-end items-center gap-2">
                  <span className={`inline-block px-3 py-1 rounded-xl text-xs font-bold ${
                    selectedInvoice.status === 'PAID' 
                      ? 'bg-emerald-100 text-emerald-800' 
                      : selectedInvoice.status === 'PARTIALLY PAID'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedInvoice.status || 'UNPAID'}
                  </span>
                </div>
                <div className="text-sm font-extrabold text-slate-900 mt-2 font-mono">
                  Grand Total: {selectedInvoice.currency || 'INR'} {(getInvoiceGrandTotal(selectedInvoice)).toLocaleString('en-IN')}.00
                </div>
                <div className="text-xs font-bold text-amber-600 font-mono">
                  Balance Due: {selectedInvoice.currency || 'INR'} {(getInvoiceBalanceDue(selectedInvoice)).toLocaleString('en-IN')}.00
                </div>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Line Items</h4>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                    <tr>
                      <th className="py-2.5 px-3">Item</th>
                      <th className="py-2.5 px-3 text-center">Qty</th>
                      <th className="py-2.5 px-3 text-right">Rate</th>
                      <th className="py-2.5 px-3 text-center">GST %</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedInvoice.items?.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-semibold text-slate-800">{item.name}</td>
                        <td className="py-2 px-3 text-center">{item.quantity} {item.uom || 'Pcs'}</td>
                        <td className="py-2 px-3 text-right font-mono">{selectedInvoice.currency || '₹'}{formatCurrencyIN(item.rate || 0)}</td>
                        <td className="py-2 px-3 text-center">{item.gstRate}%</td>
                        <td className="py-2 px-3 text-right font-bold text-slate-900 font-mono">
                          {selectedInvoice.currency || '₹'}{formatCurrencyIN(item.itemTotal || (item.quantity * item.rate))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Dynamic UPI Payment QR Code Block */}
            {selectedInvoice.business?.upiId && (selectedInvoice.currency === 'INR' || !selectedInvoice.currency) && (
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1.5 text-center sm:text-left">
                  <div className="text-xs font-bold text-indigo-950 flex items-center gap-1.5 justify-center sm:justify-start">
                    <QrCode className="w-4 h-4 text-indigo-600" />
                    <span>Scan &amp; Pay via any UPI App (GPay, PhonePe, Paytm)</span>
                  </div>
                  <div className="text-xs text-indigo-800 font-medium">
                    Amount to Pay: <span className="font-extrabold text-slate-900 font-mono">₹{(getInvoiceBalanceDue(selectedInvoice) > 0 ? getInvoiceBalanceDue(selectedInvoice) : getInvoiceGrandTotal(selectedInvoice)).toLocaleString('en-IN')}.00</span>
                  </div>
                  <div className="flex items-center gap-2 justify-center sm:justify-start text-[11px] text-slate-600 font-mono">
                    <span>VPA: {selectedInvoice.business.upiId}</span>
                  </div>
                </div>

                {modalQrCodeUrl && (
                  <div className="p-2 bg-white rounded-xl border border-indigo-200/80 shadow-xs shrink-0">
                    <img src={modalQrCodeUrl} alt="UPI QR Code" className="w-24 h-24" />
                  </div>
                )}
              </div>
            )}

            {/* Modal Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                {selectedInvoice.status !== 'PAID' ? (
                  <>
                    <button
                      onClick={() => handleStatusChange(selectedInvoice.id || selectedInvoice.invoiceNumber, 'PAID')}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors shadow-xs"
                    >
                      ✓ Mark as Paid
                    </button>
                    <button
                      onClick={() => openPaymentModal(selectedInvoice)}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors shadow-xs"
                    >
                      Record Payment
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleStatusChange(selectedInvoice.id || selectedInvoice.invoiceNumber, 'UNPAID')}
                    className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold transition-colors"
                  >
                    Mark as Unpaid
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => openEwbModal(selectedInvoice)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200 flex items-center gap-1.5 transition-colors"
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>E-Way Bill</span>
                </button>
                <button
                  onClick={() => openEmailModal(selectedInvoice)}
                  className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold border border-sky-200 flex items-center gap-1.5 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </button>
                <button
                  onClick={() => handleWhatsAppShare(selectedInvoice)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold border border-emerald-200 flex items-center gap-1.5 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </button>
                <button
                  onClick={() => handleDownloadPDF(selectedInvoice)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* POS Receipt Modal */}
      {posReceiptInvoice && (() => {
        const shopAddr = formatSupplierAddress(posReceiptInvoice.business);
        const custAddr = formatCustomerAddress(posReceiptInvoice.customer);
        const isTaxInv = (posReceiptInvoice.invoiceType || 'TAX_INVOICE') === 'TAX_INVOICE';
        const copyLbl = isTaxInv && posReceiptInvoice.billCopyLabel ? String(posReceiptInvoice.billCopyLabel).trim() : '';
        const subtotalAmt = parseFloat(posReceiptInvoice.subtotal) || 0;
        const cgstAmt = parseFloat(posReceiptInvoice.totalCgst) || 0;
        const sgstAmt = parseFloat(posReceiptInvoice.totalSgst) || 0;
        const igstAmt = parseFloat(posReceiptInvoice.totalIgst) || 0;
        const roundOffAmt = parseFloat(posReceiptInvoice.roundOff) || 0;

        return (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-5 sm:p-6 max-w-sm w-full border border-slate-200 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-bold text-slate-900 text-sm">Thermal Receipt Preview</h3>
                <button onClick={() => setPosReceiptInvoice(null)} className="p-1 rounded-lg bg-slate-100 text-slate-500">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl font-mono text-[11px] space-y-2 border border-dashed border-slate-300">
                <div className="flex items-center justify-between text-[9px] text-slate-600 uppercase font-bold">
                  <span>{isTaxInv ? 'TAX INVOICE' : (TYPE_LABELS[posReceiptInvoice.invoiceType]?.label || 'INVOICE')}</span>
                  {copyLbl && <span className="text-right">{copyLbl}</span>}
                </div>
                <div className="text-center font-bold text-xs uppercase">{posReceiptInvoice.business?.businessName || 'GSTBILLO'}</div>
                {shopAddr && (
                  <div className="text-center text-[10px] text-slate-600 leading-tight">{shopAddr}</div>
                )}
                {posReceiptInvoice.business?.gstin && (
                  <div className="text-center text-[10px] text-slate-700 font-semibold">GSTIN: {posReceiptInvoice.business.gstin}</div>
                )}
                {posReceiptInvoice.business?.phone && (
                  <div className="text-center text-[10px] text-slate-500">Ph: {posReceiptInvoice.business.phone}</div>
                )}
                <div className="border-t border-dashed border-slate-300 my-2"></div>
                <div className="flex justify-between gap-2">
                  <span>Doc No: #{posReceiptInvoice.invoiceNumber}</span>
                  <span>{formatDateDDMMYYYY(posReceiptInvoice.invoiceDate)}</span>
                </div>
                {posReceiptInvoice.customer?.name && (
                  <div className="text-slate-700">Cust: {posReceiptInvoice.customer.name}</div>
                )}
                {posReceiptInvoice.customer?.gstin && (
                  <div className="text-[10px] text-slate-600">Cust GSTIN: {posReceiptInvoice.customer.gstin}</div>
                )}
                {custAddr && (
                  <div className="text-[10px] text-slate-500">{custAddr}</div>
                )}
                <div className="border-t border-dashed border-slate-300 my-2"></div>
                <div className="grid grid-cols-3 gap-1 text-[9px] font-bold text-slate-500 border-b border-dashed border-slate-300 pb-1">
                  <span>RATE</span>
                  <span className="text-right">TAXABLE</span>
                  <span className="text-right">TOTAL</span>
                </div>
                {posReceiptInvoice.items?.map((it, i) => {
                  const qty = parseFloat(it.quantity) || 1;
                  const rate = parseFloat(it.rate) || 0;
                  const taxable = it.taxableValue !== undefined ? parseFloat(it.taxableValue) : qty * rate;
                  const total = it.itemTotal !== undefined ? parseFloat(it.itemTotal) : taxable * (1 + (parseFloat(it.gstRate) || 0) / 100);
                  return (
                    <div key={i} className="space-y-0.5 text-[10px]">
                      <div className="font-semibold text-slate-800">
                        {it.name} ({qty} {it.uom || 'Pcs'})
                        {it.hsnCode ? ` [HSN: ${it.hsnCode}]` : ''} • {formatGstRatePercent(it.gstRate || 0)}
                      </div>
                      <div className="grid grid-cols-3 gap-1 tabular-nums text-slate-600 text-[9.5px]">
                        <span>₹{formatCurrencyIN(rate)}</span>
                        <span className="text-right">₹{formatCurrencyIN(taxable)}</span>
                        <span className="text-right font-bold text-slate-900">₹{formatCurrencyIN(total)}</span>
                      </div>
                    </div>
                  );
                })}
                <div className="border-t border-dashed border-slate-300 my-2"></div>
                <div className="space-y-1 text-[10px] tabular-nums">
                  <div className="flex justify-between">
                    <span>Taxable Subtotal:</span>
                    <span>₹{formatCurrencyIN(subtotalAmt)}</span>
                  </div>
                  {cgstAmt > 0 && (
                    <div className="flex justify-between">
                      <span>CGST:</span>
                      <span>₹{formatCurrencyIN(cgstAmt)}</span>
                    </div>
                  )}
                  {sgstAmt > 0 && (
                    <div className="flex justify-between">
                      <span>SGST:</span>
                      <span>₹{formatCurrencyIN(sgstAmt)}</span>
                    </div>
                  )}
                  {igstAmt > 0 && (
                    <div className="flex justify-between">
                      <span>IGST:</span>
                      <span>₹{formatCurrencyIN(igstAmt)}</span>
                    </div>
                  )}
                  {roundOffAmt !== 0 && (
                    <div className="flex justify-between">
                      <span>Round Off:</span>
                      <span>₹{formatCurrencyIN(roundOffAmt)}</span>
                    </div>
                  )}
                </div>
                <div className="border-t border-dashed border-slate-300 my-2"></div>
                <div className="flex flex-wrap justify-between items-baseline gap-x-2 gap-y-0.5 font-bold text-xs">
                  <span className="whitespace-nowrap shrink-0">GRAND TOTAL:</span>
                  <span className="tabular-nums text-right ml-auto break-all">₹{formatCurrencyIN(getInvoiceGrandTotal(posReceiptInvoice))}</span>
                </div>
                <div className="text-right text-[9px] text-slate-500 pt-2">
                  For {posReceiptInvoice.business?.businessName || 'Business'} • Authorized Signatory
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {THERMAL_WIDTHS.map((w, idx) => (
                  <button
                    key={w.mm}
                    onClick={() => printThermalReceipt(posReceiptInvoice, w.mm).catch((err) => alert(err.message))}
                    className={`py-2.5 rounded-xl font-bold text-xs transition-colors shadow-sm flex items-center justify-center gap-1.5 ${
                      idx === 0 ? 'bg-indigo-600 hover:bg-indigo-700 text-white' : 'border border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print {w.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Portal Floating Action Menu (Never clipped by table/card overflow) */}
      {openActionMenu && typeof document !== 'undefined' && createPortal(
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          style={openActionMenu.style}
          className="z-[9999] bg-white rounded-2xl border border-slate-200 shadow-2xl py-1.5 text-xs divide-y divide-slate-100 animate-fadeIn text-left"
        >
          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                openEwbModal(openActionMenu.inv);
                setOpenActionMenu(null);
              }}
              className="w-full px-3 py-2 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 flex items-center gap-2 font-medium"
            >
              <Truck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Generate E-Way Bill JSON</span>
            </button>

            <button
              type="button"
              onClick={() => {
                openEmailModal(openActionMenu.inv);
                setOpenActionMenu(null);
              }}
              className="w-full px-3 py-2 hover:bg-sky-50 text-slate-700 hover:text-sky-700 flex items-center gap-2 font-medium"
            >
              <Mail className="w-3.5 h-3.5 text-sky-600" />
              <span>Send via Email</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPosReceiptInvoice(openActionMenu.inv);
                setOpenActionMenu(null);
              }}
              className="w-full px-3 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2 font-medium"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print 80mm POS Receipt</span>
            </button>

            {!openActionMenu.isPaid && (
              <button
                type="button"
                onClick={() => {
                  handleWhatsAppReminder(openActionMenu.inv);
                  setOpenActionMenu(null);
                }}
                className="w-full px-3 py-2 hover:bg-amber-50 text-amber-800 flex items-center gap-2 font-medium"
              >
                <Bell className="w-3.5 h-3.5 text-amber-600" />
                <span>Send WhatsApp Reminder</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                navigate('/invoices/new', { state: { duplicateFrom: openActionMenu.inv } });
                setOpenActionMenu(null);
              }}
              className="w-full px-3 py-2 hover:bg-slate-50 text-slate-700 flex items-center gap-2 font-medium"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Duplicate Invoice</span>
            </button>
          </div>

          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                handleDelete(openActionMenu.inv.id, openActionMenu.inv.invoiceNumber);
                setOpenActionMenu(null);
              }}
              className="w-full px-3 py-2 hover:bg-red-50 text-red-600 flex items-center gap-2 font-medium"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-500" />
              <span>Delete Document</span>
            </button>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
