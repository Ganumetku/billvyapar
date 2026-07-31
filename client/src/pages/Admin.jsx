import React, { useState, useEffect } from 'react';
import api from '../services/api';
import SEO from '../components/SEO';
import { 
  Users, 
  Clock, 
  Crown, 
  AlertCircle, 
  CheckCircle2, 
  ShieldCheck, 
  Search, 
  Plus, 
  RefreshCw,
  Zap
} from 'lucide-react';

export default function Admin() {
  const [usersList, setUsersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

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
    loadAdminData();
  }, []);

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
    (u.userId || u.id || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalUsers = usersList.length;
  const activeTrials = usersList.filter(u => !u.isPro && !u.isTrialExpired).length;
  const expiredTrials = usersList.filter(u => u.isTrialExpired).length;
  const proUsers = usersList.filter(u => u.isPro).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900 font-sans">
      <SEO title="Owner Admin Panel - User Trial Records | BillVyapar" noindex={true} />

      {/* Header */}
      <div className="bg-white rounded-xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-md border border-indigo-100 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Owner Control Panel
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            User Trial Records & Pro Subscriptions
          </h1>
          <p className="text-slate-600 text-sm">
            Track all registered users, trial days remaining, and manually manage Pro access.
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

      {/* 4 Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Registered Accounts</div>
          <div className="text-3xl font-bold text-slate-900">{totalUsers}</div>
          <p className="text-xs text-slate-500">Live Accounts in Database</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Active 15-Day Trials</div>
          <div className="text-3xl font-bold text-amber-600">{activeTrials}</div>
          <p className="text-xs text-amber-700 font-medium">Using Free Pro Trial</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Trial Expired (Unpaid)</div>
          <div className="text-3xl font-bold text-rose-600">{expiredTrials}</div>
          <p className="text-xs text-rose-700 font-medium">Ready for Pro Upgrade Call</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Pro Members (Paid)</div>
          <div className="text-3xl font-bold text-indigo-600">{proUsers}</div>
          <p className="text-xs text-emerald-600 font-medium">Active Revenue Subscriptions</p>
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
            placeholder="Search user by email or account ID..."
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
            <div className="h-12 bg-slate-100 rounded w-full"></div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No user records found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-4">User Account / Email</th>
                  <th className="py-3.5 px-4">Signup Date</th>
                  <th className="py-3.5 px-4">Trial Days Left</th>
                  <th className="py-3.5 px-4">Plan Status</th>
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
                        <div className="font-semibold text-slate-900">{user.email || user.userId}</div>
                        <div className="text-xs text-slate-500">ID: {user.userId}</div>
                      </td>
                      <td className="py-4 px-4 text-slate-600 text-xs">
                        {user.trialStartDate ? new Date(user.trialStartDate).toLocaleDateString('en-IN') : 'Recent'}
                      </td>
                      <td className="py-4 px-4">
                        {user.isPro ? (
                          <span className="text-emerald-700 font-bold text-xs bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                            Unlimited Pro
                          </span>
                        ) : isExpired ? (
                          <span className="text-rose-700 font-bold text-xs bg-rose-50 px-2.5 py-1 rounded-md border border-rose-200">
                            Expired (0 Days)
                          </span>
                        ) : (
                          <span className="text-amber-800 font-bold text-xs bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                            {daysLeft} Days Remaining
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        {user.isPro ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
                            <Crown className="w-3.5 h-3.5 fill-indigo-600" /> PRO PLAN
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
