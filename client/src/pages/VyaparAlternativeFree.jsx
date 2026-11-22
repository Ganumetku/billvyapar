import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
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
  FileText
} from 'lucide-react';

export default function VyaparAlternativeFree() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const comparisonRows = [
    {
      feature: "GST & Non-GST Invoicing",
      gstbillo: "Haa (Dono Supported)",
      traditional: "Haa (Dono Supported)",
      note: "Tax invoice aur retail estimate dono bana sakte hain"
    },
    {
      feature: "Watermark on Invoices",
      gstbillo: "Zero Watermark",
      traditional: "Paid plan ke bina watermark rehta hai",
      note: "GSTBillo par clean professional format milta hai"
    },
    {
      feature: "Instant WhatsApp Share",
      gstbillo: "Direct 1-Click WhatsApp",
      traditional: "Available",
      note: "Customer ke number par seedha message bhejta hai"
    },
    {
      feature: "UPI Payment QR Code",
      gstbillo: "Dynamic QR on Bills",
      traditional: "Supported",
      note: "GPay, PhonePe, Paytm se seedha payment lene ke liye"
    },
    {
      feature: "Thermal POS Printing",
      gstbillo: "2-inch & 3-inch Supported",
      traditional: "Supported",
      note: "Counter receipt aur retail thermal printers ke anukool"
    },
    {
      feature: "Software Installation",
      gstbillo: "No Install Needed (Runs in Browser)",
      traditional: "Heavy App / PC Setup Zaroori",
      note: "Kisi bhi phone ya computer ke browser me khulta hai"
    },
    {
      feature: "Pricing Model",
      gstbillo: "Free Billing Access (1 Year Promo)",
      traditional: "Annual Subscription Required",
      note: "Bina kisi credit card ya hidden charge ke shuru karein"
    }
  ];

  const faqs = [
    {
      question: "Vyapar ke mukable GSTBillo me kya fayda hai?",
      answer: "GSTBillo un shopkeepers ke liye behtar hai jinhe bina kisi heavy software download ke, seedha mobile ya PC browser me 20 second me bill banana hota hai. Isme zero watermark, instant WhatsApp share aur dynamic UPI QR code bilkul free milta hai."
    },
    {
      question: "Kya mujhe koi annual license ya renewal fee deni hogi?",
      answer: "Nahi, GSTBillo shopkeepers ke liye free promotional period ke sath uplabdh hai. Aap bina kisi renewal pressure ya lock-in ke daily billing kar sakte hain."
    },
    {
      question: "Kya mera billing data safe aur private rahega?",
      answer: "Haa, GSTBillo aapke data ko secure encrypted servers par rakhta hai. Aapka customer aur transaction data kisi teesre paksh (third party) ke sath share nahi kiya jata."
    },
    {
      question: "Kya purane Vyapar ya Excel ke items import ho sakte hain?",
      answer: "Haa, aap apne customer directory aur item catalog ko CSV ya Excel ke jariye aasani se import kar sakte hain."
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
        "operatingSystem": "Web Browser, Android, iOS, Windows, macOS",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "INR"
        }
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
        title="Free Vyapar Alternative - Free GST Bill Maker & Invoice App | GSTBillo"
        description="Looking for a free Vyapar alternative? GSTBillo offers fast GST & Non-GST billing, WhatsApp sharing, UPI QR codes, and thermal printing without subscriptions."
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
            Agar aap apni dukaan ya business ke liye ek saral, tej aur bina subscription fee wala billing software chahte hain, toh GSTBillo aapke liye sabse aasan vikalp hai.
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

        {/* Comparison Table */}
        <section id="comparison-table" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Feature Comparison: GSTBillo vs Traditional Paid Apps
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Dono platforms ki mukhya suvidhaon ka nishpaksh (neutral) vishleshan:
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-50">
                  <th className="py-3 px-4 font-semibold text-slate-900">Feature</th>
                  <th className="py-3 px-4 font-semibold text-blue-700">GSTBillo</th>
                  <th className="py-3 px-4 font-semibold text-slate-600">Traditional Paid Apps (Jaise Vyapar)</th>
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
