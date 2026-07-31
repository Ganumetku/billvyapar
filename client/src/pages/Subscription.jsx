import React, { useState, useEffect } from 'react';
import api from '../services/api';
import SEO from '../components/SEO';
import { 
  ShieldCheck, 
  Zap, 
  CheckCircle2, 
  Clock, 
  CreditCard, 
  Crown
} from 'lucide-react';

export default function Subscription() {
  const [subStatus, setSubStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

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

  const handleRazorpayPayment = async () => {
    try {
      setProcessing(true);
      setSuccessMsg('');

      const orderRes = await api.post('/subscription/create-order', { planId: 'pro_monthly', amount: 499 });
      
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

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500 text-sm">
        <SEO 
          title="Pricing &amp; Pro Plans - BillVyapar GST Billing"
          description="Affordable GST billing subscription plans for Indian businesses. Unlimited invoices, custom logos, PDF downloads, and GSTR reports."
          canonicalUrl="https://billvyapar.vercel.app/subscription"
        />
        Loading subscription plan...
      </div>
    );
  }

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

      {/* Trial Status Banner */}
      <div className={`p-6 rounded-2xl border ${
        subStatus?.isPro 
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
          : 'bg-amber-50 border-amber-200 text-amber-900'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="flex items-center gap-3">
          {subStatus?.isPro ? (
            <ShieldCheck className="w-8 h-8 text-emerald-600 shrink-0" />
          ) : (
            <Clock className="w-8 h-8 text-amber-600 shrink-0" />
          )}
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              Current Plan: {subStatus?.planName}
            </h2>
            <p className="text-xs text-slate-600">
              {subStatus?.isPro 
                ? 'Your Pro Plan is active. Unlimited invoices & exports enabled.' 
                : `Your 15-day trial has ${subStatus?.daysRemaining} days remaining.`}
            </p>
          </div>
        </div>

        {subStatus?.isPro && (
          <span className="text-xs px-3.5 py-1 rounded-full bg-emerald-600 text-white font-bold">
            PRO ACTIVE
          </span>
        )}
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
              ₹499 <span className="text-xs text-slate-500 font-normal">/ month</span>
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

          <div className="pt-4">
            <button
              onClick={handleRazorpayPayment}
              disabled={processing || subStatus?.isPro}
              className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
            >
              {processing ? (
                <span>Processing...</span>
              ) : subStatus?.isPro ? (
                <span>You Are On Pro Plan</span>
              ) : (
                <>
                  <CreditCard className="w-4 h-4" />
                  <span>Subscribe Now via Razorpay</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
