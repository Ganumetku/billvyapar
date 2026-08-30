import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  LogOut, 
  Menu, 
  X, 
  Crown,
  Plus,
  ShieldCheck,
  Headphones,
  ChevronDown,
  Check,
  Briefcase,
  ExternalLink,
  Settings
} from 'lucide-react';
import { 
  getBusinessProfilesList, 
  getActiveBusinessId, 
  setActiveBusiness 
} from '../utils/tenant';

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Multi-Business Switcher State
  const [businessList, setBusinessList] = useState(getBusinessProfilesList());
  const [activeBizId, setActiveBizId] = useState(getActiveBusinessId());
  const [bizDropdownOpen, setBizDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const activeBiz = businessList.find(b => b.id === activeBizId) || businessList[0] || { businessName: 'Primary Business', gstin: '' };

  useEffect(() => {
    const handleBizSwitched = (e) => {
      setActiveBizId(e.detail?.businessId || getActiveBusinessId());
      setBusinessList(getBusinessProfilesList());
    };

    const handleBizListUpdated = (e) => {
      setBusinessList(e.detail?.businesses || getBusinessProfilesList());
    };

    window.addEventListener('billvyapar_business_switched', handleBizSwitched);
    window.addEventListener('billvyapar_business_list_updated', handleBizListUpdated);

    return () => {
      window.removeEventListener('billvyapar_business_switched', handleBizSwitched);
      window.removeEventListener('billvyapar_business_list_updated', handleBizListUpdated);
    };
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setBizDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSwitchBusiness = (bizId) => {
    setActiveBusiness(bizId);
    setActiveBizId(bizId);
    setBizDropdownOpen(false);
    // Reload current page route so all components refetch with the new business tenant
    window.location.reload();
  };

  const ALLOWED_ADMIN_EMAILS = [
    'ganeshmetku7832@gmail.com'
  ];

  const userEmail = (currentUser?.email || '').toLowerCase().trim();
  const isAuthorizedOwner = userEmail === 'ganeshmetku7832@gmail.com';

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Wordmark & Logo */}
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-3 shrink-0">
              <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-sm shadow-xs">
                BV
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-slate-900 text-lg tracking-tight">
                  BillVyapar
                </span>
                <span className="bg-indigo-50 text-indigo-700 text-[11px] font-bold px-2 py-0.5 rounded-md border border-indigo-100">
                  GST
                </span>
              </div>
            </Link>

            {/* Multi-Business Switcher Dropdown in Top Nav */}
            {currentUser && (
              <div className="relative hidden lg:block" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setBizDropdownOpen(!bizDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
                >
                  <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="max-w-[160px]">
                    <span className="font-bold text-slate-900 text-xs truncate block leading-tight">
                      {activeBiz.businessName || 'My Business'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono block leading-tight">
                      {activeBiz.gstin ? activeBiz.gstin : 'No GSTIN'}
                    </span>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>

                {/* Dropdown Menu */}
                {bizDropdownOpen && (
                  <div className="absolute z-50 top-full left-0 mt-1.5 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 divide-y divide-slate-100 text-xs animate-fadeIn">
                    <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Switch Active Business
                    </div>

                    <div className="max-h-60 overflow-y-auto py-1">
                      {businessList.map(biz => {
                        const isCurrent = biz.id === activeBizId;
                        return (
                          <div
                            key={biz.id}
                            onClick={() => handleSwitchBusiness(biz.id)}
                            className={`px-3.5 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between gap-2 ${
                              isCurrent ? 'bg-indigo-50/70' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <span className={`font-bold block truncate ${isCurrent ? 'text-indigo-900' : 'text-slate-900'}`}>
                                {biz.businessName}
                              </span>
                              <span className="text-[11px] text-slate-500 font-mono block">
                                {biz.gstin ? `GSTIN: ${biz.gstin}` : 'Unregistered'} {biz.city ? `• ${biz.city}` : ''}
                              </span>
                            </div>
                            {isCurrent && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-2 space-y-1 bg-slate-50/50">
                      <Link
                        to="/profile"
                        onClick={() => setBizDropdownOpen(false)}
                        className="w-full px-3 py-2 rounded-xl text-indigo-600 hover:bg-indigo-50 font-bold flex items-center gap-2 transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Add / Manage Businesses</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-5 h-full">
            <Link
              to="/"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Dashboard
            </Link>
            <Link
              to="/invoices"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/invoices') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Invoices
            </Link>
            <Link
              to="/customers"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/customers') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Parties
            </Link>
            <Link
              to="/items"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/items') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Inventory
            </Link>
            <Link
              to="/reports"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/reports') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              GSTR-1 Reports
            </Link>
            <Link
              to="/contact"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/contact') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Support
            </Link>
          </nav>

          {/* Actions & User Profile */}
          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2.5">
                
                <Link
                  to="/invoices/new"
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Invoice</span>
                </Link>

                <Link
                  to="/subscription"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold border border-amber-200/80 transition-colors"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                  <span className="hidden sm:inline">Upgrade Pro</span>
                </Link>

                {isAuthorizedOwner && (
                  <Link
                    to="/admin"
                    className="p-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors border border-indigo-200"
                    title="Owner Admin Panel"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200"
                  title="Business Profile & Companies Management"
                >
                  <Building2 className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition-colors border border-slate-200"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>

                {/* Mobile Menu Button */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Create Account
                </Link>

                {/* Mobile Menu Button for Guest */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 rounded-xl bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 py-3 space-y-2 bg-white">
            {/* Mobile Business Switcher */}
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Business Profile</span>
              <div className="font-bold text-slate-900 text-xs">{activeBiz.businessName}</div>
              <div className="text-[11px] text-slate-500 font-mono">{activeBiz.gstin || 'Unregistered'}</div>
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-bold text-indigo-600 hover:text-indigo-800 block pt-1"
              >
                Switch or Add Business →
              </Link>
            </div>

            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${isActive('/') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Dashboard
            </Link>
            <Link
              to="/invoices/new"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600"
            >
              + Create New Invoice
            </Link>
            <Link
              to="/invoices"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${isActive('/invoices') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Invoices &amp; Ledger
            </Link>
            <Link
              to="/customers"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${isActive('/customers') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Parties / Customers
            </Link>
            <Link
              to="/items"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${isActive('/items') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Inventory &amp; Products
            </Link>
            <Link
              to="/reports"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${isActive('/reports') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              GSTR-1 Reports &amp; Sales
            </Link>
            <Link
              to="/profile"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-xl text-sm font-medium ${isActive('/profile') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Business Settings
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
