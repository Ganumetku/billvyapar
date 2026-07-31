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
  IndianRupee,
  Building2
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
        if (statsRes.data.success) setStats(statsRes.data.data);
        if (subRes.data.success) setSubStatus(subRes.data.data);
      } catch (err) {
        console.error('Dashboard data error:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <SEO 
        title="Dashboard - BillVyapar GST Billing" 
        noindex={true} 
      />
      
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, <span className="text-indigo-600">{currentUser?.displayName || currentUser?.email}</span>
          </h1>
          <p className="text-slate-500 text-sm">
            Here is a summary of your GST billing and business performance.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/invoices/new"
            className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm flex items-center gap-2 transition-all"
          >
            <Plus className="w-5 h-5" />
            <span>Create New Invoice</span>
          </Link>
        </div>
      </div>

      {/* Trial Countdown Notice (If on trial) */}
      {subStatus && !subStatus.isPro && (
        <div className="bg-amber-50 rounded-xl p-4 border border-amber-200/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <div className="text-xs">
              <span className="font-bold text-amber-900">15-Day Free Trial Active</span>
              <span className="text-amber-700 ml-2">({subStatus.daysRemaining} days remaining)</span>
            </div>
          </div>
          <Link
            to="/subscription"
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition-colors"
          >
            Upgrade Pro
          </Link>
        </div>
      )}

      {/* 4 Clean Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Revenue</div>
          <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
            ₹{(stats?.totalRevenue || 0).toLocaleString('en-IN')}.00
          </div>
          <p className="text-xs text-emerald-600 font-medium flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> Gross Invoiced Value
          </p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Invoices Generated</div>
          <div className="text-3xl font-extrabold text-indigo-600 tracking-tight">
            {stats?.totalInvoices || 0}
          </div>
          <p className="text-xs text-slate-500">Saved Sequential Invoices</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total GST Tax</div>
          <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
            ₹{(stats?.totalGstCollected || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <p className="text-xs text-slate-500">CGST, SGST & IGST Combined</p>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Receivables</div>
          <div className="text-3xl font-extrabold text-amber-600 tracking-tight">
            ₹{(stats?.unpaidAmount || 0).toLocaleString('en-IN')}.00
          </div>
          <p className="text-xs text-amber-700 font-medium">{stats?.unpaidCount || 0} Unpaid Invoice(s)</p>
        </div>

      </div>

      {/* Quick Actions Grid */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-slate-900">Quick Actions</h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          <Link
            to="/invoices/new"
            className="bg-white hover:bg-indigo-50/50 p-5 rounded-2xl border border-slate-200 hover:border-indigo-300 shadow-sm transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-700 flex items-center justify-between">
              Create Invoice
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Issue GST compliant invoices with auto tax calculation.</p>
          </Link>

          <Link
            to="/customers"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base flex items-center justify-between">
              Add Customer
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Manage client profiles, GSTINs, and state details.</p>
          </Link>

          <Link
            to="/items"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Package className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base flex items-center justify-between">
              Product Master
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Catalog items with default HSN codes & GST rates.</p>
          </Link>

          <Link
            to="/reports"
            className="bg-white hover:bg-slate-50 p-5 rounded-2xl border border-slate-200 hover:border-slate-300 shadow-sm transition-all group block"
          >
            <div className="h-10 w-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base flex items-center justify-between">
              GST Reports
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">Monthly GSTR-1 summaries & one-click CSV exports.</p>
          </Link>

        </div>
      </div>

    </div>
  );
}
