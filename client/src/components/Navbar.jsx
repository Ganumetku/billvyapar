import React, { useState } from 'react';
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
  Headphones
} from 'lucide-react';

export default function Navbar() {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
          <Link to="/" className="flex items-center gap-3">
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

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 h-full">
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
              Customers
            </Link>
            <Link
              to="/items"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/items') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Products
            </Link>
            <Link
              to="/reports"
              className={`h-full flex items-center px-1 text-sm font-medium transition-colors border-b-2 ${
                isActive('/reports') 
                  ? 'border-indigo-600 text-indigo-600 font-semibold' 
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              GST Reports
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
                  className="hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Invoice</span>
                </Link>

                <Link
                  to="/subscription"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold border border-amber-200/80 transition-colors"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                  <span className="hidden sm:inline">Upgrade Pro</span>
                </Link>

                {isAuthorizedOwner && (
                  <Link
                    to="/admin"
                    className="p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors border border-indigo-200"
                    title="Owner Admin Panel"
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </Link>
                )}

                <Link
                  to="/profile"
                  className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors border border-slate-200"
                  title="Business Settings"
                >
                  <Building2 className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 transition-colors border border-slate-200"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>

                {/* Mobile Menu Button */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-lg text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Create Account
                </Link>

                {/* Mobile Menu Button for Guest */}
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="md:hidden p-2 rounded-lg bg-slate-100 text-slate-700 border border-slate-200"
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </div>
            )}
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 py-3 space-y-1 bg-white">
            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive('/') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Dashboard
            </Link>
            <Link
              to="/invoices/new"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-bold text-white bg-indigo-600"
            >
              + Create New Invoice
            </Link>
            <Link
              to="/invoices"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive('/invoices') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Invoices
            </Link>
            <Link
              to="/customers"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive('/customers') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Customers
            </Link>
            <Link
              to="/items"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive('/items') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Products
            </Link>
            <Link
              to="/reports"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive('/reports') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              GST Reports
            </Link>
            <Link
              to="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium ${isActive('/contact') ? 'bg-indigo-50 text-indigo-600 font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
            >
              Contact Support
            </Link>
          </div>
        )}

      </div>
    </header>
  );
}
