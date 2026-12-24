import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SEO from '../components/SEO';
import { FREE_PRO_DAYS, PRO_PRICE_MONTHLY } from '../utils/plan';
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

  const ownerUpiVpa = import.meta.env.VITE_OWNER_UPI_VPA || '';
  const ownerWhatsApp = import.meta.env.VITE_OWNER_WHATSAPP || '918433877355';

  const handleOpenPaymentModal = () => {
    if (!ownerUpiVpa) {
      navigate('/contact');
      return;
    }
    if (!currentUser) {
      navigate('/signup', { 
        state: { 
          from: '/subscription', 
          message: '💡 Please create a free account or sign in first so your ₹' + PRO_PRICE_MONTHLY + ' Pro Plan can be activated!' 
        } 
      });
      return;
    }
    setIsUpiModalOpen(true);
  };

  const fetchSubscriptionStatus = async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }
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
      const upiUrl = `upi://pay?pa=${encodeURIComponent(ownerUpiVpa)}&pn=${encodeURIComponent(import.meta.env.VITE_MERCHANT_NAME || 'GSTBillo')}&am=${PRO_PRICE_MONTHLY}&cu=INR&tn=${encodeURIComponent('GSTBillo Pro Subscription')}`;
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
        amount: PRO_PRICE_MONTHLY
      });
      if (res.data?.success) {
        setUtrSubmitted(true);
        setSuccessMsg(`🎉 UTR ${utrNumber.trim()} submitted! Payment is pending Owner verification. Your Pro Plan will be activated once approved by Owner.`);
        fetchSubscriptionStatus({ silent: true });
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
    const msg = `Hello! I have paid ₹${PRO_PRICE_MONTHLY} for GSTBillo Pro Subscription.\n\n*Account Email:* ${email}\n*UTR / Ref No:* ${utrNumber || 'Attached Below'}\n\nPlease verify and activate my Pro Plan. Thank you!`;
    const url = `https://wa.me/${ownerWhatsApp}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleRazorpayPayment = async () => {
    if (!currentUser) {
      navigate('/signup', { 
        state: { 
          from: '/subscription', 
          message: '💡 Please create a free account or sign in first so your ₹' + PRO_PRICE_MONTHLY + ' Pro Plan can be activated!' 
        } 
      });
      return;
    }

    try {
      setProcessing(true);
      setSuccessMsg('');

      const orderRes = await api.post('/subscription/create-order', { planId: 'pro_monthly', amount: PRO_PRICE_MONTHLY });
      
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
          name: 'GSTBillo GST Bill Maker',
          description: 'Pro Monthly Subscription (Unlimited Invoices)',
          order_id: orderId,
          handler: async function (response) {
            const activateRes = await api.put('/subscription/activate', {
              paymentId: response.razorpay_payment_id,
              orderId: response.razorpay_order_id
            });
            if (activateRes.data.success) {
              setSuccessMsg('🎉 Subscription activated! Welcome to GSTBillo Pro.');
              fetchSubscriptionStatus({ silent: true });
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
            fetchSubscriptionStatus({ silent: true });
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
        title="Pricing &amp; Pro Plans - GSTBillo GST Bill Maker"
        description="Affordable GST billing subscription plans for Indian businesses. Unlimited invoices, custom logos, PDF downloads, and GSTR reports."
        canonicalUrl="https://gstbillo.com/subscription"
        noindex={true}
      />
      
      {/* Header */}
      <div className="text-center space-y-2 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
          <span>Startup Launch Initiative • 1-Year Free Access</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          GSTBillo <span className="text-emerald-600">Free 1-Year Pro Access</span>
        </h1>
        <p className="text-slate-600 text-sm max-w-lg mx-auto">
          Every new account gets full Pro access free for 1 year. No credit card required. After your free year, you can continue Pro for ₹{PRO_PRICE_MONTHLY}/month. Creating bills without an account always stays free.
        </p>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-800 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* 1-Year Free Status Banner */}
      <div className="p-6 rounded-2xl border bg-emerald-50 border-emerald-200 text-emerald-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-9 h-9 text-emerald-600 shrink-0" />
          <div>
            <h2 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <span>
                Current Plan: {subStatus?.isPro ? 'Pro Unlimited' : subStatus?.isTrialExpired ? 'Free Year Ended' : '1-Year Free Pro'}
              </span>
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {subStatus?.isPro
                ? 'Your account has Pro Unlimited access to all features.'
                : subStatus?.isTrialExpired
                  ? `Your free year has ended. Continue Pro for ₹${PRO_PRICE_MONTHLY}/month — contact us to renew.`
                  : `Full Pro access for ${FREE_PRO_DAYS} days from signup${subStatus?.daysRemaining ? ` — ${subStatus.daysRemaining} days left` : ''}. Includes unlimited invoices, GSTR-1 reports, WhatsApp sharing, and inventory management.`}
            </p>
          </div>
        </div>

        <span className="text-xs px-3.5 py-1.5 rounded-full bg-emerald-600 text-white font-bold tracking-wide shrink-0">
          {subStatus?.isTrialExpired ? 'RENEWAL DUE' : '✓ PRO ACTIVE'}
        </span>
      </div>

      {/* Free 1-Year Pro Features Overview Card */}
      <div className="max-w-2xl mx-auto w-full bg-white rounded-3xl p-8 border-2 border-emerald-500 shadow-lg space-y-6 text-slate-900 relative overflow-hidden">
        <div className="absolute top-0 right-0 px-4 py-1.5 bg-emerald-600 text-white text-[11px] font-extrabold uppercase tracking-wider rounded-bl-2xl">
          1-Year Free Startup Gift
        </div>

        <div className="space-y-3">
          <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>Full Pro Tier Features Unlocked</span>
          </div>
          <h3 className="text-2xl font-extrabold text-slate-900">
            ₹0 <span className="text-sm text-slate-500 font-normal">/ Full Year Free Access</span>
          </h3>
          <p className="text-xs text-slate-500">
            Everything you need to run your business billing compliant with GST 2.0 regulations.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 font-semibold border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Unlimited GST Invoices &amp; Customers</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Multi-Page PDF Invoicing &amp; Dynamic UPI QR</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Purchase Bills &amp; Stock Auto-Sync</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>GSTR-1 JSON &amp; Excel Reports for GST Portal</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Multi-Company / Multi-GSTIN Management</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>DPDP Act 2023 Enterprise Data Protection</span>
          </div>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={() => navigate('/invoices/new')}
            className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2"
          >
            <span>+ Create New Tax Invoice</span>
          </button>
          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
          >
            <span>Go to Dashboard</span>
          </button>
        </div>
      </div>

      {/* Subscription Pricing Cards (Hidden / Commented out for 1-Year Free Startup Launch) */}
      {/* 
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
        ...
      </div>
      */}

    </div>
  );
}
