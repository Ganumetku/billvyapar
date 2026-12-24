import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getCachedWorkspaceData } from '../services/api';
import SEO from '../components/SEO';
import LiveInvoicePreview from '../components/LiveInvoicePreview';
import HsnAutocompleteInput from '../components/HsnAutocompleteInput';
import { generateInvoicePDFLazy } from '../utils/pdfLoader';
import { INDIAN_GST_STATES } from '../utils/gstStateCodes';
import { toLocalISODate, localISODateAfterDays } from '../utils/localDate';
import { getApplicableGstRates, isLegacyGstRate, validateCustomGstRate } from '../utils/gstCalculator';
import {
  GST_CALC_PREFILL_STORAGE_KEY,
  INTER_STATE_HINT_MESSAGE,
  parseInvoicePrefillParams,
  clearInvoicePrefillSession,
  resolvePrefillCustomerState,
  evaluatePlaceOfSupplyTaxMode
} from '../utils/gstCalculatorTool';
import {
  BILL_COPY_OPTIONS,
  REEXPORT_MODIFIED_BILL_MESSAGE,
  getStoredBillCopyLabel,
  saveStoredBillCopyLabel,
  hasInvoicePayloadChanged,
  validateRule46Warnings,
  formatDateDDMMYYYY
} from '../utils/invoiceRule46';
import { THERMAL_WIDTHS, printThermalReceipt, printA4Invoice } from '../utils/thermalReceipt';
import { 
  FilePlus, 
  User, 
  Building2, 
  Calendar, 
  Plus, 
  Trash2, 
  Save, 
  AlertCircle, 
  AlertTriangle,
  CheckCircle2, 
  Info,
  ArrowLeft,
  Truck,
  Lock,
  Search,
  X,
  Phone,
  Mail,
  MapPin,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  Tag,
  Share2,
  Printer,
  Sparkles,
  Zap,
  Eye,
  SlidersHorizontal,
  Download,
  ShieldCheck
} from 'lucide-react';

const UOM_OPTIONS = ['Pcs', 'Kg', 'Mtr', 'Box', 'Hrs', 'Set', 'Nos', 'Ltr', 'Sq.Ft', 'Pack'];

const INVOICE_TYPES = [
  { id: 'TAX_INVOICE', label: 'Tax Invoice', badge: 'GST B2B/B2C' },
  { id: 'BILL_OF_SUPPLY', label: 'Bill of Supply', badge: '0% / Exempt' },
  { id: 'PROFORMA_INVOICE', label: 'Estimate / Quotation', badge: 'Draft' },
  { id: 'CREDIT_NOTE', label: 'Credit Note', badge: 'Return' },
  { id: 'DEBIT_NOTE', label: 'Debit Note', badge: 'Addition' },
  { id: 'EXPORT_INVOICE', label: 'Export Invoice', badge: 'LUT / Forex' }
];

