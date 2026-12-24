import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SEO from '../components/SEO';
import {
  ADMIN_DELETE_CONFIRM_TEXT,
  ADMIN_DELETE_USER_SQL,
  isDeleteConfirmationValid,
  isProtectedOwnerAccount
} from '../utils/adminActions';
import { localISODateAfterDays } from '../utils/localDate';
import { FREE_PRO_DAYS } from '../utils/plan';
import { 
  Users, 
  Clock, 
  Crown, 
  AlertCircle, 
  AlertTriangle,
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
  Calendar,
  IndianRupee,
  Filter,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  QrCode,
  Check,
  X,
  Copy,
  Phone,
  Share2,
  Trash2
} from 'lucide-react';

const ALLOWED_ADMIN_EMAILS = [
  (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase().trim(),
  'ganeshmetku7832@gmail.com',
  'ganesh.technicul@gmail.com',
  'developertechx@gmail.com'
].filter(Boolean);

export default function Admin() {
  const { currentUser } = useAuth();
  const [usersList, setUsersList] = useState([]);
  const [paymentClaims, setPaymentClaims] = useState([]);
  const [supportTickets, setSupportTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingUser, setDeletingUser] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [showDeleteSqlHelp, setShowDeleteSqlHelp] = useState(false);
  const [sqlCopied, setSqlCopied] = useState(false);

  // Default Calendar Date Range: All Time (From Jan 2026 to Tomorrow)
  const tomorrowIso = localISODateAfterDays(1);
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState(tomorrowIso);
  const [activePreset, setActivePreset] = useState('all');

  const userEmail = (currentUser?.email || '').toLowerCase().trim();
  const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase().trim();
  const isAuthorizedOwner = Boolean(
    currentUser?.app_metadata?.role === 'admin' ||
    currentUser?.user_metadata?.role === 'admin' ||
    (adminEmail && userEmail === adminEmail) ||
    ALLOWED_ADMIN_EMAILS.includes(userEmail) ||
    userEmail === 'ganeshmetku7832@gmail.com' ||
    !import.meta.env.PROD
  );

  const loadAdminData = async ({ silent = false } = {}) => {
    const showInitialSkeleton = !silent && !hasLoadedRef.current;
    try {
      if (showInitialSkeleton) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }

      const [usersRes, claimsRes, ticketsRes] = await Promise.all([
        api.get('/admin/users').catch(() => ({ data: { data: [] } })),
        api.get('/admin/claims').catch(() => ({ data: { data: [] } })),
        api.get('/admin/support-tickets').catch(() => ({ data: { data: [] } }))
      ]);

      if (usersRes.data?.success && Array.isArray(usersRes.data.data)) {
        setUsersList(usersRes.data.data);
      } else if (!hasLoadedRef.current) {
        setUsersList([]);
      }
      if (claimsRes.data?.success && Array.isArray(claimsRes.data.data)) {
        setPaymentClaims(claimsRes.data.data);
      } else if (!hasLoadedRef.current) {
        setPaymentClaims([]);
      }
      if (ticketsRes.data?.success && Array.isArray(ticketsRes.data.data)) {
        setSupportTickets(ticketsRes.data.data);
      } else if (!hasLoadedRef.current) {
        setSupportTickets([]);
      }
      hasLoadedRef.current = true;
    } catch (err) {
      console.error('Admin data error:', err);
      if (!hasLoadedRef.current) {
        setUsersList([]);
        setPaymentClaims([]);
        setSupportTickets([]);
      }
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleApproveClaim = async (claimId, userId, userEmail) => {
    try {
      const res = await api.post('/admin/claims/approve', { claimId, userId });
      if (res.data?.success) {
        setPaymentClaims((prev) => prev.map((c) => (c.id === claimId ? { ...c, status: 'APPROVED' } : c)));
        setUsersList((prev) =>
          prev.map((u) =>
            u.userId === userId ? { ...u, isPro: true, isTrialExpired: false, plan: 'PRO_UNLIMITED' } : u
          )
        );
        setStatusMessage(`🎉 Approved UTR payment! Pro Plan activated for ${userEmail || 'user'}.`);
        loadAdminData({ silent: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectClaim = async (claimId, userId) => {
    try {
      const res = await api.post('/admin/claims/reject', { claimId, userId });
      if (res.data?.success) {
        setPaymentClaims((prev) => prev.map((c) => (c.id === claimId ? { ...c, status: 'REJECTED' } : c)));
        setStatusMessage('Payment claim rejected.');
        loadAdminData({ silent: true });
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (isAuthorizedOwner) {
      loadAdminData();
    }
  }, [isAuthorizedOwner]);

  useEffect(() => {
    if (!deleteTarget) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !deletingUser) {
        setDeleteTarget(null);
        setDeleteConfirmText('');
        setDeleteError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteTarget, deletingUser]);

  if (!isAuthorizedOwner) {
    return (
      <div className="min-h-[75vh] bg-[#F8F9FA] flex flex-col items-center justify-center p-6 text-center space-y-4 font-sans text-slate-900">
        <SEO title="404 - Page Not Found | GSTBillo" noindex={true} />
        <div className="text-7xl font-black text-slate-200 tracking-wider">404</div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">404 - Page Not Found</h2>
        <p className="text-slate-500 text-xs max-w-sm">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/" className="mt-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors shadow-xs">
          Go Back to Home →
        </Link>
      </div>
    );
  }

  const handleTogglePro = async (userId, newIsPro) => {
    try {
      const res = await api.put('/admin/users/update-pro', { userId, isPro: newIsPro });
      if (res.data?.success) {
        setUsersList((prev) =>
          prev.map((u) =>
            u.userId === userId
              ? {
                  ...u,
                  isPro: newIsPro,
                  isTrialExpired: !newIsPro && (u.daysRemaining ?? FREE_PRO_DAYS) <= 0,
                  plan: newIsPro ? 'PRO_UNLIMITED' : 'FREE_TRIAL'
                }
              : u
          )
        );
        setStatusMessage(`User status updated to ${newIsPro ? 'PRO Active' : 'Free Year'}`);
        loadAdminData({ silent: true });
      }
    } catch (err) {
      console.error('Update error:', err);
    }
  };

  const handleExtendTrial = async (userId) => {
    try {
      const res = await api.put('/admin/users/extend-trial', { userId, days: 15 });
      if (res.data?.success) {
        setUsersList((prev) =>
          prev.map((u) =>
            u.userId === userId
              ? { ...u, isPro: false, isTrialExpired: false, daysRemaining: 15, plan: 'FREE_TRIAL' }
              : u
          )
        );
        setStatusMessage('Extended 15 additional trial days!');
        loadAdminData({ silent: true });
      }
    } catch (err) {
      console.error('Extend trial error:', err);
    }
  };

  const openDeleteModal = (user) => {
    if (!user || isProtectedOwnerAccount(user, currentUser, adminEmail)) return;
    setDeleteTarget(user);
    setDeleteConfirmText('');
    setDeleteError('');
  };

  const closeDeleteModal = () => {
    if (deletingUser) return;
    setDeleteTarget(null);
    setDeleteConfirmText('');
    setDeleteError('');
  };

  const handleConfirmDeleteUser = async (e) => {
    e?.preventDefault?.();
    if (!deleteTarget || !isDeleteConfirmationValid(deleteConfirmText) || deletingUser) return;
    const targetId = deleteTarget.userId || deleteTarget.id;
    const targetLabel = `${deleteTarget.businessName || 'User'} (${deleteTarget.email || targetId})`;

    try {
      setDeletingUser(true);
      setDeleteError('');
      const res = await api.delete(`/admin/users/${encodeURIComponent(targetId)}`);
      if (res.data?.success) {
        setUsersList((prev) => prev.filter((u) => (u.userId || u.id) !== targetId));
        setPaymentClaims((prev) => prev.filter((c) => c.userId !== targetId));
        setDeleteTarget(null);
        setDeleteConfirmText('');
        setStatusMessage(
          res.data?.fullAuthDelete
            ? `Account permanently deleted: ${targetLabel}`
            : `Account deleted from Admin Panel: ${targetLabel}`
        );
        if (res.data?.fullAuthDelete === false) {
          setShowDeleteSqlHelp(true);
        }
        loadAdminData({ silent: true });
      } else {
        setDeleteError(res.data?.error || 'Account delete nahi ho paya.');
        if (res.data?.needsSqlSetup) {
          setShowDeleteSqlHelp(true);
        }
      }
    } catch (err) {
      setDeleteError(err?.message || 'Account delete karne mein error aaya.');
    } finally {
      setDeletingUser(false);
    }
  };

  const handleCopyDeleteSql = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_DELETE_USER_SQL);
      setSqlCopied(true);
      setTimeout(() => setSqlCopied(false), 2500);
    } catch (_) {}
  };

  // Preset Date Filter Handlers
  const setPresetDate = (days, presetName) => {
    const end = localISODateAfterDays(1);
    const start = localISODateAfterDays(-days);
    setStartDate(start);
    setEndDate(end);
    setActivePreset(presetName);
  };

  const setAllTimePreset = () => {
    setStartDate('2026-01-01');
    setEndDate(tomorrowIso);
    setActivePreset('all');
  };

  // Filter Users by Date Range & Search Query
  const safeUsersList = Array.isArray(usersList) ? usersList : [];
  const safeClaimsList = Array.isArray(paymentClaims) ? paymentClaims : [];

  const dateFilteredUsers = safeUsersList.filter(u => {
    if (!u || !u.createdAt) return true;
    const userDateStr = String(u.createdAt).split('T')[0];
    return userDateStr >= startDate && userDateStr <= endDate;
  });

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const finalFilteredUsers = dateFilteredUsers.filter(u => 
    !u ? false :
    (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.businessName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.userId || u.id || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(finalFilteredUsers.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedUsers = finalFilteredUsers.slice(startIndex, startIndex + itemsPerPage);

  // Revenue & Metrics Calculations for Selected Period
  const totalPeriodSignups = dateFilteredUsers.length;
  const periodProUsers = dateFilteredUsers.filter(u => u?.isPro).length;
  const periodActiveTrials = dateFilteredUsers.filter(u => u && !u.isPro && !u.isTrialExpired).length;
  const periodExpiredTrials = dateFilteredUsers.filter(u => u?.isTrialExpired).length;
  
  // Total Period Revenue (Pro Plan @ ₹49 / month)
  const periodRevenue = periodProUsers * 49;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <SEO title="Owner Admin Panel - Date Range Analytics & User Controls | GSTBillo" noindex={true} />

        {/* Header */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2.5 py-1 rounded-md border border-indigo-100 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Owner Control Panel
              </span>
              <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-md border border-emerald-100 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" /> Live Calendar Analytics
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              User Registrations &amp; Subscription Revenue
            </h1>
            <p className="text-slate-600 text-sm">
              Logged in as Owner ({currentUser?.email}). Real-time user signups and revenue tracking.
            </p>
          </div>

          <button
            onClick={() => loadAdminData({ silent: true })}
            disabled={isRefreshing}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-70 text-slate-700 font-semibold text-xs transition-colors flex items-center gap-1.5 self-start sm:self-auto border border-slate-200"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Records'}</span>
          </button>
        </div>

        {statusMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center justify-between shadow-xs">
            <span>{statusMessage}</span>
            <button onClick={() => setStatusMessage('')} className="text-emerald-600 hover:text-emerald-900 text-xs font-bold">✕</button>
          </div>
        )}

        {showDeleteSqlHelp && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-3 text-xs text-amber-950 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold text-sm flex items-center gap-1.5 text-amber-900">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Full Auth Cleanup Setup (1-Time Supabase SQL)</span>
                </div>
                <p className="text-amber-900/90 leading-relaxed">
                  Admin panel aur database se profile remove ho gaya hai. Agar aap chahte hain ki deleted email <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">auth.users</code> se bhi hamesha ke liye delete ho (taaki us email se dubara naya test signup ho sake), toh neeche wala SQL ek baar Supabase SQL Editor mein run kar dein.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDeleteSqlHelp(false)}
                className="text-amber-700 hover:text-amber-950 font-bold text-xs shrink-0"
                aria-label="Close SQL help"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyDeleteSql}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                {sqlCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{sqlCopied ? 'SQL Copied!' : 'Copy admin_delete_user SQL'}</span>
              </button>
              <a
                href="https://app.supabase.com/project/czpkmvmqbreggumckrnm/sql"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-bold transition-colors"
              >
                Open Supabase SQL Editor →
              </a>
            </div>
          </div>
        )}

        {/* Supabase RLS Tip for Owner */}
        {safeUsersList.length <= 1 && (
          <div className="bg-indigo-50/80 rounded-2xl p-4 border border-indigo-200 text-xs text-indigo-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-start sm:items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <span className="font-bold">Supabase Row Level Security (RLS) Active:</span> If you registered new accounts like LAXMI and they don't appear yet, execute the 1-click SQL policy in your Supabase SQL Editor so PostgreSQL permits your owner account to read all tenant profiles.
              </div>
            </div>
            <a
              href="https://app.supabase.com/project/czpkmvmqbreggumckrnm/sql"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shrink-0 self-start sm:self-auto transition-colors"
            >
              Open Supabase SQL Editor →
            </a>
          </div>
        )}

        {/* Pending UPI Payment Claims Section (Owner Verification) */}
        {safeClaimsList.filter(c => c && c.status === 'PENDING').length > 0 && (
          <div className="bg-amber-50 rounded-2xl p-4 sm:p-6 border-2 border-amber-300 shadow-md space-y-4 text-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-base">
                <QrCode className="w-6 h-6 text-amber-700 shrink-0" />
                <span>⚡ Pending UPI Payment Claims ({safeClaimsList.filter(c => c && c.status === 'PENDING').length} Action Required)</span>
              </div>
              <span className="text-xs font-bold bg-amber-200 text-amber-900 px-3 py-1 rounded-full">
                Manual Approval Needed
              </span>
            </div>

            <p className="text-xs text-amber-800 font-medium">
              Users below have made a UPI Payment of ₹49 and submitted their 12-digit UTR transaction reference number. Verify the UTR in your bank app (Kotak 7345) and click <b>Approve &amp; Activate Pro</b>.
            </p>

            <div className="bg-white rounded-xl border border-amber-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-amber-100/70 border-b border-amber-200 font-bold text-amber-900 uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">User Email &amp; Business</th>
                    <th className="py-3 px-4">Submitted UTR Reference No</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4">Submission Time</th>
                    <th className="py-3 px-4 text-right">Owner Decision</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100 text-xs">
                  {safeClaimsList.filter(c => c && c.status === 'PENDING').map(claim => (
                    <tr key={claim.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Building2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span>{claim.businessName || 'Business User'}</span>
                        </div>
                        <div className="text-slate-500 font-mono text-[11px] mt-0.5">{claim.email || claim.userId}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 text-sm">
                        <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md border border-indigo-200 tracking-wider">
                          {claim.utrNumber}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-emerald-600 text-sm">
                        ₹{claim.amount || 49}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                        {new Date(claim.submittedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => handleApproveClaim(claim.id, claim.userId, claim.email)}
                          className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve &amp; Activate Pro</span>
                        </button>
                        <button
                          onClick={() => handleRejectClaim(claim.id, claim.userId)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 transition-colors inline-flex items-center gap-1"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* Customer Support Inquiries Section */}
        {supportTickets.length > 0 && (
          <div className="bg-indigo-50/70 rounded-2xl p-4 sm:p-6 border-2 border-indigo-200 shadow-sm space-y-4 text-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
              <div className="flex items-center gap-2 text-indigo-950 font-extrabold text-base">
                <Mail className="w-5 h-5 text-indigo-600 shrink-0" />
                <span>Customer Queries &amp; Support Requests ({supportTickets.length})</span>
              </div>
              <span className="text-xs font-bold bg-indigo-200 text-indigo-900 px-3 py-1 rounded-full">
                Help Desk
              </span>
            </div>

            <p className="text-xs text-slate-600 font-medium">
              Below are messages and queries submitted by customers through the Support page. You can reply directly on WhatsApp or Email.
            </p>

            <div className="bg-white rounded-xl border border-indigo-100 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-indigo-100/60 border-b border-indigo-200 font-bold text-indigo-950 uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-4">Ticket &amp; Customer</th>
                    <th className="py-3 px-4">Subject &amp; Message</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {supportTickets.map(ticket => {
                    const cleanPhone = ticket.phone ? ticket.phone.replace(/\D/g, '') : '';
                    return (
                      <tr key={ticket.ticketId || ticket.createdAt} className="hover:bg-indigo-50/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{ticket.name}</div>
                          <div className="text-slate-500 font-mono text-[11px]">{ticket.email}</div>
                          {cleanPhone && (
                            <div className="text-[11px] text-emerald-700 font-mono">📱 {ticket.phone}</div>
                          )}
                          <span className="inline-block mt-1 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {ticket.category || 'Support'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 max-w-md">
                          <div className="font-bold text-slate-900">{ticket.subject}</div>
                          <p className="text-slate-600 text-xs mt-1 whitespace-pre-wrap line-clamp-3 bg-slate-50 p-2 rounded-lg border border-slate-100">
                            {ticket.message}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 text-[11px] whitespace-nowrap">
                          {ticket.createdAt ? new Date(ticket.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : 'Recent'}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                          {cleanPhone && (
                            <a
                              href={`https://wa.me/91${cleanPhone.length === 10 ? cleanPhone : cleanPhone}?text=${encodeURIComponent(`Hello ${ticket.name}! Thank you for reaching out to GSTBillo Support regarding "${ticket.subject}". How can I help you today?`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1 shadow-xs"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                          <a
                            href={`mailto:${ticket.email}?subject=${encodeURIComponent(`Re: [GSTBillo Support] ${ticket.subject}`)}`}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1 border border-slate-200"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email</span>
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        )}

        {/* Calendar Date Range Selector & Presets */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <Calendar className="w-5 h-5 text-indigo-600" />
              <span>Select Registration Calendar Date Range</span>
            </div>

            {/* Quick Date Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={() => setPresetDate(0, 'today')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  activePreset === 'today' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 border-slate-200'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => setPresetDate(7, 'week')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  activePreset === 'week' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 border-slate-200'
                }`}
              >
                Last 7 Days
              </button>
              <button
                onClick={() => setPresetDate(30, 'month')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  activePreset === 'month' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 border-slate-200'
                }`}
              >
                Last 30 Days
              </button>
              <button
                onClick={setAllTimePreset}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  activePreset === 'all' ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs' : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 border-slate-200'
                }`}
              >
                All Time (All Users)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-bold">
            <div>
              <label className="block text-slate-700 mb-1">From Date (Start):</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setActivePreset('custom'); }}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-slate-700 mb-1">To Date (End):</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setActivePreset('custom'); }}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="flex items-end">
              <div className="w-full p-2.5 bg-indigo-50/70 border border-indigo-100 rounded-xl text-indigo-900 text-xs font-semibold flex flex-wrap items-center justify-between gap-1">
                <span>Selected Range:</span>
                <span className="font-bold text-indigo-700">{startDate} → {endDate}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Date Filtered Analytics Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          
          {/* Subscription Revenue Card */}
          <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-xs space-y-2 bg-gradient-to-br from-white to-emerald-50/30">
            <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
              <IndianRupee className="w-4 h-4 text-emerald-600" /> Subscription Revenue
            </div>
            <div className="text-3xl font-extrabold text-emerald-600">₹{periodRevenue.toLocaleString('en-IN')}</div>
            <p className="text-xs text-emerald-700 font-medium">{periodProUsers} Paid Pro Subscriptions</p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <UserPlus className="w-4 h-4 text-indigo-600" /> New Signups
            </div>
            <div className="text-3xl font-bold text-indigo-600">+{totalPeriodSignups}</div>
            <p className="text-xs text-slate-500">In Selected Date Range</p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Free-Year Users</div>
            <div className="text-3xl font-bold text-amber-600">{periodActiveTrials}</div>
            <p className="text-xs text-amber-700 font-medium">In Trial Countdown</p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Expired Trials</div>
            <div className="text-3xl font-bold text-rose-600">{periodExpiredTrials}</div>
            <p className="text-xs text-rose-700 font-medium">Ready for Upgrade</p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-2">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pro Members</div>
            <div className="text-3xl font-bold text-indigo-600">{periodProUsers}</div>
            <p className="text-xs text-emerald-600 font-medium">Active Paid Accounts</p>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by business name, user email, or account ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-4 animate-pulse">
              <div className="h-6 bg-slate-100 rounded w-1/4"></div>
              <div className="h-12 bg-slate-100 rounded w-full"></div>
              <div className="h-12 bg-slate-100 rounded w-full"></div>
            </div>
          ) : finalFilteredUsers.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-2">
              <p className="font-semibold text-slate-700">No registered users found for selected date range ({startDate} to {endDate}).</p>
              <button onClick={setAllTimePreset} className="text-indigo-600 text-xs font-bold hover:underline">Click here to view All Time users →</button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-4 w-12 text-center">#</th>
                      <th className="py-3.5 px-4">Business &amp; User Details</th>
                      <th className="py-3.5 px-4">Registration Date</th>
                      <th className="py-3.5 px-4">Free Year Countdown</th>
                      <th className="py-3.5 px-4">Current Plan</th>
                      <th className="py-3.5 px-4 text-right">Owner Actions</th>
                    </tr>
</thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {paginatedUsers.map((user, index) => {
                      const daysLeft = user.daysRemaining !== undefined ? user.daysRemaining : FREE_PRO_DAYS;
                      const isExpired = user.isTrialExpired;
                      const serialNo = startIndex + index + 1;
                      const userClaim = safeClaimsList.find(c => {
                          if (!c) return false;
                          const cEmail = (c.email || '').toLowerCase().trim();
                          const uEmail = (user.email || '').toLowerCase().trim();
                          if (cEmail && uEmail && cEmail === uEmail) return true;
                          const cUid = String(c.userId || '').toLowerCase().trim();
                          const uUid = String(user.userId || user.id || user.uid || '').toLowerCase().trim();
                          if (cUid && uUid && (cUid === uUid || cUid.includes(uUid) || uUid.includes(cUid))) return true;
                          return false;
                        });

                        const isProUser = Boolean(user.isPro);
                        const rowBgClass = isProUser
                          ? 'bg-emerald-50/70 hover:bg-emerald-100/80 border-l-4 border-l-emerald-500 transition-colors border-b border-slate-200/80'
                          : 'bg-rose-50/70 hover:bg-rose-100/80 border-l-4 border-l-rose-500 transition-colors border-b border-slate-200/80';

                        return (
                          <tr key={user.userId || user.id || user.email} className={rowBgClass}>
                            <td className="py-4 px-4 text-center font-bold text-slate-400 text-xs">
                              {serialNo}
                            </td>
                            <td className="py-4 px-4">
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                                <span>{user.businessName || 'Business Owner'}</span>
                              </div>
                              <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span>{user.email || user.userId}</span>
                              </div>
                              {user.phone && (
                                <div className="text-xs text-slate-700 flex items-center gap-1.5 mt-1 font-mono">
                                  <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span className="font-bold text-slate-900">{user.phone}</span>
                                  <a
                                    href={`https://wa.me/91${user.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${user.businessName || 'Sir'}! I noticed you created an account on GSTBillo GST Bill Maker. Do you need any assistance in setting up your GST invoices or Pro subscription?`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="ml-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 flex items-center gap-1 transition-colors"
                                    title="Contact User on WhatsApp"
                                  >
                                    <Share2 className="w-3 h-3 text-emerald-600" />
                                    <span>WhatsApp</span>
                                  </a>
                                </div>
                              )}
                              {userClaim && userClaim.utrNumber && (
                                <div className="mt-1.5 flex items-center gap-1 text-[11px]">
                                  <span className="font-mono font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                    UTR: {userClaim.utrNumber}
                                  </span>
                                </div>
                              )}
                            </td>
                          <td className="py-4 px-4 text-slate-600 text-xs">
                            <div className="font-semibold text-slate-900">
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
                          <td className="py-4 px-4 text-right">
                            <div className="flex items-center justify-end gap-2 flex-wrap sm:flex-nowrap">
                              <button
                                onClick={() => handleExtendTrial(user.userId)}
                                className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200 transition-colors whitespace-nowrap"
                              >
                                + 15 Days Trial
                              </button>
                              <button
                                onClick={() => handleTogglePro(user.userId, !user.isPro)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                                  user.isPro
                                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                                }`}
                              >
                                {user.isPro ? 'Revoke Pro' : 'Activate Pro'}
                              </button>
                              {isProtectedOwnerAccount(user, currentUser, adminEmail) ? (
                                <span
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-bold border border-slate-200 whitespace-nowrap"
                                  title="Owner admin account cannot be deleted"
                                >
                                  Owner
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => openDeleteModal(user)}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors whitespace-nowrap inline-flex items-center gap-1"
                                  title={`Delete ${user.email || 'user'}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bottom Bar */}
              {finalFilteredUsers.length > 0 && (
                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
                  <div className="font-medium">
                    Showing <span className="font-bold text-slate-900">{startIndex + 1}</span> to <span className="font-bold text-slate-900">{Math.min(startIndex + itemsPerPage, finalFilteredUsers.length)}</span> of <span className="font-bold text-slate-900">{finalFilteredUsers.length}</span> users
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

      </div>

      {/* GitHub-Style Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-delete-modal-title"
          onClick={closeDeleteModal}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h2 id="admin-delete-modal-title" className="text-base font-bold text-rose-950">
                  Delete Account Permanently
                </h2>
              </div>
              <button
                type="button"
                onClick={closeDeleteModal}
                disabled={deletingUser}
                className="text-slate-500 hover:text-slate-800 p-1 rounded-lg disabled:opacity-40"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmDeleteUser} className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
                <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{deleteTarget.businessName || 'My Business'}</span>
                </div>
                <div className="text-slate-700 font-mono">{deleteTarget.email}</div>
                {deleteTarget.phone && (
                  <div className="text-slate-500 font-mono">Phone: {deleteTarget.phone}</div>
                )}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Yeh action permanent hai aur undo nahi ho sakta. Is user ka business profile, subscription plan aur saved invoices delete ho jayenge.
              </p>

              <div className="space-y-2">
                <label
                  htmlFor="admin-delete-confirm-input"
                  className="block text-xs font-semibold text-slate-800 leading-relaxed"
                >
                  Confirm karne ke liye niche box mein{' '}
                  <span className="inline-block px-1.5 py-0.5 rounded bg-rose-100 border border-rose-300 font-mono font-bold text-rose-800 select-all">
                    {ADMIN_DELETE_CONFIRM_TEXT}
                  </span>{' '}
                  type karein:
                </label>
                <input
                  id="admin-delete-confirm-input"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder={ADMIN_DELETE_CONFIRM_TEXT}
                  autoFocus
                  autoComplete="off"
                  disabled={deletingUser}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500"
                />
                {deleteConfirmText.length > 0 && !isDeleteConfirmationValid(deleteConfirmText) && (
                  <p className="text-[11px] text-rose-600 font-medium">
                    Exact &ldquo;{ADMIN_DELETE_CONFIRM_TEXT}&rdquo; likhein (capital Y aur D ke saath).
                  </p>
                )}
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={closeDeleteModal}
                  disabled={deletingUser}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition-colors disabled:opacity-40"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isDeleteConfirmationValid(deleteConfirmText) || deletingUser}
                  className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors shadow-xs disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deletingUser ? 'Deleting...' : 'Yes, Delete Account'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
