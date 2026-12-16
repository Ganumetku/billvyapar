import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getCachedWorkspaceData } from '../services/api';
import SEO from '../components/SEO';
import { INDIAN_GST_STATES } from '../utils/gstStateCodes';
import { getTenantId } from '../utils/tenant';
import { 
  Users, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  X, 
  Building2, 
  MapPin, 
  Phone,
  Mail,
  Truck,
  FilePlus,
  CheckCircle2,
  ShieldCheck,
  Building,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Filter
} from 'lucide-react';

function getCachedCustomers() {
  try {
    const cached = getCachedWorkspaceData();
    if (cached.customers && cached.customers.length > 0) {
      return cached.customers;
    }
    const tenantId = getTenantId();
    const raw = localStorage.getItem('billvyapar_cloud_db_v2');
    if (raw) {
      const parsed = JSON.parse(raw);
      const doublePrefixed = 'user_' + tenantId;
      if (parsed.customers) {
        if (parsed.customers[tenantId] && parsed.customers[tenantId].length > 0) {
          return parsed.customers[tenantId];
        }
        if (parsed.customers[doublePrefixed] && parsed.customers[doublePrefixed].length > 0) {
          return parsed.customers[doublePrefixed];
        }
        if (parsed.customers['default_tenant'] && parsed.customers['default_tenant'].length > 0) {
          return parsed.customers['default_tenant'];
        }
      }
    }
  } catch (e) {}
  return [];
}

