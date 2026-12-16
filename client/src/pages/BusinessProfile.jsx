import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getCachedWorkspaceData } from '../services/api';
import SEO from '../components/SEO';
import { INDIAN_GST_STATES, getStateFromGSTIN } from '../utils/gstStateCodes';
import { validateGSTIN } from '../utils/gstinValidator';
import { 
  Building2, 
  MapPin, 
  Phone, 
  CreditCard, 
  FileText, 
  Upload, 
  Save, 
  AlertCircle, 
  CheckCircle2,
  Info,
  Plus,
  Check,
  Trash2,
  Edit3,
  Layers,
  ArrowRight,
  Briefcase
} from 'lucide-react';
import { 
  getBusinessProfilesList, 
  getActiveBusinessId, 
  setActiveBusiness, 
  saveBusinessProfileToRegistry,
  deleteBusinessProfileFromRegistry
} from '../utils/tenant';

export default function BusinessProfile() {
  const navigate = useNavigate();
  const initialProf = getCachedWorkspaceData().profile;
  const [activeTab, setActiveTab] = useState('PROFILE'); // 'PROFILE' | 'COMPANIES'
  const [loading, setLoading] = useState(!initialProf);
  const [saving, setSaving] = useState(false);

  // Business List
  const [businessList, setBusinessList] = useState(getBusinessProfilesList());
  const [activeBizId, setActiveBizId] = useState(getActiveBusinessId());

  // Business Details
  const [businessName, setBusinessName] = useState(initialProf?.businessName || '');
  const [legalName, setLegalName] = useState(initialProf?.legalName || '');
  const [gstin, setGstin] = useState(initialProf?.gstin || '');
  const [gstinWarning, setGstinWarning] = useState('');
  const [stateCode, setStateCode] = useState(initialProf?.stateCode || '27');
  const [stateName, setStateName] = useState(initialProf?.stateName || 'Maharashtra');

  // DPDP Act 2023 Account Erasure (DPDP-01)
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Contact Details
  const [phone, setPhone] = useState(initialProf?.phone || '');
  const [email, setEmail] = useState(initialProf?.email || '');

  // Physical Address
  const [addressLine1, setAddressLine1] = useState(initialProf?.addressLine1 || '');
  const [addressLine2, setAddressLine2] = useState(initialProf?.addressLine2 || '');
  const [city, setCity] = useState(initialProf?.city || '');
  const [pincode, setPincode] = useState(initialProf?.pincode || '');

  // Bank Account Details
  const [bankName, setBankName] = useState(initialProf?.bankName || '');
  const [accountName, setAccountName] = useState(initialProf?.accountName || '');
  const [accountNumber, setAccountNumber] = useState(initialProf?.accountNumber || '');
  const [ifscCode, setIfscCode] = useState(initialProf?.ifscCode || '');
  const [branchName, setBranchName] = useState(initialProf?.branchName || '');
  const [upiId, setUpiId] = useState(initialProf?.upiId || '');

  // Logo & Terms
  const [logoUrl, setLogoUrl] = useState(initialProf?.logoUrl || '');
  const [defaultTerms, setDefaultTerms] = useState(
    initialProf?.defaultTerms || '1. Goods once sold will not be taken back.\n2. Payment due within 15 days of invoice date.'
  );

  // Add New Business Modal State
  const [isAddBizModalOpen, setIsAddBizModalOpen] = useState(false);
  const [newBizName, setNewBizName] = useState('');
  const [newLegalName, setNewLegalName] = useState('');
  const [newGstin, setNewGstin] = useState('');
  const [newStateCode, setNewStateCode] = useState('27');
  const [newStateName, setNewStateName] = useState('Maharashtra');
  const [newCity, setNewCity] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');

  // Validation & Feedback States
  const [fieldErrors, setFieldErrors] = useState({});
  const [newBizErrors, setNewBizErrors] = useState({});
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProfile = async () => {
    try {
      if (!initialProf) {
        setLoading(true);
      }
      const res = await api.get('/profile');
      if (res.data.success && res.data.data) {
        const p = res.data.data;
        setBusinessName(p.businessName || '');
        setLegalName(p.legalName || '');
        setGstin(p.gstin || '');
        setStateCode(p.stateCode || '27');
        setStateName(p.stateName || 'Maharashtra');
        setPhone(p.phone || '');
        setEmail(p.email || '');
        setAddressLine1(p.addressLine1 || '');
        setAddressLine2(p.addressLine2 || '');
        setCity(p.city || '');
        setPincode(p.pincode || '');
        setBankName(p.bankName || '');
        setAccountName(p.accountName || '');
        setAccountNumber(p.accountNumber || '');
        setIfscCode(p.ifscCode || '');
        setBranchName(p.branchName || '');
        setUpiId(p.upiId || '');
        setLogoUrl(p.logoUrl || '');
        if (p.defaultTerms) setDefaultTerms(p.defaultTerms);
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    setBusinessList(getBusinessProfilesList());
    setActiveBizId(getActiveBusinessId());
  }, []);

  const handleGstinChange = (e) => {
    const val = e.target.value.toUpperCase();
    setGstin(val);

    if (val.length >= 2) {
      const prefix = val.substring(0, 2);
      const foundState = INDIAN_GST_STATES.find(s => s.code === prefix);
      if (foundState) {
        setStateCode(foundState.code);
        setStateName(foundState.name);
      }
    }

    if (val.length === 15) {
      const code = val.length >= 2 ? val.substring(0, 2) : stateCode;
      const valRes = validateGSTIN(val, code);
      if (!valRes.isValid) {
        setGstinWarning(valRes.error);
      } else {
        setGstinWarning('');
      }
    } else if (val.length > 0 && val.length < 15) {
      setGstinWarning(`GSTIN must be 15 characters (${val.length}/15 entered)`);
    } else {
      setGstinWarning('');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      setError('Please type DELETE in capital letters to confirm account erasure');
      return;
    }
    try {
      setDeletingAccount(true);
      const res = await api.delete('/account');
      if (res.data?.success) {
        window.location.href = '/login';
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to erase account data');
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleNewGstinChange = (e) => {
    const val = e.target.value.toUpperCase();
    setNewGstin(val);

    if (val.length >= 2) {
      const prefix = val.substring(0, 2);
      const foundState = INDIAN_GST_STATES.find(s => s.code === prefix);
      if (foundState) {
        setNewStateCode(foundState.code);
        setNewStateName(foundState.name);
      }
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setError('Logo file size must be less than 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setLogoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const errors = {};

    // 1. Trade Business Name (Required)
    if (!businessName || !businessName.trim()) {
      errors.businessName = 'Trade Business Name is required';
    }

    // 2. GSTIN (Optional, but if filled must be valid 15-char Mod-36)
    if (gstin && gstin.trim()) {
      const cleanGstin = gstin.trim().toUpperCase();
      if (cleanGstin.length !== 15) {
        errors.gstin = `GSTIN must be exactly 15 characters (${cleanGstin.length}/15 entered)`;
      } else {
        const gstinVal = validateGSTIN(cleanGstin, stateCode);
        if (!gstinVal.isValid) {
          errors.gstin = gstinVal.error || 'Invalid GSTIN structure or checksum';
        }
      }
    }

    // 3. Mobile Phone (If provided, must be valid 10 digits)
    if (phone && phone.trim()) {
      const cleanPhone = phone.trim().replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        errors.phone = 'Mobile number must be at least 10 digits';
      }
    }

    // 4. Email (If provided, must be valid email format)
    if (email && email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        errors.email = 'Please enter a valid email address (e.g. name@example.com)';
      }
    }

    // 5. PIN Code (If provided, must be exactly 6 digits)
    if (pincode && pincode.trim()) {
      const cleanPin = pincode.trim().replace(/\D/g, '');
      if (cleanPin.length !== 6) {
        errors.pincode = 'PIN code must be exactly 6 digits';
      }
    }

    // 6. IFSC Code (If provided, must be 11 characters)
    if (ifscCode && ifscCode.trim()) {
      const cleanIfsc = ifscCode.trim().toUpperCase();
      if (cleanIfsc.length !== 11) {
        errors.ifscCode = 'IFSC code must be 11 characters (e.g. HDFC0001234)';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError('Please resolve the highlighted field errors below before saving.');
      // Smoothly scroll to first invalid field
      const firstKey = Object.keys(errors)[0];
      const targetElement = document.getElementById(`field-${firstKey}`);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetElement.focus();
      }
      return;
    }

    setFieldErrors({});

    try {
      setSaving(true);
      const payload = {
        businessName: businessName.trim(),
        legalName: legalName ? legalName.trim() : businessName.trim(),
        gstin: gstin ? gstin.trim().toUpperCase() : '',
        stateCode,
        stateName,
        phone: phone ? phone.trim() : '',
        email: email ? email.trim() : '',
        addressLine1: addressLine1 ? addressLine1.trim() : '',
        addressLine2: addressLine2 ? addressLine2.trim() : '',
        city: city ? city.trim() : '',
        pincode: pincode ? pincode.trim() : '',
        bankName: bankName ? bankName.trim() : '',
        accountName: accountName ? accountName.trim() : '',
        accountNumber: accountNumber ? accountNumber.trim() : '',
        ifscCode: ifscCode ? ifscCode.trim().toUpperCase() : '',
        branchName: branchName ? branchName.trim() : '',
        upiId: upiId ? upiId.trim() : '',
        logoUrl,
        defaultTerms
      };

      const res = await api.put('/profile', payload);

      if (res.data.success) {
        saveBusinessProfileToRegistry({
          id: activeBizId,
          ...payload
        });
        setBusinessList(getBusinessProfilesList());
        setSuccess('🎉 Business Profile updated successfully!');
        setShowSuccessModal(true);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update business profile');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNewBusiness = (e) => {
    e.preventDefault();
    const errors = {};

    if (!newBizName || !newBizName.trim()) {
      errors.newBizName = 'Business name is required';
    }

    if (newGstin && newGstin.trim()) {
      const cleanGstin = newGstin.trim().toUpperCase();
      if (cleanGstin.length !== 15) {
        errors.newGstin = `GSTIN must be 15 characters (${cleanGstin.length}/15 entered)`;
      } else {
        const valRes = validateGSTIN(cleanGstin, newStateCode);
        if (!valRes.isValid) {
          errors.newGstin = valRes.error || 'Invalid GSTIN';
        }
      }
    }

    if (newPhone && newPhone.trim()) {
      const cleanPhone = newPhone.trim().replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        errors.newPhone = 'Mobile number must be at least 10 digits';
      }
    }

    if (newEmail && newEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(newEmail.trim())) {
        errors.newEmail = 'Invalid email address';
      }
    }

    if (Object.keys(errors).length > 0) {
      setNewBizErrors(errors);
      return;
    }

    setNewBizErrors({});

    const newBiz = saveBusinessProfileToRegistry({
      businessName: newBizName.trim(),
      legalName: newLegalName ? newLegalName.trim() : newBizName.trim(),
      gstin: newGstin ? newGstin.trim().toUpperCase() : '',
      stateCode: newStateCode,
      stateName: newStateName,
      city: newCity.trim(),
      phone: newPhone.trim(),
      email: newEmail.trim()
    });

    setBusinessList(getBusinessProfilesList());
    setIsAddBizModalOpen(false);
    setNewBizName('');
    setNewLegalName('');
    setNewGstin('');
    setNewCity('');
    setNewPhone('');
    setNewEmail('');

    // Switch to newly created business
    setActiveBusiness(newBiz.id);
    setActiveBizId(newBiz.id);
    window.location.reload();
  };

  const handleSwitchBiz = (bizId) => {
    setActiveBusiness(bizId);
    setActiveBizId(bizId);
    window.location.reload();
  };

  const handleEditBiz = (biz) => {
    if (biz.id !== activeBizId) {
      setActiveBusiness(biz.id);
      setActiveBizId(biz.id);
    }
    setBusinessName(biz.businessName || '');
    setLegalName(biz.legalName || '');
    setGstin(biz.gstin || '');
    setStateCode(biz.stateCode || '27');
    setStateName(biz.stateName || 'Maharashtra');
    setPhone(biz.phone || '');
    setEmail(biz.email || '');
    setAddressLine1(biz.addressLine1 || '');
    setAddressLine2(biz.addressLine2 || '');
    setCity(biz.city || '');
    setPincode(biz.pincode || '');
    setBankName(biz.bankName || '');
    setAccountName(biz.accountName || '');
    setAccountNumber(biz.accountNumber || '');
    setIfscCode(biz.ifscCode || '');
    setBranchName(biz.branchName || '');
    setUpiId(biz.upiId || '');
    setLogoUrl(biz.logoUrl || '');
    if (biz.defaultTerms) setDefaultTerms(biz.defaultTerms);

    setActiveTab('PROFILE');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteBiz = (bizId, name) => {
    if (window.confirm(`Are you sure you want to remove business profile "${name}"?`)) {
      deleteBusinessProfileFromRegistry(bizId);
      setBusinessList(getBusinessProfilesList());
      if (activeBizId === bizId) {
        setActiveBizId('default');
        window.location.reload();
      }
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Business Profile &amp; Companies - GSTBillo" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <Building2 className="w-8 h-8 text-indigo-600" />
            Business Profile &amp; Multi-Company Management
          </h1>
          <p className="text-slate-500 text-sm">
            Manage multiple businesses/GSTINs under one login, bank accounts, and print signatures
          </p>
        </div>

        <button
          onClick={() => setIsAddBizModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add New Business</span>
        </button>
      </div>

      {/* Tab Switcher: Profile Editor vs My Companies */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('PROFILE')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'PROFILE'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>Active Profile Settings ({businessName || 'Business'})</span>
        </button>

        <button
          onClick={() => setActiveTab('COMPANIES')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-1.5 ${
            activeTab === 'COMPANIES'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>My Companies &amp; GSTINs ({businessList.length})</span>
        </button>
      </div>

      {/* Tab 1: Profile Settings Editor */}
      {activeTab === 'PROFILE' && (
        <>
          {error && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Section 1: Business Identity */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Building2 className="w-4 h-4 text-indigo-600" />
                Company Identity &amp; GST Information
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Trade Business Name *</label>
                  <input
                    id="field-businessName"
                    type="text"
                    value={businessName}
                    onChange={(e) => {
                      setBusinessName(e.target.value);
                      if (fieldErrors.businessName) setFieldErrors(prev => ({ ...prev, businessName: '' }));
                    }}
                    placeholder="e.g. Ramesh Supermart"
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 border text-slate-900 text-sm font-semibold focus:outline-none focus:border-indigo-500 transition-colors ${
                      fieldErrors.businessName ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.businessName && (
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1 animate-fadeIn">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.businessName}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Legal Registered Name</label>
                  <input
                    type="text"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="e.g. Ramesh Trading Private Limited"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-700 font-bold text-xs">GSTIN (15 Digits)</label>
                    {gstin.length === 15 && !gstinWarning && !fieldErrors.gstin && (
                      <span className="text-[10px] text-emerald-600 font-bold">✓ Valid GSTIN</span>
                    )}
                  </div>
                  <input
                    id="field-gstin"
                    type="text"
                    maxLength={15}
                    value={gstin}
                    onChange={(e) => {
                      handleGstinChange(e);
                      if (fieldErrors.gstin) setFieldErrors(prev => ({ ...prev, gstin: '' }));
                    }}
                    placeholder="e.g. 27AAAAA0000A1Z5"
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 border text-slate-900 text-sm font-mono uppercase focus:outline-none focus:border-indigo-500 transition-colors ${
                      fieldErrors.gstin
                        ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500'
                        : gstinWarning
                        ? 'border-amber-400 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.gstin ? (
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1 animate-fadeIn">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.gstin}</span>
                    </p>
                  ) : gstinWarning ? (
                    <p className="text-[10px] text-amber-600 font-semibold mt-1">
                      ⚠️ {gstinWarning}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Principal State of Business</label>
                  <select
                    value={stateCode}
                    onChange={(e) => {
                      setStateCode(e.target.value);
                      const found = INDIAN_GST_STATES.find(s => s.code === e.target.value);
                      if (found) setStateName(found.name);
                    }}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none focus:border-indigo-500"
                  >
                    {INDIAN_GST_STATES.map(s => (
                      <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Contact & Address */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin className="w-4 h-4 text-indigo-600" />
                Contact Details &amp; Physical Address
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Mobile Phone</label>
                  <input
                    id="field-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) setFieldErrors(prev => ({ ...prev, phone: '' }));
                    }}
                    placeholder="e.g. 9876543210"
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs focus:outline-none focus:border-indigo-500 transition-colors ${
                      fieldErrors.phone ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1 animate-fadeIn">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.phone}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Business Email Address</label>
                  <input
                    id="field-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: '' }));
                    }}
                    placeholder="billing@example.com"
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs focus:outline-none focus:border-indigo-500 transition-colors ${
                      fieldErrors.email ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1 animate-fadeIn">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.email}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 text-xs">Address Line 1</label>
                <input
                  type="text"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  placeholder="Shop / Office No, Building Name, Street"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">City / Town</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">PIN Code (6 Digits)</label>
                  <input
                    id="field-pincode"
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      setPincode(e.target.value);
                      if (fieldErrors.pincode) setFieldErrors(prev => ({ ...prev, pincode: '' }));
                    }}
                    placeholder="e.g. 400001"
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500 transition-colors ${
                      fieldErrors.pincode ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.pincode && (
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1 animate-fadeIn">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.pincode}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: Bank Account & UPI VPA */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-4 h-4 text-indigo-600" />
                Bank Account Details &amp; UPI Payment QR
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Bank Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. HDFC Bank"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Account Beneficiary Name</label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="e.g. Ramesh Trading Co"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">Account Number</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="e.g. 50200012345678"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">IFSC Code (11 Digits)</label>
                  <input
                    id="field-ifscCode"
                    type="text"
                    maxLength={11}
                    value={ifscCode}
                    onChange={(e) => {
                      setIfscCode(e.target.value.toUpperCase());
                      if (fieldErrors.ifscCode) setFieldErrors(prev => ({ ...prev, ifscCode: '' }));
                    }}
                    placeholder="e.g. HDFC0001234"
                    className={`w-full px-3.5 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs font-mono uppercase focus:outline-none focus:border-indigo-500 transition-colors ${
                      fieldErrors.ifscCode ? 'border-rose-400 bg-rose-50/20 text-rose-900 focus:border-rose-500' : 'border-slate-200'
                    }`}
                  />
                  {fieldErrors.ifscCode && (
                    <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1 animate-fadeIn">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{fieldErrors.ifscCode}</span>
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 text-xs">UPI Virtual Payment Address (VPA) for Auto-QR</label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. yourname@okhdfcbank / 9876543210@paytm"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">Generating invoices will automatically embed a scan-and-pay UPI QR code linked to this VPA.</p>
              </div>
            </div>

            {/* Section 4: Brand Logo & Terms */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-4 h-4 text-indigo-600" />
                Logo &amp; Default Terms
              </h3>

              <div>
                <label className="block text-slate-700 font-bold mb-1 text-xs">Company Logo (For Invoice PDF)</label>
                <div className="flex items-center gap-4">
                  {logoUrl ? (
                    <div className="relative w-20 h-20 rounded-xl border border-slate-200 p-1 bg-slate-50 shrink-0">
                      <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => setLogoUrl('')}
                        className="absolute -top-2 -right-2 p-1 rounded-full bg-red-600 text-white text-[10px]"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <label className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-500 flex flex-col items-center justify-center cursor-pointer bg-slate-50 text-slate-400 hover:text-indigo-600 transition-colors shrink-0">
                      <Upload className="w-5 h-5" />
                      <span className="text-[10px] font-bold mt-1">Upload</span>
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                  )}
                  <p className="text-xs text-slate-500">Upload a PNG or JPG logo (max 2MB). Recommended size: 300x120px.</p>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1 text-xs">Default Terms &amp; Conditions</label>
                <textarea
                  rows={3}
                  value={defaultTerms}
                  onChange={(e) => setDefaultTerms(e.target.value)}
                  className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500 leading-relaxed resize-none"
                />
              </div>
            </div>

            {/* Submit Actions */}
            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>

          </form>

          {/* Danger Zone: DPDP Act 2023 Account Erasure (DPDP-01) */}
          <div className="bg-red-50/70 border border-red-200 rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-red-900 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-600" />
              Danger Zone: Account &amp; Data Erasure (DPDP Act 2023)
            </h3>
            <p className="text-xs text-red-700 leading-relaxed">
              Under the Digital Personal Data Protection Act 2023, you have the statutory right to erasure. Clicking below will permanently wipe your account credentials, business profiles, client directory, product catalog, and all issued invoices from our database. This action is irreversible.
            </p>
            <div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setShowDeleteModal(true);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs"
              >
                Permanently Delete My Account &amp; Erase All Records
              </button>
            </div>
          </div>
        </>
      )}

      {/* Tab 2: Multi-Company & GSTINs Master */}
      {activeTab === 'COMPANIES' && (
        <div className="space-y-6 animate-fadeIn">
          <div className="bg-indigo-50/70 rounded-2xl p-4 border border-indigo-100 text-xs text-indigo-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Each business profile operates as an isolated workspace with its own invoices, parties, items, and tax reports.</span>
            </div>
            <button
              onClick={() => setIsAddBizModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs shrink-0 hover:bg-indigo-700 transition-colors shadow-xs"
            >
              + Add Company
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {businessList.map(biz => {
              const isCurrent = biz.id === activeBizId;
              return (
                <div
                  key={biz.id}
                  className={`bg-white rounded-2xl p-5 border transition-all ${
                    isCurrent 
                      ? 'border-indigo-600 ring-2 ring-indigo-100 shadow-sm' 
                      : 'border-slate-200 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900 text-sm truncate block">
                          {biz.businessName}
                        </span>
                        {isCurrent && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-bold">
                            Active
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 font-mono">
                        {biz.gstin ? `GSTIN: ${biz.gstin}` : 'Unregistered / Retail'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        State: {biz.stateName || 'Maharashtra'} ({biz.stateCode || '27'}) {biz.city ? `• ${biz.city}` : ''}
                      </div>
                    </div>

                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 font-bold">
                      <Building2 className="w-5 h-5" />
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      {isCurrent ? (
                        <span className="text-emerald-700 font-bold flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                          <Check className="w-3.5 h-3.5" /> Active Workspace
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSwitchBiz(biz.id)}
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold transition-colors flex items-center gap-1"
                        >
                          <span>Switch</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        onClick={() => handleEditBiz(biz)}
                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-slate-700 font-bold transition-colors flex items-center gap-1.5 border border-slate-200"
                        title="Edit Business Profile details"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Edit Details</span>
                      </button>
                    </div>

                    {!biz.isPrimary && biz.id !== 'default' && (
                      <button
                        onClick={() => handleDeleteBiz(biz.id, biz.businessName)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors ml-auto"
                        title="Remove Business Profile"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add New Business Modal */}
      {isAddBizModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 shadow-2xl space-y-5 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Add New Business Profile</h3>
                  <p className="text-xs text-slate-400">Create another company/GSTIN workspace under your account</p>
                </div>
              </div>
              <button onClick={() => setIsAddBizModalOpen(false)} className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateNewBusiness} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">Trade Business Name *</label>
                <input
                  type="text"
                  value={newBizName}
                  onChange={(e) => {
                    setNewBizName(e.target.value);
                    if (newBizErrors.newBizName) setNewBizErrors(prev => ({ ...prev, newBizName: '' }));
                  }}
                  placeholder="e.g. Vyapar Logistics & Trading"
                  className={`w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium ${
                    newBizErrors.newBizName ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200'
                  }`}
                />
                {newBizErrors.newBizName && (
                  <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {newBizErrors.newBizName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Legal Registered Name</label>
                <input
                  type="text"
                  value={newLegalName}
                  onChange={(e) => setNewLegalName(e.target.value)}
                  placeholder="e.g. Vyapar Trading LLP"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">GSTIN (15 Digits)</label>
                  <input
                    type="text"
                    maxLength={15}
                    value={newGstin}
                    onChange={(e) => {
                      handleNewGstinChange(e);
                      if (newBizErrors.newGstin) setNewBizErrors(prev => ({ ...prev, newGstin: '' }));
                    }}
                    placeholder="e.g. 24AAAAA0000A1Z5"
                    className={`w-full px-3 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs font-mono uppercase focus:outline-none focus:border-indigo-500 ${
                      newBizErrors.newGstin ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200'
                    }`}
                  />
                  {newBizErrors.newGstin && (
                    <p className="text-xs text-rose-600 font-semibold mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {newBizErrors.newGstin}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">State</label>
                  <select
                    value={newStateCode}
                    onChange={(e) => {
                      setNewStateCode(e.target.value);
                      const found = INDIAN_GST_STATES.find(s => s.code === e.target.value);
                      if (found) setNewStateName(found.name);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold focus:outline-none"
                  >
                    {INDIAN_GST_STATES.map(s => (
                      <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">City</label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="e.g. Ahmedabad"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Mobile Phone</label>
                  <input
                    type="tel"
                    value={newPhone}
                    onChange={(e) => {
                      setNewPhone(e.target.value);
                      if (newBizErrors.newPhone) setNewBizErrors(prev => ({ ...prev, newPhone: '' }));
                    }}
                    placeholder="e.g. 9876543210"
                    className={`w-full px-3 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs focus:outline-none ${
                      newBizErrors.newPhone ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200'
                    }`}
                  />
                  {newBizErrors.newPhone && (
                    <p className="text-xs text-rose-600 font-semibold mt-1">⚠️ {newBizErrors.newPhone}</p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => {
                      setNewEmail(e.target.value);
                      if (newBizErrors.newEmail) setNewBizErrors(prev => ({ ...prev, newEmail: '' }));
                    }}
                    placeholder="biz@example.com"
                    className={`w-full px-3 py-2 rounded-xl bg-slate-50 border text-slate-900 text-xs focus:outline-none ${
                      newBizErrors.newEmail ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200'
                    }`}
                  />
                  {newBizErrors.newEmail && (
                    <p className="text-xs text-rose-600 font-semibold mt-1">⚠️ {newBizErrors.newEmail}</p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddBizModalOpen(false);
                    setNewBizErrors({});
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-sm"
                >
                  Create &amp; Switch Business
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DPDP Act 2023 Account Erasure Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full border border-red-200 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">Erase All Account &amp; Tax Data?</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently delete your user account and all data associated with it (invoices, customers, items, subscriptions). <strong>This cannot be undone.</strong>
            </p>
            <div className="p-3 bg-red-50 rounded-xl border border-red-100 text-xs text-red-800 space-y-1.5">
              <span className="block font-bold">Please confirm by typing &quot;DELETE&quot; below:</span>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3 py-2 bg-white rounded-lg border border-red-200 text-slate-900 text-xs font-mono font-bold tracking-wider focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeleteConfirmText('');
                }}
                disabled={deletingAccount}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'DELETE' || deletingAccount}
                className="px-5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition-colors shadow-xs disabled:opacity-50"
              >
                {deletingAccount ? 'Erasing...' : 'Confirm Permanent Deletion'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Confirmation Modal with Instant Navigation */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-6 text-center animate-scaleUp">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                🎉 Business Saved Successfully!
              </h3>
              <p className="text-slate-500 text-xs sm:text-sm">
                Your business profile, GSTIN, and banking details are securely saved and synced with cloud.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-500 font-medium">Business Name:</span>
                <span className="font-bold text-slate-900 truncate max-w-[200px]">{businessName}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-500 font-medium">GSTIN:</span>
                <span className="font-mono font-bold text-slate-900">{gstin || 'Unregistered / None'}</span>
              </div>
              <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                <span className="text-slate-500 font-medium">State:</span>
                <span className="font-semibold text-slate-900">{stateName} ({stateCode})</span>
              </div>
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 font-medium">Cloud Status:</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Synced with Supabase Live
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => navigate('/')}
                className="flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
              >
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('/invoices/create')}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>Create Invoice</span>
              </button>
            </div>

            <button
              onClick={() => setShowSuccessModal(false)}
              className="text-xs font-semibold text-slate-400 hover:text-slate-600 underline pt-1 block mx-auto transition-colors"
            >
              Stay on this page &amp; continue editing
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
