import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getGuestDataSummary, migrateGuestDataToUser } from '../services/api';
import SEO from '../components/SEO';
import { UserPlus, Mail, Lock, Building2, Phone, AlertCircle, ArrowRight, Info, ShieldCheck } from 'lucide-react';

export default function Signup() {
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [guestMigration, setGuestMigration] = useState(null);
  const [migrating, setMigrating] = useState(false);

  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectNotice = location.state?.message;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!businessName.trim() || !email.trim() || !password || !phone) {
      setError('Please fill in all required fields including 10-digit Mobile Number.');
      return;
    }

    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit Mobile Number.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    try {
      setLoading(true);
      const user = await signup(email.trim(), password, businessName.trim(), phone.replace(/\D/g, ''));
      const summary = getGuestDataSummary();
      if (summary.invoiceCount > 0) {
        setGuestMigration({ user, count: summary.invoiceCount });
      } else {
        navigate(location.state?.from || '/');
      }
    } catch (err) {
      setError(err.message || 'Failed to create account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <SEO 
        title="Create Free Business Account - GSTBillo GST Bill Maker"
        description="Register for GSTBillo's free online GST invoice generator and billing software. Start creating professional tax invoices in under 20 seconds."
        canonicalUrl="https://gstbillo.com/signup"
        noindex={true}
      />

      <div className="max-w-md w-full space-y-8 bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-slate-900">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-sm mx-auto">
            GB
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Create Free GSTBillo Account
          </h1>
          <p className="text-slate-500 text-xs">
            Start issuing GST compliant tax invoices in 20 seconds
          </p>
        </div>

        {redirectNotice && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-2 shadow-xs">
            <Info className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{redirectNotice}</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label htmlFor="signup-business-name" className="block text-slate-700 font-bold mb-1">Business Trade Name *</label>
            <div className="relative">
              <Building2 className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                id="signup-business-name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="e.g. Ramesh Electronics"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-email" className="block text-slate-700 font-bold mb-1">Email Address *</label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                id="signup-email"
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
            <label htmlFor="signup-phone" className="block text-slate-700 font-bold mb-1">Mobile / Phone Number *</label>
            <div className="relative">
              <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                id="signup-phone"
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="10-Digit Mobile Number (e.g. 9876543210)"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-mono"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="signup-password" className="block text-slate-700 font-bold mb-1">Create Password *</label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                id="signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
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
            <span>{loading ? 'Creating Account...' : 'Get Started Free'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-600 font-bold hover:underline">
            Sign In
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
              You created bills earlier without logging in. Would you like to import and safely back them up to your new cloud account? Existing account records will not be overwritten.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  setMigrating(true);
                  await migrateGuestDataToUser(guestMigration.user);
                  setGuestMigration(null);
                  navigate(location.state?.from || '/');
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
                  navigate(location.state?.from || '/');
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
