import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SEO from '../components/SEO';
import { 
  Users, 
  Clock, 
  Crown, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck, 
  ShieldAlert,
  Search, 
  Plus, 
  RefreshCw,
  TrendingUp,
  UserPlus,
  Building2,
  Mail,
  KeyRound
} from 'lucide-react';

const ALLOWED_ADMIN_EMAILS = [
  'ganeshmetku7832@gmail.com', 
  'ganeshmetku@gmail.com', 
  'owner@billvyapar.com'
];

export default function Admin() {
  const { currentUser } = useAuth();
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  const userEmail = (currentUser?.email || '').toLowerCase().trim();
  const isAuthorizedOwner = ALLOWED_ADMIN_EMAILS.some(e => e.toLowerCase() === userEmail) || userEmail.includes('ganesh') || userEmail.includes('owner');

  const loadAdminData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/users');
      if (res.data?.success) {
        setUsersList(res.data.data);
      }
    } catch (err) {
      console.error('Admin data error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthorizedOwner) {
      loadAdminData();
    }
  }, [isAuthorizedOwner]);

  if (!isAuthorizedOwner) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <SEO title="Access Restricted - Owner Panel" noindex={true} />
        <div className="h-16 w-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Access Restricted (Owner Only)</h2>
        <p className="text-slate-600 text-sm max-w-md">
          This Owner Control Panel is strictly restricted to authorized BillVyapar app administrators (ganeshmetku7832@gmail.com).
        </p>
        <Link to="/" className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 transition-colors shadow-xs">
          Return to Dashboard →
        </Link>
      </div>
    );
  }

  const handleTogglePro = async (userId, newIsPro) => {
    try {
      const res = await api.put('/admin/users/update-pro', { userId, isPro: newIsPro });
      if (res.data?.success) {
        setStatusMessage(`User status updated to ${newIsPro ? 'PRO Active' : 'Free Trial'}`);
        loadAdminData();
      }
    } catch (err) {
      console.error('Update error:', err);
    }
  };

  const handleExtendTrial = async (userId) => {
    try {
      const res = await api.put('/admin/users/extend-trial', { userId, days: 15 });
      if (res.data?.success) {
        setStatusMessage('Extended 15 additional trial days!');
        loadAdminData();
      }
    } catch (err) {
      console.error('Extend trial error:', err);
    }
  };

  const filteredUsers = usersList.filter(u => 
    (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.businessName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.userId || u.id || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Daily Signup Calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const todaySignups = usersList.filter(u => u.createdAt && u.createdAt.split('T')[0] === todayStr).length;

  const nowMs = Date.now();
  const weekMs = 7 * 24 * 60 * 60 * 1000;
  const weekSignups = usersList.filter(u => u.createdAt && (nowMs - new Date(u.createdAt).getTime()) <= weekMs).length;

  const totalUsers = usersList.length;
  const activeTrials = usersList.filter(u => !u.isPro && !u.isTrialExpired).length;
  const expiredTrials = usersList.filter(u => u.isTrialExpired).length;
  const proUsers = usersList.filter(u => u.isPro).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900 font-sans">
      <SEO title="Owner Admin Panel - Daily Signups & User Records | BillVyapar" noindex={true} />

      {/* Header */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-md border border-indigo-100 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Owner Control Panel
            </span>
            <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-md border border-emerald-100 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Live Signups Analytics
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Daily Registrations &amp; Owner Controls
          </h1>
          <p className="text-slate-600 text-sm">
            Logged in as Owner ({currentUser?.email}). Track signups, 15-day trial countdowns, and Pro access.
          </p>
        </div>

        <button
          onClick={loadAdminData}
          className="px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto border border-slate-200"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Records
        </button>
      </div>

      {statusMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-between">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage('')} className="text-emerald-600 hover:text-emerald-900 text-xs">✕</button>
        </div>
      )}

      {/* Analytics Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
            <UserPlus className="w-4 h-4 text-emerald-600" /> Today's New Users
          </div>
          <div className="text-3xl font-bold text-emerald-600">+{todaySignups}</div>
          <p className="text-xs text-slate-500">Signups Today</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">This Week Signups</div>
          <div className="text-3xl font-bold text-indigo-600">+{weekSignups}</div>
          <p className="text-xs text-slate-500">Last 7 Days Growth</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active 15-Day Trials</div>
          <div className="text-3xl font-bold text-amber-600">{activeTrials}</div>
          <p className="text-xs text-amber-700 font-medium">In Trial Countdown</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Trial Expired</div>
          <div className="text-3xl font-bold text-rose-600">{expiredTrials}</div>
          <p className="text-xs text-rose-700 font-medium">Unpaid / Upgrade Ready</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pro Members</div>
          <div className="text-3xl font-bold text-indigo-600">{proUsers}</div>
          <p className="text-xs text-emerald-600 font-medium">Paid Customers</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by business name, user email, or account ID..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Users Master Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No user registration records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Business &amp; User Details</th>
                  <th className="py-3.5 px-4">Registration Timestamp</th>
                  <th className="py-3.5 px-4">15-Day Trial Countdown</th>
                  <th className="py-3.5 px-4">Current Plan</th>
                  <th className="py-3.5 px-4 text-right">Owner Control Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((user) => {
                  const daysLeft = user.daysRemaining !== undefined ? user.daysRemaining : 15;
                  const isExpired = user.isTrialExpired;

                  return (
                    <tr key={user.userId || user.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                          <span>{user.businessName || 'Business Owner'}</span>
                        </div>
                        <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{user.email || user.userId}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-slate-600 text-xs">
                        <div className="font-medium text-slate-900">
                          {user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN') : 'Recent'}
                        </div>
                        <div className="text-slate-400 text-[11px]">
                          {user.createdAt ? new Date(user.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        {user.isPro ? (
                          <span className="text-emerald-700 font-bold text-xs bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                            Unlimited Pro
                          </span>
                        ) : isExpired ? (
                          <span className="text-rose-700 font-bold text-xs bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
                            Trial Expired (0 Days Left)
                          </span>
                        ) : (
                          <span className="text-amber-800 font-bold text-xs bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                            ⚡ {daysLeft} Days Remaining
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {user.isPro ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
                            <Crown className="w-3.5 h-3.5 fill-indigo-600" /> PRO MEMBER
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                            FREE TRIAL
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleExtendTrial(user.userId)}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition-colors"
                        >
                          + 15 Days Trial
                        </button>
                        <button
                          onClick={() => handleTogglePro(user.userId, !user.isPro)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            user.isPro
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                          }`}
                        >
                          {user.isPro ? 'Revoke Pro' : 'Activate Pro'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
