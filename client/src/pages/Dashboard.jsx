import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SEO from '../components/SEO';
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
  Briefcase
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { 
  hasLegacyLocalData, 
  getLegacyLocalStats, 
  migrateLegacyDataToSupabase 
} from '../utils/dataMigration';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [subStatus, setSubStatus] = useState(null);
  const [businessProfile, setBusinessProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checklistDismissed, setChecklistDismissed] = useState(false);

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
      loadDashboardData();
    } catch (err) {
      setMigrationMessage(err.message || 'Migration encountered an error.');
    } finally {
      setMigrating(false);
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, subRes, profRes] = await Promise.all([
        api.get('/reports/dashboard-stats'),
        api.get('/subscription/status'),
        api.get('/profile')
      ]);
      if (statsRes.data?.success) setStats(statsRes.data.data);
      if (subRes.data?.success) setSubStatus(subRes.data.data);
      if (profRes.data?.success) setBusinessProfile(profRes.data.data);
    } catch (err) {
      console.error('Dashboard data error:', err);
      setError('Unable to load dashboard data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const displayName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Business Owner';

  const hasBusinessProfile = Boolean(businessProfile && businessProfile.businessName && businessProfile.businessName !== 'My Business');
  const hasInvoices = Boolean(stats && stats.totalInvoices > 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900 font-sans">
      <SEO 
        title="Dashboard - BillVyapar GST Billing & Inventory" 
        noindex={true} 
      />
      
      {/* Page Header & Primary Action */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
        {currentUser ? (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Welcome back, {displayName} 👋
              </h1>
              <p className="text-slate-500 text-sm">
                Here is your GST billing summary, inventory movements, and revenue overview.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/reports"
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs shadow-xs transition-colors"
              >
                GSTR-1 Reports
              </Link>
              <Link
                to="/invoices/new"
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-bold text-xs sm:text-sm shadow-md shadow-brand-200 flex items-center gap-2 transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Invoice</span>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Welcome to BillVyapar GST Billing 👋
              </h1>
              <p className="text-slate-500 text-sm">
                Sign in or register a free account to save your invoice directory &amp; manage your inventory.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs transition-colors shadow-xs"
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
                You have offline data saved in this browser. Click below to securely migrate all records to your PostgreSQL cloud database so they are never lost.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-pulse">
          <div className="h-32 bg-slate-100 rounded-2xl"></div>
          <div className="h-32 bg-slate-100 rounded-2xl"></div>
          <div className="h-32 bg-slate-100 rounded-2xl"></div>
          <div className="h-32 bg-slate-100 rounded-2xl"></div>
        </div>
      )}

      {/* Error Retry Banner */}
      {error && !loading && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            onClick={loadDashboardData}
            className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* First-Time User Onboarding Checklist */}
      {currentUser && !checklistDismissed && (!hasBusinessProfile || !hasInvoices) && !loading && (
        <div className="bg-gradient-to-br from-indigo-50/80 via-white to-indigo-50/40 rounded-2xl p-6 border border-indigo-100 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">Getting Started with BillVyapar</h3>
                <p className="text-slate-500 text-xs">Complete these 4 simple steps to set up your business billing</p>
              </div>
            </div>
            <button
              onClick={() => setChecklistDismissed(true)}
              className="text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕ Dismiss
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            
            {/* Step 1 */}
            <Link
              to="/profile"
              className={`p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                hasBusinessProfile ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' : 'bg-white border-slate-200 hover:border-brand-300'
              }`}
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                hasBusinessProfile ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {hasBusinessProfile ? <Check className="w-4 h-4" /> : '1'}
              </div>
              <div className="text-xs">
                <span className="font-bold block">Business Profile</span>
                <span className="text-[11px] text-slate-500">{hasBusinessProfile ? '✓ Completed' : 'Add GSTIN & Bank Details'}</span>
              </div>
            </Link>

            {/* Step 2 */}
            <Link
              to="/customers"
              className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-brand-300 transition-all flex items-center gap-3"
            >
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                2
              </div>
              <div className="text-xs">
                <span className="font-bold block">Add Parties</span>
                <span className="text-[11px] text-slate-500">Add B2B / B2C Customers</span>
              </div>
            </Link>

            {/* Step 3 */}
            <Link
              to="/inventory"
              className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-brand-300 transition-all flex items-center gap-3"
            >
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold">
                3
              </div>
              <div className="text-xs">
                <span className="font-bold block">Add Inventory</span>
                <span className="text-[11px] text-slate-500">Products &amp; HSN Codes</span>
              </div>
            </Link>

            {/* Step 4 */}
            <Link
              to="/invoices/new"
              className={`p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                hasInvoices ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' : 'bg-white border-slate-200 hover:border-brand-300'
              }`}
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                hasInvoices ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {hasInvoices ? <Check className="w-4 h-4" /> : '4'}
              </div>
              <div className="text-xs">
                <span className="font-bold block">First Invoice</span>
                <span className="text-[11px] text-slate-500">{hasInvoices ? '✓ Invoice Created' : 'Create & Download PDF'}</span>
              </div>
            </Link>

          </div>
        </div>
      )}

      {/* 4 Clean Metric Cards */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* Total Sales Revenue */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-card space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Sales Revenue</div>
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
              ₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-emerald-600 font-bold flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Gross Billed Amount
            </p>
          </div>

          {/* Invoices Count */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-card space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Invoices Generated</div>
            <div className="text-3xl font-extrabold text-brand-600 tracking-tight font-mono">
              {stats?.totalInvoices || 0}
            </div>
            <p className="text-xs text-slate-500 font-medium">GST Documents Issued</p>
          </div>

          {/* Total GST Tax Collected */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-card space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total GST Collected</div>
            <div className="text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
              ₹{(stats?.totalGstCollected || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-500 font-medium">CGST, SGST &amp; IGST Combined</p>
          </div>

          {/* Pending Receivables */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-card space-y-2">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Pending Receivables</div>
            <div className="text-3xl font-extrabold text-amber-600 tracking-tight font-mono">
              ₹{(stats?.unpaidAmount || 0).toLocaleString('en-IN')}
            </div>
            <p className="text-xs text-amber-700 font-bold">{stats?.unpaidCount || 0} Unpaid Invoice(s)</p>
          </div>

        </div>
      )}

      {/* Quick Action Navigation */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Quick Actions</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <Link
            to="/invoices/new"
            className="bg-white p-6 rounded-2xl border border-slate-200/80 hover:border-brand-500 shadow-card hover:shadow-card-hover transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-600 flex items-center justify-between">
              Create Invoice
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Generate 6 document types with automatic tax calculation.</p>
          </Link>

          <Link
            to="/customers"
            className="bg-white p-6 rounded-2xl border border-slate-200/80 hover:border-brand-500 shadow-card hover:shadow-card-hover transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform font-bold">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-600 flex items-center justify-between">
              Parties Directory
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Manage customer GSTIN directory &amp; party ledger.</p>
          </Link>

          <Link
            to="/inventory"
            className="bg-white p-6 rounded-2xl border border-slate-200/80 hover:border-brand-500 shadow-card hover:shadow-card-hover transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform font-bold">
              <Boxes className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-600 flex items-center justify-between">
              Inventory &amp; Stock
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Track products, purchase entries &amp; low stock alerts.</p>
          </Link>

          <Link
            to="/reports"
            className="bg-white p-6 rounded-2xl border border-slate-200/80 hover:border-brand-500 shadow-card hover:shadow-card-hover transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform font-bold">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-600 flex items-center justify-between">
              GSTR-1 JSON Reports
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">1-click JSON export for GST Portal offline utility.</p>
          </Link>

        </div>
      </div>

    </div>
  );
}
