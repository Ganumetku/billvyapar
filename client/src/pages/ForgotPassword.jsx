import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import { Mail, Lock, AlertCircle, CheckCircle2, ArrowLeft, KeyRound, ShieldCheck, RefreshCw } from 'lucide-react';

export default function ForgotPassword() {
  const [step, setStep] = useState(1); // 1: Email Request, 2: OTP & New Password, 3: Success
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const { requestPasswordResetOtp, verifyOtpAndResetPassword } = useAuth();
  const navigate = useNavigate();

  // Step 1: Request 6-Digit OTP Code
  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (!email) {
      setError('Please enter your registered email address.');
      return;
    }

    try {
      setLoading(true);
      const res = await requestPasswordResetOtp(email);
      if (res.success) {
        setMessage(`🔒 Security OTP Code sent to ${email}. Please check your inbox and spam folder.`);
        setStep(2);
      }
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to request OTP code.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP Code & Set New Password
  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setError('');

    if (!otpCode || !newPassword) {
      setError('Please enter both the 6-digit OTP code sent to your email and your new password.');
      return;
    }

    try {
      setLoading(true);
      await verifyOtpAndResetPassword(email, otpCode, newPassword);
      setMessage('🎉 Password updated successfully! Click "Sign In" to log in with your new password.');
      setStep(3);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to verify OTP code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4">
      <SEO 
        title="Reset Password - BillVyapar GST Billing"
        description="Securely reset your password using email OTP verification."
        canonicalUrl="https://billvyapar.vercel.app/forgot-password"
        noindex={true}
      />

      <div className="w-full max-w-md bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-slate-900 relative overflow-hidden space-y-6">
        
        {/* Top Accent Gradient Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700"></div>

        <div className="text-center space-y-2 pt-2">
          <div className="h-12 w-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-sm mx-auto">
            {step === 2 ? <ShieldCheck className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {step === 1 ? 'Forgot Password?' : (step === 2 ? 'Verify Security OTP' : 'Password Reset!')}
          </h1>
          <p className="text-slate-500 text-xs">
            {step === 1 
              ? 'Enter your registered email address to receive a 6-digit OTP verification code.' 
              : (step === 2 ? `Check your email inbox for the 6-digit OTP code sent to ${email}.` : 'Your account password has been updated securely.')}
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-700 text-xs font-bold animate-fade-in">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Step 2: Email Dispatched Banner (NO OTP SHOWN ON SCREEN!) */}
        {step === 2 && (
          <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 space-y-1 text-xs">
            <div className="flex items-center gap-2 font-bold text-indigo-900">
              <Mail className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Security OTP Sent via Email</span>
            </div>
            <p className="text-[11px] text-indigo-700/80 leading-relaxed">
              We have dispatched a 6-digit OTP verification code to <strong className="text-indigo-900 font-semibold">{email}</strong>. Please check your email inbox (and spam folder) and enter the code below.
            </p>
          </div>
        )}

        {/* Step 3: Success Screen */}
        {step === 3 && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3 text-emerald-900 text-xs font-bold text-center">
            <div className="flex items-center justify-center gap-2 text-emerald-700 text-sm">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
              <span>Password Changed Successfully!</span>
            </div>
            <p className="text-emerald-700 text-xs font-normal">
              You can now log in to your BillVyapar account using your updated password.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full mt-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-sm"
            >
              Sign In Now →
            </button>
          </div>
        )}

        {/* Step 1 Form: Request OTP */}
        {step === 1 && (
          <form onSubmit={handleRequestOtp} className="space-y-4 text-xs">
            <div>
              <label htmlFor="reset-email" className="block font-bold text-slate-700 mb-1">
                Registered Email Address *
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@business.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium transition-all"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <span>Send Security OTP Code →</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Step 2 Form: Enter Email OTP & Set New Password */}
        {step === 2 && (
          <form onSubmit={handleVerifyAndReset} className="space-y-4 text-xs">
            <div>
              <label htmlFor="otp-code" className="block font-bold text-slate-700 mb-1">
                6-Digit Email Security OTP *
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="otp-code"
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Enter 6-digit code from email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm font-mono tracking-widest font-extrabold focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reset-password" className="block font-bold text-slate-700 mb-1">
                Enter New Password *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  id="reset-password"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter your new password"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 font-medium transition-all"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all duration-200 disabled:opacity-50"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <span>Verify OTP &amp; Save New Password</span>
                )}
              </button>

              <button
                type="button"
                onClick={handleRequestOtp}
                disabled={loading}
                className="w-full py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Resend OTP Code
              </button>
            </div>
          </form>
        )}

        <div className="pt-2 text-center text-xs">
          <Link to="/login" className="inline-flex items-center gap-2 text-indigo-600 font-bold hover:underline">
            <ArrowLeft className="w-4 h-4" />
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
