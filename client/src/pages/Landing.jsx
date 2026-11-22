import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { 
  FileText, 
  ShieldCheck, 
  Zap, 
  Calculator, 
  BarChart3, 
  CheckCircle, 
  ChevronDown, 
  ArrowRight, 
  Check, 
  Sparkles,
  Lock,
  Download,
  Building2,
  HelpCircle,
  Clock,
  Layers
} from 'lucide-react';

export default function Landing() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const faqs = [
    {
      question: "GST bill kaise banaye online free me?",
      answer: "GSTBillo par GST bill banana behad aasan hai: 'Create Bill' par click karein, customer ka naam/GSTIN daalein, items aur rate chunein (CGST/SGST apne aap calculate ho jata hai), aur 20 second me 'Save & WhatsApp' ya 'Save & Print' karein."
    },
    {
      question: "Is GSTBillo a free alternative to other billing software?",
      answer: "Yes! Unlike traditional billing software with costly recurring renewal charges, GSTBillo provides a free online GST and Non-GST bill maker with instant PDF invoices, UPI payment QR codes, WhatsApp sharing, and stock tracking with zero hidden fees."
    },
    {
      question: "Can I share GST bills directly on WhatsApp?",
      answer: "Yes! GSTBillo is built for fast retail and wholesale billing. As soon as you finish a bill, 1-click sends the professional invoice and payment link directly to your customer's WhatsApp."
    },
    {
      question: "How does GSTBillo calculate CGST, SGST, and IGST tax?",
      answer: "GSTBillo automatically computes CGST & SGST (50%/50% split) for intra-state billing (within the same state), or IGST (100%) for inter-state transactions based on your business state and customer GST state."
    },
    {
      question: "Can I download invoices as PDF with custom business logo & UPI QR code?",
      answer: "Absolutely! Every invoice generated on GSTBillo can be downloaded as a clean, professionally formatted PDF including your business logo, GSTIN, bank details, terms, and auto-generated dynamic UPI payment QR codes."
    },
    {
      question: "Are my business invoices and customer data secure?",
      answer: "Yes, GSTBillo uses enterprise multi-tenant isolation, encrypted PostgreSQL cloud database storage, and strict authentication to ensure your sales records and customer lists are 100% private and protected."
    }
  ];

  // Schema.org Structured Data
  const landingSchema = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "name": "GSTBillo",
      "alternateName": "GST Bill Maker & Free Invoice Generator",
      "operatingSystem": "Web Browser, Windows, macOS, Android, iOS",
      "applicationCategory": "BusinessApplication",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "INR"
      },
      "description": "Fast 20-second online GST bill maker & free invoice generator software for Indian shopkeepers, SMEs, and freelancers."
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "name": "GSTBillo",
      "url": "https://gstbillo.com",
      "logo": "https://gstbillo.com/og-image.png",
      "contactPoint": {
        "@type": "ContactPoint",
        "email": "developertechx@gmail.com",
        "contactType": "customer support",
        "areaServed": "IN"
      }
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": "https://gstbillo.com/"
        }
      ]
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": faqs.map(faq => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer
        }
      }))
    }
  ];

  return (
    <div className="bg-slate-900 text-slate-100 min-h-screen font-sans selection:bg-indigo-500 selection:text-white">
      <SEO 
        title="GSTBillo - Free GST Bill Maker &amp; Invoice Generator"
        description="GST bill kaise banaye? GSTBillo par 20 second me free GST &amp; Non-GST bill banayein. WhatsApp share, UPI QR code, zero watermark. Free Vyapar alternative."
        canonicalUrl="https://gstbillo.com/"
        schemaData={landingSchema}
      />

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950/30">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500/10 via-transparent to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          <div className="text-center max-w-4xl mx-auto space-y-6">
            
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-bold uppercase tracking-wider shadow-sm">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              #1 Free GST Bill Maker &amp; Fast Billing for Indian Shopkeepers
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight sm:leading-none">
              GST Bill Maker &amp; <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400">Free Invoice Generator</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Dukaan aur vyapar ke liye 20 second me GST &amp; Non-GST bill banayein. Auto CGST/SGST/IGST tax calculation, UPI QR payment code, instant WhatsApp share, aur 100% watermark-free PDF.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link 
                to="/signup" 
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-extrabold text-sm sm:text-base shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5"
              >
                <span>+ Free GST Bill Banayein (20 Sec)</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link 
                to="/login" 
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-bold text-sm sm:text-base border border-slate-700/80 flex items-center justify-center gap-2 transition-all"
              >
                <span>Sign In to Account</span>
              </Link>
            </div>

            <div className="pt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-semibold">
              <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Free to Use - Zero Watermark</span>
              <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Seedha WhatsApp Share</span>
              <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4 text-emerald-400" /> Dukaan &amp; Retail Friendly</span>
            </div>

          </div>

          {/* Feature Preview Card */}
          <div className="mt-14 max-w-5xl mx-auto rounded-3xl bg-slate-800/50 border border-slate-700/60 p-4 sm:p-6 shadow-2xl backdrop-blur-sm">
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-black text-base shadow-sm">
                    GB
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">GSTBillo - GST Bill Engine</h2>
                    <p className="text-xs text-slate-400">Sample GST Tax Invoice Format (Inter-state &amp; Intra-state)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs px-3 py-1 rounded-full font-bold">
                    ✓ Validated GSTIN Format
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Your Business</div>
                  <div className="font-bold text-slate-200">Vyapar Enterprises Pvt Ltd</div>
                  <div className="text-slate-400">GSTIN: 27AAAAA0000A1Z5</div>
                  <div className="text-slate-400">State: Maharashtra (27)</div>
                </div>
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Billed To Customer</div>
                  <div className="font-bold text-slate-200">TechSolutions India</div>
                  <div className="text-slate-400">GSTIN: 07BBBBB1111B1Z2</div>
                  <div className="text-slate-400">State: Delhi (07)</div>
                </div>
                <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-1">
                  <div className="text-slate-400 font-bold uppercase tracking-wider text-[10px]">Calculated Tax Split</div>
                  <div className="font-bold text-cyan-400">IGST @ 18% (Inter-State)</div>
                  <div className="text-slate-400">Taxable: ₹50,000.00</div>
                  <div className="font-bold text-emerald-400 text-sm">Total: ₹59,000.00</div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Key Features Grid */}
      <section className="py-16 md:py-24 bg-slate-900 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Everything You Need for GST Billing &amp; Tax Compliance
            </h2>
            <p className="text-slate-400 text-sm sm:text-base">
              Built specifically for Indian manufacturers, traders, wholesalers, service providers, and freelancers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            
            <article className="bg-slate-800/40 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/50 transition-colors">
              <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <Calculator className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">6 Document Types &amp; Auto Tax</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tax Invoices, Bills of Supply, Export Invoices (LUT/IGST), Proforma Invoices, and Credit/Debit Notes with smart CGST/SGST/IGST tax splits.
              </p>
            </article>

            <article className="bg-slate-800/40 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/50 transition-colors">
              <div className="h-12 w-12 rounded-2xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                <Download className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">PDF Invoicing &amp; Dynamic UPI QR</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Generate clean, printable PDF invoices with your custom logo, payment terms, bank details, and scan-and-pay UPI QR codes for instant settlements.
              </p>
            </article>

            <article className="bg-slate-800/40 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/50 transition-colors">
              <div className="h-12 w-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">GSTR-1 JSON Offline Utility Export</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                1-click JSON export strictly conforming to the official GST Portal offline schema (B2B Table 4, B2CS Table 7, HSN Table 12, CDNR Table 9B).
              </p>
            </article>

            <article className="bg-slate-800/40 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/50 transition-colors">
              <div className="h-12 w-12 rounded-2xl bg-amber-600/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">NIC E-Way Bill JSON Generator</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Instant consignment JSON creation matching the official NIC v1.0.0621 schema for 1-click bulk upload at ewaybillgst.gov.in.
              </p>
            </article>

            <article className="bg-slate-800/40 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/50 transition-colors">
              <div className="h-12 w-12 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <Building2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Multi-Business &amp; Multi-GSTIN</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Manage multiple companies and GST numbers under a single login with top-nav 1-click switcher and isolated sales ledgers.
              </p>
            </article>

            <article className="bg-slate-800/40 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 hover:border-indigo-500/50 transition-colors">
              <div className="h-12 w-12 rounded-2xl bg-rose-600/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white">Inventory Tracking &amp; WhatsApp Share</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Track stock balances with low stock alerts, purchase entries, live profit margins, and 1-click WhatsApp/Email document sharing.
              </p>
            </article>

          </div>

        </div>
      </section>

      {/* SEO FAQ Accordion Section */}
      <section className="py-16 md:py-24 bg-slate-950 border-t border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <HelpCircle className="w-4 h-4" /> Frequently Asked Questions
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              Got Questions About GST Invoicing?
            </h2>
            <p className="text-slate-400 text-sm">
              Everything you need to know about creating GST compliant bills with GSTBillo.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div 
                key={idx}
                className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden transition-colors"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full text-left p-5 flex items-center justify-between gap-4 font-bold text-white text-sm sm:text-base hover:text-indigo-400 transition-colors"
                >
                  <span>{faq.question}</span>
                  <ChevronDown className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${activeFaq === idx ? 'rotate-180 text-indigo-400' : ''}`} />
                </button>
                
                {activeFaq === idx && (
                  <div className="px-5 pb-5 text-xs sm:text-sm text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="py-16 bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-950 border-t border-indigo-900/50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Start Generating GST Compliant Invoices Today
          </h2>
          <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto">
            Join thousands of Indian business owners managing their invoices and tax filing effortlessly.
          </p>
          <div className="pt-2">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-white text-slate-900 font-black text-sm sm:text-base shadow-xl hover:bg-slate-100 transition-all transform hover:-translate-y-0.5"
            >
              <span>Get Started Free Now</span>
              <ArrowRight className="w-5 h-5 text-indigo-600" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
