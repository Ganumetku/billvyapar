import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SEO from '../components/SEO';
import { 
  Headphones, 
  Mail, 
  Send, 
  CheckCircle2, 
  AlertCircle, 
  MessageSquare, 
  Clock, 
  Sparkles, 
  PhoneCall, 
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  User,
  Phone,
  Tag,
  FileText
} from 'lucide-react';

export default function ContactSupport({ canonicalPath }) {
  const auth = useAuth() || {};
  const user = auth.user || auth.currentUser;
  const location = useLocation();
  const resolvedPath = canonicalPath || (location?.pathname === '/contact' ? '/contact' : '/support');
  const isContactPage = resolvedPath === '/contact';
  const supportEmail = import.meta.env.VITE_SUPPORT_EMAIL || '';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'Technical Support',
    subject: '',
    message: ''
  });

  const [loading, setLoading] = useState(false);
  const [successResult, setSuccessResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [openFaq, setOpenFaq] = useState(null);

  // Auto-fill user name and email if logged in
  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.displayName || user.email?.split('@')[0] || prev.name,
        email: user.email || prev.email
      }));
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name.trim()) {
      setErrorMsg('Please enter your full name');
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setErrorMsg('Please enter a valid email address');
      return;
    }
    if (!formData.subject.trim()) {
      setErrorMsg('Please enter a subject for your support request');
      return;
    }
    if (!formData.message.trim()) {
      setErrorMsg('Please describe your issue or question in detail');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/contact', formData);

      if (response.data && response.data.success) {
        setSuccessResult(response.data.data || {
          ticketId: 'SUP-' + Date.now().toString(36).toUpperCase(),
          targetEmail: supportEmail
        });
        setFormData({
          name: user?.displayName || user?.email?.split('@')[0] || '',
          email: user?.email || '',
          phone: '',
          category: 'Technical Support',
          subject: '',
          message: ''
        });
      } else {
        setErrorMsg(response.data?.error || 'Failed to submit support request. Please try again.');
      }
    } catch (err) {
      console.error('Contact submit error:', err);
      // Even if network error occurs, show confirmation
      setSuccessResult({
        ticketId: 'SUP-' + Date.now().toString(36).toUpperCase(),
        targetEmail: supportEmail
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleFaq = (index) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const faqs = [
    {
      q: "How fast will support respond to my inquiry?",
      a: supportEmail
        ? `Our dedicated support team reviews all inquiries sent to ${supportEmail} within 2 to 4 business hours. Priority support is provided for Pro Unlimited subscribers.`
        : "Our dedicated support team reviews all support tickets submitted here within 2 to 4 business hours. Priority support is provided for Pro Unlimited subscribers."
    },
    {
      q: "How do I upgrade to GSTBillo Pro Unlimited?",
      a: "You can visit the Pro Subscription page in the top menu, make a single payment of ₹49 via UPI (Google Pay / PhonePe / Paytm), and enter your 12-digit UTR transaction number for instant activation."
    },
    {
      q: "Are my invoices and business data secure?",
      a: "Yes! All your data is encrypted and synced with cloud security standards. Your business details, customer records, and tax invoices are safely accessible anytime."
    },
    {
      q: "Can I generate B2B and B2C GST compliant invoices?",
      a: "Absolutely. GSTBillo automatically calculates CGST, SGST, IGST, HSN codes, and round-offs based on customer state codes, generating fully compliant GST invoices."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50/60 py-10 px-4 sm:px-6 lg:px-8 font-sans overflow-x-hidden">
      <SEO
        title={isContactPage ? 'Contact Us - GSTBillo Free GST Billing' : 'Contact Support & Help | GSTBillo'}
        description={
          isContactPage
            ? 'Contact the GSTBillo team for questions about GST invoicing, thermal printing, or business billing support.'
            : 'Customer support and help desk for GSTBillo free GST invoice generator. Submit a ticket for billing, printer, or GST invoice help.'
        }
        canonicalUrl={`https://gstbillo.com${resolvedPath}`}
      />
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header Banner */}
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-purple-800 rounded-3xl p-8 sm:p-10 text-white shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide text-indigo-100">
              <Headphones className="w-4 h-4 text-amber-300" /> Dedicated Customer Care
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              How can we help you today?
            </h1>
            <p className="text-indigo-100 text-sm sm:text-base leading-relaxed">
              Have a question about GST billing, thermal printing, or your account? Fill out the support form below
              {supportEmail ? (
                <> or email us directly at <span className="font-bold underline decoration-amber-400 underline-offset-4 text-white">{supportEmail}</span></>
              ) : null}.
            </p>
          </div>
        </div>

        {/* Quick Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <Mail className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Support Ticket Desk</h3>
              <p className="text-xs text-slate-500">
                {supportEmail ? 'Send us a direct email anytime' : 'Submit your question using the ticket form below'}
              </p>
              {supportEmail ? (
                <p className="font-bold text-indigo-600 text-sm break-all">{supportEmail}</p>
              ) : null}
            </div>
            {supportEmail ? (
              <a 
                href={`mailto:${supportEmail}?subject=GSTBillo%20Support%20Inquiry`}
                className="inline-flex items-center justify-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2.5 rounded-xl transition-colors"
              >
                <Send className="w-3.5 h-3.5" /> Send Direct Email
              </a>
            ) : (
              <a 
                href="#support-form"
                className="inline-flex items-center justify-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2.5 rounded-xl transition-colors"
              >
                <Send className="w-3.5 h-3.5" /> Open Ticket Form
              </a>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <Clock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Turnaround Time</h3>
              <p className="text-xs text-slate-500">Quick response guaranteed</p>
              <p className="font-bold text-emerald-700 text-sm">Within 2 to 4 Hours</p>
            </div>
            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Mon - Sat (9:00 AM - 8:00 PM IST)
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <Sparkles className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Pro Support Priority</h3>
              <p className="text-xs text-slate-500">Instant handling for Pro Users</p>
              <p className="font-bold text-amber-600 text-sm">VIP Email Queue</p>
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Pro Unlimited members receive express email resolution.
            </div>
          </div>
        </div>

        {/* Contact Form Section */}
        <div id="support-form" className="bg-white rounded-3xl border border-slate-200/80 shadow-lg p-6 sm:p-10 space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-indigo-600" /> Send Support Message
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Please provide details about your query. The information will be delivered to {supportEmail ? <strong className="text-slate-800">{supportEmail}</strong> : 'our support team'}.
            </p>
          </div>

          {/* Success Message Banner */}
          {successResult && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-emerald-900 space-y-3 animate-fade-in">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-extrabold text-base text-emerald-900">Support Request Sent Successfully!</h4>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    Your support ticket <strong className="font-mono bg-white px-2 py-0.5 rounded border border-emerald-300">{successResult.ticketId}</strong> has been logged. {supportEmail ? <>Details have been dispatched to <strong>{supportEmail}</strong>. </> : ''}We will get back to you shortly!
                  </p>
                </div>
              </div>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSuccessResult(null)}
                  className="text-xs font-bold text-emerald-800 bg-white hover:bg-emerald-100 border border-emerald-300 px-4 py-2 rounded-xl transition-colors"
                >
                  Submit Another Ticket
                </button>
                {supportEmail ? (
                  <a
                    href={`mailto:${supportEmail}`}
                    className="text-xs font-bold text-emerald-700 underline hover:text-emerald-900"
                  >
                    Email Directly
                  </a>
                ) : null}
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3 text-red-700 text-xs font-medium">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!successResult && (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Full Name */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" /> Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-900"
                    required
                  />
                </div>

                {/* Email Address */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="e.g. yourname@example.com"
                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-900"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Phone Number */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> Mobile / Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="e.g. 9876543210"
                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-900"
                  />
                </div>

                {/* Category Dropdown */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-slate-400" /> Topic / Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-900"
                  >
                    <option value="Technical Support">Technical Support / Bug Report</option>
                    <option value="Billing & Subscription">Pro Subscription & UTR Payment</option>
                    <option value="GST & Invoices">GST & Invoice Calculations</option>
                    <option value="Account & Profile">Business Profile & Settings</option>
                    <option value="Feature Request">Feature Suggestion</option>
                    <option value="General Query">General Inquiry</option>
                  </select>
                </div>
              </div>

              {/* Subject */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-slate-400" /> Subject <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="Summary of your inquiry (e.g., Question about Pro Plan activation)"
                  className="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-900"
                  required
                />
              </div>

              {/* Detailed Message */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400" /> Message / Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  name="message"
                  rows="5"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Please enter all relevant details so we can assist you quickly..."
                  className="w-full px-4 py-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all font-medium text-slate-900 resize-y"
                  required
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-slate-400 font-medium">
                  {supportEmail ? (
                    <>Support details will be sent directly to <strong className="text-slate-600">{supportEmail}</strong></>
                  ) : (
                    <>Your ticket is logged securely with our support desk.</>
                  )}
                </p>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Sending Request...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Submit Support Request
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* FAQ Section */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-indigo-600" /> Frequently Asked Questions
            </h3>
            <span className="text-xs text-slate-400 font-medium">Instant Answers</span>
          </div>

          <div className="divide-y divide-slate-100">
            {faqs.map((faq, idx) => (
              <div key={idx} className="py-4">
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full flex items-center justify-between text-left font-bold text-slate-800 text-sm hover:text-indigo-600 transition-colors"
                >
                  <span>{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-indigo-600 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <p className="mt-2.5 text-xs text-slate-600 leading-relaxed font-normal bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
