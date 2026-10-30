import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../services/api';
import SEO from '../components/SEO';
import { INDIAN_GST_STATES } from '../utils/gstStateCodes';
import { calculateInvoiceTotals, GST_RATES, getApplicableGstRates } from '../utils/gstCalculator';
import { validateGSTIN } from '../utils/gstinValidator';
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
  Clock,
  Search,
  X,
  Phone,
  Mail,
  MapPin,
  Check,
  ChevronDown,
  CreditCard,
  Globe,
  FileText,
  FileSpreadsheet,
  RotateCcw,
  Tag
} from 'lucide-react';
const UOM_OPTIONS = ['Pcs', 'Kg', 'Mtr', 'Box', 'Hrs', 'Set', 'Nos', 'Ltr', 'Sq.Ft', 'Pack'];
const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'INR (Indian Rupee)' },
  { code: 'USD', symbol: '$', label: 'USD (US Dollar)' },
  { code: 'EUR', symbol: '€', label: 'EUR (Euro)' },
  { code: 'GBP', symbol: '£', label: 'GBP (British Pound)' },
  { code: 'AED', symbol: 'AED', label: 'AED (UAE Dirham)' },
  { code: 'SGD', symbol: 'S$', label: 'SGD (Singapore Dollar)' },
  { code: 'CAD', symbol: 'C$', label: 'CAD (Canadian Dollar)' },
  { code: 'AUD', symbol: 'A$', label: 'AUD (Australian Dollar)' }
];

const INVOICE_TYPES = [
  { id: 'TAX_INVOICE', label: 'Tax Invoice', desc: 'Standard GST B2B/B2C invoice', icon: '📄', color: 'indigo' },
  { id: 'PURCHASE_BILL', label: 'Purchase Bill', desc: 'Inward supply from vendor (adds stock to inventory)', icon: '📥', color: 'teal' },
  { id: 'BILL_OF_SUPPLY', label: 'Bill of Supply', desc: 'Composition dealers / exempt goods (0% tax)', icon: '📋', color: 'emerald' },
  { id: 'EXPORT_INVOICE', label: 'Export Invoice', desc: 'Zero-rated LUT / IGST with foreign currency', icon: '🚢', color: 'cyan' },
  { id: 'PROFORMA_INVOICE', label: 'Proforma Invoice', desc: 'Quotation / Commercial estimate', icon: '📑', color: 'purple' },
  { id: 'CREDIT_NOTE', label: 'Credit Note', desc: 'Sales return / Discount on prior invoice', icon: '🔴', color: 'rose' },
  { id: 'DEBIT_NOTE', label: 'Debit Note', desc: 'Extra charge / Price increase on prior bill', icon: '🟢', color: 'amber' }
];

