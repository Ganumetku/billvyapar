import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { 
  ArrowRight, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  Printer, 
  Smartphone, 
  QrCode, 
  Share2, 
  Store, 
  Boxes, 
  Receipt,
  Users,
  AlertCircle
} from 'lucide-react';

export default function FreeBillingSoftwareForShop() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const dukaanTypes = [
    { title: "Kirana & Grocery Store", desc: "Daily items, loose dal/rice, packed foods aur fast counter checkout." },
    { title: "Mobile & Electronics Shop", desc: "IMEI tracking, accessories, repair bills aur GST warranty invoices." },
    { title: "Garments & Footwear", desc: "Size/color variants, retail discount bills, aur applicable GST slabs (rates depend on product value and notified rules; check current notification)." },
    { title: "Hardware & Electricals", desc: "Plumbing, wires, paints, B2B wholesale bills aur ITC tax invoices." },
    { title: "Pharmacy / Medical Store", desc: "Batch numbers, medicine bills aur prescription slips." },
    { title: "Bakery, Sweets & Cafe", desc: "KOT receipt, fast 2-inch thermal printing aur UPI payment QR." }
  ];

  const features = [
    {
      icon: Receipt,
      title: "20-Second Fast Billing",
      desc: "Bheed ke samay counter par customer ko intezar nahi karana padta. Item chuniye aur 20 second me bill ready."
    },
    {
      icon: Printer,
      title: "Thermal Printer Ready",
      desc: "58mm (2-inch) ya 80mm (3-inch) thermal receipt print karein, kisi bhi printer par jisse aapka phone ya computer print kar sakta hai."
    },
    {
      icon: QrCode,
      title: "Dynamic UPI Payment QR",
      desc: "Bill ke niche exact payment amount ka QR code banta hai. Customer GPay/PhonePe se scan karke seedha pay kar sakta hai."
    },
    {
      icon: Share2,
      title: "Direct WhatsApp Share",
      desc: "Kagaz bachat ke sath customer ke WhatsApp par seedha bill bhejiye. Udhaar ya pending payment ke liye reminder bhejna aasan."
    },
    {
      icon: Users,
      title: "Customer Khata (Udhaar Book)",
      desc: "Kaunse customer ka kitna paisa baki hai, unka ledger hisab ek jagah dekhein aur payment collect karein."
    },
    {
      icon: Boxes,
      title: "Stock & Inventory Alert",
      desc: "Konsa product khatam hone wala hai, uski low stock alert paayein taaki dukaan ka maal kabhi ruk na sake."
    }
  ];

  const faqs = [
    {
      question: "Dukaan me billing ke liye kya computer zaroori hai?",
      answer: "Nahi, bilkul zaroori nahi hai. GSTBillo aapke mobile phone, tablet ya laptop kisi par bhi browser me chalta hai. Aap apne smartphone se poori dukaan ki billing chala sakte hain."
    },
    {
      question: "Kya ye software kirana dukaan ke kachhe bill (non-GST) bana sakta hai?",
      answer: "Haa, GSTBillo me aap 'Non-GST / Estimate' chunein. Isme bina tax ke seedha item aur rate jodkar raseed ban jaati hai."
    },
    {
      question: "Thermal printer kaise connect hota hai?",
      answer: "Mobile se Bluetooth thermal printer connect karein, ya computer se USB cable lagayein. GSTBillo me 'Print' dabate hi seedha print dialog khul jata hai."
    },
    {
      question: "Kya billing ke liye internet hona zaroori hai?",
      answer: "GSTBillo offline-friendly storage use karta hai. Agar internet thodi der ke liye band bhi ho jaye, toh bhi aapka local bill data browser me surakshit rehta hai."
    }
  ];

  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "GSTBillo - Free Billing Software for Shop",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Web Browser, Android, iOS, Windows, macOS",
        "url": "https://gstbillo.com/free-billing-software-for-shop"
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
            "name": "Free Billing Software for Shop",
            "item": "https://gstbillo.com/free-billing-software-for-shop"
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
        title="Free Billing Software for Retail Shop & Kirana | GSTBillo"
        description="Free billing software for retail shops, kirana & dukaan in India. Make GST/Non-GST bills in 20 sec, 2-inch thermal print, UPI QR & WhatsApp bill share."
        canonicalUrl="https://gstbillo.com/free-billing-software-for-shop"
        schemaData={pageSchema}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">Free Billing Software for Shop</span>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header */}
        <header className="mb-10 text-left">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium mb-4">
            <Store className="w-3.5 h-3.5" />
            <span>Retail Dukaan Special | Fast Counter Billing</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            Free Billing Software for Retail Shops & Dukaan in India
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
            Indian dukandaaron ke liye banaya gaya sabse aasan billing software. Chahe kirana dukan ho, kapde ki dukan ya mobile store — 20 second me bill banayein, thermal raseed nikalein aur WhatsApp par hisab bhejein. Pehli baar billing kar rahe hain toh hamara{' '}
            <Link to="/gst-bill-kaise-banaye" className="text-blue-700 font-semibold hover:underline">
              GST bill banane ka tarika
            </Link>{' '}
            step-by-step guide zaroor padhein.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Dukaan Ka Bill Banayein (Free)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#dukaan-types"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Dukaan Ke Features</span>
            </a>
          </div>
        </header>

        {/* Tax Rules Disclaimer Banner */}
        <div className="p-3.5 mb-8 rounded bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Important Notice:</strong> Rates and rules change. Confirm with the latest GST notification or your tax advisor.
          </div>
        </div>

        {/* Real Product Screenshots Preview */}
        <div className="grid md:grid-cols-2 gap-4 mb-10">
          <div className="bg-white border border-slate-200 p-4 rounded shadow-xs">
            <span className="text-xs font-semibold text-slate-800">Fast Counter Item & Tax Selection</span>
            <img 
              src="/images/landing/step2-add-items.webp" 
              alt="Fast counter billing interface on GSTBillo" 
              className="w-full rounded border border-slate-200 mt-2" 
              loading="lazy" 
            />
          </div>
          <div className="bg-white border border-slate-200 p-4 rounded shadow-xs">
            <span className="text-xs font-semibold text-slate-800">Instant UPI Payment QR on Invoices</span>
            <img 
              src="/images/landing/feature-upi-qr.webp" 
              alt="UPI payment QR code generated on invoice" 
              className="w-full rounded border border-slate-200 mt-2" 
              loading="lazy" 
            />
          </div>
        </div>

        {/* 6 Core Features Grid */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6">
            Retail Dukaan Ke Liye 6 Zaroori Suvidhayein
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {features.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div key={idx} className="p-4 border border-slate-200 rounded bg-slate-50">
                  <div className="flex items-center gap-2 font-semibold text-slate-900 mb-1">
                    <Icon className="w-4 h-4 text-blue-700" />
                    <span>{feat.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed pl-6">
                    {feat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dukaan Types Section */}
        <section id="dukaan-types" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Yeh Software Kin-Kin Dukaano Ke Liye Best Hai?
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Har type ke retail vyapar ke hisaab se customized billing options:
          </p>
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
            {dukaanTypes.map((d, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 border border-slate-100 rounded">
                <h3 className="text-sm font-semibold text-slate-900 mb-1">
                  {d.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {d.desc}
                </p>
              </div>
            ))}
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

        <RelatedGuides currentPath="/free-billing-software-for-shop" />

        {/* Final CTA Bar */}
        <section className="bg-blue-700 text-white rounded p-6 sm:p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">
            Apni Dukaan Ki Billing Aaj Hi Digital Karein
          </h2>
          <p className="text-sm text-blue-100 mb-6 max-w-lg mx-auto">
            Koi installation ya registration fees nahi. Mobile se turant pehla bill banayein.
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