export default function CreateInvoice() {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth() || {};
  const currentUser = auth.currentUser || auth.user;

  const duplicateFrom = location.state?.duplicateFrom;
  const preselectedCustomer = location.state?.preselectedCustomer;

  // View Mode for Mobile (Form vs Live Preview)
  const [activeTab, setActiveTab] = useState('form'); // 'form' | 'preview'

  // Guest Billing State & Account Prompt Modal
  const [showGuestPrompt, setShowGuestPrompt] = useState(false);
  const [lastCreatedInvoice, setLastCreatedInvoice] = useState(null);
  const [showShopDetails, setShowShopDetails] = useState(!currentUser);

  const initialCache = useMemo(() => {
    const cached = getCachedWorkspaceData();
    let guestProf = null;
    try {
      const raw = localStorage.getItem('gstbillo_guest_profile');
      if (raw) guestProf = JSON.parse(raw);
    } catch (e) {}
    const initialProf =
      (cached.profile && cached.profile.businessName)
        ? cached.profile
        : (guestProf || {
            businessName: '',
            tradeName: '',
            phone: '',
            gstin: '',
            addressLine1: '',
            city: '',
            stateCode: '',
            stateName: '',
            pincode: '',
            upiId: '',
            defaultTerms: 'Goods once sold will not be taken back.'
          });
    const year = new Date().getFullYear();
    const initialNum = `INV-${year}-${String((cached.invoices?.length || 0) + 1).padStart(4, '0')}`;
    return { ...cached, initialProf, initialNum };
  }, []);

  // Loading & Reference Data (render desk immediately from cache, sync in background)
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedCustomers, setSavedCustomers] = useState(initialCache.customers);
  const [savedItems, setSavedItems] = useState(initialCache.items);
  const [businessProfile, setBusinessProfile] = useState(initialCache.initialProf);
  const [subStatus, setSubStatus] = useState(initialCache.subscription);
  const invoiceNumberEditedRef = useRef(false);
  const userTouchedTermsRef = useRef(false);
  const userTouchedStateRef = useRef(false);

  // Billing Mode: 'CASH' (Walk-in quick bill) vs 'CREDIT' (Party selected)
  const [billingMode, setBillingMode] = useState('CREDIT'); // 'CREDIT' | 'CASH'

  // Invoice Meta
  const [invoiceType, setInvoiceType] = useState('TAX_INVOICE');
  const [billCopyLabel, setBillCopyLabel] = useState(() => getStoredBillCopyLabel());
  const [currency, setCurrency] = useState('INR');
  const [invoiceNumber, setInvoiceNumber] = useState(initialCache.initialNum);
  const [invoiceDate, setInvoiceDate] = useState(() => toLocalISODate());
  const [dueDate, setDueDate] = useState(() => localISODateAfterDays(15));
  const applicableRates = useMemo(() => getApplicableGstRates(invoiceDate), [invoiceDate]);

  // Customer / Party Details
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('');
  const [customerPincode, setCustomerPincode] = useState('');
  const [customerStateCode, setCustomerStateCode] = useState(initialCache.initialProf.stateCode || '27');
  const [customerStateName, setCustomerStateName] = useState(initialCache.initialProf.stateName || 'Maharashtra');
  const [prefillSupplyIntent, setPrefillSupplyIntent] = useState('');

  // Party Search Dropdown
  const [partySearchQuery, setPartySearchQuery] = useState('');
  const [isPartySearchOpen, setIsPartySearchOpen] = useState(false);
  const partyDropdownRef = useRef(null);

  // Line Items
  const [items, setItems] = useState([
    { id: '1', name: '', hsnCode: '', quantity: 1, rate: '', discountPercent: 0, uom: 'Pcs', gstRate: 18 }
  ]);
  const [flatDiscount, setFlatDiscount] = useState(0);

  // Payment Tracking
  const [paymentStatus, setPaymentStatus] = useState('PAID'); // 'PAID' | 'UNPAID' | 'PARTIALLY PAID'
  const [customPaidAmount, setCustomPaidAmount] = useState('');

  // Advanced Fields Collapsible Accordion
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [reduceStock, setReduceStock] = useState(true);
  const [notes, setNotes] = useState('');
  const [terms, setTerms] = useState(initialCache.initialProf.defaultTerms || 'Goods once sold will not be taken back.');

  // Transport & e-Way Bill Fields
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [transporterName, setTransporterName] = useState('');
  const [transporterId, setTransporterId] = useState('');
  const [lrNumber, setLrNumber] = useState('');
  const [transDistance, setTransDistance] = useState('');
  const [transMode, setTransMode] = useState('1');
  const [vehicleType, setVehicleType] = useState('R');

  // Export Specific Fields
  const [exportType, setExportType] = useState('LUT');
  const [portOfLoading, setPortOfLoading] = useState('');
  const [countryOfDestination, setCountryOfDestination] = useState('');
  const [shippingBillNo, setShippingBillNo] = useState('');
  const [shippingBillDate, setShippingBillDate] = useState('');

  // Credit / Debit Note Specific Fields
  const [originalInvoiceNo, setOriginalInvoiceNo] = useState('');
  const [originalInvoiceDate, setOriginalInvoiceDate] = useState('');
  const [reasonForNote, setReasonForNote] = useState('Sales Return');

  // Status & Messages
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reexportConflictMsg, setReexportConflictMsg] = useState('');
  const [pendingRule46Action, setPendingRule46Action] = useState(null);
  const [queuedActionAfterSwitch, setQueuedActionAfterSwitch] = useState(null);
  const [lastExportAction, setLastExportAction] = useState(null);
  const [printChoiceInvoice, setPrintChoiceInvoice] = useState(null);
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem('gstbillo_lang') === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });
  const mobileActionAlertRef = useRef(null);

  useEffect(() => {
    const handleLangEvent = (e) => {
      if (e.detail?.lang === 'hi' || e.detail?.lang === 'en') {
        setLang(e.detail.lang);
      }
    };
    window.addEventListener('gstbillo_lang_change', handleLangEvent);
    return () => window.removeEventListener('gstbillo_lang_change', handleLangEvent);
  }, []);

  // Close party dropdown on click outside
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
      return;
    }

    setSelectedCustomerId(cust.id || '');
    setCustomerName(cust.name || '');
    setCustomerGstin(cust.gstin || '');
    setCustomerStateCode(cust.stateCode || businessProfile?.stateCode || '27');
    setCustomerStateName(cust.stateName || businessProfile?.stateName || 'Maharashtra');
    setCustomerPhone(cust.phone || '');
    setCustomerEmail(cust.email || '');
    setCustomerAddress(cust.addressLine1 || '');
    setCustomerCity(cust.city || '');
    setCustomerPincode(cust.pincode || '');
    setIsPartySearchOpen(false);
  };

  const applyShopState = (updated, stateCode) => {
    const found = INDIAN_GST_STATES.find((s) => s.code === stateCode);
    if (!found) return;
    const previousShopState = businessProfile?.stateCode || '';
    updated.stateCode = found.code;
    updated.stateName = found.name;
    if (!userTouchedStateRef.current && !customerGstin && (!previousShopState || customerStateCode === previousShopState)) {
      setCustomerStateCode(found.code);
      setCustomerStateName(found.name);
    }
  };

  const handleUpdateGuestProfile = (field, value) => {
    const updated = {
      ...(businessProfile || {}),
      [field]: value
    };
    if (field === 'businessName') updated.tradeName = value;
    if (field === 'stateCode') applyShopState(updated, value);
    if (field === 'gstin' && value.length >= 2) applyShopState(updated, value.substring(0, 2));
    setBusinessProfile(updated);
    try {
      localStorage.setItem('gstbillo_guest_profile', JSON.stringify(updated));
    } catch (e) {}
  };

  useEffect(() => {
    // Apply immediate prefill/duplicate synchronously on mount so URL params and forms appear instantly
    const activeBizStateCode = initialCache.initialProf.stateCode || '27';
    if (preselectedCustomer) {
      applyCustomer(preselectedCustomer);
    } else if (duplicateFrom) {
      if (duplicateFrom.invoiceType) setInvoiceType(duplicateFrom.invoiceType);
      if (duplicateFrom.currency) setCurrency(duplicateFrom.currency);
      if (duplicateFrom.invoiceDate) setInvoiceDate(duplicateFrom.invoiceDate);
      if (duplicateFrom.customer) applyCustomer(duplicateFrom.customer);
      if (duplicateFrom.items && Array.isArray(duplicateFrom.items)) {
        setItems(duplicateFrom.items.map((i, idx) => ({
          id: String(idx + 1),
          name: i.name || '',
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
    } else {
      let sessionRaw = null;
      try {
        sessionRaw = sessionStorage.getItem(GST_CALC_PREFILL_STORAGE_KEY);
      } catch (e) {}
      const calcPrefill = parseInvoicePrefillParams(location.search, sessionRaw);
      if (calcPrefill) {
        userTouchedStateRef.current = true;
        setInvoiceType('TAX_INVOICE');
        setItems([{
          id: '1',
          name: '',
          hsnCode: calcPrefill.hsnCode || '',
          quantity: calcPrefill.quantity || 1,
          rate: calcPrefill.hsnCode && !calcPrefill.rate ? '' : calcPrefill.rate,
          discountPercent: 0,
          uom: 'Pcs',
          gstRate: calcPrefill.gstRate,
          isCustomGst: calcPrefill.isCustomGst
        }]);
        const resolvedState = resolvePrefillCustomerState(calcPrefill, {
          stateCode: activeBizStateCode,
          stateName: initialCache.initialProf.stateName || 'Maharashtra'
        });
        if (resolvedState) {
          setCustomerStateCode(resolvedState.stateCode);
          setCustomerStateName(resolvedState.stateName);
          setPrefillSupplyIntent(resolvedState.supplyIntent === 'inter' ? 'inter' : '');
        }
        if (resolvedState?.needsStateSelection) {
          setBillingMode('CREDIT');
        }
        clearInvoicePrefillSession();
        if (location.search) {
          navigate('/invoices/new', { replace: true });
        }
      }
    }

    async function loadInitialData() {
      try {
        const [profileRes, custRes, itemRes, nextNumRes, subRes] = await Promise.all([
          api.get('/profile'),
          api.get('/customers'),
          api.get('/items'),
          api.get('/invoices/next-number'),
          api.get('/subscription/status')
        ]);

        if (subRes.data?.success) setSubStatus(subRes.data.data);
        if (profileRes.data?.success && profileRes.data?.data && profileRes.data.data.businessName) {
          const prof = profileRes.data.data;
          setBusinessProfile(prof);
          if (!preselectedCustomer && !duplicateFrom && !userTouchedStateRef.current) {
            setCustomerStateCode(prof.stateCode || '27');
            setCustomerStateName(prof.stateName || 'Maharashtra');
          }
          if (!duplicateFrom?.terms && !userTouchedTermsRef.current) {
            setTerms(prof.defaultTerms || 'Goods once sold will not be taken back.');
          }
        }

        if (custRes.data?.success) setSavedCustomers(custRes.data.data || []);
        if (itemRes.data?.success) setSavedItems(itemRes.data.data || []);
        if (nextNumRes.data?.success && !invoiceNumberEditedRef.current) {
          setInvoiceNumber(nextNumRes.data.nextInvoiceNumber);
        }
      } catch (err) {
        console.error('Error loading initial invoice data:', err);
      }
    }

    loadInitialData();
  }, []);

  const handleGstinChange = (val) => {
    const uppercaseVal = val.toUpperCase().trim();
    setCustomerGstin(uppercaseVal);
    if (uppercaseVal.length >= 2) {
      const prefix = uppercaseVal.substring(0, 2);
      const foundState = INDIAN_GST_STATES.find(s => s.code === prefix);
      if (foundState) {
        setCustomerStateCode(foundState.code);
        setCustomerStateName(foundState.name);
      }
    }
  };

  const handleAddItemRow = () => {
    setItems(prev => [
      ...prev,
      { 
        id: String(Date.now()), 
        name: '', 
        hsnCode: '', 
        quantity: 1, 
        rate: '',
        discountPercent: 0, 
        uom: 'Pcs', 
        gstRate: invoiceType === 'BILL_OF_SUPPLY' ? 0 : 18 
      }
    ]);
  };

  const handleSelectItem = (index, itemObj) => {
    setItems(prev => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        name: itemObj.name || copy[index].name,
        hsnCode: itemObj.hsnCode || copy[index].hsnCode,
        rate: itemObj.price || copy[index].rate,
        gstRate: invoiceType === 'BILL_OF_SUPPLY' ? 0 : (itemObj.gstRate !== undefined ? itemObj.gstRate : copy[index].gstRate),
        uom: itemObj.uom || copy[index].uom
      };
      return copy;
    });
  };

  const removeItemRow = (index) => {
    if (items.length <= 1) {
      setItems([{ id: '1', name: '', hsnCode: '', quantity: 1, rate: '', discountPercent: 0, uom: 'Pcs', gstRate: 18 }]);
      return;
    }
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const updateItemRow = (index, field, value) => {
    setItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  // Real-Time Tax Calculations
  const businessStateCode = businessProfile?.stateCode || customerStateCode;
  const {
    isBillOfSupply,
    isExport,
    isExportWithLUT,
    taxPendingState,
    isIntraState
  } = evaluatePlaceOfSupplyTaxMode({
    invoiceType,
    exportType,
    businessStateCode,
    customerStateCode
  });

  let rawSubtotal = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  const calculatedItems = items.map(item => {
    const qty = parseFloat(item.quantity) || 0;
    const rate = parseFloat(item.rate) || 0;
    const discPct = parseFloat(item.discountPercent) || 0;
    const gstRate = (isBillOfSupply || isExportWithLUT) ? 0 : (parseFloat(item.gstRate) || 0);

    const baseGross = qty * rate;
    const discAmount = Math.round((baseGross * (discPct / 100)) * 100) / 100;
    const taxableValue = Math.max(0, Math.round((baseGross - discAmount) * 100) / 100);
    rawSubtotal += taxableValue;

    const totalTaxForLine = taxPendingState
      ? 0
      : Math.round(taxableValue * (gstRate / 100) * 100) / 100;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (!isBillOfSupply && !isExportWithLUT && !taxPendingState) {
      if (isIntraState && !isExport) {
        cgst = Math.round((totalTaxForLine / 2) * 100) / 100;
        sgst = Math.round((totalTaxForLine / 2) * 100) / 100;
        totalCgst += cgst;
        totalSgst += sgst;
      } else {
        igst = totalTaxForLine;
        totalIgst += igst;
      }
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
  const totalTax = (isBillOfSupply || isExportWithLUT || taxPendingState)
    ? 0
    : (isIntraState && !isExport ? (totalCgst + totalSgst) : totalIgst);
  const unroundedGrandTotal = subtotal + totalTax;
  const grandTotal = Math.round(unroundedGrandTotal);
  const roundOff = Math.round((grandTotal - unroundedGrandTotal) * 100) / 100;

  const calculatedPaid = paymentStatus === 'PAID' ? grandTotal : (paymentStatus === 'PARTIALLY PAID' ? Math.min(grandTotal, parseFloat(customPaidAmount) || 0) : 0);
  const calculatedBalance = Math.max(0, grandTotal - calculatedPaid);
  const calculatedStatus = calculatedPaid >= grandTotal ? 'PAID' : (calculatedPaid > 0 ? 'PARTIALLY PAID' : 'UNPAID');

  // Filtered party list for smart dropdown
  const filteredParties = savedCustomers.filter(c => {
    if (!partySearchQuery.trim()) return true;
    const q = partySearchQuery.toLowerCase();
    return (c.name && c.name.toLowerCase().includes(q)) || (c.phone && c.phone.includes(q)) || (c.gstin && c.gstin.toLowerCase().includes(q));
  });

  const reportFormError = (message) => {
    setError(message);
    setActiveTab('form');
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const exportInvoiceByAction = async (actionAfterSave, payload) => {
    const docNum = payload?.invoiceNumber || invoiceNumber;
    const docType = payload?.invoiceType || invoiceType;
    if (actionAfterSave === 'download_pdf') {
      const doc = await generateInvoicePDFLazy(payload);
      doc.save(`${docType}_${docNum}.pdf`);
    } else if (actionAfterSave === 'whatsapp') {
      await handleWhatsAppDirect(payload);
    }
  };

  const handlePrintChoice = async (format) => {
    const inv = printChoiceInvoice;
    if (!inv) return;
    try {
      if (format === 'a4') {
        await printA4Invoice(inv, generateInvoicePDFLazy);
      } else {
        await printThermalReceipt(inv, format);
      }
    } catch (err) {
      setError(err?.message || 'Could not open the print window.');
    }
  };

  const closePrintChoice = () => {
    setPrintChoiceInvoice(null);
    if (!currentUser) setShowGuestPrompt(true);
  };

  const buildCurrentInvoicePayload = (effectiveCustomerName) => {
    const effectiveBusiness = businessProfile || {
      businessName: '',
      tradeName: '',
      phone: '',
      gstin: '',
      addressLine1: '',
      city: '',
      stateCode: '',
      stateName: '',
      pincode: '',
      upiId: '',
      defaultTerms: 'Goods once sold will not be taken back.'
    };

    return {
      invoiceNumber,
      invoiceDate,
      dueDate,
      invoiceType,
      billCopyLabel: invoiceType === 'TAX_INVOICE' ? billCopyLabel : '',
      currency,
      isIntraState: Boolean(isIntraState),
      business: effectiveBusiness,
      customer: {
        id: selectedCustomerId || '',
        name: effectiveCustomerName,
        gstin: customerGstin.trim().toUpperCase(),
        phone: customerPhone.trim(),
        email: customerEmail.trim().toLowerCase(),
        addressLine1: customerAddress.trim(),
        city: customerCity.trim(),
        stateCode: customerStateCode,
        stateName: customerStateName,
        pincode: customerPincode.trim()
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
      reduceStock,
      notes,
      terms,
      transport: {
        vehicleNumber: vehicleNumber.trim().toUpperCase(),
        transporterName: transporterName.trim(),
        transporterId: transporterId.trim().toUpperCase(),
        transDistance: transDistance.trim(),
        transMode,
        vehicleType,
        lrNumber: lrNumber.trim()
      },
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
      } : null
    };
  };

  // Save Invoice API
  const handleSaveInvoice = async (actionAfterSave = 'redirect', options = {}) => {
    setError('');
    setSuccess('');
    setReexportConflictMsg('');

    const effectiveCustomerName = billingMode === 'CASH'
      ? (customerName.trim() || 'Cash Sale')
      : customerName.trim();

    if (!effectiveCustomerName) {
      reportFormError('Please enter Customer / Party Name (Section 1)');
      return;
    }

    const validItems = items.filter(i => i.name && i.name.trim());
    if (validItems.length === 0) {
      reportFormError('Please enter at least 1 Item Name (Section 2)');
      return;
    }

    if (!String(businessProfile?.businessName || '').trim()) {
      setShowShopDetails(true);
      reportFormError('Please enter your Shop / Business Name (Your Shop Details)');
      return;
    }

    if (invoiceType === 'TAX_INVOICE' && !businessProfile?.stateCode) {
      setShowShopDetails(true);
      reportFormError('Please select your Shop State (Your Shop Details) — GST type depends on it');
      return;
    }

    if (taxPendingState) {
      reportFormError(INTER_STATE_HINT_MESSAGE);
      setBillingMode('CREDIT');
      if (typeof document !== 'undefined') {
        setTimeout(() => {
          const el = document.querySelector('[data-rule46-field="placeOfSupply"]');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (typeof el.focus === 'function') el.focus();
          }
        }, 80);
      }
      return;
    }

    const candidatePayload = buildCurrentInvoicePayload(effectiveCustomerName);

    // If this exact bill number was already saved in this session, check whether anything changed
    if (
      lastCreatedInvoice &&
      lastCreatedInvoice.invoiceNumber === invoiceNumber &&
      ['download_pdf', 'whatsapp', 'print', 'save'].includes(actionAfterSave)
    ) {
      if (hasInvoicePayloadChanged(candidatePayload, lastCreatedInvoice)) {
        setReexportConflictMsg(REEXPORT_MODIFIED_BILL_MESSAGE);
        setActiveTab('form');
        if (mobileActionAlertRef.current && typeof window !== 'undefined' && window.innerWidth < 1024) {
          setTimeout(() => {
            mobileActionAlertRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 50);
        }
        return;
      }

      if (['download_pdf', 'whatsapp', 'print'].includes(actionAfterSave)) {
        if (!options.skipRule46Warnings) {
          const rule46Warnings = validateRule46Warnings({
            invoiceType,
            business: candidatePayload.business,
            customer: candidatePayload.customer,
            items,
            subtotal,
            lang
          });
          if (rule46Warnings.length > 0) {
            setPendingRule46Action({ actionAfterSave, warnings: rule46Warnings });
            return;
          }
        }
        try {
          setSaving(true);
          await exportInvoiceByAction(actionAfterSave, lastCreatedInvoice);
          setSuccess(`Bill #${invoiceNumber} already saved — exported again! Click "+ New Bill" to create a new invoice.`);
          if (!currentUser) {
            setShowGuestPrompt(true);
          }
        } catch (exportErr) {
          console.error('Export error:', exportErr);
          reportFormError('Failed to generate PDF: ' + (exportErr?.message || 'Unknown error'));
        } finally {
          setSaving(false);
        }
        return;
      }
    }

    if (!options.skipRule46Warnings) {
      const rule46Warnings = validateRule46Warnings({
        invoiceType,
        business: candidatePayload.business,
        customer: candidatePayload.customer,
        items,
        subtotal,
        lang
      });
      if (rule46Warnings.length > 0) {
        setPendingRule46Action({ actionAfterSave, warnings: rule46Warnings });
        return;
      }
    }

    try {
      setSaving(true);

      // Auto-save new party to directory in background if not Cash Sale
      if (billingMode !== 'CASH' && customerName.trim() && !selectedCustomerId) {
        try {
          const partyPayload = {
            name: customerName.trim(),
            gstin: customerGstin.trim().toUpperCase(),
            phone: customerPhone.trim(),
            email: customerEmail.trim().toLowerCase(),
            addressLine1: customerAddress.trim(),
            city: customerCity.trim(),
            stateCode: customerStateCode,
            stateName: customerStateName,
            pincode: customerPincode.trim()
          };
          const savedCustRes = await api.post('/customers', partyPayload);
          if (savedCustRes.data?.data?.id) {
            setSelectedCustomerId(savedCustRes.data.data.id);
          }
        } catch (e) {
          console.warn('Auto customer save skipped:', e);
        }
      }

      const invoicePayload = candidatePayload;

      const res = await api.post('/invoices', invoicePayload);

      if (res.data?.success) {
        setSuccess('Bill generated successfully!');
        setLastCreatedInvoice(invoicePayload);
        setLastExportAction(actionAfterSave);

        if (['download_pdf', 'whatsapp'].includes(actionAfterSave)) {
          try {
            await exportInvoiceByAction(actionAfterSave, invoicePayload);
          } catch (exportErr) {
            console.error('Export error:', exportErr);
            setError('Saved bill, but PDF export failed: ' + (exportErr?.message || 'Unknown error'));
          }
        }

        // For guest users, NEVER redirect to /invoices (which requires login).
        // Instead, show the friendly guest account prompt modal so their bill and download remain accessible.
        if (actionAfterSave === 'print') {
          setPrintChoiceInvoice(invoicePayload);
        } else if (!currentUser) {
          setShowGuestPrompt(true);
        } else if (actionAfterSave === 'redirect' || actionAfterSave === 'save') {
          setTimeout(() => {
            navigate('/invoices');
          }, 800);
        }
      } else {
        reportFormError(res.data?.error || 'Could not save invoice. Please check fields or click "+ New Bill".');
      }
    } catch (err) {
      reportFormError(err.response?.data?.error || err?.message || 'Failed to generate invoice. Please check fields.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadDirect = async (inv) => {
    try {
      const doc = await generateInvoicePDFLazy(inv);
      doc.save(`${inv.invoiceType || 'Invoice'}_${inv.invoiceNumber}.pdf`);
    } catch (err) {
      console.error('PDF Download Error:', err);
      alert('Failed to generate PDF: ' + (err?.message || 'Unknown error'));
    }
  };

  const handleWhatsAppDirect = async (inv) => {
    try {
      const doc = await generateInvoicePDFLazy(inv);
      const pdfBlob = doc.output('blob');
      const fileName = `${inv.invoiceType || 'Invoice'}_${inv.invoiceNumber}.pdf`;
      const pdfFile = new File([pdfBlob], fileName, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [pdfFile] })) {
        await navigator.share({
          title: `Bill #${inv.invoiceNumber}`,
          text: `Invoice #${inv.invoiceNumber} from ${inv.business?.businessName || 'Our Store'}`,
          files: [pdfFile]
        });
        return;
      }
    } catch (err) {
      console.warn('Web share skipped/failed:', err);
    }

    try {
      const doc = await generateInvoicePDFLazy(inv);
      doc.save(`${inv.invoiceType || 'Invoice'}_${inv.invoiceNumber}.pdf`);
    } catch (e) {}

    const targetPhone = (inv.customer?.phone || '').replace(/\D/g, '');
    const cleanPhone = targetPhone.length === 10 ? `91${targetPhone}` : targetPhone;
    const bizName = inv.business?.businessName || 'Our Store';
    const totalVal = (inv.grandTotal || 0).toLocaleString('en-IN');
    const balance = (inv.balanceDue || 0).toLocaleString('en-IN');
    const msg = encodeURIComponent(
      `Namaste ${inv.customer?.name || 'Customer'}!\n\nYour invoice #${inv.invoiceNumber} from *${bizName}* is ready.\n\n` +
      `*Bill Amount:* ₹${totalVal}\n` +
      (inv.balanceDue > 0 ? `*Balance Due:* ₹${balance}\n` : `*Status:* Paid in Full\n`) +
      `*Date:* ${formatDateDDMMYYYY(inv.invoiceDate)}\n\n` +
      `Thank you for doing business with us!`
    );
    const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleResetForNewBill = async () => {
    setSelectedCustomerId('');
    setCustomerName('');
    setCustomerGstin('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerAddress('');
    setCustomerCity('');
    setCustomerPincode('');
    setCustomerStateCode(businessProfile?.stateCode || '27');
    setCustomerStateName(businessProfile?.stateName || 'Maharashtra');
    setPrefillSupplyIntent('');
    setItems([{ id: '1', name: '', hsnCode: '', quantity: 1, rate: '', discountPercent: 0, uom: 'Pcs', gstRate: 18 }]);
    setFlatDiscount(0);
    setPaymentStatus('PAID');
    setCustomPaidAmount('');
    setNotes('');
    setLastCreatedInvoice(null);
    setActiveTab('form');
    try {
      invoiceNumberEditedRef.current = false;
      const res = await api.get('/invoices/next-number');
      if (res.data?.success && res.data.nextInvoiceNumber) {
        setInvoiceNumber(res.data.nextInvoiceNumber);
      }
    } catch (e) {}
    setShowGuestPrompt(false);
    setReexportConflictMsg('');
    setPendingRule46Action(null);
    setSuccess('Ready for a new bill!');
    setError('');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpToRule46Field = () => {
    const firstField = pendingRule46Action?.warnings?.[0]?.field;
    setPendingRule46Action(null);
    setActiveTab('form');
    if (firstField === 'shopAddress' || firstField === 'shopGstin') {
      setShowShopDetails(true);
    } else if (firstField === 'customerAddress' || firstField === 'customerName') {
      setBillingMode('CREDIT');
    }
    if (firstField && typeof document !== 'undefined') {
      setTimeout(() => {
        const el = document.querySelector(`[data-rule46-field="${firstField}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          if (typeof el.focus === 'function') el.focus();
        }
      }, 80);
    }
  };

  const handleContinueRule46Anyway = () => {
    const targetAction = pendingRule46Action?.actionAfterSave;
    setPendingRule46Action(null);
    if (targetAction) {
      handleSaveInvoice(targetAction, { skipRule46Warnings: true });
    }
  };

  const handleSwitchToNonGstBill = () => {
    const targetAction = pendingRule46Action?.actionAfterSave;
    setPendingRule46Action(null);
    setInvoiceType('BILL_OF_SUPPLY');
    setItems((prev) => prev.map((i) => ({ ...i, gstRate: 0 })));
    if (targetAction) setQueuedActionAfterSwitch(targetAction);
  };

  useEffect(() => {
    if (queuedActionAfterSwitch && invoiceType === 'BILL_OF_SUPPLY') {
      const action = queuedActionAfterSwitch;
      setQueuedActionAfterSwitch(null);
      handleSaveInvoice(action);
    }
  }, [queuedActionAfterSwitch, invoiceType]);

  const renderStatusAlerts = (showReexportBanner = false) => (
    <>
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {showReexportBanner && reexportConflictMsg && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-medium space-y-2 shadow-xs">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <span>{reexportConflictMsg}</span>
          </div>
          <div className="flex flex-wrap gap-2 pl-6">
            <button
              type="button"
              onClick={handleResetForNewBill}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-colors"
            >
              + New Bill
            </button>
            <Link
              to="/invoices"
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-[11px] transition-colors"
            >
              Invoices List →
            </Link>
          </div>
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}
    </>
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-3 text-slate-500 text-sm font-medium">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <span>Loading Fast Billing Desk...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-6 text-slate-900 font-sans pb-24 lg:pb-12">
      <SEO 
        title="Free Online GST Bill Generator (20-Sec Maker) | GSTBillo" 
        description="Generate free GST tax invoices & Non-GST cash memos online without signup. Auto CGST/SGST/IGST, UPI QR code, A4 PDF, thermal print & WhatsApp share."
        canonicalUrl="https://gstbillo.com/invoices/new"
        noindex={true}
      />

      {/* Top Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (currentUser ? navigate('/invoices') : navigate('/'))}
            className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
            title={currentUser ? "Back to Invoices" : "Back to Home"}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2 whitespace-nowrap">
                <Zap className="w-5 h-5 text-indigo-600 fill-indigo-600" />
                New Sale / Bill
              </h1>
              <span className="bg-emerald-50 text-emerald-700 text-[11px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                Fast 20-Sec Billing
              </span>
            </div>
            <p className="text-slate-500 text-xs mt-0.5">
              <span className="hidden lg:inline">Fill details on the left, watch your bill generate live on the right.</span>
              <span className="lg:hidden">Fill details below, then tap Live Preview to see your bill.</span>
            </p>
          </div>
        </div>

        {/* Invoice Meta Controls */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-200">
          <div className="min-w-0 flex-1 sm:flex-initial">
            <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Bill No</span>
            <input
              type="text"
              value={invoiceNumber}
              onChange={(e) => {
                invoiceNumberEditedRef.current = true;
                setInvoiceNumber(e.target.value);
              }}
              className="font-bold text-slate-900 focus:outline-none bg-transparent w-full sm:w-24 font-mono text-xs"
            />
          </div>
          <div className="h-6 w-[1px] bg-slate-200 hidden sm:block"></div>
          <div className="min-w-0 flex-1 sm:flex-initial">
            <span className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider">Bill Date</span>
            <input
              type="date"
              value={invoiceDate}
              onChange={(e) => setInvoiceDate(e.target.value)}
              className="text-slate-700 font-semibold focus:outline-none bg-transparent w-full text-xs"
            />
          </div>
          {invoiceType === 'TAX_INVOICE' && (
            <>
              <div className="h-6 w-[1px] bg-slate-200 hidden sm:block"></div>
              <div className="min-w-0 w-full sm:w-auto sm:flex-initial">
                <label
                  htmlFor="bill-copy-select"
                  className="text-slate-400 block text-[9px] font-bold uppercase tracking-wider"
                >
                  Bill copy
                </label>
                <select
                  id="bill-copy-select"
                  value={billCopyLabel}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBillCopyLabel(val);
                    saveStoredBillCopyLabel(val);
                  }}
                  className="text-slate-700 font-semibold focus:outline-none bg-transparent w-full sm:w-40 text-[11px] truncate cursor-pointer"
                >
                  {BILL_COPY_OPTIONS.map((opt) => (
                    <option key={opt.value || 'none'} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Tab Switcher (Visible only on screens < lg) */}
      <div className="flex lg:hidden bg-slate-200/70 p-1 rounded-xl gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('form')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'form' 
              ? 'bg-white text-indigo-700 shadow-xs' 
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Bill Entry</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('preview')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'preview' 
              ? 'bg-white text-indigo-700 shadow-xs' 
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Live Preview (₹{grandTotal.toLocaleString('en-IN')})</span>
        </button>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: Fast Entry Desk (Visible always on lg, or when tab === 'form') */}
        <div className={`lg:col-span-7 space-y-5 ${activeTab === 'form' ? 'block' : 'hidden lg:block'}`}>
          
          {/* Error & Success Alerts */}
          {renderStatusAlerts()}

          {/* Shop / Business Details Card (Essential for Guest Billing) */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-extrabold text-sm text-slate-900">
                    Your Shop / Business Details
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Prints on top of your invoice and generates UPI payment QR code
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowShopDetails(!showShopDetails)}
                className="text-xs text-blue-700 hover:text-blue-800 font-semibold flex items-center gap-1"
              >
                <span>{showShopDetails ? 'Hide' : 'Edit'}</span>
                {showShopDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {showShopDetails && (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Shop / Business Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={businessProfile?.businessName || ''}
                    onChange={(e) => handleUpdateGuestProfile('businessName', e.target.value)}
                    placeholder="e.g. Maa Laxmi General Store"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 outline-none font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Shop Phone
                  </label>
                  <input
                    type="tel"
                    value={businessProfile?.phone || ''}
                    onChange={(e) => handleUpdateGuestProfile('phone', e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Shop Address{' '}
                    {invoiceType === 'TAX_INVOICE' && !String(businessProfile?.addressLine1 || '').trim() && (
                      <span className="text-amber-600 font-semibold normal-case tracking-normal">
                        (GST bill par zaroori - Rule 46)
                      </span>
                    )}
                  </label>
                  <input
                    type="text"
                    data-rule46-field="shopAddress"
                    value={businessProfile?.addressLine1 || ''}
                    onChange={(e) => handleUpdateGuestProfile('addressLine1', e.target.value)}
                    placeholder="e.g. Shop 12, Main Market, MG Road"
                    className={`w-full px-3 py-2 text-xs rounded-lg border outline-none ${
                      invoiceType === 'TAX_INVOICE' && !String(businessProfile?.addressLine1 || '').trim()
                        ? 'border-amber-300 bg-amber-50/30 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                        : 'border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={businessProfile?.city || ''}
                    onChange={(e) => handleUpdateGuestProfile('city', e.target.value)}
                    placeholder="e.g. Lucknow"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    State {invoiceType === 'TAX_INVOICE' && <span className="text-rose-500">*</span>}
                  </label>
                  <select
                    data-rule46-field="shopState"
                    value={businessProfile?.stateCode || ''}
                    onChange={(e) => handleUpdateGuestProfile('stateCode', e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-lg border outline-none bg-white ${
                      invoiceType === 'TAX_INVOICE' && !businessProfile?.stateCode
                        ? 'border-amber-300 bg-amber-50/30 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                        : 'border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700'
                    }`}
                  >
                    <option value="">Select your state</option>
                    {INDIAN_GST_STATES.map((s) => (
                      <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    data-rule46-field="shopGstin"
                    value={businessProfile?.gstin || ''}
                    onChange={(e) => handleUpdateGuestProfile('gstin', e.target.value.toUpperCase())}
                    placeholder="Leave empty if Non-GST"
                    maxLength={15}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 outline-none font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    UPI ID for QR Code
                  </label>
                  <input
                    type="text"
                    value={businessProfile?.upiId || ''}
                    onChange={(e) => handleUpdateGuestProfile('upiId', e.target.value)}
                    placeholder="e.g. 9876543210@paytm"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:border-blue-700 focus:ring-1 focus:ring-blue-700 outline-none font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 1: Customer / Party Selection */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                  1
                </div>
                <h2 className="font-extrabold text-sm text-slate-900">
                  Customer / Party (Grahak)
                </h2>
              </div>

              {/* Mode Toggle: Cash vs Credit */}
              <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setBillingMode('CREDIT');
                  }}
                  className={`px-3 py-1 rounded-md transition-all ${
                    billingMode === 'CREDIT' 
                      ? 'bg-white text-indigo-700 shadow-2xs' 
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Party / Khata
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBillingMode('CASH');
                    setCustomerName('Cash Sale');
                    setCustomerGstin('');
                    setCustomerPhone('');
                    setSelectedCustomerId('');
                  }}
                  className={`px-3 py-1 rounded-md transition-all ${
                    billingMode === 'CASH' 
                      ? 'bg-white text-emerald-700 shadow-2xs' 
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  ⚡ Cash Walk-in
                </button>
              </div>
            </div>

            {billingMode === 'CREDIT' ? (
              <div className="space-y-3">
                {/* Search / Select Existing Party */}
                <div className="relative" ref={partyDropdownRef}>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      placeholder="Search party by name, phone or GSTIN..."
                      value={partySearchQuery || customerName}
                      onChange={(e) => {
                        setPartySearchQuery(e.target.value);
                        setCustomerName(e.target.value);
                        setIsPartySearchOpen(true);
                      }}
                      onFocus={() => setIsPartySearchOpen(true)}
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    {(partySearchQuery || customerName) && (
                      <button
                        type="button"
                        onClick={() => {
                          setPartySearchQuery('');
                          applyCustomer(null);
                        }}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Dropdown Results */}
                  {isPartySearchOpen && (
                    <div className="absolute z-40 left-0 right-0 mt-1 max-h-56 overflow-y-auto bg-white rounded-xl border border-slate-200 shadow-xl py-1 text-xs">
                      {filteredParties.length > 0 ? (
                        filteredParties.map(p => (
                          <div
                            key={p.id}
                            onClick={() => {
                              applyCustomer(p);
                              setPartySearchQuery('');
                            }}
                            className="px-3.5 py-2 hover:bg-indigo-50/70 cursor-pointer flex items-center justify-between border-b border-slate-50 last:border-0"
                          >
                            <div>
                              <div className="font-bold text-slate-900">{p.name}</div>
                              <div className="text-[10px] text-slate-500">
                                {p.phone ? `Phone: ${p.phone}` : ''} {p.gstin ? `• GSTIN: ${p.gstin}` : ''}
                              </div>
                            </div>
                            <span className="text-[10px] text-indigo-600 font-bold">Select →</span>
                          </div>
                        ))
                      ) : (
                        <div className="px-3 py-2 text-slate-400 text-center text-xs">
                          No saved party found. Type details below to create one instantly.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Quick Party Info Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Customer / Business Name *
                    </label>
                    <input
                      type="text"
                      data-rule46-field="customerName"
                      placeholder="e.g. Ramesh Traders"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Phone (WhatsApp)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 9876543210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      GSTIN (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="27AAAAA0000A1Z5"
                      value={customerGstin}
                      onChange={(e) => handleGstinChange(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Place of Supply (State){taxPendingState ? <span className="text-amber-600"> *</span> : ''}
                    </label>
                    <select
                      data-rule46-field="placeOfSupply"
                      value={customerStateCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setCustomerStateCode(code);
                        const s = INDIAN_GST_STATES.find(st => st.code === code);
                        setCustomerStateName(s ? s.name : '');
                      }}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none bg-white ${
                        taxPendingState
                          ? 'border-amber-400 bg-amber-50/50 ring-2 ring-amber-200 text-amber-950 font-semibold focus:ring-amber-400'
                          : 'border-slate-200 focus:ring-2 focus:ring-indigo-500'
                      }`}
                    >
                      <option value="">-- Customer ka state chunein --</option>
                      {INDIAN_GST_STATES.map(s => (
                        <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                      ))}
                    </select>
                    {taxPendingState && (
                      <p className="mt-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                        {INTER_STATE_HINT_MESSAGE}
                      </p>
                    )}
                    {!taxPendingState && prefillSupplyIntent === 'inter' && isIntraState && (
                      <p className="mt-1.5 text-[11px] font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5">
                        Same state chuna gaya hai (CGST + SGST lagega). IGST bill ke liye doosra state chunein.
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Customer Address{' '}
                      {customerGstin.trim() && (
                        <span className={customerAddress.trim() ? 'text-indigo-600' : 'text-amber-600'}>
                          (B2B Required)
                        </span>
                      )}
                    </label>
                    <input
                      type="text"
                      data-rule46-field="customerAddress"
                      placeholder={customerGstin.trim() ? 'Shop/Office No, Street, Area (Rule 46 required for B2B)' : 'Optional street/area address'}
                      value={customerAddress}
                      onChange={(e) => setCustomerAddress(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs font-medium focus:outline-none ${
                        customerGstin.trim() && !customerAddress.trim()
                          ? 'border-amber-300 bg-amber-50/30 focus:ring-2 focus:ring-amber-500'
                          : 'border-slate-200 focus:ring-2 focus:ring-indigo-500'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      City / District
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Pune"
                      value={customerCity}
                      onChange={(e) => setCustomerCity(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* Cash Walk-in View */
              <div className="bg-emerald-50/60 border border-emerald-200/70 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-xs text-emerald-950">⚡ Instant Cash Sale Mode</div>
                  <div className="text-[11px] text-emerald-700">No party ledger created. Fast billing for walk-in retail customers.</div>
                </div>
                <input
                  type="text"
                  placeholder="Optional Cust Name"
                  value={customerName === 'Cash Sale' ? '' : customerName}
                  onChange={(e) => setCustomerName(e.target.value || 'Cash Sale')}
                  className="px-2.5 py-2 rounded-lg border border-emerald-300 text-xs bg-white focus:outline-none w-full sm:w-44"
                />
              </div>
            )}
          </div>

          {/* Section 2: Line Items Entry */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                  2
                </div>
                <h2 className="font-extrabold text-sm text-slate-900">
                  Items / Products (Bikri ka Samaan)
                </h2>
              </div>
              <span className="text-[11px] text-slate-500 font-medium">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {/* Items Table / Row List */}
            <div className="space-y-3">
              {items.map((item, index) => {
                const qty = parseFloat(item.quantity) || 0;
                const rate = parseFloat(item.rate) || 0;
                const gst = item.gstRate !== undefined ? item.gstRate : 18;
                const lineTotal = taxPendingState ? qty * rate : qty * rate * (1 + gst / 100);

                return (
                  <div 
                    key={item.id || index}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/40 hover:border-slate-300 transition-colors space-y-2.5"
                  >
                    {/* Top Row: Item Name with Quick Selector & Delete */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {index + 1}
                      </div>

                      <div className="flex-1 min-w-[140px] relative">
                        <input
                          type="text"
                          placeholder="Item name or pick from list"
                          value={item.name}
                          onChange={(e) => updateItemRow(index, 'name', e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                        />
                      </div>

                      {/* Saved Catalog Quick Picker */}
                      {savedItems.length > 0 && (
                        <select
                          onChange={(e) => {
                            const found = savedItems.find(it => it.id === e.target.value);
                            if (found) handleSelectItem(index, found);
                          }}
                          defaultValue=""
                          className="text-[11px] px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-medium max-w-[120px] truncate"
                        >
                          <option value="" disabled>Pick Item ▾</option>
                          {savedItems.map(it => (
                            <option key={it.id} value={it.id}>{it.name} (₹{it.price})</option>
                          ))}
                        </select>
                      )}

                      <button
                        type="button"
                        onClick={() => removeItemRow(index)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                        title="Remove row"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Bottom Row: Qty, Unit, HSN/SAC, Rate, GST %, Line Total */}
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center text-xs">
                      {/* Qty */}
                      <div>
                        <span className="block text-[9px] font-bold text-slate-400 uppercase">Qty</span>
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={item.quantity}
                          onChange={(e) => updateItemRow(index, 'quantity', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono font-bold text-slate-900 bg-white text-xs"
                        />
                      </div>

                      {/* Unit */}
                      <div>
                        <span className="block text-[9px] font-bold text-slate-400 uppercase">Unit</span>
                        <select
                          value={item.uom || 'Pcs'}
                          onChange={(e) => updateItemRow(index, 'uom', e.target.value)}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-xs"
                        >
                          {UOM_OPTIONS.map(u => (
                            <option key={u} value={u}>{u}</option>
                          ))}
                        </select>
                      </div>

                      {/* HSN / SAC */}
                      <div>
                        <span className="block text-[9px] font-bold text-slate-400 uppercase">
                          HSN/SAC{customerGstin.trim() ? ' *' : ''}
                        </span>
                        <HsnAutocompleteInput
                          value={item.hsnCode || ''}
                          onChange={(val) => updateItemRow(index, 'hsnCode', val)}
                          dataRule46Field={`hsnCode-${index}`}
                          hasWarningHighlight={Boolean(customerGstin.trim() && item.name?.trim() && String(item.hsnCode || '').trim().length < 4)}
                        />
                      </div>

                      {/* Rate (Price) */}
                      <div>
                        <span className="block text-[9px] font-bold text-slate-400 uppercase">Rate (₹)</span>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.rate}
                          placeholder="0"
                          onChange={(e) => updateItemRow(index, 'rate', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono font-bold text-slate-900 bg-white text-xs"
                        />
                      </div>

                      {/* GST % */}
                      <div className="min-w-0">
                        <span className="block text-[9px] font-bold text-slate-400 uppercase">GST %</span>
                        {item.isCustomGst ? (
                          <div className="flex items-center gap-1 min-w-0">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              placeholder="%"
                              value={item.gstRate !== undefined ? item.gstRate : ''}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '') {
                                  updateItemRow(index, 'gstRate', '');
                                  return;
                                }
                                updateItemRow(index, 'gstRate', validateCustomGstRate(raw));
                              }}
                              onBlur={() => {
                                updateItemRow(index, 'gstRate', validateCustomGstRate(item.gstRate));
                              }}
                              className="w-full min-w-0 px-1.5 py-1.5 rounded-lg border border-indigo-400 font-mono font-bold text-slate-900 bg-white text-xs focus:ring-1 focus:ring-indigo-500"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => {
                                updateItemRow(index, 'isCustomGst', false);
                                if (!applicableRates.includes(item.gstRate) && item.gstRate !== 12 && item.gstRate !== 28) {
                                  updateItemRow(index, 'gstRate', applicableRates.includes(18) ? 18 : applicableRates[0]);
                                }
                              }}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors shrink-0 text-xs font-bold leading-none"
                              title="Back to standard slabs"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <select
                            value={
                              applicableRates.includes(item.gstRate !== undefined ? item.gstRate : 18) ||
                              item.gstRate === 12 ||
                              item.gstRate === 28
                                ? (item.gstRate !== undefined ? item.gstRate : 18)
                                : (item.gstRate !== undefined ? item.gstRate : '__custom__')
                            }
                            onChange={(e) => {
                              if (e.target.value === '__custom__') {
                                updateItemRow(index, 'isCustomGst', true);
                              } else {
                                updateItemRow(index, 'isCustomGst', false);
                                updateItemRow(index, 'gstRate', parseFloat(e.target.value));
                              }
                            }}
                            className="w-full min-w-0 px-1 py-1.5 rounded-lg border border-slate-200 bg-white font-mono font-medium text-xs truncate"
                          >
                            {applicableRates.map(r => (
                              <option key={r} value={r}>{r}%</option>
                            ))}
                            {!applicableRates.includes(12) && item.gstRate === 12 && (
                              <option value={12}>12% (Legacy)</option>
                            )}
                            {!applicableRates.includes(28) && item.gstRate === 28 && (
                              <option value={28}>28% (Legacy)</option>
                            )}
                            {item.gstRate !== undefined &&
                              !applicableRates.includes(item.gstRate) &&
                              item.gstRate !== 12 &&
                              item.gstRate !== 28 && (
                                <option value={item.gstRate}>{item.gstRate}% (Custom)</option>
                            )}
                            <option value="__custom__">Custom %</option>
                          </select>
                        )}
                      </div>

                      {/* Total */}
                      <div className="text-right flex sm:block items-center justify-between bg-slate-50/70 sm:bg-transparent px-2 sm:px-0 py-1 sm:py-0 rounded-lg">
                        <span className="block text-[9px] font-bold text-slate-400 uppercase">Amount</span>
                        <span className="font-mono font-black text-indigo-700 text-xs block py-1.5">
                          ₹{lineTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Inline Warning for Legacy 12%/28% on bills dated on/after 22 Sep 2025 */}
                    {isLegacyGstRate(item.gstRate, invoiceDate) && (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs mt-2">
                        <div className="flex items-center gap-1.5 font-medium text-amber-800">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>This rate is not applicable for bills dated after 22 Sep 2025. Please confirm the rate.</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                          <span className="text-[10px] text-amber-700 font-bold uppercase">Change to:</span>
                          {item.gstRate === 12 ? (
                            <>
                              <button
                                type="button"
                                onClick={() => updateItemRow(index, 'gstRate', 5)}
                                className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs transition-colors"
                              >
                                5%
                              </button>
                              <button
                                type="button"
                                onClick={() => updateItemRow(index, 'gstRate', 18)}
                                className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors shadow-xs"
                              >
                                18%
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => updateItemRow(index, 'gstRate', 18)}
                                className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors shadow-xs"
                              >
                                18%
                              </button>
                              <button
                                type="button"
                                onClick={() => updateItemRow(index, 'gstRate', 40)}
                                className="px-2 py-0.5 rounded bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs transition-colors"
                              >
                                40%
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Add Item Button */}
            <button
              type="button"
              onClick={handleAddItemRow}
              className="w-full py-2.5 rounded-xl border border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50/70 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Another Item</span>
            </button>
          </div>

          {/* Section 3: Payment & Settlement */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs shrink-0">
                  3
                </div>
                <h2 className="font-extrabold text-sm text-slate-900">
                  Payment Status (Bhugtan)
                </h2>
              </div>
              <div className="text-right min-w-0 ml-auto">
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Grand Total</span>
                <span className="text-lg font-black text-indigo-600 font-mono tabular-nums break-all">
                  ₹{grandTotal.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* 3 Payment Mode Buttons */}
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setPaymentStatus('PAID')}
                className={`py-2 px-1.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-bold transition-all flex flex-col items-center gap-0.5 sm:gap-1 ${
                  paymentStatus === 'PAID'
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <span>✅ Full Paid</span>
                <span className="text-[10px] font-mono font-normal">₹{grandTotal}</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentStatus('UNPAID')}
                className={`py-2 px-1.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-bold transition-all flex flex-col items-center gap-0.5 sm:gap-1 ${
                  paymentStatus === 'UNPAID'
                    ? 'border-amber-600 bg-amber-50 text-amber-800 ring-2 ring-amber-200'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <span>⏳ Credit</span>
                <span className="text-[10px] font-mono font-normal">Due ₹{grandTotal}</span>
              </button>

              <button
                type="button"
                onClick={() => setPaymentStatus('PARTIALLY PAID')}
                className={`py-2 px-1.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-bold transition-all flex flex-col items-center gap-0.5 sm:gap-1 ${
                  paymentStatus === 'PARTIALLY PAID'
                    ? 'border-blue-600 bg-blue-50 text-blue-800 ring-2 ring-blue-200'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <span>Partial Pay</span>
                <span className="text-[10px] font-mono font-normal">Advance / Part</span>
              </button>
            </div>

            {paymentStatus === 'PARTIALLY PAID' && (
              <div className="bg-blue-50/60 p-3 rounded-xl border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="font-bold text-blue-900">Amount Received Now (₹):</span>
                <input
                  type="number"
                  placeholder="Enter amount paid"
                  value={customPaidAmount}
                  onChange={(e) => setCustomPaidAmount(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-blue-300 font-mono font-bold text-xs bg-white w-full sm:w-36 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Section 4: Advanced Options (Collapsible Accordion) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
              className="w-full p-4 text-left flex items-center justify-between hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                <span className="font-extrabold text-xs text-slate-700">
                  More Options (Doc Type, Transport / E-Way, Discount, Notes)
                </span>
              </div>
              {showAdvancedOptions ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showAdvancedOptions && (
              <div className="p-5 border-t border-slate-100 space-y-4 bg-slate-50/50 text-xs">
                {/* Document Type Selector */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1.5">
                    Document Classification
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          invoiceType === type.id
                            ? 'border-indigo-600 bg-indigo-50/80 font-bold text-indigo-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs">{type.label}</div>
                        <div className="text-[10px] text-slate-400">{type.badge}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Flat Discount & Stock Auto-deduct */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Flat Discount on Bill (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={flatDiscount}
                      onChange={(e) => setFlatDiscount(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono bg-white text-xs"
                      placeholder="0"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-5">
                    <input
                      type="checkbox"
                      id="stockReduce"
                      checked={reduceStock}
                      onChange={(e) => setReduceStock(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4"
                    />
                    <label htmlFor="stockReduce" className="text-slate-700 font-medium cursor-pointer">
                      Auto-reduce stock from Inventory
                    </label>
                  </div>
                </div>

                {/* Transport / Vehicle Details */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="font-bold text-slate-700 flex items-center gap-1.5 text-xs">
                    <Truck className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Transport / Vehicle Details (E-Way Bill)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Vehicle No (e.g. MH12AB1234)"
                      value={vehicleNumber}
                      onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs uppercase"
                    />
                    <input
                      type="text"
                      placeholder="Transporter Name"
                      value={transporterName}
                      onChange={(e) => setTransporterName(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      placeholder="L.R. / Bilty No"
                      value={lrNumber}
                      onChange={(e) => setLrNumber(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                </div>

                {/* Notes & Terms */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Customer Note / Remarks
                    </label>
                    <textarea
                      rows="2"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Thanks for your business!"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      Terms &amp; Conditions
                    </label>
                    <textarea
                      rows="2"
                      value={terms}
                      onChange={(e) => setTerms(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Inline Status Feedback near Mobile Buttons */}
          <div ref={mobileActionAlertRef} className="lg:hidden space-y-2">
            {renderStatusAlerts(true)}
          </div>

        </div>

        {/* RIGHT COLUMN: Live Real-Time Invoice Preview (Sticky on Desktop) */}
        <div className={`lg:col-span-5 ${activeTab === 'preview' ? 'block' : 'hidden lg:block'} lg:sticky lg:top-20 space-y-4`}>
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-indigo-600" />
              Real-Time Live Bill Preview
            </span>
            <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live Sync
            </span>
          </div>

          {/* Real-Time Live Preview Component */}
          <LiveInvoicePreview
            business={businessProfile || {}}
            customer={{
              name: billingMode === 'CASH' ? (customerName || 'Cash Sale') : customerName,
              phone: customerPhone,
              gstin: customerGstin,
              addressLine1: customerAddress,
              city: customerCity,
              stateName: customerStateName,
              stateCode: customerStateCode
            }}
            invoiceNumber={invoiceNumber}
            invoiceDate={invoiceDate}
            dueDate={dueDate}
            invoiceType={invoiceType}
            billCopyLabel={invoiceType === 'TAX_INVOICE' ? billCopyLabel : ''}
            taxPendingState={taxPendingState}
            supplyIntent={prefillSupplyIntent}
            items={calculatedItems}
            subtotal={subtotal}
            totalTax={totalTax}
            totalCgst={totalCgst}
            totalSgst={totalSgst}
            totalIgst={totalIgst}
            roundOff={roundOff}
            grandTotal={grandTotal}
            paidAmount={calculatedPaid}
            balanceDue={calculatedBalance}
            paymentStatus={calculatedStatus}
            notes={notes}
            terms={terms}
            currency={currency}
          />

          {/* Inline Status Feedback near Desktop Buttons */}
          <div className="hidden lg:block space-y-2">
            {renderStatusAlerts(true)}
          </div>

          {/* Desktop Primary Action Buttons */}
          <div className="hidden lg:grid grid-cols-3 gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveInvoice('download_pdf')}
              className="py-3 px-2 rounded-xl bg-blue-700 hover:bg-blue-800 active:scale-[0.98] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Download PDF</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveInvoice('whatsapp')}
              className="py-3 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-4 h-4" />
              <span>Save &amp; WhatsApp</span>
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveInvoice('print')}
              className="py-3 px-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-extrabold text-xs shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Save &amp; Print</span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveInvoice('save')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Bill Only</span>
            </button>

            <button
              type="button"
              onClick={handleResetForNewBill}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors"
            >
              + New Bill
            </button>
          </div>
        </div>

      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 sm:px-3 py-2 flex items-center justify-between gap-1.5 sm:gap-2 shadow-2xl">
        <div className="leading-tight min-w-0">
          <div className="text-[9px] sm:text-[10px] text-slate-500 font-bold uppercase">Total</div>
          <div className="text-sm sm:text-base font-black text-blue-700 font-mono truncate">
            ₹{grandTotal.toLocaleString('en-IN')}
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveInvoice('download_pdf')}
            className="py-2 px-2 sm:px-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-[11px] sm:text-xs shadow-xs flex items-center gap-1 min-h-[40px] whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>PDF</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveInvoice('whatsapp')}
            className="py-2 px-2 sm:px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] sm:text-xs shadow-xs flex items-center gap-1 min-h-[40px] whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handleSaveInvoice('print')}
            className="py-2 px-2 sm:px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] sm:text-xs shadow-xs flex items-center gap-1 min-h-[40px] whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 shrink-0" />
            <span>Print</span>
          </button>
        </div>
      </div>

      {/* Rule 46 Soft Compliance Warning Modal */}
      {pendingRule46Action && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rule46-warning-title"
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-amber-200 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="rule46-warning-title" className="font-extrabold text-slate-900 text-sm sm:text-base">
                    {lang === 'hi' ? 'GST Rule 46 जांच (सुझाव)' : 'GST Rule 46 Check (Jaroori Jankari)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'hi'
                      ? 'नीचे दी गई जानकारी भरने से बिल पूरी तरह GST नियम के अनुसार बनेगा।'
                      : 'Niche di gayi details bharne se bill poori tarah Rule 46 compliant banega.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingRule46Action(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-2 bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5 text-xs text-amber-950 font-medium list-disc pl-6">
              {pendingRule46Action.warnings.map((w) => (
                <li key={w.id}>{w.message}</li>
              ))}
            </ul>

            {pendingRule46Action.warnings.some((w) => w.id === 'supplier_gstin_missing') && (
              <button
                type="button"
                onClick={handleSwitchToNonGstBill}
                className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-colors"
              >
                {lang === 'hi' ? 'Non-GST बिल (Bill of Supply) बनाएं' : 'Make Non-GST Bill (Bill of Supply) instead'}
              </button>
            )}

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={handleContinueRule46Anyway}
                className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors"
              >
                Continue anyway
              </button>
              <button
                type="button"
                onClick={handleJumpToRule46Field}
                className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm transition-colors"
              >
                Fix now
              </button>
            </div>
          </div>
        </div>
      )}

      {printChoiceInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div role="dialog" aria-labelledby="print-choice-title" className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 id="print-choice-title" className="font-extrabold text-slate-900 text-base">Print Bill</h3>
                <p className="text-xs text-slate-500 font-mono">Invoice #{printChoiceInvoice.invoiceNumber} • ₹{printChoiceInvoice.grandTotal?.toLocaleString('en-IN')}</p>
              </div>
              <button type="button" onClick={closePrintChoice} className="text-slate-400 hover:text-slate-600 p-1" aria-label="Close">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => handlePrintChoice('a4')}
                className="w-full py-3 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-2 min-h-[44px]"
              >
                <Printer className="w-4 h-4" />
                <span>A4 Page (Normal Printer)</span>
              </button>
              {THERMAL_WIDTHS.map((w) => (
                <button
                  key={w.mm}
                  type="button"
                  onClick={() => handlePrintChoice(w.mm)}
                  className="w-full py-3 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <Printer className="w-4 h-4" />
                  <span>{w.label} Thermal Receipt</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Receipt opens in a new window. In the print dialog, choose your thermal printer and set margins to none.
            </p>
          </div>
        </div>
      )}

      {/* Guest Account Prompt Modal (Friendly, shown only AFTER bill creation) */}
      {showGuestPrompt && lastCreatedInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">Bill Generated Successfully!</h3>
                  <p className="text-xs text-slate-500 font-mono">Invoice #{lastCreatedInvoice.invoiceNumber} • ₹{lastCreatedInvoice.grandTotal?.toLocaleString('en-IN')}</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowGuestPrompt(false)} 
                className="text-slate-400 hover:text-slate-600 p-1"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {lastExportAction === 'download_pdf' && (
              <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                PDF downloaded. Check your Downloads folder.
              </p>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleWhatsAppDirect(lastCreatedInvoice)}
                className="py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 shadow-xs min-h-[40px]"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{lastExportAction === 'whatsapp' ? 'Share Again' : 'WhatsApp Share'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadDirect(lastCreatedInvoice)}
                className="py-2.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 flex items-center justify-center gap-1.5 min-h-[40px]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lastExportAction === 'download_pdf' ? 'Download Again' : 'Download PDF'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowGuestPrompt(false);
                  setPrintChoiceInvoice(lastCreatedInvoice);
                }}
                className="col-span-2 py-2 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center gap-1.5 min-h-[38px]"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print (A4 or Thermal Receipt)</span>
              </button>
            </div>

            {/* Friendly Save Account Prompt */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>Save your bills with a free account</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                Bills are saved only on this device. Clearing browser data will delete them. Create a free account to keep them safe.
              </p>
              <div className="pt-1 flex items-center gap-2">
                <Link
                  to="/signup"
                  className="flex-1 py-2 px-3 rounded-lg bg-slate-900 hover:bg-black text-white font-bold text-center transition-colors min-h-[38px] flex items-center justify-center"
                >
                  Create Free Account
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setShowGuestPrompt(false);
                    handleResetForNewBill();
                  }}
                  className="py-2 px-3 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold transition-colors min-h-[38px]"
                >
                  + New Bill
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