export default function Customers() {
  const navigate = useNavigate();
  const initialCache = getCachedCustomers();
  const [customers, setCustomers] = useState(initialCache);
  const [loading, setLoading] = useState(initialCache.length === 0);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'B2B' | 'B2C'

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('27');
  const [stateName, setStateName] = useState('Maharashtra');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');

  // Shipping Address Fields
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [shippingAddressLine1, setShippingAddressLine1] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingStateCode, setShippingStateCode] = useState('27');
  const [shippingPincode, setShippingPincode] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers');
      if (res.data?.success && res.data?.data) {
        setCustomers(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching customers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openModal = (cust = null) => {
    setError('');
    setSuccess('');
    if (cust) {
      setEditingCustomer(cust);
      setName(cust.name || '');
      setGstin(cust.gstin || '');
      setStateCode(cust.stateCode || '27');
      setStateName(cust.stateName || 'Maharashtra');
      setPhone(cust.phone || '');
      setEmail(cust.email || '');
      setAddressLine1(cust.addressLine1 || '');
      setCity(cust.city || '');
      setPincode(cust.pincode || '');

      const hasShipping = Boolean(cust.shippingAddressLine1 || cust.shippingCity || cust.shippingPincode);
      setSameAsBilling(!hasShipping);
      setShippingAddressLine1(cust.shippingAddressLine1 || cust.addressLine1 || '');
      setShippingCity(cust.shippingCity || cust.city || '');
      setShippingStateCode(cust.shippingStateCode || cust.stateCode || '27');
      setShippingPincode(cust.shippingPincode || cust.pincode || '');
    } else {
      setEditingCustomer(null);
      setName('');
      setGstin('');
      setStateCode('27');
      setStateName('Maharashtra');
      setPhone('');
      setEmail('');
      setAddressLine1('');
      setCity('');
      setPincode('');
      setSameAsBilling(true);
      setShippingAddressLine1('');
      setShippingCity('');
      setShippingStateCode('27');
      setShippingPincode('');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCustomer(null);
  };

  const handleGstinChange = (e) => {
    const val = e.target.value.toUpperCase();
    setGstin(val);
    if (val.length >= 2) {
      const prefix = val.substring(0, 2);
      const foundState = INDIAN_GST_STATES.find(s => s.code === prefix);
      if (foundState) {
        setStateCode(foundState.code);
        setStateName(foundState.name);
        if (sameAsBilling) {
          setShippingStateCode(foundState.code);
        }
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim()) {
      setError('Party / Customer Name is required');
      return;
    }

    const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    if (gstin && gstin.trim().length > 0) {
      const cleanGstin = gstin.trim().toUpperCase();
      if (cleanGstin.length !== 15) {
        setError('GSTIN must be exactly 15 characters long');
        return;
      }
      if (!GSTIN_REGEX.test(cleanGstin)) {
        setError('Invalid GSTIN format. Example format: 27AAAAA0000A1Z5');
        return;
      }
    }

    try {
      setSubmitting(true);
      const payload = {
        name: name.trim(),
        gstin: gstin.trim().toUpperCase(),
        stateCode,
        stateName,
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        addressLine1: addressLine1.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        shippingAddressLine1: sameAsBilling ? addressLine1.trim() : shippingAddressLine1.trim(),
        shippingCity: sameAsBilling ? city.trim() : shippingCity.trim(),
        shippingStateCode: sameAsBilling ? stateCode : shippingStateCode,
        shippingPincode: sameAsBilling ? pincode.trim() : shippingPincode.trim()
      };

      if (editingCustomer) {
        const res = await api.put(`/customers/${editingCustomer.id}`, payload);
        if (res.data.success) {
          if (res.data.data) {
            setCustomers(prev => prev.map(c => c.id === editingCustomer.id ? res.data.data : c));
          } else {
            fetchCustomers();
          }
          setSuccess('✅ Party updated successfully!');
          setTimeout(closeModal, 700);
        }
      } else {
        const res = await api.post('/customers', payload);
        if (res.data.success) {
          if (res.data.data) {
            setCustomers(prev => [res.data.data, ...prev]);
          } else {
            fetchCustomers();
          }
          setSuccess('🎉 Party added to directory!');
          setTimeout(closeModal, 700);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save customer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, custName) => {
    if (window.confirm(`Are you sure you want to delete party "${custName}"?`)) {
      try {
        const res = await api.delete(`/customers/${id}`);
        if (res.data.success) {
          setCustomers(prev => prev.filter(c => c.id !== id));
        }
      } catch (err) {
        console.error('Error deleting customer:', err);
      }
    }
  };

  const handleCreateInvoiceForParty = (cust) => {
    navigate('/invoices/new', { state: { preselectedCustomer: cust } });
  };

  // Stats
  const totalCount = customers.length;
  const b2bCount = customers.filter(c => Boolean(c.gstin && c.gstin.trim())).length;
  const b2cCount = totalCount - b2bCount;

  // Filter & Search
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const filteredCustomers = customers.filter(c => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      (c.name || '').toLowerCase().includes(q) ||
      (c.gstin || '').toLowerCase().includes(q) ||
      (c.phone || '').includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.city || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;

    if (filterType === 'B2B') return Boolean(c.gstin && c.gstin.trim());
    if (filterType === 'B2C') return !c.gstin || !c.gstin.trim();
    return true;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterType]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCustomers = filteredCustomers.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Party &amp; Client Master - GSTBillo" 
        noindex={true} 
      />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <Users className="w-8 h-8 text-indigo-600" />
            Party & Client Master
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Maintain your customer directory with GSTIN, billing, and shipping details for 1-click invoice creation
          </p>
        </div>

        <button
          onClick={() => openModal()}
          className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-100 flex items-center justify-center gap-2 transition-all transform active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Party</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div 
          onClick={() => setFilterType('ALL')}
          className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${filterType === 'ALL' ? 'border-indigo-500 ring-2 ring-indigo-100 shadow-sm' : 'border-slate-200 hover:border-slate-300 shadow-xs'}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Parties</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">{totalCount}</p>
          <p className="text-xs text-slate-400 mt-0.5">All registered & consumer clients</p>
        </div>

        <div 
          onClick={() => setFilterType('B2B')}
          className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${filterType === 'B2B' ? 'border-emerald-500 ring-2 ring-emerald-100 shadow-sm' : 'border-slate-200 hover:border-slate-300 shadow-xs'}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">B2B Registered</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-emerald-700 mt-2">{b2bCount}</p>
          <p className="text-xs text-slate-400 mt-0.5">With valid GSTIN for input tax credit</p>
        </div>

        <div 
          onClick={() => setFilterType('B2C')}
          className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all ${filterType === 'B2C' ? 'border-blue-500 ring-2 ring-blue-100 shadow-sm' : 'border-slate-200 hover:border-slate-300 shadow-xs'}`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">B2C Retail / Unregistered</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-blue-700 mt-2">{b2cCount}</p>
          <p className="text-xs text-slate-400 mt-0.5">Consumers & un-registered parties</p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search party by name, GSTIN, phone, city..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${filterType === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            All ({totalCount})
          </button>
          <button
            onClick={() => setFilterType('B2B')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${filterType === 'B2B' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
          >
            B2B GST ({b2bCount})
          </button>
          <button
            onClick={() => setFilterType('B2C')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${filterType === 'B2C' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-700 hover:bg-blue-100'}`}
          >
            B2C ({b2cCount})
          </button>
        </div>
      </div>

      {/* Customers Table / Directory */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-14 bg-slate-100 rounded w-full"></div>
            <div className="h-14 bg-slate-100 rounded w-full"></div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="p-16 text-center space-y-4">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto">
              <Users className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-slate-800 font-bold text-base">No parties found</p>
              <p className="text-slate-500 text-xs">
                {searchQuery ? 'Try changing your search query or filters' : 'Add your first party to automatically fill invoices in 1-click'}
              </p>
            </div>
            <button
              onClick={() => openModal()}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-sm"
            >
              + Add First Party
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4">Party / Trade Name</th>
                    <th className="py-3.5 px-4">GSTIN & Type</th>
                    <th className="py-3.5 px-4">State & Code</th>
                    <th className="py-3.5 px-4">Contact Info</th>
                    <th className="py-3.5 px-4">Address</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {paginatedCustomers.map((cust, index) => {
                    const serialNo = startIndex + index + 1;
                    const isB2B = Boolean(cust.gstin && cust.gstin.trim());
                    return (
                      <tr key={cust.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-4 px-4 text-center font-bold text-slate-400 text-xs">
                          {serialNo}
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-900">{cust.name}</div>
                          {cust.shippingCity && cust.shippingCity !== cust.city && (
                            <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Truck className="w-3 h-3" /> Ship: {cust.shippingCity}
                            </div>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          {isB2B ? (
                            <div>
                              <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {cust.gstin}
                              </span>
                              <span className="block mt-1 text-[10px] font-bold text-emerald-600 uppercase">
                                Registered B2B
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                              Unregistered B2C
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-xs font-bold text-slate-800">
                            {cust.stateName || 'Maharashtra'}
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">
                            Code: {cust.stateCode || '27'}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          {cust.phone ? (
                            <a href={`tel:${cust.phone}`} className="text-xs text-slate-700 font-medium hover:text-indigo-600 flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" /> {cust.phone}
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                          {cust.email && (
                            <a href={`mailto:${cust.email}`} className="text-[11px] text-slate-500 hover:text-indigo-600 flex items-center gap-1 mt-0.5">
                              <Mail className="w-3 h-3 text-slate-400" /> {cust.email}
                            </a>
                          )}
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-600 max-w-[200px] truncate">
                          {cust.addressLine1 ? (
                            <div>
                              <span className="font-medium">{cust.addressLine1}</span>
                              {(cust.city || cust.pincode) && (
                                <div className="text-slate-400 text-[11px]">
                                  {cust.city}{cust.pincode ? ` - ${cust.pincode}` : ''}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleCreateInvoiceForParty(cust)}
                              title="Create Invoice for this party"
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center gap-1 transition-colors"
                            >
                              <FilePlus className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Bill</span>
                            </button>
                            <button
                              onClick={() => openModal(cust)}
                              title="Edit Party"
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(cust.id, cust.name)}
                              title="Delete Party"
                              className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors"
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
            {filteredCustomers.length > 0 && (
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
                <div className="font-medium">
                  Showing <span className="font-bold text-slate-900">{startIndex + 1}</span> to <span className="font-bold text-slate-900">{Math.min(startIndex + itemsPerPage, filteredCustomers.length)}</span> of <span className="font-bold text-slate-900">{filteredCustomers.length}</span> parties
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

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full border border-slate-200 shadow-2xl space-y-6 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {editingCustomer ? 'Edit Party Details' : 'Add New Party / Client'}
                  </h3>
                  <p className="text-xs text-slate-400">Enter GST and address information</p>
                </div>
              </div>
              <button onClick={closeModal} className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                <span>⚠️</span> {error}
              </div>
            )}

            {success && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              {/* Section 1: Basic Info */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-indigo-600" />
                  Basic Information
                </h4>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Party / Business Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Electronics / Sharma Traders"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      GSTIN <span className="text-slate-400 font-normal">(Optional for B2C)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={gstin}
                      onChange={handleGstinChange}
                      placeholder="27AAAAA0000A1Z5"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm uppercase font-mono font-bold tracking-wider focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">State / Place of Supply *</label>
                    <select
                      value={stateCode}
                      onChange={(e) => {
                        const code = e.target.value;
                        setStateCode(code);
                        const found = INDIAN_GST_STATES.find(s => s.code === code);
                        if (found) setStateName(found.name);
                        if (sameAsBilling) setShippingStateCode(code);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium"
                    >
                      {INDIAN_GST_STATES.map(s => (
                        <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Mobile Phone</label>
                    <input
                      type="tel"
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 9876543210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. client@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Billing Address */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                  Billing Address
                </h4>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Address (Street / Building / Area)</label>
                  <input
                    type="text"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="Shop No. 12, MG Road, Commercial Complex"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">City / District</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Pune"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">PIN Code</label>
                    <input
                      type="text"
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                      placeholder="e.g. 411001"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Shipping Address */}
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-indigo-600" />
                    Shipping / Delivery Address
                  </h4>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-600 text-xs font-semibold select-none">
                    <input
                      type="checkbox"
                      checked={sameAsBilling}
                      onChange={(e) => setSameAsBilling(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                    />
                    <span>Same as Billing Address</span>
                  </label>
                </div>

                {!sameAsBilling && (
                  <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 animate-fadeIn">
                    <div>
                      <label className="block text-slate-700 font-bold mb-1">Shipping Street Address</label>
                      <input
                        type="text"
                        value={shippingAddressLine1}
                        onChange={(e) => setShippingAddressLine1(e.target.value)}
                        placeholder="Warehouse 4, Industrial Area"
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-slate-700 font-bold mb-1">City</label>
                        <input
                          type="text"
                          value={shippingCity}
                          onChange={(e) => setShippingCity(e.target.value)}
                          placeholder="e.g. Pune"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                        />
                      </div>

                      <div>
                        <label className="block text-slate-700 font-bold mb-1">State Code</label>
                        <select
                          value={shippingStateCode}
                          onChange={(e) => setShippingStateCode(e.target.value)}
                          className="w-full px-2 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                        >
                          {INDIAN_GST_STATES.map(s => (
                            <option key={s.code} value={s.code}>{s.code} - {s.name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-700 font-bold mb-1">PIN Code</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={shippingPincode}
                          onChange={(e) => setShippingPincode(e.target.value.replace(/\D/g, ''))}
                          placeholder="411001"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Footer Buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-100 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : (editingCustomer ? 'Update Party' : 'Save Party')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
