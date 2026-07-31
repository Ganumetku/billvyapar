import React, { useState, useEffect } from 'react';
import api from '../services/api';
import SEO from '../components/SEO';
import { INDIAN_GST_STATES, getStateFromGSTIN } from '../utils/gstStateCodes';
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
  Info
} from 'lucide-react';

export default function BusinessProfile() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Business Details
  const [businessName, setBusinessName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('27');
  const [stateName, setStateName] = useState('Maharashtra');

  // Contact Details
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Physical Address
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');

  // Bank Account Details
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [upiId, setUpiId] = useState('');

  // Logo & Terms
  const [logoUrl, setLogoUrl] = useState('');
  const [defaultTerms, setDefaultTerms] = useState('1. Goods once sold will not be taken back.\n2. Payment due within 15 days of invoice date.');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    async function fetchProfile() {
      try {
        setLoading(true);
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
    }

    fetchProfile();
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

    if (!businessName || !businessName.trim()) {
      setError('Trade Business Name is required');
      return;
    }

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
        setSuccess('🎉 Business Profile updated successfully!');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update business profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500 text-sm">
        Loading business profile...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Business Profile & GSTIN Settings - BillVyapar" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
          <Building2 className="w-7 h-7 text-indigo-600" />
          Business Profile Setup
        </h1>
        <p className="text-slate-500 text-sm">
          Set up your registered trade name, GSTIN, state code, bank details, and invoice terms
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        
        {/* Section 1: Business Identity & GSTIN */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="w-4 h-4 text-indigo-600" />
            1. Business Identification & GSTIN
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Trade Business Name *</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Apex Enterprises"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                required
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Legal Registered Name</label>
              <input
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="As per GST registration"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">15-Digit GSTIN</label>
              <input
                type="text"
                maxLength={15}
                value={gstin}
                onChange={handleGstinChange}
                placeholder="e.g. 27AAAAA0000A1Z5"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm uppercase font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">GST State Code & State</label>
              <select
                value={stateCode}
                onChange={(e) => {
                  const code = e.target.value;
                  setStateCode(code);
                  const found = INDIAN_GST_STATES.find(s => s.code === code);
                  if (found) setStateName(found.name);
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              >
                {INDIAN_GST_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Contact & Address */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <MapPin className="w-4 h-4 text-indigo-600" />
            2. Contact Details & Registered Address
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Mobile Contact Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Business Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="contact@mybusiness.com"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-slate-700 font-bold mb-1">Address Line 1</label>
              <input
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="Shop / Plot No., Building Name, Street"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Pincode</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 400001"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Bank Account for Invoice Footer */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <CreditCard className="w-4 h-4 text-indigo-600" />
            3. Bank Account Details (Printed on Invoice Footer)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Bank Name</label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="e.g. HDFC Bank"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Account Number</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="Account number"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">IFSC Code</label>
              <input
                type="text"
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0001234"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm uppercase font-mono focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Branch Name</label>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="e.g. Andheri West"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1 flex items-center justify-between">
                <span>UPI VPA / ID (For QR Code)</span>
                <span className="text-[10px] text-indigo-600 font-bold uppercase">GPay / PhonePe / Paytm</span>
              </label>
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. 9876543210@paytm or merchant@okicici"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-semibold focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Section 4: Brand Logo & Terms */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
            <Upload className="w-4 h-4 text-indigo-600" />
            4. Business Logo & Default Terms
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-700 font-bold mb-1">Upload Brand Logo</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
              />
              {logoUrl && (
                <div className="mt-3 p-2 bg-slate-50 rounded-xl border border-slate-200 inline-block">
                  <img src={logoUrl} alt="Logo Preview" className="h-12 object-contain" />
                </div>
              )}
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">Default Terms & Conditions</label>
              <textarea
                rows={3}
                value={defaultTerms}
                onChange={(e) => setDefaultTerms(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Business Profile'}</span>
          </button>
        </div>

      </form>

    </div>
  );
}
