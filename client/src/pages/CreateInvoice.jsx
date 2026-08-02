import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api';
import SEO from '../components/SEO';
import { INDIAN_GST_STATES } from '../utils/gstStateCodes';
import { 
  FilePlus, 
  User, 
  Building2, 
  Calendar, 
  Plus, 
  Trash2, 
  Save, 
  AlertCircle, 
  CheckCircle2, 
  Info,
  ArrowLeft,
  Truck,
  Lock,
  ShieldAlert,
  Clock
} from 'lucide-react';

const GST_RATES = [0, 5, 12, 18, 28];
const UOM_OPTIONS = ['Pcs', 'Kg', 'Mtr', 'Box', 'Hrs', 'Set', 'Nos', 'Ltr', 'Sq.Ft', 'Pack'];

export default function CreateInvoice() {
  const navigate = useNavigate();
  const location = useLocation();

  const duplicateFrom = location.state?.duplicateFrom;

  // Data Loading
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Business Profile & Saved Catalog Lists
  const [businessProfile, setBusinessProfile] = useState(null);
  const [savedCustomers, setSavedCustomers] = useState([]);
  const [savedItems, setSavedItems] = useState([]);

  // Form Fields
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);

  // Customer Selection & Overrides
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [customerStateCode, setCustomerStateCode] = useState('27');
  const [customerStateName, setCustomerStateName] = useState('Maharashtra');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [customerPincode, setCustomerPincode] = useState('');

  // Dynamic Line Items & Discounts
  const [items, setItems] = useState([
    { id: '1', name: '', hsnCode: '', quantity: 1, rate: 0, discountPercent: 0, uom: 'Pcs', gstRate: 18 }
  ]);
  const [flatDiscount, setFlatDiscount] = useState(0);

  // Optional Transport / E-Way Bill Details
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [transporterName, setTransporterName] = useState('');
  const [lrNumber, setLrNumber] = useState('');

  // Footer & Terms
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');

  // Status & Notifications
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [subStatus, setSubStatus] = useState(null);

  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);
        const [profileRes, custRes, itemRes, nextNumRes, subRes] = await Promise.all([
          api.get('/profile'),
          api.get('/customers'),
          api.get('/items'),
          api.get('/invoices/next-number'),
          api.get('/subscription/status')
        ]);

        if (subRes.data?.success) {
          setSubStatus(subRes.data.data);
        }

        if (profileRes.data.success && profileRes.data.data) {
          setBusinessProfile(profileRes.data.data);
          setCustomerStateCode(profileRes.data.data.stateCode || '27');
          setCustomerStateName(profileRes.data.data.stateName || 'Maharashtra');
          setTerms(profileRes.data.data.defaultTerms || 'Goods once sold will not be taken back.');
        }

        if (custRes.data.success) {
          setSavedCustomers(custRes.data.data);
        }

        if (itemRes.data.success) {
          setSavedItems(itemRes.data.data);
        }

        if (nextNumRes.data.success) {
          setInvoiceNumber(nextNumRes.data.nextInvoiceNumber);
        }

        if (duplicateFrom) {
          if (duplicateFrom.customer) {
            setSelectedCustomerId(duplicateFrom.customer.id || '');
            setCustomerName(duplicateFrom.customer.name || '');
            setCustomerGstin(duplicateFrom.customer.gstin || '');
            setCustomerStateCode(duplicateFrom.customer.stateCode || '27');
            setCustomerStateName(duplicateFrom.customer.stateName || 'Maharashtra');
            setCustomerPhone(duplicateFrom.customer.phone || '');
            setCustomerAddress(duplicateFrom.customer.addressLine1 || '');
            setCustomerCity(duplicateFrom.customer.city || '');
            setCustomerPincode(duplicateFrom.customer.pincode || '');
          }

          if (duplicateFrom.items && Array.isArray(duplicateFrom.items)) {
            setItems(duplicateFrom.items.map((i, idx) => ({
              id: String(idx + 1),
              name: i.name,
              hsnCode: i.hsnCode || '',
              quantity: i.quantity || 1,
              rate: i.rate || 0,
              uom: i.uom || 'Pcs',
              gstRate: i.gstRate || 18
            })));
          }

          if (duplicateFrom.notes) setNotes(duplicateFrom.notes);
          if (duplicateFrom.terms) setTerms(duplicateFrom.terms);
        }
      } catch (err) {
        console.error('Error initializing invoice form:', err);
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  const handleSelectCustomer = (e) => {
    const custId = e.target.value;
    setSelectedCustomerId(custId);

    if (!custId) {
      setCustomerName('');
      setCustomerGstin('');
      return;
    }

    const found = savedCustomers.find(c => c.id === custId);
    if (found) {
      setCustomerName(found.name);
      setCustomerGstin(found.gstin || '');
      setCustomerStateCode(found.stateCode || '27');
      setCustomerStateName(found.stateName || 'Maharashtra');
      setCustomerPhone(found.phone || '');
      setCustomerAddress(found.addressLine1 || '');
      setCustomerCity(found.city || '');
      setCustomerPincode(found.pincode || '');
    }
  };

  const handleSelectItemCatalog = (index, itemId) => {
    const found = savedItems.find(i => i.id === itemId);
    if (!found) return;

    setItems(prev => prev.map((item, i) => i === index ? {
      ...item,
      name: found.name,
      hsnCode: found.hsnCode || '',
      rate: found.price || 0,
      uom: found.uom || 'Pcs',
      gstRate: found.gstRate || 18
    } : item));
  };

  const addItemRow = () => {
    setItems(prev => [
      ...prev,
      { id: String(Date.now()), name: '', hsnCode: '', quantity: 1, rate: 0, discountPercent: 0, uom: 'Pcs', gstRate: 18 }
    ]);
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateItemRow = (index, field, value) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  // Real-Time Tax Split & Discount Calculations
  const businessStateCode = businessProfile?.stateCode || '27';
  const isIntraState = String(businessStateCode) === String(customerStateCode);

  let rawSubtotal = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  const calculatedItems = items.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    const rate = parseFloat(item.rate) || 0;
    const discPct = parseFloat(item.discountPercent) || 0;
    const gstRate = parseFloat(item.gstRate) || 0;

    const baseGross = qty * rate;
    const discAmount = Math.round((baseGross * (discPct / 100)) * 100) / 100;
    const taxableValue = Math.max(0, Math.round((baseGross - discAmount) * 100) / 100);
    rawSubtotal += taxableValue;

    const totalTaxForLine = Math.round(taxableValue * (gstRate / 100) * 100) / 100;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isIntraState) {
      cgst = Math.round((totalTaxForLine / 2) * 100) / 100;
      sgst = Math.round((totalTaxForLine / 2) * 100) / 100;
      totalCgst += cgst;
      totalSgst += sgst;
    } else {
      igst = totalTaxForLine;
      totalIgst += igst;
    }

    const itemTotal = taxableValue + totalTaxForLine;

    return {
      ...item,
      discountPercent: discPct,
      discountAmount: discAmount,
      taxableValue,
      cgst,
      sgst,
      igst,
      itemTotal
    };
  });

  const flatDiscVal = parseFloat(flatDiscount) || 0;
  const subtotal = Math.max(0, rawSubtotal - flatDiscVal);
  const totalTax = isIntraState ? (totalCgst + totalSgst) : totalIgst;
  const unroundedGrandTotal = subtotal + totalTax;
  const grandTotal = Math.round(unroundedGrandTotal);
  const roundOff = Math.round((grandTotal - unroundedGrandTotal) * 100) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!customerName || !customerName.trim()) {
      setError('Customer Name is required');
      return;
    }

    if (items.some(i => !i.name || !i.name.trim())) {
      setError('All line items must have a valid item description');
      return;
    }

    try {
      setSaving(true);

      const invoicePayload = {
        invoiceNumber,
        invoiceDate,
        dueDate,
        customer: {
          id: selectedCustomerId || '',
          name: customerName.trim(),
          gstin: customerGstin.trim().toUpperCase(),
          stateCode: customerStateCode,
          stateName: customerStateName,
          phone: customerPhone.trim(),
          email: '',
          addressLine1: customerAddress.trim(),
          city: customerCity.trim(),
          pincode: customerPincode.trim()
        },
        transport: {
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          transporterName: transporterName.trim(),
          lrNumber: lrNumber.trim()
        },
        items: calculatedItems,
        flatDiscount: flatDiscVal,
        subtotal,
        totalTax,
        totalCgst,
        totalSgst,
        totalIgst,
        roundOff,
        grandTotal,
        notes,
        terms,
        status: 'UNPAID'
      };

      const res = await api.post('/invoices', invoicePayload);

      if (res.data.success) {
        setSuccess('🎉 Invoice generated successfully!');
        setTimeout(() => {
          navigate('/invoices');
        }, 1200);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500 text-sm font-medium">
        Loading invoice generator...
      </div>
    );
  }

  if (subStatus && subStatus.isTrialExpired && !subStatus.isPro) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6 text-slate-900">
        <SEO title="Trial Expired - BillVyapar" noindex={true} />
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-sm">
          <Lock className="w-8 h-8 text-amber-600" />
        </div>
        
        <div className="space-y-2">
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {subStatus.pendingClaim ? '⏳ Invoice Creation Locked (Pending Owner Approval)' : '🔒 Free Trial Expired'}
          </h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            {subStatus.pendingClaim ? (
              <>Your payment UTR (<span className="font-mono font-bold text-slate-900">{subStatus.pendingClaim.utrNumber}</span>) is currently pending Owner approval in the Admin Panel. New invoice creation will be unlocked as soon as the Owner approves your Pro plan.</>
            ) : (
              <>Your 15-day free trial has ended. Please upgrade to Pro Plan (₹49/Mo) to continue generating GST invoices.</>
            )}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/subscription"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-colors flex items-center justify-center gap-2"
          >
            <span>{subStatus.pendingClaim ? 'Check Approval Status' : 'Upgrade to Pro (₹49/Mo)'}</span>
          </Link>
          <a
            href="https://wa.me/918433877355?text=Hello%20Ganesh!%20Please%20approve%20my%20BillVyapar%20Pro%20Subscription."
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors flex items-center justify-center gap-2"
          >
            <span>Contact Owner on WhatsApp →</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Create GST Invoice - BillVyapar" 
        noindex={true} 
      />
      
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/invoices')}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Create GST Invoice</h1>
            <p className="text-xs text-slate-500 mt-0.5">Automated intra-state & inter-state tax split calculation</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider hidden sm:inline">Number:</span>
          <input
            type="text"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            className="w-36 px-3 py-1.5 rounded-xl bg-white border border-slate-300 font-bold text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Section 1: Customer Selection & Details */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-600" />
              Customer Details
            </h3>

            {savedCustomers.length > 0 && (
              <select
                value={selectedCustomerId}
                onChange={handleSelectCustomer}
                className="py-1.5 px-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none focus:border-indigo-500"
              >
                <option value="">-- Quick Select Saved Customer --</option>
                {savedCustomers.map(c => (
                  <option key={c.id} value={c.id}>{c.name} {c.gstin ? `(${c.gstin})` : ''}</option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-slate-600 font-bold mb-1">Customer Name *</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Ramesh Traders"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-slate-600 font-bold mb-1">Customer GSTIN</label>
              <input
                type="text"
                maxLength={15}
                value={customerGstin}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setCustomerGstin(val);
                  if (val.length >= 2) {
                    const prefix = val.substring(0, 2);
                    const found = INDIAN_GST_STATES.find(s => s.code === prefix);
                    if (found) {
                      setCustomerStateCode(found.code);
                      setCustomerStateName(found.name);
                    }
                  }
                }}
                placeholder="e.g. 27AAAAA0000A1Z5"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm uppercase focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-600 font-bold mb-1">State / Place of Supply</label>
              <select
                value={customerStateCode}
                onChange={(e) => {
                  const code = e.target.value;
                  setCustomerStateCode(code);
                  const found = INDIAN_GST_STATES.find(s => s.code === code);
                  if (found) setCustomerStateName(found.name);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              >
                {INDIAN_GST_STATES.map(s => (
                  <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Line Items Table */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FilePlus className="w-4 h-4 text-indigo-600" />
              Invoice Line Items
            </h3>

            <button
              type="button"
              onClick={addItemRow}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Row
            </button>
          </div>

          {/* Mobile Item Cards View (Visible on Mobile Screens) */}
          <div className="md:hidden space-y-4">
            {items.map((item, idx) => {
              const qty = parseFloat(item.quantity) || 0;
              const rate = parseFloat(item.rate) || 0;
              const discPct = parseFloat(item.discountPercent) || 0;
              const gstRate = parseFloat(item.gstRate) || 0;
              const lineTaxable = (qty * rate) - ((qty * rate) * (discPct / 100));
              const lineTotal = lineTaxable * (1 + (gstRate / 100));

              return (
                <div key={item.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                      Item #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItemRow(idx)}
                      disabled={items.length <= 1}
                      className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Item Description *</label>
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItemRow(idx, 'name', e.target.value)}
                      placeholder="Item or Service Name"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-medium focus:outline-none focus:border-indigo-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">HSN/SAC</label>
                      <input
                        type="text"
                        value={item.hsnCode}
                        onChange={(e) => updateItemRow(idx, 'hsnCode', e.target.value)}
                        placeholder="e.g. 8471"
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Catalog Select</label>
                      <select
                        onChange={(e) => handleSelectItemCatalog(idx, e.target.value)}
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs focus:outline-none"
                      >
                        <option value="">Select Item...</option>
                        {savedItems.map(i => (
                          <option key={i.id} value={i.id}>{i.name} (₹{i.price})</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onClick={(e) => e.target.select()}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Unit (UOM)</label>
                      <select
                        value={item.uom}
                        onChange={(e) => updateItemRow(idx, 'uom', e.target.value)}
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs focus:outline-none font-medium"
                      >
                        {UOM_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 mb-1">Rate (₹)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={item.rate}
                        onChange={(e) => updateItemRow(idx, 'rate', e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onClick={(e) => e.target.select()}
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold text-right focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 mb-1">Disc (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={item.discountPercent || 0}
                        onChange={(e) => updateItemRow(idx, 'discountPercent', e.target.value)}
                        onFocus={(e) => e.target.select()}
                        onClick={(e) => e.target.select()}
                        placeholder="0%"
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-700 mb-1">GST %</label>
                      <select
                        value={item.gstRate}
                        onChange={(e) => updateItemRow(idx, 'gstRate', e.target.value)}
                        className="w-full px-1 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold text-center focus:outline-none"
                      >
                        {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                    <span className="text-slate-500 font-medium">Line Total (incl. GST):</span>
                    <span className="font-extrabold text-slate-900 text-sm">₹{lineTotal.toFixed(2)}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Items Table View (Visible on Tablet & Desktop) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3">Item Description</th>
                  <th className="py-2.5 px-3">HSN/SAC</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3">UOM</th>
                  <th className="py-2.5 px-3">Unit Rate (₹)</th>
                  <th className="py-2.5 px-3 text-center">Disc (%)</th>
                  <th className="py-2.5 px-3 text-center">GST %</th>
                  <th className="py-2.5 px-3 text-right">Total (₹)</th>
                  <th className="py-2.5 px-3 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((item, idx) => {
                  const qty = parseFloat(item.quantity) || 0;
                  const rate = parseFloat(item.rate) || 0;
                  const discPct = parseFloat(item.discountPercent) || 0;
                  const gstRate = parseFloat(item.gstRate) || 0;
                  const lineTaxable = (qty * rate) - ((qty * rate) * (discPct / 100));
                  const lineTotal = lineTaxable * (1 + (gstRate / 100));

                  return (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 min-w-[200px]">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItemRow(idx, 'name', e.target.value)}
                          placeholder="Item or Service Name"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                          required
                        />
                      </td>
                      <td className="py-2.5 px-3 w-24">
                        <input
                          type="text"
                          value={item.hsnCode}
                          onChange={(e) => updateItemRow(idx, 'hsnCode', e.target.value)}
                          placeholder="HSN"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500 font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3 w-20 text-center">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)}
                          onFocus={(e) => e.target.select()}
                          onClick={(e) => e.target.select()}
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs text-center font-bold focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="py-2.5 px-3 w-20">
                        <select
                          value={item.uom}
                          onChange={(e) => updateItemRow(idx, 'uom', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs focus:outline-none"
                        >
                          {UOM_OPTIONS.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 w-24 text-right">
                        <input
                          type="number"
                          step="0.01"
                          value={item.rate}
                          onChange={(e) => updateItemRow(idx, 'rate', e.target.value)}
                          onFocus={(e) => e.target.select()}
                          onClick={(e) => e.target.select()}
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs text-right font-bold focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="py-2.5 px-3 w-20 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discountPercent || 0}
                          onChange={(e) => updateItemRow(idx, 'discountPercent', e.target.value)}
                          onFocus={(e) => e.target.select()}
                          onClick={(e) => e.target.select()}
                          placeholder="0%"
                          className="w-full px-1.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-xs text-center font-bold focus:outline-none focus:border-indigo-500"
                        />
                      </td>
                      <td className="py-2.5 px-3 w-20 text-center">
                        <select
                          value={item.gstRate}
                          onChange={(e) => updateItemRow(idx, 'gstRate', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold text-center focus:outline-none"
                        >
                          {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900 text-xs">
                        ₹{lineTotal.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          disabled={items.length <= 1}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 3: Transport & E-Way Bill Details (Optional) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-indigo-600" />
              Transport & E-Way Bill Details (Optional)
            </span>
            <span className="text-[11px] font-normal text-slate-400">Required for B2B Consignments &gt; ₹50,000</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">Vehicle Number</label>
              <input
                type="text"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g. MH-12-AB-1234"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">Transporter Name / ID</label>
              <input
                type="text"
                value={transporterName}
                onChange={(e) => setTransporterName(e.target.value)}
                placeholder="e.g. VRL Logistics / 27AAAAA0000A1Z5"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">L.R. / E-Way Bill Number</label>
              <input
                type="text"
                value={lrNumber}
                onChange={(e) => setLrNumber(e.target.value)}
                placeholder="e.g. LR-99881122"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Real-Time Tax Split Summary */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between gap-6">
          <div className="space-y-2 max-w-sm">
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tax Calculation Type</h4>
            <div className={`p-3 rounded-xl border text-xs font-bold ${
              isIntraState 
                ? 'bg-indigo-50 border-indigo-200 text-indigo-800' 
                : 'bg-purple-50 border-purple-200 text-purple-800'
            }`}>
              {isIntraState 
                ? 'Intra-State Transaction (CGST 50% + SGST 50%)' 
                : 'Inter-State Transaction (IGST 100%)'}
            </div>
            <p className="text-[11px] text-slate-500">
              Seller State: {businessStateCode} | Customer State: {customerStateCode}
            </p>
          </div>

          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Gross Taxable Subtotal:</span>
              <span className="font-semibold text-slate-900">₹{rawSubtotal.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between text-slate-700 py-1">
              <span>Flat Invoice Discount (₹):</span>
              <input
                type="number"
                min="0"
                step="1"
                value={flatDiscount}
                onChange={(e) => setFlatDiscount(e.target.value)}
                onFocus={(e) => e.target.select()}
                onClick={(e) => e.target.select()}
                placeholder="0"
                className="w-24 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-right font-bold text-slate-900 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex justify-between text-slate-600 font-bold border-t border-slate-100 pt-1">
              <span>Net Taxable Subtotal:</span>
              <span className="text-indigo-600">₹{subtotal.toFixed(2)}</span>
            </div>

            {isIntraState ? (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST Total:</span>
                  <span className="font-semibold text-slate-900">₹{totalCgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST Total:</span>
                  <span className="font-semibold text-slate-900">₹{totalSgst.toFixed(2)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between text-slate-600">
                <span>IGST Total:</span>
                <span className="font-semibold text-slate-900">₹{totalIgst.toFixed(2)}</span>
              </div>
            )}

            {roundOff !== 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Round Off:</span>
                <span>₹{roundOff.toFixed(2)}</span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
              <span>Grand Total:</span>
              <span className="text-indigo-600">₹{grandTotal.toLocaleString('en-IN')}.00</span>
            </div>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/invoices')}
            className="px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            {saving ? 'Generating...' : 'Save & Issue GST Invoice'}
          </button>
        </div>

      </form>

    </div>
  );
}
