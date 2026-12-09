import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getGuestDataSummary, migrateGuestDataToUser } from '../services/api';
import { parseAuthRedirectError } from '../utils/authRecovery';
import SEO from '../components/SEO';
import { LogIn, Mail, Lock, AlertCircle, ArrowRight, ShieldAlert, ShieldCheck } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [guestMigration, setGuestMigration] = useState(null);
  const [migrating, setMigrating] = useState(false);

  const { login, passwordRecoveryMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (passwordRecoveryMode) {
      navigate('/reset-password', { replace: true });
      return;
    }
    const redirectErr = parseAuthRedirectError(window.location.hash, window.location.search);
    if (redirectErr) {
      setError(redirectErr.message);
    }
  }, [passwordRecoveryMode, navigate]);

  const redirectMessage = location.state?.message;
  const redirectFrom = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    try {
      setLoading(true);
      const user = await login(email, password);
      const summary = getGuestDataSummary();
      if (summary.invoiceCount > 0) {
        setGuestMigration({ user, count: summary.invoiceCount });
      } else {
        navigate(redirectFrom);
      }
    } catch (err) {
      setError(err.message || 'Failed to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <SEO 
        title="Sign In - GSTBillo GST Bill Maker"
        description="Sign in to your GSTBillo account to manage invoices, products, customers, and tax returns."
        canonicalUrl="https://gstbillo.com/login"
        noindex={true}
      />

      <div className="max-w-md w-full space-y-8 bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-slate-900">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-sm mx-auto">
            GB
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Welcome Back to GSTBillo
          </h1>
          <p className="text-slate-500 text-xs">
            Sign in to manage your GST invoices &amp; customer ledger
          </p>
        </div>

        {redirectMessage && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-amber-950">Registration / Sign In Required</div>
              <div className="text-amber-800 text-[11px] mt-0.5">{redirectMessage}</div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          <div>
            <label htmlFor="login-email" className="block text-slate-700 font-bold mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@business.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="block text-slate-700 font-bold">Password</label>
              <Link to="/forgot-password" className="text-indigo-600 font-semibold hover:underline">
                Forgot?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/signup" className="text-indigo-600 font-bold hover:underline">
            Register Business Free
          </Link>
        </div>

      </div>

      {/* Guest Data Migration Modal */}
      {guestMigration && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-blue-700" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">Import Your Guest Bills?</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {guestMigration.count} bill{guestMigration.count > 1 ? 's' : ''} found on this device
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              You created bills earlier without logging in. Would you like to import and safely back them up to your cloud account? Existing account records will not be overwritten.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  setMigrating(true);
                  await migrateGuestDataToUser(guestMigration.user);
                  setGuestMigration(null);
                  navigate(redirectFrom || '/');
                }}
                disabled={migrating}
                className="flex-1 py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition-colors shadow-xs"
              >
                {migrating ? 'Importing...' : `Import ${guestMigration.count} Bill${guestMigration.count > 1 ? 's' : ''}`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setGuestMigration(null);
                  navigate(redirectFrom || '/');
                }}
                disabled={migrating}
                className="py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors"
              >
                Keep Separate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
