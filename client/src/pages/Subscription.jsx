import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SEO from '../components/SEO';
import { 
  ShieldCheck, 
  Zap, 
  CheckCircle2, 
  Clock, 
  CreditCard, 
  Crown,
  QrCode,
  Copy,
  Check,
  X,
  Share2,
  Send,
  Sparkles
} from 'lucide-react';

export default function Subscription() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [subStatus, setSubStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  
  // UPI QR Code Modal State
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [utrNumber, setUtrNumber] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [utrSubmitted, setUtrSubmitted] = useState(false);

  const ownerUpiVpa = import.meta.env.VITE_OWNER_UPI_VPA || 'billing@upi';
  const ownerWhatsApp = import.meta.env.VITE_OWNER_WHATSAPP || '919876543210';

  const handleOpenPaymentModal = () => {
    if (!currentUser) {
      navigate('/signup', { 
        state: { 
          from: '/subscription', 
          message: '💡 Please create a free account or sign in first so your ₹49 Pro Plan can be activated!' 
        } 
      });
      return;
    }
    setIsUpiModalOpen(true);
  };

  const fetchSubscriptionStatus = async () => {
    try {
      setLoading(true);
      const res = await api.get('/subscription/status');
      if (res.data.success) {
        setSubStatus(res.data.data);
      }
    } catch (err) {
      console.error('Error fetching subscription status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptionStatus();
  }, []);

  useEffect(() => {
    if (isUpiModalOpen) {
      const upiUrl = `upi://pay?pa=${encodeURIComponent(ownerUpiVpa)}&pn=${encodeURIComponent(import.meta.env.VITE_MERCHANT_NAME || 'BillVyapar')}&am=49&cu=INR&tn=${encodeURIComponent('BillVyapar Pro Subscription')}`;
      QRCode.toDataURL(upiUrl, { margin: 1, width: 220 })
        .then(url => setQrCodeUrl(url))
        .catch(err => console.warn('QR Code generation error:', err));
    }
  }, [isUpiModalOpen]);

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(ownerUpiVpa);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUtrSubmit = async (e) => {
    e.preventDefault();
    if (!utrNumber || utrNumber.trim().length < 6) {
      alert('Please enter a valid 12-digit UTR / Transaction Reference Number.');
      return;
    }

    try {
      setSubmittingUtr(true);
      const res = await api.post('/subscription/submit-utr', {
        utrNumber: utrNumber.trim(),
        amount: 49
      });
      if (res.data?.success) {
        setUtrSubmitted(true);
        setSuccessMsg(`🎉 UTR ${utrNumber.trim()} submitted! Payment is pending Owner verification. Your Pro Plan will be activated once approved by Owner.`);
        fetchSubscriptionStatus();
      }
    } catch (err) {
      console.error('UTR submission error:', err);
      alert('Failed to submit UTR. Please try again.');
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleWhatsAppConfirm = () => {
    const email = currentUser?.email || 'my-account';
    const msg = `Hello! I have paid ₹49 for BillVyapar Pro Subscription.\n\n*Account Email:* ${email}\n*UTR / Ref No:* ${utrNumber || 'Attached Below'}\n\nPlease verify and activate my Pro Plan. Thank you!`;
    const url = `https://wa.me/${ownerWhatsApp}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleRazorpayPayment = async () => {
    if (!currentUser) {
      navigate('/signup', { 
        state: { 
          from: '/subscription', 
          message: '💡 Please create a free account or sign in first so your ₹49 Pro Plan can be activated!' 
        } 
      });
      return;
    }

    try {
      setProcessing(true);
      setSuccessMsg('');

      const orderRes = await api.post('/subscription/create-order', { planId: 'pro_monthly', amount: 49 });
      
      if (!orderRes.data.success) {
        alert('Failed to initialize payment');
        return;
      }

      const { id: orderId, amount, currency, keyId } = orderRes.data.order;

      if (window.Razorpay) {
        const options = {
          key: keyId,
          amount: amount,
          currency: currency,
          name: 'BillVyapar GST Billing',
          description: 'Pro Monthly Subscription (Unlimited Invoices)',
          order_id: orderId,
          handler: async function (response) {
            const activateRes = await api.put('/subscription/activate', {
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id
            });
            if (activateRes.data.success) {
              setSuccessMsg('🎉 Subscription activated! Welcome to BillVyapar Pro.');
              fetchSubscriptionStatus();
            }
          },
          theme: {
            color: '#4f46e5'
          }
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        setTimeout(async () => {
          const activateRes = await api.put('/subscription/activate', {
            paymentId: 'pay_sim_' + Date.now(),
            orderId: orderId
          });
          if (activateRes.data.success) {
            setSuccessMsg('🎉 Pro Subscription activated successfully!');
            fetchSubscriptionStatus();
          }
          setProcessing(false);
        }, 1500);
      }
    } catch (err) {
      console.error(err);
      alert('Payment processing error');
    } finally {
      setProcessing(false);
    }
  };



  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <SEO 
        title="Pricing &amp; Pro Plans - BillVyapar GST Billing"
        description="Affordable GST billing subscription plans for Indian businesses. Unlimited invoices, custom logos, PDF downloads, and GSTR reports."
        keywords="GST billing subscription, Razorpay GST software plan, BillVyapar Pro"
        canonicalUrl="https://billvyapar.vercel.app/subscription"
      />
      
      {/* Header */}
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Upgrade Your <span className="text-indigo-600">BillVyapar Plan</span>
        </h1>
        <p className="text-slate-500 text-sm">
          Enjoy unlimited GST invoice generation, instant PDF downloads, WhatsApp sharing, and GSTR-1 reports.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Trial / Pending Status Banner */}
      <div className={`p-6 rounded-2xl border ${
        subStatus?.isPro 
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
          : subStatus?.pendingClaim
          ? 'bg-amber-50 border-2 border-amber-300 text-amber-950'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          {subStatus?.isPro ? (
            <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0" />
          ) : (
            <Clock className="w-8 h-8 text-amber-600 shrink-0" />
          )}
          <div>
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <span>Current Plan: {subStatus?.planName}</span>
              {subStatus?.pendingClaim && (
                <span className="font-mono text-xs bg-amber-200 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                  UTR: {subStatus.pendingClaim.utrNumber}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {subStatus?.isPro 
                ? 'Your Pro Plan is active. Unlimited invoices & exports enabled.' 
                : subStatus?.pendingClaim
                ? `⏳ Your ₹49 UPI payment UTR is under verification by Owner (usually approved within 1 hour). All your features & data remain active.`
                : `Your 15-day trial has ${subStatus?.daysRemaining} days remaining.`}
            </p>
          </div>
        </div>

        {subStatus?.isPro ? (
          <span className="text-xs px-3.5 py-1 rounded-full bg-emerald-600 text-white font-bold">
            PRO ACTIVE
          </span>
        ) : subStatus?.pendingClaim ? (
          <span className="text-xs px-3.5 py-1 rounded-full bg-amber-200 text-amber-900 font-bold border border-amber-300">
            APPROVAL PENDING (within 1 hr)
          </span>
        ) : null}
      </div>

      {/* Subscription Pricing Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        
        {/* Free Trial Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6 flex flex-col justify-between text-slate-900">
          <div className="space-y-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Basic Trial</span>
            <h3 className="text-2xl font-bold text-slate-900">15-Day Free Trial</h3>
            <div className="text-3xl font-extrabold text-slate-900">
              ₹0 <span className="text-xs text-slate-500 font-normal">/ 15 days</span>
            </div>

            <ul className="space-y-3 text-xs text-slate-600">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Full access to Invoice Creation</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Product &amp; Customer Masters</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>PDF Download &amp; WhatsApp Share</span>
              </li>
            </ul>
          </div>

          <div className="pt-4">
            <button
              disabled
              className="w-full py-3 rounded-xl bg-slate-100 text-slate-400 text-xs font-semibold cursor-not-allowed"
            >
              Default Plan Included
            </button>
          </div>
        </div>

        {/* Pro Plan Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-indigo-600 shadow-md space-y-6 flex flex-col justify-between relative overflow-hidden text-slate-900">
          <div className="absolute top-0 right-0 px-4 py-1 bg-indigo-600 text-white text-[10px] font-extrabold uppercase tracking-wider rounded-bl-xl">
            MOST POPULAR
          </div>

          <div className="space-y-4">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Unlimited Pro</span>
            <h3 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              Pro Monthly <Crown className="w-5 h-5 text-amber-500 fill-amber-500" />
            </h3>
            <div className="text-4xl font-extrabold text-slate-900">
              ₹49 <span className="text-xs text-slate-500 font-normal">/ month</span>
            </div>

            <ul className="space-y-3 text-xs text-slate-700 font-medium">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>Unlimited GST Invoices &amp; Customers</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>PDF Downloads &amp; Direct WhatsApp Share</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>GSTR-1 Monthly Reports &amp; CSV Export</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                <span>Priority Indian Business Support</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 space-y-2.5">
            {subStatus?.isPro ? (
              <button
                disabled
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>You Are On Pro Plan</span>
              </button>
            ) : (
              <>
                <button
                  onClick={handleOpenPaymentModal}
                  className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
                >
                  <QrCode className="w-5 h-5 text-amber-300" />
                  <span>Pay ₹49 via UPI QR Code / GPay</span>
                </button>

                <button
                  onClick={handleRazorpayPayment}
                  disabled={processing}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-all flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4 text-slate-500" />
                  <span>{processing ? 'Processing...' : 'Pay via Cards / Razorpay'}</span>
                </button>
              </>
            )}
          </div>
        </div>

      </div>

      {/* Instant UPI Payment Modal */}
      {isUpiModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full border border-slate-200 shadow-2xl space-y-6 relative max-h-[90vh] overflow-y-auto text-slate-900 my-auto">
            
            {/* Close Button */}
            <button
              onClick={() => setIsUpiModalOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 fill-amber-600" />
                <span>Zero Fee Instant UPI Upgrade</span>
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
                Scan &amp; Pay ₹49 for Pro Plan
              </h3>
              <p className="text-xs text-slate-500">
                Accepts GPay, PhonePe, Paytm, BHIM &amp; all UPI Apps
              </p>
            </div>

            {/* QR Code Section */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 flex flex-col items-center justify-center space-y-3">
              {qrCodeUrl ? (
                <img src={qrCodeUrl} alt="UPI QR Code" className="w-52 h-52 rounded-xl border border-slate-300 shadow-sm" />
              ) : (
                <div className="w-52 h-52 bg-slate-200 rounded-xl animate-pulse flex items-center justify-center text-xs text-slate-500">
                  Loading QR Code...
                </div>
              )}

              <div className="w-full bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">UPI VPA Address</span>
                  <span className="text-xs font-mono font-bold text-slate-900 truncate block">{ownerUpiVpa}</span>
                </div>
                <button
                  onClick={handleCopyUpi}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs shrink-0 flex items-center gap-1 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy VPA'}</span>
                </button>
              </div>
            </div>

            {/* UTR Verification / WhatsApp Submission Form */}
            <div className="space-y-4">
              <form onSubmit={handleUtrSubmit} className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Enter 12-Digit UTR / Transaction Reference No *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="e.g. 421876543210"
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 text-xs font-mono focus:outline-none focus:border-indigo-600"
                    required
                  />
                  <button
                    type="submit"
                    disabled={submittingUtr || utrSubmitted}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs shrink-0 transition-colors disabled:opacity-50"
                  >
                    {submittingUtr ? 'Verifying...' : utrSubmitted ? 'Activated!' : 'Submit UTR'}
                  </button>
                </div>
              </form>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-3 text-slate-400 text-[11px] font-semibold">OR</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* WhatsApp Instant Activation Button */}
              <button
                onClick={handleWhatsAppConfirm}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Share2 className="w-4 h-4" />
                <span>Confirm Payment via WhatsApp (Instant Approval)</span>
              </button>
            </div>

          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
