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
  Receipt
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState(null);
  const [subStatus, setSubStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        const [statsRes, subRes] = await Promise.all([
          api.get('/reports/dashboard-stats'),
          api.get('/subscription/status')
        ]);
        if (statsRes.data?.success) setStats(statsRes.data.data);
        if (subRes.data?.success) setSubStatus(subRes.data.data);
      } catch (err) {
        console.error('Dashboard data error:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  const displayName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'Business Owner';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900 font-sans">
      <SEO 
        title="Dashboard - BillVyapar GST Billing" 
        noindex={true} 
      />
      
      {/* Page Header & Primary Action */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        {currentUser ? (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Welcome back, {displayName} 👋
              </h1>
              <p className="text-slate-600 text-sm">
                Here is your GST business summary and sales overview for this month.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Link
                to="/invoices/new"
                className="w-full sm:w-auto px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-5 h-5" />
                <span>Create New Invoice</span>
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                Welcome to BillVyapar GST Billing 👋
              </h1>
              <p className="text-slate-600 text-sm">
                Sign in or register a free account to generate GST invoices &amp; manage your business.
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-xs"
              >
                Register Free
              </Link>
            </div>
          </>
        )}
      </div>

      {/* Guest Mode Protection Notice */}
      {!currentUser && (
        <div className="bg-amber-50/90 rounded-xl p-4 sm:p-5 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 font-bold text-base">
              🔒
            </div>
            <div>
              <div className="font-bold text-amber-950 text-sm">Registration &amp; Login Required to Create Invoices</div>
              <div className="text-amber-800 text-xs mt-0.5">
                You are currently browsing in Guest Mode. Please sign in or register your business free to create GST invoices and manage party ledgers.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <Link
              to="/signup"
              className="w-full sm:w-auto text-center px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-xs"
            >
              Create Account to Start →
            </Link>
          </div>
        </div>
      )}

      {/* Trial / Subscription Status Banners */}
      {subStatus && subStatus.pendingClaim && !subStatus.isPro && (
        <div className="bg-amber-50 rounded-2xl p-5 border-2 border-amber-300 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-slate-900">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="font-extrabold text-amber-950 text-sm flex items-center gap-2">
                <span>⏳ Payment Verification Underway</span>
                <span className="font-mono text-xs bg-amber-200 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                  UTR: {subStatus.pendingClaim.utrNumber}
                </span>
              </div>
              <div className="text-amber-800 text-xs mt-0.5">
                Your ₹49 UPI payment is pending Owner verification (usually approved within 1 hour). All your existing data &amp; features remain 100% active!
              </div>
            </div>
          </div>
          <Link
            to="/subscription"
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors shrink-0 shadow-xs"
          >
            Check Status →
          </Link>
        </div>
      )}

      {subStatus && subStatus.isPro && (
        <div className="bg-emerald-50 rounded-2xl p-4 sm:p-5 border border-emerald-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-slate-900">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <div className="font-extrabold text-emerald-950 text-sm flex items-center gap-2">
                <span>🎉 Pro Unlimited Plan Active</span>
                <span className="bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">PRO MEMBER</span>
              </div>
              <div className="text-emerald-700 text-xs mt-0.5">
                Unlimited GST Invoices, Product Catalog, Customer Master, PDF Downloads &amp; GSTR-1 Reports enabled.
              </div>
            </div>
          </div>
          <Link
            to="/invoices"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shrink-0 shadow-xs"
          >
            Create Invoice →
          </Link>
        </div>
      )}

      {subStatus && subStatus.isTrialExpired && !subStatus.pendingClaim && !subStatus.isPro && (
        <div className="bg-rose-50 rounded-xl p-4 sm:p-5 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-rose-950 text-sm">Your 15-Day Free Trial Has Expired</div>
              <div className="text-rose-700 text-xs mt-0.5">Upgrade to Pro to unlock UPI QR Codes, Logo Branding, and GSTR-1 Exports!</div>
            </div>
          </div>
          <Link
            to="/subscription"
            className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs transition-colors shrink-0 shadow-xs"
          >
            Upgrade Pro Now (₹49/Mo)
          </Link>
        </div>
      )}

      {subStatus && !subStatus.isPro && !subStatus.isTrialExpired && !subStatus.pendingClaim && (
        <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-700 shrink-0" />
            <div className="text-sm">
              <span className="font-bold text-amber-950">⚡ 15-Day Free PRO Trial Active</span>
              <span className="text-amber-800 ml-2">({subStatus.daysRemaining} days remaining)</span>
            </div>
          </div>
          <Link
            to="/subscription"
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors shrink-0 shadow-xs"
          >
            Upgrade Pro Plan
          </Link>
        </div>
      )}

      {/* 4 Clean Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* Total Sales Revenue */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Sales Revenue</div>
          <div className="text-3xl font-bold text-slate-900 tracking-tight">
            ₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-emerald-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Gross Billed Amount
          </p>
        </div>

        {/* Invoices Count */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Invoices Generated</div>
          <div className="text-3xl font-bold text-indigo-600 tracking-tight">
            {stats?.totalInvoices || 0}
          </div>
          <p className="text-xs text-slate-500">Tax Invoices Issued</p>
        </div>

        {/* Total GST Tax Collected */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total GST Tax Collected</div>
          <div className="text-3xl font-bold text-slate-900 tracking-tight">
            ₹{(stats?.totalGstCollected || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-500">CGST, SGST & IGST Combined</p>
        </div>

        {/* Pending Receivables */}
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pending Receivables</div>
          <div className="text-3xl font-bold text-amber-600 tracking-tight">
            ₹{(stats?.unpaidAmount || 0).toLocaleString('en-IN')}
          </div>
          <p className="text-xs text-amber-700 font-medium">{stats?.unpaidCount || 0} Unpaid Invoice(s)</p>
        </div>

      </div>

      {/* Quick Action Navigation */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Quick Actions</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <Link
            to="/invoices/new"
            className="bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-600 shadow-xs transition-all group block"
          >
            <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 flex items-center justify-between">
              Create Invoice
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Generate GST invoices with auto tax calculation.</p>
          </Link>

          <Link
            to="/customers"
            className="bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-600 shadow-xs transition-all group block"
          >
            <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 flex items-center justify-between">
              Add Customer
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Manage customer GSTIN directory & party ledger.</p>
          </Link>

          <Link
            to="/items"
            className="bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-600 shadow-xs transition-all group block"
          >
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 flex items-center justify-between">
              Products Master
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Save HSN codes, tax rates & item prices.</p>
          </Link>

          <Link
            to="/reports"
            className="bg-white p-6 rounded-xl border border-slate-200 hover:border-indigo-600 shadow-xs transition-all group block"
          >
            <div className="h-10 w-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 flex items-center justify-between">
              GSTR-1 Reports
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">View monthly tax breakdowns for CA filing.</p>
          </Link>

        </div>
      </div>

    </div>
  );
}
