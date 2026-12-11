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
  Settings,
  FileSpreadsheet,
  Receipt,
  User,
  Sparkles,
  Home,
  Users,
  Boxes
} from 'lucide-react';
import { 
  getBusinessProfilesList, 
  getActiveBusinessId, 
  setActiveBusiness 
} from '../utils/tenant';
import { getSyncStatus, subscribeSyncStatus } from '../services/supabase';

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [syncStatus, setSyncStatusState] = useState(getSyncStatus());
  const [currentLang, setCurrentLang] = useState(() => {
    try {
      return localStorage.getItem('gstbillo_lang') || 'en';
    } catch {
      return 'en';
    }
  });

  const handleLanguageChange = (newLang) => {
    setCurrentLang(newLang);
    try {
      localStorage.setItem('gstbillo_lang', newLang);
    } catch {}
    window.dispatchEvent(new CustomEvent('gstbillo_lang_change', { detail: { lang: newLang } }));
  };

  useEffect(() => {
    const handleLangEvent = (e) => {
      if (e.detail?.lang) {
        setCurrentLang(e.detail.lang);
      }
    };
    window.addEventListener('gstbillo_lang_change', handleLangEvent);
    return () => window.removeEventListener('gstbillo_lang_change', handleLangEvent);
  }, []);

  useEffect(() => {
    const unsub = subscribeSyncStatus((status) => {
      setSyncStatusState(status);
    });
    return () => unsub();
  }, []);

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
    window.location.reload();
  };

  const userEmail = (currentUser?.email || '').toLowerCase().trim();
  const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase().trim();
  const isAuthorizedOwner = Boolean(
    currentUser?.app_metadata?.role === 'admin' ||
    currentUser?.user_metadata?.role === 'admin' ||
    (adminEmail && userEmail === adminEmail) ||
    userEmail === 'ganeshmetku7832@gmail.com' ||
    userEmail === 'developertechx@gmail.com' ||
    !import.meta.env.PROD
  );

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
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6">
        <div className="flex items-center justify-between h-16 gap-2 min-w-0">
          
          {/* Brand Wordmark & Business Switcher */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 min-w-0">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-blue-700 flex items-center justify-center text-white font-extrabold text-xs sm:text-sm shadow-xs shrink-0">
                GB
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight whitespace-nowrap">
                  GSTBillo
                </span>
                {!currentUser && (
                  <span className="hidden sm:inline-block bg-slate-100 text-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                    Free Bill Maker
                  </span>
                )}
              </div>
            </Link>

            {/* Multi-Business Switcher Dropdown in Top Nav */}
            {currentUser && (
              <div className="relative hidden xl:block shrink-0" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setBizDropdownOpen(!bizDropdownOpen)}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
                >
                  <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <div className="max-w-[115px] 2xl:max-w-[150px]">
                    <span className="font-bold text-slate-900 text-xs truncate block leading-tight whitespace-nowrap">
                      {activeBiz.businessName || 'My Business'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono block leading-tight truncate whitespace-nowrap">
                      {activeBiz.gstin ? activeBiz.gstin : 'No GSTIN'}
                    </span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-slate-600 shrink-0" />
                </button>

                {/* Dropdown Menu */}
                {bizDropdownOpen && (
                  <div className="absolute z-50 top-full left-0 mt-1.5 w-72 bg-white rounded-2xl border border-slate-200 shadow-xl py-2 divide-y divide-slate-100 text-xs animate-fadeIn">
                    <div className="px-3 py-2 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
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
          {currentUser ? (
            <nav className="hidden lg:flex items-center gap-2.5 xl:gap-4 h-full min-w-0">
              <Link
                to="/"
                className={`h-full flex items-center px-1 text-xs xl:text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap ${
                  isActive('/') 
                    ? 'border-blue-700 text-blue-700' 
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Dashboard
              </Link>
              <Link
                to="/invoices"
                className={`h-full flex items-center px-1 text-xs xl:text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap ${
                  isActive('/invoices') 
                    ? 'border-blue-700 text-blue-700' 
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Invoices
              </Link>
              <Link
                to="/customers"
                className={`h-full flex items-center px-1 text-xs xl:text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap ${
                  isActive('/customers') || isActive('/parties') || isActive('/clients')
                    ? 'border-blue-700 text-blue-700' 
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Parties
              </Link>
              <Link
                to="/inventory"
                className={`h-full flex items-center px-1 text-xs xl:text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap ${
                  isActive('/inventory') || isActive('/items')
                    ? 'border-blue-700 text-blue-700' 
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Inventory
              </Link>
              <Link
                to="/reports"
                className={`h-full flex items-center px-1 text-xs xl:text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap ${
                  isActive('/reports') 
                    ? 'border-blue-700 text-blue-700' 
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                GSTR Reports
              </Link>
              <Link
                to="/support"
                className={`h-full flex items-center px-1 text-xs xl:text-[13px] font-semibold transition-colors border-b-2 whitespace-nowrap ${
                  isActive('/support') 
                    ? 'border-blue-700 text-blue-700' 
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Support
              </Link>
            </nav>
          ) : (
            <nav className="hidden lg:flex items-center gap-4 xl:gap-6 h-full shrink-0 text-xs lg:text-sm font-medium text-slate-600 whitespace-nowrap">
              <a href="/#how-it-works" className="hover:text-slate-900 transition-colors">How It Works</a>
              <a href="/#templates" className="hover:text-slate-900 transition-colors">Sample Bills</a>
              <a href="/#features" className="hover:text-slate-900 transition-colors">Features</a>
              <a href="/#faq" className="hover:text-slate-900 transition-colors">FAQ</a>
              <Link to="/gst-calculator" className="hover:text-slate-900 transition-colors">GST Calculator</Link>
              <Link to="/gst-bill-kaise-banaye" className="hover:text-slate-900 transition-colors">Guide</Link>
            </nav>
          )}

          {/* Right Actions & User Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Live Cloud Sync & Offline Status Indicator - ONLY for Logged-in Users */}
            {currentUser && syncStatus === 'SYNCED' && (
              <div className="hidden lg:flex items-center gap-1.5 px-2 2xl:px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0" title="Connected to Supabase PostgreSQL Database">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="hidden 2xl:inline">Synced</span>
              </div>
            )}
            {currentUser && syncStatus === 'SAVED_LOCALLY' && (
              <div className="hidden lg:flex items-center gap-1.5 px-2 2xl:px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-bold shrink-0" title="Changes saved in local browser storage">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span className="hidden 2xl:inline">Saved Locally</span>
              </div>
            )}
            {currentUser && syncStatus === 'OFFLINE' && (
              <div className="hidden lg:flex items-center gap-1.5 px-2 2xl:px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300 text-[11px] font-bold shrink-0" title="Device is offline">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                <span className="hidden 2xl:inline">Offline</span>
              </div>
            )}
            {currentUser && syncStatus === 'SETUP_REQUIRED' && (
              <div className="hidden lg:flex items-center gap-1.5 px-2 2xl:px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold shrink-0" title="Supabase environment configuration required">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span className="hidden 2xl:inline">Setup Cloud</span>
              </div>
            )}

            {currentUser ? (
              <div className="flex items-center gap-1.5 shrink-0">
                
                <Link
                  to="/invoices/new"
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 xl:px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-bold text-xs shadow-xs transition-all whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="2xl:hidden">New Bill</span>
                  <span className="hidden 2xl:inline">Create Invoice</span>
                </Link>

                {isAuthorizedOwner && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0"
                    title="Owner Admin Panel"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200 shrink-0"
                  title="Business Profile & Companies Management"
                >
                  <Building2 className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition-colors border border-slate-200 shrink-0"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>

                {/* Mobile & Tablet Menu Button */}
                <button
                  type="button"
                  aria-label="Toggle navigation menu"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200 shrink-0"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                {/* Header Language Toggle EN | हिंदी */}
                <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px] sm:text-xs font-semibold shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('en')}
                    className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded transition-colors ${currentLang === 'en' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                    aria-label="Switch to English"
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('hi')}
                    className={`px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded transition-colors ${currentLang === 'hi' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                    aria-label="Switch to Hindi"
                  >
                    हिंदी
                  </button>
                </div>

                <Link
                  to="/login"
                  className="hidden sm:flex px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap min-h-[40px] items-center"
                >
                  Sign In
                </Link>
                <Link
                  to="/invoices/new"
                  className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors shadow-xs whitespace-nowrap flex items-center shrink-0"
                >
                  <span className="hidden sm:inline">Create&nbsp;</span>New Bill
                </Link>

                {/* Mobile Menu Button for Guest */}
                <button
                  type="button"
                  aria-label="Toggle navigation menu"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="lg:hidden p-1.5 sm:p-2 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 flex items-center justify-center shrink-0"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-slate-200 space-y-2 animate-fadeIn">
            {currentUser ? (
              <>
                <div className="p-3 bg-slate-50 rounded-xl mb-3 border border-slate-200 space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Active Business Workspace:
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-xs">{activeBiz.businessName}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{activeBiz.gstin || 'Unregistered'}</div>
                    </div>
                    <Link 
                      to="/profile" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-xs text-blue-700 font-bold hover:underline"
                    >
                      Switch →
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      isActive('/') ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/invoices"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      isActive('/invoices') ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    Invoices
                  </Link>
                  <Link
                    to="/customers"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      isActive('/customers') ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    Parties
                  </Link>
                  <Link
                    to="/inventory"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      isActive('/inventory') ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    Inventory
                  </Link>
                  <Link
                    to="/reports"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      isActive('/reports') ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    GSTR Reports
                  </Link>
                  <Link
                    to="/support"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      isActive('/support') ? 'bg-blue-50 text-blue-800' : 'bg-slate-50 text-slate-700'
                    }`}
                  >
                    Support
                  </Link>
                </div>

                <div className="pt-2 space-y-2">
                  {isAuthorizedOwner && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
                    >
                      <ShieldCheck className="w-4 h-4 text-amber-300" />
                      <span>Owner Admin Panel</span>
                    </Link>
                  )}
                  <Link
                    to="/invoices/new"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full py-2.5 rounded-xl bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
                  >
                    <Plus className="w-4 h-4" />
                    <span>+ Create New Invoice</span>
                  </Link>
                </div>
              </>
            ) : (
              <div className="space-y-2 text-sm font-semibold text-slate-700">
                <Link
                  to="/invoices/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full py-3 px-4 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold min-h-[44px]"
                >
                  Create New Bill
                </Link>
                <div className="divide-y divide-slate-100 pt-1">
                  <a
                    href="/#how-it-works"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 hover:text-blue-700"
                  >
                    How It Works
                  </a>
                  <a
                    href="/#templates"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 hover:text-blue-700"
                  >
                    Sample Bills
                  </a>
                  <a
                    href="/#features"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 hover:text-blue-700"
                  >
                    Features
                  </a>
                  <a
                    href="/#faq"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 hover:text-blue-700"
                  >
                    Sawaal-Jawab (FAQ)
                  </a>
                  <Link
                    to="/gst-calculator"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 hover:text-blue-700"
                  >
                    GST Calculator
                  </Link>
                  <Link
                    to="/support"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 hover:text-blue-700"
                  >
                    Contact &amp; Support
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 text-blue-700"
                  >
                    Sign In
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Mobile App Bottom Navigation Bar (Indian MSME App Standard) */}
      {currentUser && location.pathname !== '/invoices/new' && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1 flex items-center justify-around shadow-2xl">
          <Link
            to="/"
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-[10px] font-bold transition-colors ${
              isActive('/') ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </Link>

          <Link
            to="/invoices"
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-[10px] font-bold transition-colors ${
              isActive('/invoices') ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-5 h-5" />
            <span>Sales</span>
          </Link>

          {/* Center Floating + Bill Action */}
          <Link
            to="/invoices/new"
            className="flex flex-col items-center -mt-5 group"
          >
            <div className="w-12 h-12 rounded-full bg-indigo-600 group-hover:bg-indigo-700 text-white flex items-center justify-center shadow-lg shadow-indigo-300 active:scale-95 transition-all">
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </div>
            <span className="text-[10px] font-extrabold text-indigo-700 mt-0.5">+ Bill</span>
          </Link>

          <Link
            to="/customers"
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-[10px] font-bold transition-colors ${
              isActive('/customers') || isActive('/parties') ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Users className="w-5 h-5" />
            <span>Parties</span>
          </Link>

          <Link
            to="/inventory"
            className={`flex flex-col items-center gap-0.5 py-1 px-3 text-[10px] font-bold transition-colors ${
              isActive('/inventory') || isActive('/items') ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Boxes className="w-5 h-5" />
            <span>Items</span>
          </Link>
        </nav>
      )}
    </header>
  );
}