export default function CreateInvoice() {
  const navigate = useNavigate();
  const location = useLocation();

  const duplicateFrom = location.state?.duplicateFrom;
  const preselectedCustomer = location.state?.preselectedCustomer;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedCustomers, setSavedCustomers] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [businessProfile, setBusinessProfile] = useState(null);

  // Document Type & Classification
  const [invoiceType, setInvoiceType] = useState('TAX_INVOICE');
  const [currency, setCurrency] = useState('INR');

  // Export Specific Fields
  const [exportType, setExportType] = useState('LUT'); // 'LUT' | 'WITH_TAX'
  const [portOfLoading, setPortOfLoading] = useState('');
  const [countryOfDestination, setCountryOfDestination] = useState('');
  const [shippingBillNo, setShippingBillNo] = useState('');
  const [shippingBillDate, setShippingBillDate] = useState('');

  // Credit / Debit Note Specific Fields
  const [originalInvoiceNo, setOriginalInvoiceNo] = useState('');
  const [originalInvoiceDate, setOriginalInvoiceDate] = useState('');
  const [reasonForNote, setReasonForNote] = useState('Sales Return');

  // Reverse Charge (RCM - Section 9(3)/9(4))
  const [reverseCharge, setReverseCharge] = useState(false);
  const [gstinValidationWarning, setGstinValidationWarning] = useState('');

  // Proforma Specific Fields
  const [proformaValidityDays, setProformaValidityDays] = useState('30');

  // Form Fields
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0]);

  // Customer Selection & Details
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [customerStateCode, setCustomerStateCode] = useState('27');
  const [customerStateName, setCustomerStateName] = useState('Maharashtra');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [customerPincode, setCustomerPincode] = useState('');

  // Shipping details
  const [differentShipping, setDifferentShipping] = useState(false);
  const [customerShippingAddress, setCustomerShippingAddress] = useState('');
  const [customerShippingCity, setCustomerShippingCity] = useState('');
  const [customerShippingStateCode, setCustomerShippingStateCode] = useState('27');
  const [customerShippingPincode, setCustomerShippingPincode] = useState('');

  // Party Directory Options
  const [savePartyToDirectory, setSavePartyToDirectory] = useState(true);
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [isPartySearchOpen, setIsPartySearchOpen] = useState(false);
  const partyDropdownRef = useRef(null);

  // Dynamic Line Items & Discounts
  const [items, setItems] = useState([
    { id: '1', name: '', hsnCode: '', quantity: 1, rate: 0, discountPercent: 0, uom: 'Pcs', gstRate: 18 }
  ]);
  const [flatDiscount, setFlatDiscount] = useState(0);

  // Transport / E-Way Bill Details
  const [showTransportFields, setShowTransportFields] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [transporterName, setTransporterName] = useState('');
  const [transporterId, setTransporterId] = useState('');
  const [lrNumber, setLrNumber] = useState('');
  const [transDistance, setTransDistance] = useState('');
  const [transMode, setTransMode] = useState('1'); // '1' - Road, '2' - Rail, '3' - Air, '4' - Ship
  const [vehicleType, setVehicleType] = useState('R'); // 'R' - Regular, 'O' - ODC

  // Inventory Auto-Deduction Toggle
  const [reduceStock, setReduceStock] = useState(true);

  // Footer & Terms
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState('');

  // Payment Status Tracking at Creation
  const [paymentStatus, setPaymentStatus] = useState('UNPAID'); // 'UNPAID' | 'PAID' | 'PARTIALLY PAID'
  const [customPaidAmount, setCustomPaidAmount] = useState('');

  // Status & Notifications
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [subStatus, setSubStatus] = useState(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (partyDropdownRef.current && !partyDropdownRef.current.contains(event.target)) {
        setIsPartySearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const applyCustomer = (cust) => {
    if (!cust) {
      setSelectedCustomerId('');
      setCustomerName('');
      setCustomerGstin('');
      setCustomerPhone('');
      setCustomerEmail('');
      setCustomerAddress('');
      setCustomerCity('');
      setCustomerPincode('');
      setDifferentShipping(false);
      setCustomerShippingAddress('');
      setCustomerShippingCity('');
      setCustomerShippingPincode('');
      setSavePartyToDirectory(true);
      return;
    }

    setSelectedCustomerId(cust.id || '');
    setCustomerName(cust.name || '');
    setCustomerGstin(cust.gstin || '');
    setCustomerStateCode(cust.stateCode || '27');
    setCustomerStateName(cust.stateName || 'Maharashtra');
    setCustomerPhone(cust.phone || '');
    setCustomerEmail(cust.email || '');
    setCustomerAddress(cust.addressLine1 || '');
    setCustomerCity(cust.city || '');
    setCustomerPincode(cust.pincode || '');

    const hasDiffShipping = Boolean(cust.shippingAddressLine1 && cust.shippingAddressLine1 !== cust.addressLine1);
    setDifferentShipping(hasDiffShipping);
    setCustomerShippingAddress(cust.shippingAddressLine1 || cust.addressLine1 || '');
    setCustomerShippingCity(cust.shippingCity || cust.city || '');
    setCustomerShippingStateCode(cust.shippingStateCode || cust.stateCode || '27');
    setCustomerShippingPincode(cust.shippingPincode || cust.pincode || '');
    setSavePartyToDirectory(false);
  };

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

        if (profileRes.data?.success && profileRes.data?.data) {
          setBusinessProfile(profileRes.data.data);
          setCustomerStateCode(profileRes.data.data.stateCode || '27');
          setCustomerStateName(profileRes.data.data.stateName || 'Maharashtra');
          setTerms(profileRes.data.data.defaultTerms || 'Goods once sold will not be taken back.');
        }

        if (custRes.data?.success) {
          setSavedCustomers(custRes.data.data);
        }

        if (itemRes.data?.success) {
          setSavedItems(itemRes.data.data);
        }

        if (nextNumRes.data?.success) {
          setInvoiceNumber(nextNumRes.data.nextInvoiceNumber);
        }

        if (preselectedCustomer) {
          applyCustomer(preselectedCustomer);
        } else if (duplicateFrom) {
          if (duplicateFrom.invoiceType) setInvoiceType(duplicateFrom.invoiceType);
          if (duplicateFrom.currency) setCurrency(duplicateFrom.currency);
          if (duplicateFrom.exportDetails) {
            setExportType(duplicateFrom.exportDetails.exportType || 'LUT');
            setPortOfLoading(duplicateFrom.exportDetails.portOfLoading || '');
            setCountryOfDestination(duplicateFrom.exportDetails.countryOfDestination || '');
            setShippingBillNo(duplicateFrom.exportDetails.shippingBillNo || '');
            setShippingBillDate(duplicateFrom.exportDetails.shippingBillDate || '');
          }
          if (duplicateFrom.originalInvoiceReference) {
            setOriginalInvoiceNo(duplicateFrom.originalInvoiceReference.invoiceNumber || '');
            setOriginalInvoiceDate(duplicateFrom.originalInvoiceReference.invoiceDate || '');
            setReasonForNote(duplicateFrom.originalInvoiceReference.reason || 'Sales Return');
          }

          if (duplicateFrom.customer) {
            applyCustomer(duplicateFrom.customer);
          }

          if (duplicateFrom.items && Array.isArray(duplicateFrom.items)) {
            setItems(duplicateFrom.items.map((i, idx) => ({
              id: String(idx + 1),
              name: i.name,
              hsnCode: i.hsnCode || '',
              quantity: i.quantity || 1,
              rate: i.rate || 0,
              discountPercent: i.discountPercent || 0,
              uom: i.uom || 'Pcs',
              gstRate: i.gstRate !== undefined ? i.gstRate : 18
            })));
          }

          if (duplicateFrom.flatDiscount) setFlatDiscount(duplicateFrom.flatDiscount);
          if (duplicateFrom.notes) setNotes(duplicateFrom.notes);
          if (duplicateFrom.terms) setTerms(duplicateFrom.terms);
          if (duplicateFrom.transport) {
            setShowTransportFields(true);
            setVehicleNumber(duplicateFrom.transport.vehicleNumber || '');
            setTransporterName(duplicateFrom.transport.transporterName || '');
            setTransporterId(duplicateFrom.transport.transporterId || '');
            setLrNumber(duplicateFrom.transport.lrNumber || '');
            setTransDistance(duplicateFrom.transport.transDistance || duplicateFrom.transport.distance || '');
            setTransMode(duplicateFrom.transport.transMode || '1');
            setVehicleType(duplicateFrom.transport.vehicleType || 'R');
          }
        }
      } catch (err) {
        console.error('Error loading invoice data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  const handleGstinChange = (e) => {
    const val = e.target.value.toUpperCase();
    setCustomerGstin(val);

    if (val.length >= 2) {
      const prefix = val.substring(0, 2);
      const foundState = INDIAN_GST_STATES.find(s => s.code === prefix);
      if (foundState) {
        setCustomerStateCode(foundState.code);
        setCustomerStateName(foundState.name);
        if (!differentShipping) {
          setCustomerShippingStateCode(foundState.code);
        }
      }
    }

    if (val.length === 15) {
      const stateToCheck = val.length >= 2 ? val.substring(0, 2) : customerStateCode;
      const valRes = validateGSTIN(val, stateToCheck);
      if (!valRes.isValid) {
        setGstinValidationWarning(valRes.error);
      } else {
        setGstinValidationWarning('');
      }
    } else if (val.length > 0 && val.length < 15) {
      setGstinValidationWarning(`GSTIN must be 15 characters (${val.length}/15 entered)`);
    } else {
      setGstinValidationWarning('');
    }
  };

  const handleAddItemRow = () => {
    setItems(prev => [
      ...prev,
      { id: String(Date.now()), name: '', hsnCode: '', quantity: 1, rate: 0, discountPercent: 0, uom: 'Pcs', gstRate: invoiceType === 'BILL_OF_SUPPLY' ? 0 : 18 }
    ]);
  };

  const handleSelectItemCatalog = (index, itemId) => {
    const found = savedItems.find(i => i.id === itemId);
    if (!found) return;

    setItems(prev => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        name: found.name || copy[index].name,
        hsnCode: found.hsnCode || copy[index].hsnCode,
        rate: found.price || copy[index].rate,
        gstRate: invoiceType === 'BILL_OF_SUPPLY' ? 0 : (found.gstRate !== undefined ? found.gstRate : copy[index].gstRate),
        uom: found.uom || copy[index].uom
      };
      return copy;
    });
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) return;
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateItemRow = (index, field, value) => {
    setItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Real-Time Tax Split & Calculation based on Invoice Type using Centralized Engine
  const businessStateCode = businessProfile?.stateCode || '27';
  const applicableGstRates = getApplicableGstRates(invoiceDate);
  const calculationResult = calculateInvoiceTotals({
    items,
    businessStateCode,
    customerStateCode,
    invoiceType,
    exportType,
    flatDiscount,
    flatDiscountType: 'flat',
    taxInclusive: false
  });

  const {
    calculatedItems,
    rawSubtotal,
    flatDiscVal,
    netTaxableSubtotal: subtotal,
    totalCgst,
    totalSgst,
    totalIgst,
    totalTax,
    roundOff,
    grandTotal,
    isIntraState,
    isBillOfSupply,
    isExport,
    isExportWithLUT
  } = calculationResult;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!customerName || !customerName.trim()) {
      setError('Customer / Party Name is required');
      return;
    }

    if (items.some(i => !i.name || !i.name.trim())) {
      setError('All line items must have a valid item description');
      return;
    }

    if ((invoiceType === 'CREDIT_NOTE' || invoiceType === 'DEBIT_NOTE') && !originalInvoiceNo.trim()) {
      setError('Original Invoice Number reference is mandatory for Credit/Debit Notes');
      return;
    }

    if (customerGstin && customerGstin.trim()) {
      const gstinVal = validateGSTIN(customerGstin.trim(), customerStateCode);
      if (!gstinVal.isValid) {
        setError(`Invalid Party GSTIN: ${gstinVal.error}`);
        return;
      }
    }

    try {
      setSaving(true);

      // Background Party Directory Save / Update
      if (savePartyToDirectory && customerName.trim()) {
        try {
          const partyPayload = {
            name: customerName.trim(),
            gstin: customerGstin.trim().toUpperCase(),
            stateCode: customerStateCode,
            stateName: customerStateName,
            phone: customerPhone.trim(),
            email: customerEmail.trim().toLowerCase(),
            addressLine1: customerAddress.trim(),
            city: customerCity.trim(),
            pincode: customerPincode.trim(),
            shippingAddressLine1: differentShipping ? customerShippingAddress.trim() : customerAddress.trim(),
            shippingCity: differentShipping ? customerShippingCity.trim() : customerCity.trim(),
            shippingStateCode: differentShipping ? customerShippingStateCode : customerStateCode,
            shippingPincode: differentShipping ? customerShippingPincode.trim() : customerPincode.trim()
          };

          if (selectedCustomerId) {
            await api.put(`/customers/${selectedCustomerId}`, partyPayload);
          } else {
            const savedRes = await api.post('/customers', partyPayload);
            if (savedRes.data?.data?.id) {
              setSelectedCustomerId(savedRes.data.data.id);
            }
          }
        } catch (e) {
          console.warn('Background party auto-save skipped:', e);
        }
      }

      const calculatedPaid = paymentStatus === 'PAID' ? grandTotal : (paymentStatus === 'PARTIALLY PAID' ? Math.min(grandTotal, parseFloat(customPaidAmount) || 0) : 0);
      const calculatedBalance = Math.max(0, grandTotal - calculatedPaid);
      const calculatedStatus = calculatedPaid >= grandTotal ? 'PAID' : (calculatedPaid > 0 ? 'PARTIALLY PAID' : 'UNPAID');

      const invoicePayload = {
        invoiceNumber,
        invoiceDate,
        dueDate,
        invoiceType,
        currency,
        exportDetails: invoiceType === 'EXPORT_INVOICE' ? {
          exportType,
          currency,
          portOfLoading: portOfLoading.trim(),
          countryOfDestination: countryOfDestination.trim(),
          shippingBillNo: shippingBillNo.trim(),
          shippingBillDate: shippingBillDate
        } : null,
        originalInvoiceReference: (invoiceType === 'CREDIT_NOTE' || invoiceType === 'DEBIT_NOTE') ? {
          invoiceNumber: originalInvoiceNo.trim(),
          invoiceDate: originalInvoiceDate,
          reason: reasonForNote
        } : null,
        proformaDetails: invoiceType === 'PROFORMA_INVOICE' ? {
          validityDays: proformaValidityDays
        } : null,
        customer: {
          id: selectedCustomerId || '',
          name: customerName.trim(),
          gstin: customerGstin.trim().toUpperCase(),
          stateCode: customerStateCode,
          stateName: customerStateName,
          phone: customerPhone.trim(),
          email: customerEmail.trim().toLowerCase(),
          addressLine1: customerAddress.trim(),
          city: customerCity.trim(),
          pincode: customerPincode.trim(),
          shippingAddressLine1: differentShipping ? customerShippingAddress.trim() : customerAddress.trim(),
          shippingCity: differentShipping ? customerShippingCity.trim() : customerCity.trim(),
          shippingStateCode: differentShipping ? customerShippingStateCode : customerStateCode,
          shippingPincode: differentShipping ? customerShippingPincode.trim() : customerPincode.trim()
        },
        transport: {
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          transporterName: transporterName.trim(),
          transporterId: transporterId.trim().toUpperCase(),
          transDistance: transDistance.trim(),
          transMode,
          vehicleType,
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
        paidAmount: calculatedPaid,
        balanceDue: calculatedBalance,
        status: calculatedStatus,
        reverseCharge: Boolean(reverseCharge),
        reduceStock,
        notes,
        terms
      };

      const res = await api.post('/invoices', invoicePayload);

      if (res.data?.success) {
        setSuccess('🎉 Document generated successfully!');
        setTimeout(() => {
          navigate('/invoices');
        }, 1200);
      } else {
        setError(res.data?.error || 'Failed to save document. Please verify all details.');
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

  /* Subscription Lock disabled: 1-Year Free Startup Offer active
  if (subStatus && subStatus.isTrialExpired && !subStatus.isPro) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-6 text-slate-900">
        <SEO title="Trial Expired - BillVyapar" noindex={true} />
        <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-sm">
          <Lock className="w-8 h-8 text-amber-600" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-extrabold text-slate-900">Free Trial Expired</h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            Your 15-day free trial has concluded. Upgrade to BillVyapar Pro to generate unlimited GST invoices, export reports, and print POS receipts.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            to="/subscription"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-colors"
          >
            <span>{subStatus.pendingClaim ? 'Check Approval Status' : 'Upgrade to Pro (₹49/Mo)'}</span>
          </Link>
          <a
            href={`https://wa.me/${import.meta.env.VITE_OWNER_WHATSAPP || '919876543210'}?text=${encodeURIComponent('Hello! Please approve my BillVyapar Pro Subscription.')}`}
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
  */

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Create GST Invoice - BillVyapar" 
        description="Generate official GST compliant tax invoice PDF with automated CGST/SGST/IGST tax calculation."
      />

      {/* Top Breadcrumb & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/invoices')}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <FilePlus className="w-6 h-6 text-indigo-600" />
              {INVOICE_TYPES.find(t => t.id === invoiceType)?.label || 'New Tax Invoice'}
            </h1>
            <p className="text-slate-500 text-xs mt-0.5">
              {INVOICE_TYPES.find(t => t.id === invoiceType)?.desc || 'Generate instant GST compliant document'}
            </p>
          </div>
        </div>

        {/* Invoice Meta Bar */}
        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm text-xs">
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase">Doc Number</span>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              className="font-bold text-slate-900 focus:outline-none bg-transparent w-28 font-mono"
            />
          </div>
          <div className="h-6 w-[1px] bg-slate-200"></div>
          <div>
            <span className="text-slate-400 block text-[10px] font-bold uppercase">Date</span>
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="text-slate-700 focus:outline-none bg-transparent text-xs"
            />
          </div>
          <div className="h-6 w-[1px] bg-slate-200 hidden sm:block"></div>
          <div className="flex items-center gap-1.5 pl-1">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={reverseCharge}
                onChange={(e) => setReverseCharge(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
              />
              <span className="text-[11px] font-bold text-slate-700">RCM (Reverse Charge)</span>
            </label>
          </div>
        </div>
      </div>

      {/* Invoice Type Selector Bar (Pill Selector) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-indigo-600" />
            Select Document Type
          </span>
          <span className="text-[11px] font-bold text-indigo-600">
            {INVOICE_TYPES.find(t => t.id === invoiceType)?.label}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {INVOICE_TYPES.map(type => (
            <button
              key={type.id}
              type="button"
              onClick={() => {
                setInvoiceType(type.id);
                if (type.id === 'BILL_OF_SUPPLY') {
                  setItems(prev => prev.map(i => ({ ...i, gstRate: 0 })));
                }
              }}
              className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                invoiceType === type.id
                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-100 shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className="text-xl">{type.icon}</div>
              <div>
                <div className={`text-xs font-bold ${invoiceType === type.id ? 'text-indigo-950' : 'text-slate-800'}`}>
                  {type.label}
                </div>
                <div className="text-[10px] text-slate-400 leading-tight line-clamp-1 mt-0.5">
                  {type.desc}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Dynamic Contextual Info & Configuration per Type */}
        {invoiceType === 'BILL_OF_SUPPLY' && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span><strong>Bill of Supply Active:</strong> GST rate is set to 0%. The generated document includes mandatory compliance note for composition dealers &amp; exempt goods.</span>
          </div>
        )}

        {invoiceType === 'EXPORT_INVOICE' && (
          <div className="p-4 rounded-xl bg-cyan-50/70 border border-cyan-200 space-y-3 animate-fadeIn text-xs">
            <div className="font-bold text-cyan-950 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-cyan-700" />
              Export Invoicing &amp; Foreign Currency Settings
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Export Supply Type</label>
                <select
                  value={exportType}
                  onChange={(e) => setExportType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-cyan-300 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  <option value="LUT">Under LUT / Bond (Zero Tax)</option>
                  <option value="WITH_TAX">With Payment of IGST</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Invoice Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-cyan-300 text-xs font-bold text-slate-800 focus:outline-none font-mono"
                >
                  {CURRENCIES.map(c => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Destination Country</label>
                <input
                  type="text"
                  value={countryOfDestination}
                  onChange={(e) => setCountryOfDestination(e.target.value)}
                  placeholder="e.g. United States"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-cyan-300 text-xs text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Port Code / Loading Port</label>
                <input
                  type="text"
                  value={portOfLoading}
                  onChange={(e) => setPortOfLoading(e.target.value)}
                  placeholder="e.g. INBOM4 (Nhava Sheva)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-cyan-300 text-xs font-mono text-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Shipping Bill / Airway Bill No</label>
                <input
                  type="text"
                  value={shippingBillNo}
                  onChange={(e) => setShippingBillNo(e.target.value)}
                  placeholder="e.g. SB-88991122"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-cyan-300 text-xs font-mono text-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Shipping Bill Date</label>
                <input
                  type="date"
                  value={shippingBillDate}
                  onChange={(e) => setShippingBillDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-cyan-300 text-xs text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {(invoiceType === 'CREDIT_NOTE' || invoiceType === 'DEBIT_NOTE') && (
          <div className="p-4 rounded-xl bg-rose-50/70 border border-rose-200 space-y-3 animate-fadeIn text-xs">
            <div className="font-bold text-rose-950 flex items-center gap-1.5">
              <RotateCcw className="w-4 h-4 text-rose-700" />
              Original Invoice Reference &amp; Adjustment Reason (Mandatory for GST)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Original Invoice # *</label>
                <input
                  type="text"
                  value={originalInvoiceNo}
                  onChange={(e) => setOriginalInvoiceNo(e.target.value)}
                  placeholder="e.g. INV-2026-0012"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-rose-300 text-xs font-mono font-bold text-slate-900 focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Original Invoice Date</label>
                <input
                  type="date"
                  value={originalInvoiceDate}
                  onChange={(e) => setOriginalInvoiceDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-rose-300 text-xs text-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Reason for Note</label>
                <select
                  value={reasonForNote}
                  onChange={(e) => setReasonForNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-rose-300 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  <option value="Sales Return">01 - Sales Return</option>
                  <option value="Post-sale Discount">02 - Post-Sale Discount</option>
                  <option value="Deficiency in Service">03 - Deficiency in Services</option>
                  <option value="Correction in Invoice">04 - Correction in Invoice</option>
                  <option value="Change in Price">05 - Change in Price</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {invoiceType === 'PROFORMA_INVOICE' && (
          <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-xs flex items-center justify-between gap-2 animate-fadeIn">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-purple-600 shrink-0" />
              <span><strong>Proforma Invoice Active:</strong> Acts as quotation / estimate. Does not generate tax liabilities.</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-[11px]">Estimate Validity:</span>
              <select
                value={proformaValidityDays}
                onChange={(e) => setProformaValidityDays(e.target.value)}
                className="px-2 py-1 rounded-lg bg-white border border-purple-300 text-xs font-bold focus:outline-none"
              >
                <option value="7">7 Days</option>
                <option value="15">15 Days</option>
                <option value="30">30 Days</option>
                <option value="60">60 Days</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        
        {/* Section 1: Customer Selection & Details */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-600" />
              {invoiceType === 'PURCHASE_BILL' ? 'Bill From (Vendor / Supplier Details)' : 'Bill To (Party / Customer Details)'}
            </h3>

            {/* Quick Autocomplete Search Dropdown */}
            <div className="relative w-full sm:w-80" ref={partyDropdownRef}>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={partySearchQuery}
                  onFocus={() => setIsPartySearchOpen(true)}
                  onChange={(e) => {
                    setPartySearchQuery(e.target.value);
                    setIsPartySearchOpen(true);
                  }}
                  placeholder={selectedCustomerId ? "🔍 Switch party from directory..." : "🔍 Search saved party..."}
                  className="w-full pl-8 pr-7 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none focus:border-indigo-500 transition-colors"
                />
                {partySearchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPartySearchQuery('');
                      setIsPartySearchOpen(false);
                    }}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-3 text-slate-400 pointer-events-none" />
                )}
              </div>

              {/* Autocomplete Dropdown Popup */}
              {isPartySearchOpen && (
                <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white rounded-2xl border border-slate-200 shadow-xl max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
                  <div 
                    onClick={() => {
                      applyCustomer(null);
                      setPartySearchQuery('');
                      setIsPartySearchOpen(false);
                    }}
                    className="p-3 hover:bg-indigo-50/70 cursor-pointer font-bold text-indigo-600 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> + Enter New Party Manually
                  </div>

                  {savedCustomers
                    .filter(c => {
                      const q = partySearchQuery.toLowerCase();
                      return !q || 
                        (c.name || '').toLowerCase().includes(q) ||
                        (c.gstin || '').toLowerCase().includes(q) ||
                        (c.phone || '').includes(q) ||
                        (c.city || '').toLowerCase().includes(q);
                    })
                    .map(cust => (
                      <div
                        key={cust.id}
                        onClick={() => {
                          applyCustomer(cust);
                          setPartySearchQuery('');
                          setIsPartySearchOpen(false);
                        }}
                        className="p-3 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-2"
                      >
                        <div>
                          <span className="font-bold text-slate-900 block">{cust.name}</span>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {cust.gstin ? `GSTIN: ${cust.gstin}` : 'Retail Unregistered'}
                          </span>
                        </div>
                        {cust.phone && <span className="text-[11px] text-slate-400">{cust.phone}</span>}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">
                {invoiceType === 'PURCHASE_BILL' ? 'Vendor / Supplier Name *' : 'Party Trade Name *'}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={invoiceType === 'PURCHASE_BILL' ? 'e.g. ABC Wholesalers Ltd' : 'e.g. Ramesh Traders'}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-slate-700 font-bold text-xs">
                  {invoiceType === 'PURCHASE_BILL' ? 'Vendor GSTIN (15 Digits)' : 'Customer GSTIN (15 Digits)'}
                </label>
                {customerGstin.length === 15 && !gstinValidationWarning && (
                  <span className="text-[10px] text-emerald-600 font-bold">✓ Valid GSTIN</span>
                )}
              </div>
              <input
                type="text"
                maxLength={15}
                value={customerGstin}
                onChange={handleGstinChange}
                placeholder="e.g. 27AAAAA0000A1Z5"
                className={`w-full px-3 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs font-mono uppercase focus:outline-none focus:border-indigo-500 ${
                  gstinValidationWarning ? 'border-amber-400 bg-amber-50/20' : 'border-slate-200'
                }`}
              />
              {gstinValidationWarning && (
                <p className="text-[10px] text-amber-600 font-semibold mt-1">
                  ⚠️ {gstinValidationWarning}
                </p>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">
                {invoiceType === 'PURCHASE_BILL' ? 'Supplier State (Place of Supply)' : 'Place of Supply (State)'}
              </label>
              <select
                value={customerStateCode}
                onChange={(e) => {
                  setCustomerStateCode(e.target.value);
                  const found = INDIAN_GST_STATES.find(s => s.code === e.target.value);
                  if (found) setCustomerStateName(found.name);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none focus:border-indigo-500"
              >
                {INDIAN_GST_STATES.map(s => (
                  <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">Mobile Phone</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">Email Address</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="client@example.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Billing Address */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1 text-xs">Billing Address</label>
              <input
                type="text"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="Shop No, Street, Landmark"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-bold mb-1 text-xs">City &amp; Pincode</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={customerCity}
                  onChange={(e) => setCustomerCity(e.target.value)}
                  placeholder="City"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none"
                />
                <input
                  type="text"
                  maxLength={6}
                  value={customerPincode}
                  onChange={(e) => setCustomerPincode(e.target.value)}
                  placeholder="Pincode"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Shipping Address Toggle */}
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={differentShipping}
                onChange={(e) => setDifferentShipping(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
              />
              <span>Different Shipping Address (Ship-To)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-indigo-700">
              <input
                type="checkbox"
                checked={savePartyToDirectory}
                onChange={(e) => setSavePartyToDirectory(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
              />
              <span>💾 Save party in directory for future invoices</span>
            </label>
          </div>

          {differentShipping && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 animate-fadeIn">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-indigo-600" />
                Shipping / Consignee Address (Ship-To)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <input
                    type="text"
                    value={customerShippingAddress}
                    onChange={(e) => setCustomerShippingAddress(e.target.value)}
                    placeholder="Shipping Street Address / Warehouse"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerShippingCity}
                    onChange={(e) => setCustomerShippingCity(e.target.value)}
                    placeholder="City"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs focus:outline-none"
                  />
                  <input
                    type="text"
                    maxLength={6}
                    value={customerShippingPincode}
                    onChange={(e) => setCustomerShippingPincode(e.target.value)}
                    placeholder="Pincode"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Line Items Master Table */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" />
              Line Items &amp; Products
            </h3>
            <button
              type="button"
              onClick={handleAddItemRow}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>

          {/* Items Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3 min-w-[200px]">Item Description</th>
                  <th className="py-2.5 px-3 w-28">HSN/SAC</th>
                  <th className="py-2.5 px-3 w-24">Qty &amp; UOM</th>
                  <th className="py-2.5 px-3 w-28 text-right">Rate ({currency})</th>
                  <th className="py-2.5 px-3 w-20 text-center">Disc %</th>
                  <th className="py-2.5 px-3 w-24 text-center">GST %</th>
                  <th className="py-2.5 px-3 w-32 text-right">Total ({currency})</th>
                  <th className="py-2.5 px-2 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => {
                  const qty = parseFloat(item.quantity) || 0;
                  const rate = parseFloat(item.rate) || 0;
                  const discPct = parseFloat(item.discountPercent) || 0;
                  const gstRate = (isBillOfSupply || isExportWithLUT) ? 0 : (parseFloat(item.gstRate) || 0);
                  const lineTaxable = (qty * rate) - ((qty * rate) * (discPct / 100));
                  const lineTotal = lineTaxable * (1 + (gstRate / 100));

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="py-2.5 px-3 text-center text-slate-400 font-bold">{idx + 1}</td>
                      <td className="py-2.5 px-3 space-y-1">
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItemRow(idx, 'name', e.target.value)}
                          placeholder="Item Name / Service description"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-medium focus:outline-none focus:border-indigo-500"
                          required
                        />
                        {savedItems.length > 0 && (
                          <select
                            onChange={(e) => handleSelectItemCatalog(idx, e.target.value)}
                            className="text-[10px] text-slate-500 bg-transparent focus:outline-none cursor-pointer font-medium"
                          >
                            <option value="">Select from catalog master...</option>
                            {savedItems.map(i => (
                              <option key={i.id} value={i.id}>
                                {i.name} ({currency} {i.price} {i.itemType === 'SERVICE' ? '• Service' : `• Stock: ${i.currentStock !== undefined ? i.currentStock : 0} ${i.uom || 'Pcs'}`})
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={item.hsnCode}
                          onChange={(e) => updateItemRow(idx, 'hsnCode', e.target.value)}
                          placeholder="HSN"
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-mono text-center focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0.001"
                            step="any"
                            value={item.quantity}
                            onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)}
                            className="w-14 px-1.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold text-center focus:outline-none"
                          />
                          <select
                            value={item.uom}
                            onChange={(e) => updateItemRow(idx, 'uom', e.target.value)}
                            className="px-1 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 focus:outline-none"
                          >
                            {UOM_OPTIONS.map(u => (
                              <option key={u} value={u}>{u}</option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.rate}
                          onChange={(e) => updateItemRow(idx, 'rate', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 font-bold text-right focus:outline-none font-mono"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discountPercent}
                          onChange={(e) => updateItemRow(idx, 'discountPercent', e.target.value)}
                          placeholder="0"
                          className="w-full px-1.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-center focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {isBillOfSupply || isExportWithLUT ? (
                          <span className="text-slate-400 font-bold">0% (Exempt)</span>
                        ) : (
                          <select
                            value={item.gstRate}
                            onChange={(e) => updateItemRow(idx, 'gstRate', Number(e.target.value))}
                            className="w-full px-1 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-800 font-bold focus:outline-none text-center"
                          >
                            {applicableGstRates.map(r => (
                              <option key={r} value={r}>{r}%</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 font-mono">
                        {currency} {lineTotal.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          disabled={items.length <= 1}
                          className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 transition-colors"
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

          {/* Items Mobile Card View */}
          <div className="lg:hidden space-y-4">
            {items.map((item, idx) => {
              const qty = parseFloat(item.quantity) || 0;
              const rate = parseFloat(item.rate) || 0;
              const discPct = parseFloat(item.discountPercent) || 0;
              const gstRate = (isBillOfSupply || isExportWithLUT) ? 0 : (parseFloat(item.gstRate) || 0);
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
                        <option value="">Select from catalog master...</option>
                        {savedItems.map(i => (
                          <option key={i.id} value={i.id}>
                            {i.name} ({currency} {i.price} {i.itemType === 'SERVICE' ? '• Service' : `• Stock: ${i.currentStock !== undefined ? i.currentStock : 0} ${i.uom || 'Pcs'}`})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        value={item.quantity}
                        onChange={(e) => updateItemRow(idx, 'quantity', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Unit of Measure</label>
                      <select
                        value={item.uom}
                        onChange={(e) => updateItemRow(idx, 'uom', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs focus:outline-none"
                      >
                        {UOM_OPTIONS.map(u => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Rate ({currency})</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={item.rate}
                        onChange={(e) => updateItemRow(idx, 'rate', e.target.value)}
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs font-bold text-right focus:outline-none font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">Disc %</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={item.discountPercent}
                        onChange={(e) => updateItemRow(idx, 'discountPercent', e.target.value)}
                        placeholder="0"
                        className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-xs text-center focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">GST %</label>
                      {isBillOfSupply || isExportWithLUT ? (
                        <input
                          type="text"
                          value="0% (Exempt)"
                          readOnly
                          className="w-full px-1 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs text-center font-bold"
                        />
                      ) : (
                        <select
                          value={item.gstRate}
                          onChange={(e) => updateItemRow(idx, 'gstRate', Number(e.target.value))}
                          className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold text-center focus:outline-none"
                        >
                          {applicableGstRates.map(r => (
                            <option key={r} value={r}>{r}%</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-xs">
                    <span className="text-slate-500 font-semibold">Total:</span>
                    <span className="font-extrabold text-slate-900 font-mono text-sm">
                      {currency} {lineTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* E-Way Bill Advisory Banner (EWB-01) */}
        {grandTotal >= 50000 && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <span className="text-xl">🚚</span>
              <div>
                <span className="font-extrabold text-amber-950">E-Way Bill Advisory (Rule 138): </span>
                Invoice value is <strong className="font-mono">{currency} {grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong> (≥ ₹50,000 threshold). Generating an E-Way Bill on the GST Portal is mandatory before transporting goods.
              </div>
            </div>
            {!showTransportFields && (
              <button
                type="button"
                onClick={() => setShowTransportFields(true)}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex-shrink-0 transition-colors shadow-xs"
              >
                + Fill Transport Details
              </button>
            )}
          </div>
        )}

        {/* Section 3: Transport & E-Way Bill Consignment Details */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Truck className="w-4 h-4 text-indigo-600" />
              Transport &amp; E-Way Bill Details (Optional)
            </h3>
            <button
              type="button"
              onClick={() => setShowTransportFields(!showTransportFields)}
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800"
            >
              {showTransportFields ? '▲ Hide Details' : '▼ Add E-Way Bill / Transport'}
            </button>
          </div>

          {showTransportFields && (
            <div className="space-y-4 text-xs animate-fadeIn">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Vehicle Number</label>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => setVehicleNumber(e.target.value)}
                    placeholder="e.g. MH04AB1234"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Vehicle Type</label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none"
                  >
                    <option value="R">Regular Vehicle</option>
                    <option value="O">Over Dimensional Cargo (ODC)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Transport Mode</label>
                  <select
                    value={transMode}
                    onChange={(e) => setTransMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none"
                  >
                    <option value="1">1 - Road</option>
                    <option value="2">2 - Rail</option>
                    <option value="3">3 - Air</option>
                    <option value="4">4 - Ship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Approx Distance (KM)</label>
                  <input
                    type="number"
                    min="1"
                    value={transDistance}
                    onChange={(e) => setTransDistance(e.target.value)}
                    placeholder="e.g. 150"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Transporter Name</label>
                  <input
                    type="text"
                    value={transporterName}
                    onChange={(e) => setTransporterName(e.target.value)}
                    placeholder="e.g. VRL Logistics"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Transporter ID (15-Digit GSTIN)</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={transporterId}
                    onChange={(e) => setTransporterId(e.target.value)}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono uppercase focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">L.R. / Consignment Note No</label>
                  <input
                    type="text"
                    value={lrNumber}
                    onChange={(e) => setLrNumber(e.target.value)}
                    placeholder="e.g. LR-99881122"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Section 4: Inventory Stock Deduction & Notes */}
        <div className="bg-indigo-50/60 p-4 rounded-2xl border border-indigo-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <label className="flex items-center gap-2.5 cursor-pointer font-bold text-indigo-950">
            <input
              type="checkbox"
              checked={reduceStock}
              onChange={(e) => setReduceStock(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
            />
            <span>
              {invoiceType === 'PURCHASE_BILL'
                ? '📥 Automatically ADD items quantity to Inventory Stock (Inward Supply)'
                : '📦 Automatically deduct items quantity from Inventory Stock'}
            </span>
          </label>
          <span className="text-[11px] text-indigo-700 font-semibold">
            {invoiceType === 'PURCHASE_BILL'
              ? (reduceStock ? '✓ Stock will be credited upon inward bill creation' : 'Stock addition skipped')
              : (reduceStock ? '✓ Live stock deduction active upon invoice generation' : 'Stock deduction skipped')}
          </span>
        </div>

        {/* Section 5: Notes & Terms */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Notes &amp; Bank Remarks</h4>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Thanks for your business! Payment due in 15 days."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500 leading-relaxed resize-none"
            />
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">Terms &amp; Conditions</h4>
            <textarea
              rows={4}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              placeholder="1. Goods once sold will not be taken back."
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500 leading-relaxed resize-none"
            />
          </div>
        </div>

        {/* Section 5: Real-Time Tax Split Summary & Payment Status */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between gap-6">
          <div className="space-y-4 max-w-md">
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tax Calculation Type</h4>
              <div className={`p-3 rounded-xl border text-xs font-bold ${
                isBillOfSupply || isExportWithLUT
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : isIntraState && !isExport
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800' 
                  : 'bg-purple-50 border-purple-200 text-purple-800'
              }`}>
                {isBillOfSupply
                  ? 'Bill of Supply (Zero Tax - Composition / Exempt Goods)'
                  : isExportWithLUT
                  ? 'Export Under LUT / Bond (Zero-Rated Supply - 0% Tax)'
                  : isIntraState && !isExport
                  ? 'Intra-State Transaction (CGST 50% + SGST 50%)' 
                  : 'Inter-State Transaction (IGST 100%)'}
              </div>
              <p className="text-[11px] text-slate-500">
                Seller State: {businessStateCode} | Customer State: {customerStateCode}
              </p>
            </div>

            {/* Initial Payment Status Selector */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
                Initial Payment Status
              </h4>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaymentStatus('UNPAID');
                    setCustomPaidAmount('');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    paymentStatus === 'UNPAID'
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Unpaid (Pending)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentStatus('PAID');
                    setCustomPaidAmount('');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    paymentStatus === 'PAID'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Paid in Full
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentStatus('PARTIALLY PAID');
                    if (!customPaidAmount) setCustomPaidAmount(String(Math.round(grandTotal / 2)));
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    paymentStatus === 'PARTIALLY PAID'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Partially Paid
                </button>
              </div>

              {paymentStatus === 'PARTIALLY PAID' && (
                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-900">Amount Received ({currency}):</span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      max={grandTotal}
                      value={customPaidAmount}
                      onChange={(e) => setCustomPaidAmount(e.target.value)}
                      placeholder="0"
                      className="w-28 px-2 py-1 rounded-lg bg-white border border-blue-300 text-right font-bold text-slate-900 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-bold text-blue-800 border-t border-blue-100 pt-1">
                    <span>Remaining Balance Due:</span>
                    <span>{currency} {Math.max(0, grandTotal - (parseFloat(customPaidAmount) || 0)).toLocaleString('en-IN')}.00</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="w-full sm:w-72 space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Gross Subtotal:</span>
              <span className="font-semibold text-slate-900 font-mono">{currency} {rawSubtotal.toFixed(2)}</span>
            </div>

            <div className="flex items-center justify-between text-slate-700 py-1">
              <span>Flat Discount ({currency}):</span>
              <input
                type="number"
                min="0"
                step="1"
                value={flatDiscount}
                onChange={(e) => setFlatDiscount(e.target.value)}
                placeholder="0"
                className="w-24 px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-right font-bold text-slate-900 focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>

            <div className="flex justify-between text-slate-600 font-bold border-t border-slate-100 pt-1">
              <span>Net Taxable Subtotal:</span>
              <span className="text-indigo-600 font-mono">{currency} {subtotal.toFixed(2)}</span>
            </div>

            {!isBillOfSupply && !isExportWithLUT && (
              isIntraState && !isExport ? (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST Total:</span>
                    <span className="font-semibold text-slate-900 font-mono">{currency} {totalCgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST Total:</span>
                    <span className="font-semibold text-slate-900 font-mono">{currency} {totalSgst.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <span>IGST Total:</span>
                  <span className="font-semibold text-slate-900 font-mono">{currency} {totalIgst.toFixed(2)}</span>
                </div>
              )
            )}

            {roundOff !== 0 && (
              <div className="flex justify-between text-slate-500">
                <span>Round Off:</span>
                <span className="font-mono">{currency} {roundOff.toFixed(2)}</span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-slate-900">
              <span>Grand Total:</span>
              <span className="text-indigo-600 font-mono">{currency} {grandTotal.toLocaleString('en-IN')}.00</span>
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
            {saving ? 'Generating...' : `Save & Issue ${INVOICE_TYPES.find(t => t.id === invoiceType)?.label || 'Document'}`}
          </button>
        </div>

      </form>

    </div>
  );
}
