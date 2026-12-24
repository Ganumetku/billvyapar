import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { 
  ArrowRight, 
  Check, 
  X, 
  ChevronDown, 
  ChevronUp, 
  ShieldCheck, 
  Smartphone, 
  Printer, 
  Share2, 
  QrCode,
  FileText,
  AlertCircle
} from 'lucide-react';

export default function VyaparAlternativeFree() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const comparisonRows = [
    {
      feature: "GST & Non-GST Invoicing",
      gstbillo: "Supported (Tax Invoices & Cash Memos)",
      traditional: "Supported",
      note: "Generate full tax invoices or simple non-tax estimates"
    },
    {
      feature: "Watermark Policy",
      gstbillo: "Zero Promotional Watermarks",
      traditional: "Varies by software version",
      note: "Clean, professional A4 PDF and thermal slip output"
    },
    {
      feature: "Instant WhatsApp Sharing",
      gstbillo: "Direct 1-Click WhatsApp Share",
      traditional: "Available",
      note: "Customer receives PDF and billing details directly on their phone"
    },
    {
      feature: "UPI Payment QR Code",
      gstbillo: "Dynamic Amount QR Code on Every Bill",
      traditional: "Supported",
      note: "Direct bank settlement via PhonePe, Google Pay, or Paytm"
    },
    {
      feature: "Thermal POS Printing",
      gstbillo: "Standard 2-inch & 3-inch ESC/POS",
      traditional: "Supported",
      note: "Fast printing for busy retail billing counters"
    },
    {
      feature: "Platform Access",
      gstbillo: "Runs in Any Modern Web Browser",
      traditional: "Dedicated Desktop / Device Installation",
      note: "Access from mobile, tablet, or PC without manual software setup"
    }
  ];

  const faqs = [
    {
      question: "What makes GSTBillo a convenient billing software?",
      answer: "GSTBillo is built for small business owners and retail shops who want to create bills quickly without downloading heavy software. It offers instant PDF creation, WhatsApp sharing, dynamic UPI QR codes, and thermal printing directly from the web browser."
    },
    {
      question: "Can I use GSTBillo without installing an application?",
      answer: "Yes. GSTBillo runs entirely inside modern web browsers on mobile phones, tablets, and computers without requiring local installation or software updates."
    },
    {
      question: "Is my billing data secure?",
      answer: "Yes. Guest bills are stored securely in your browser, and registered accounts synchronize with encrypted cloud storage so you can access your bills safely."
    },
    {
      question: "Can I import existing customer and item catalogs?",
      answer: "Yes, you can import item catalogs and customer directories via CSV spreadsheet formats."
    }
  ];

  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "GSTBillo - Free Vyapar Alternative",
        "url": "https://gstbillo.com/vyapar-alternative-free",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web Browser, Android, iOS, Windows, macOS"
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://gstbillo.com/"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Vyapar Alternative Free",
            "item": "https://gstbillo.com/vyapar-alternative-free"
          }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqs.map(f => ({
          "@type": "Question",
          "name": f.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.answer
          }
        }))
      }
    ]
  };

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO 
        title="Free Vyapar Alternative - Online GST Billing | GSTBillo"
        description="Looking for a free Vyapar alternative? Create GST & Non-GST bills in your browser in 20 sec with WhatsApp share, UPI QR, thermal print & zero watermark."
        canonicalUrl="https://gstbillo.com/vyapar-alternative-free"
        schemaData={pageSchema}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">Free Vyapar Alternative</span>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header */}
        <header className="mb-10 text-left">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium mb-4">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Zero Watermark | No Mandatory App Download</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            Free Alternative to Traditional Paid Billing Software for Indian Businesses
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
            Agar aap apni dukaan ya business ke liye ek saral, tej aur bina subscription fee wala billing software chahte hain, toh GSTBillo aapke liye sabse aasan vikalp hai. Online aur manual bill book ke liye{' '}
            <Link to="/gst-bill-kaise-banaye" className="text-blue-700 font-semibold hover:underline">
              GST bill kaise banaye
            </Link>{' '}
            guide mein poora tarika step-by-step dekhein.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Bina Signup Naya Bill Banayein</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#comparison-table"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Comparison Dekhein</span>
            </a>
          </div>
        </header>

        {/* Tax Rules Disclaimer Banner */}
        <div className="p-3.5 mb-4 rounded bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Important Notice:</strong> Rates and rules change. Confirm with the latest GST notification or your tax advisor.
          </div>
        </div>

        {/* Trademark Disclaimer */}
        <div className="p-3 mb-8 rounded bg-slate-100 border border-slate-200 text-slate-600 text-xs">
          <strong>Trademark Disclaimer:</strong> Vyapar is a trademark of its respective owner. GSTBillo is not affiliated with it.
        </div>

        {/* Real Screenshots Preview */}
        <div className="grid md:grid-cols-2 gap-4 mb-10">
          <div className="bg-white border border-slate-200 p-4 rounded shadow-xs">
            <span className="text-xs font-semibold text-slate-800">A4 GST Bill (Sample)</span>
            <img 
              src="/images/landing/hero-billing-desk-sm.webp" 
              alt="Sample A4 GST tax invoice made on GSTBillo" 
              className="w-full rounded border border-slate-200 mt-2" 
              loading="lazy" 
            />
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded shadow-xs">
            <span className="text-xs font-semibold text-slate-800">Thermal POS Receipt Printing</span>
            <img 
              src="/images/landing/feature-thermal-print.webp" 
              alt="Thermal receipt POS printing preview" 
              className="w-full rounded border border-slate-200 mt-2" 
              loading="lazy" 
            />
          </div>
        </div>

        {/* Comparison Table */}
        <section id="comparison-table" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Architecture Comparison: Web Browser Billing vs Desktop Installed Software
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Dono platforms ki mukhya suvidhaon ka nishpaksh (neutral) vishleshan:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-50">
                  <th className="py-3 px-4 font-semibold text-slate-900">Feature</th>
                  <th className="py-3 px-4 font-semibold text-blue-700">GSTBillo (Web Browser)</th>
                  <th className="py-3 px-4 font-semibold text-slate-600">Traditional Desktop / Installed Software</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {comparisonRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{row.feature}</div>
                      <div className="text-xs text-slate-500 font-normal">{row.note}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-blue-800 bg-blue-50/30">
                      {row.gstbillo}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {row.traditional}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Why Switch Section */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6">
            GSTBillo Chote Vyapariyon Ke Liye Behtar Kyun Hai?
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 border border-slate-200 rounded bg-slate-50">
              <h3 className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-blue-700" />
                <span>Har Device Me Turant Chalta Hai</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Aapko PC me 100MB ka software download karne ya phone me heavy app daalne ki zaroorat nahi hai. Browser me link kholiye aur turant billing shuru kijiye.
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded bg-slate-50">
              <h3 className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <span>Zero Watermark & Zero Branding</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Aapke bill par sirf aapka dukaan ka naam, logo aur signature aayega. Koi watermark ya promotional ad nahi hota.
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded bg-slate-50">
              <h3 className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-700" />
                <span>One-Click WhatsApp Billing</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Bill banate hi customer ke phone par PDF aur bill hisab ek click me WhatsApp ho jata hai. Paper ki bachat aur fast payment collection.
              </p>
            </div>
            <div className="p-4 border border-slate-200 rounded bg-slate-50">
              <h3 className="font-semibold text-slate-900 mb-1 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-blue-700" />
                <span>Dynamic UPI Payment QR Code</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Har bill ke niche customer ko exact bill amount ka UPI QR code dikhta hai. Customer scan karke seedha aapke bank me paise bhej sakta hai.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ Accordion */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6">
            Aksar Pooche Jane Wale Sawal (FAQ)
          </h2>
          <div className="divide-y divide-slate-200">
            {faqs.map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div key={index} className="py-4">
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm sm:text-base font-semibold text-slate-900 pr-4">
                      {faq.question}
                    </span>
                    <span className="text-slate-500 flex-shrink-0">
                      {isOpen ? <ChevronUp className="w-5 h-5 text-blue-700" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="mt-3 text-sm text-slate-600 leading-relaxed pr-6">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <RelatedGuides currentPath="/vyapar-alternative-free" />

        {/* Final CTA Bar */}
        <section className="bg-blue-700 text-white rounded p-6 sm:p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">
            Bina Kisi Charge Ke Turant Bill Banayein
          </h2>
          <p className="text-sm text-blue-100 mb-6 max-w-lg mx-auto">
            Koi credit card ya registration zaroori nahi hai. Apni dukaan ka pehla bill abhi banayein.
          </p>
          <Link
            to="/invoices/new"
            className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-medium px-6 py-3 rounded text-sm transition-colors"
          >
            <span>Naya Bill Banayein</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </article>
    </div>
  );
}
