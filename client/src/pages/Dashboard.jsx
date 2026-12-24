import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { getCachedWorkspaceData, computeDashboardStats } from '../services/api';
import SEO from '../components/SEO';
import { formatDateDDMMYYYY } from '../utils/invoiceRule46';
import { 
  Plus, 
  FileText, 
  Users, 
  Package, 
  BarChart3, 
  ArrowRight, 
  Clock, 
  TrendingUp, 
  Building2,
  Receipt,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Check,
  Boxes,
  Briefcase,
  Share2,
  Printer,
  AlertCircle,
  Zap,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  hasLegacyLocalData, 
  getLegacyLocalStats, 
  migrateLegacyDataToSupabase 
} from '../utils/dataMigration';

export const DASHBOARD_TIMEOUT_MS = 15000;
export const DASHBOARD_ERROR_TEXT = 'Data load nahi ho paya. Dobara try karein';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const initialWorkspace = getCachedWorkspaceData();
  const initialStats =
    initialWorkspace.dashboardStats ||
    (initialWorkspace.invoices && initialWorkspace.invoices.length > 0
      ? {
          ...computeDashboardStats(initialWorkspace.invoices),
          recentInvoices: initialWorkspace.invoices.slice(0, 5)
        }
      : null);
  const hasInitialCache = Boolean(initialStats || initialWorkspace.profile);

  const [stats, setStats] = useState(initialStats);
  const [subStatus, setSubStatus] = useState(initialWorkspace.subscription || null);
  const [businessProfile, setBusinessProfile] = useState(initialWorkspace.profile || null);
  const [recentInvoices, setRecentInvoices] = useState(
    Array.isArray(initialStats?.recentInvoices) ? initialStats.recentInvoices.slice(0, 5) : []
  );
  const [loading, setLoading] = useState(!hasInitialCache);
  const [error, setError] = useState('');
  const [checklistDismissed, setChecklistDismissed] = useState(false);
  const activeRequestIdRef = useRef(0);

  // Local-to-Cloud Migration State
  const [legacyStats, setLegacyStats] = useState(getLegacyLocalStats());
  const [migrating, setMigrating] = useState(false);
  const [migrationMessage, setMigrationMessage] = useState('');
  const [migrationDismissed, setMigrationDismissed] = useState(false);

  const handleRunMigration = async () => {
    try {
      setMigrating(true);
      setMigrationMessage('');
      const res = await migrateLegacyDataToSupabase(currentUser);
      setMigrationMessage(`🎉 Successfully migrated ${res.migratedInvoices} invoices, ${res.migratedCustomers} parties, and ${res.migratedItems} items to your Supabase Cloud Database!`);
      setLegacyStats({ invoices: 0, customers: 0, items: 0 });
      loadDashboardData({ silent: true });
    } catch (err) {
      setMigrationMessage(err.message || 'Migration encountered an error.');
    } finally {
      setMigrating(false);
    }
  };

  const loadDashboardData = async ({ silent = false } = {}) => {
    const requestId = ++activeRequestIdRef.current;
    let timeoutId = null;

    try {
      if (!silent && !hasInitialCache) {
        setLoading(true);
      }
      setError('');

      const fetchPromise = Promise.all([
        api.get('/reports/dashboard-stats?includeRecent=1'),
        api.get('/subscription/status'),
        api.get('/profile')
      ]);

      const timeoutPromise = new Promise((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('DASHBOARD_TIMEOUT')), DASHBOARD_TIMEOUT_MS);
      });

      const [statsRes, subRes, profRes] = await Promise.race([fetchPromise, timeoutPromise]);
      if (requestId !== activeRequestIdRef.current) return;

      if (statsRes.data?.success && statsRes.data?.data) {
        setStats(statsRes.data.data);
        setRecentInvoices(
          Array.isArray(statsRes.data.data.recentInvoices)
            ? statsRes.data.data.recentInvoices.slice(0, 5)
            : []
        );
      }
      if (subRes.data?.success) setSubStatus(subRes.data.data);
      if (profRes.data?.success) setBusinessProfile(profRes.data.data);
    } catch (err) {
      if (requestId !== activeRequestIdRef.current) return;
      console.error('Dashboard data error:', err);
      if (!stats) {
        setError(DASHBOARD_ERROR_TEXT);
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      if (requestId === activeRequestIdRef.current) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadDashboardData();
    return () => {
      activeRequestIdRef.current += 1;
    };
  }, []);

  const displayName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Business Owner';
  const hasBusinessProfile = Boolean(businessProfile && businessProfile.businessName && businessProfile.businessName !== 'My Business');
  const hasInvoices = Boolean(stats && stats.totalInvoices > 0);

  const handleShareWhatsApp = (inv) => {
    const custName = inv.customer?.name || 'Customer';
    const total = (inv.grandTotal || 0).toLocaleString('en-IN');
    const balance = (inv.balanceDue || 0).toLocaleString('en-IN');
    const bizName = businessProfile?.businessName || 'Our Business';
    const phone = inv.customer?.phone ? inv.customer.phone.replace(/\D/g, '') : '';
    const cleanPhone = phone.length === 10 ? `91${phone}` : phone;

    const msg = encodeURIComponent(
      `Namaste ${custName}! 🙏\n\nYour invoice #${inv.invoiceNumber} from *${bizName}* is ready.\n\n` +
      `💰 *Bill Amount:* ₹${total}\n` +
      (inv.status !== 'PAID' ? `⚠️ *Balance Due:* ₹${balance}\n` : `✅ *Status:* Paid in Full\n`) +
      `📅 *Date:* ${formatDateDDMMYYYY(inv.invoiceDate)}\n\n` +
      `Thank you for doing business with us!`
    );

    const url = cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
    window.open(url, '_blank');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 text-slate-900 font-sans">
      <SEO 
        title="Dashboard - GSTBillo Fast GST Bill Maker &amp; Inventory" 
        noindex={true} 
      />
      
      {/* Top Banner & Fast Action Bar */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {currentUser ? (
          <>
            <div className="space-y-0.5">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                Welcome back, {displayName} 👋
              </h1>
              <p className="text-slate-500 text-xs sm:text-sm">
                Here is your store summary, outstanding udhaar, and daily billing overview.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                to="/customers"
                className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs transition-colors"
              >
                + Add Party
              </Link>
              <Link
                to="/invoices/new"
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-indigo-200 flex items-center gap-2 transition-all"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>+ Nayi Sale (Create Bill)</span>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-indigo-50 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-indigo-100 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-indigo-600 fill-indigo-600" /> 20-Sec Fast Billing
                </span>
                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-100">
                  100% Free
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                GSTBillo - Fast GST Bill &amp; Invoice Maker 👋
              </h1>
              <p className="text-slate-500 text-xs sm:text-sm">
                Dukan aur Business ka GST &amp; Non-GST bill banayein 20 second me aur seedha customer ko WhatsApp karein.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/invoices/new"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs transition-colors shadow-xs flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 fill-white" />
                <span>+ Naya Bill Banayein</span>
              </Link>
              <Link
                to="/signup"
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              >
                Register Free
              </Link>
            </div>
          </>
        )}
      </div>

      {/* Local-to-Cloud Migration Card (DAT-01 Data Preservation) */}
      {currentUser && !migrationDismissed && legacyStats && (legacyStats.invoices > 0 || legacyStats.customers > 0 || legacyStats.items > 0) && (
        <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-700/50 flex flex-col sm:flex-row items-center justify-between gap-5 animate-fadeIn">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-2xl text-amber-300 shrink-0">
              <Sparkles className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="font-extrabold text-sm sm:text-base text-white">
                Offline Invoices Detected ({legacyStats.invoices} Invoices, {legacyStats.customers} Parties, {legacyStats.items} Items)
              </h3>
              <p className="text-indigo-200 text-xs leading-relaxed">
                You have offline data saved in this browser. Click below to move them to your free account so they are never lost.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0 self-end sm:self-auto">
            <button
              onClick={handleRunMigration}
              disabled={migrating}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-extrabold text-xs shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 whitespace-nowrap"
            >
              {migrating ? 'Syncing to Cloud...' : '🚀 Migrate to Cloud DB'}
            </button>
            <button
              onClick={() => setMigrationDismissed(true)}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {migrationMessage && (
        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs font-bold flex items-center justify-between gap-3 animate-fadeIn">
          <span>{migrationMessage}</span>
          <button onClick={() => setMigrationMessage('')} className="text-indigo-600 hover:text-indigo-800">✕</button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && (
        <div className="space-y-6 animate-pulse" data-testid="dashboard-skeleton">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="h-28 bg-slate-200/70 rounded-2xl"></div>
            <div className="h-28 bg-slate-200/70 rounded-2xl"></div>
            <div className="h-28 bg-slate-200/70 rounded-2xl"></div>
            <div className="h-28 bg-slate-200/70 rounded-2xl"></div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-3">
            <div className="h-5 w-44 bg-slate-200/70 rounded"></div>
            <div className="h-10 bg-slate-100 rounded-xl"></div>
            <div className="h-10 bg-slate-100 rounded-xl"></div>
            <div className="h-10 bg-slate-100 rounded-xl"></div>
          </div>
        </div>
      )}

      {/* Error Retry Banner */}
      {error && !loading && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            onClick={loadDashboardData}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* First-Time User Onboarding Checklist */}
      {currentUser && !checklistDismissed && (!hasBusinessProfile || !hasInvoices) && !loading && (
        <div className="bg-gradient-to-br from-indigo-50/80 via-white to-indigo-50/40 rounded-2xl p-5 border border-indigo-100 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Getting Started with GSTBillo</h3>
                <p className="text-slate-500 text-xs">Complete 4 quick steps to customize your bills and start selling</p>
              </div>
            </div>
            <button
              onClick={() => setChecklistDismissed(true)}
              className="text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕ Dismiss
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            <Link
              to="/profile"
              className={`p-3 rounded-xl border transition-all flex items-center gap-3 ${
                hasBusinessProfile ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-white border-slate-200 hover:border-indigo-300'
              }`}
            >
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                hasBusinessProfile ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {hasBusinessProfile ? <Check className="w-3.5 h-3.5" /> : '1'}
              </div>
              <div className="text-xs">
                <span className="font-bold block">Business Profile</span>
                <span className="text-[10px] text-slate-500">{hasBusinessProfile ? '✓ Completed' : 'Add GSTIN & UPI QR'}</span>
              </div>
            </Link>

            <Link
              to="/customers"
              className="p-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 transition-all flex items-center gap-3"
            >
              <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                2
              </div>
              <div className="text-xs">
                <span className="font-bold block">Add Parties</span>
                <span className="text-[10px] text-slate-500">Grahak &amp; Khata</span>
              </div>
            </Link>

            <Link
              to="/inventory"
              className="p-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 transition-all flex items-center gap-3"
            >
              <div className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                3
              </div>
              <div className="text-xs">
                <span className="font-bold block">Add Inventory</span>
                <span className="text-[10px] text-slate-500">Products &amp; Rates</span>
              </div>
            </Link>

            <Link
              to="/invoices/new"
              className={`p-3 rounded-xl border transition-all flex items-center gap-3 ${
                hasInvoices ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-white border-slate-200 hover:border-indigo-300'
              }`}
            >
              <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold ${
                hasInvoices ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {hasInvoices ? <Check className="w-3.5 h-3.5" /> : '4'}
              </div>
              <div className="text-xs">
                <span className="font-bold block">First Invoice</span>
                <span className="text-[10px] text-slate-500">{hasInvoices ? '✓ Invoice Created' : '20-Sec Fast Bill'}</span>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* 4 Vyapar-Style High-Impact KPI Cards */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Total Sales (Kul Bikri) */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-1 relative overflow-hidden">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>Total Sales (Bikri)</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-mono">
              ₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-emerald-700 font-bold flex items-center gap-1">
              <span>Gross revenue generated</span>
            </p>
          </div>

          {/* Pending Receivables (Paisa Aana Baaki / Udhaar) */}
          <div className="bg-white rounded-2xl p-5 border border-amber-200/90 shadow-xs space-y-1 relative overflow-hidden bg-gradient-to-b from-amber-50/30 to-white">
            <div className="flex items-center justify-between text-amber-800 text-xs font-bold uppercase tracking-wider">
              <span>To Collect (Udhaar)</span>
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-700 tracking-tight font-mono">
              ₹{(stats?.unpaidAmount || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-amber-700 font-bold">
              {stats?.unpaidCount || 0} Pending payment(s)
            </p>
          </div>

          {/* Total Invoices Count */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>Bills Generated</span>
              <Receipt className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-indigo-600 tracking-tight font-mono">
              {stats?.totalInvoices || 0}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">GST Documents Issued</p>
          </div>

          {/* GST Tax Collected */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-1">
            <div className="flex items-center justify-between text-slate-400 text-xs font-bold uppercase tracking-wider">
              <span>GST Tax Collected</span>
              <Building2 className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight font-mono">
              ₹{(stats?.totalGstCollected || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">CGST, SGST &amp; IGST Combined</p>
          </div>

        </div>
      )}

      {/* Recent Invoices / Transactions (Bikri ka Hisab) */}
      {!loading && recentInvoices.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Recent Sales &amp; Invoices
              </h2>
              <p className="text-slate-500 text-xs">
                Latest customer bills with 1-click WhatsApp share and print
              </p>
            </div>
            <Link
              to="/invoices"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
            >
              <span>View All Invoices</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-3">Bill No</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Party Name</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                  <th className="py-2.5 px-3 text-center">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentInvoices.map((inv, idx) => (
                  <tr key={inv.id || idx} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                      #{inv.invoiceNumber}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500 font-medium">
                      {inv.invoiceDate}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">
                      {inv.customer?.name || 'Cash Sale'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-black text-slate-900">
                      ₹{(inv.grandTotal || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        inv.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : inv.status === 'PARTIALLY PAID'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {inv.status || 'UNPAID'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleShareWhatsApp(inv)}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                          title="Share on WhatsApp"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          to="/invoices"
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition-colors"
                        >
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quick Action Navigation Cards */}
      <div className="space-y-3">
        <h2 className="text-base font-extrabold text-slate-900 tracking-tight">Core Modules</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/invoices/new"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all group block"
          >
            <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform font-bold">
              <Zap className="w-4 h-4 fill-indigo-600" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 flex items-center justify-between">
              20-Sec Billing
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Split screen with live invoice preview &amp; WhatsApp share.</p>
          </Link>

          <Link
            to="/customers"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all group block"
          >
            <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform font-bold">
              <Users className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 flex items-center justify-between">
              Parties Directory
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Manage customer GSTIN directory, address &amp; party ledger.</p>
          </Link>

          <Link
            to="/inventory"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all group block"
          >
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform font-bold">
              <Boxes className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 flex items-center justify-between">
              Items &amp; Inventory
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Products, HSN codes, unit rates &amp; stock alert tracking.</p>
          </Link>

          <Link
            to="/reports"
            className="bg-white p-5 rounded-2xl border border-slate-200/80 hover:border-indigo-500 shadow-xs hover:shadow-md transition-all group block"
          >
            <div className="h-9 w-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform font-bold">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm group-hover:text-indigo-600 flex items-center justify-between">
              GSTR-1 JSON Reports
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">1-click JSON export for GST Portal offline utility.</p>
          </Link>
        </div>
      </div>

    </div>
  );
}
