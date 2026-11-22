import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { 
  ArrowRight, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  Printer, 
  Share2, 
  ShieldCheck, 
  HelpCircle,
  Clock,
  Sparkles
} from 'lucide-react';

export default function GstBillKaiseBanaye() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const steps = [
    {
      num: "01",
      title: "Apni Dukaan ya Business ki Details Dalein",
      desc: "Apna business name, GST number (GSTIN), dukan ka pata aur phone number bharein. Agar aapke paas GSTIN nahi hai toh bhi aap Non-GST / Bill of Supply bana sakte hain."
    },
    {
      num: "02",
      title: "Customer / Party ki Jankari Dalein",
      desc: "Agar samne wale vyapari ke paas GST number hai (B2B bill), toh unka GSTIN dalein taaki unhe Input Tax Credit (ITC) mil sake. Retail customer (B2C) ke liye sirf naam aur mobile number kafi hai."
    },
    {
      num: "03",
      title: "Item Name, HSN Code aur Tax Rate Chunein",
      desc: "Apne product ya service ka naam, quantity aur rate dalein. Applicable GST slab (0%, 5%, 12%, 18% ya 28%) chunein. HSN code dalne se aapka bill 100% tax compliant rehta hai."
    },
    {
      num: "04",
      title: "Tax Calculation Check Karein",
      desc: "GSTBillo aapke aur customer ke state code ko match karke apne aap CGST + SGST (same state me) ya IGST (alag state me) calculate kar deta hai. Manually hisab lagane ki zaroorat nahi hoti."
    },
    {
      num: "05",
      title: "WhatsApp par Bhejein ya Print Karein",
      desc: "Bill banne ke baad turant PDF download karein, Bluetooth thermal printer se 2-inch raseed nikalein, ya ek click me customer ke WhatsApp number par send karein."
    }
  ];

  const faqs = [
    {
      question: "Bina GST number ke bill kaise banaye?",
      answer: "Agar aapka GST registration nahi hai ya turnover GST threshold (₹40 Lakh goods / ₹20 Lakh services) se kam hai, toh aap Non-GST Bill of Supply ya Retail Cash Memo bana sakte hain. GSTBillo me 'Non-GST' mode select karke aap bina tax ke legal commercial bill bana sakte hain."
    },
    {
      question: "CGST aur SGST kab lagta hai aur IGST kab?",
      answer: "Jab aap aur aapka customer ek hi state (rajya) me hote hain, toh CGST aur SGST lagta hai (50%-50% divide hota hai). Jab customer dusre state me hota hai, toh seedha IGST lagta hai. GSTBillo state code dekhkar ye calculation automatically karta hai."
    },
    {
      question: "Kya mobile phone se GST bill ban sakta hai?",
      answer: "Haa, GSTBillo poori tarah mobile-friendly web application hai. Aapko koi heavy app install karne ki zaroorat nahi hai. Mobile browser me khol kar 20 second me bill banakar WhatsApp par share kar sakte hain."
    },
    {
      question: "Ek valid GST tax invoice me kya-kya hona zaroori hai?",
      answer: "GST Niyam 46 ke tehat: 1) Supplier ka naam, pata aur GSTIN, 2) Unique Invoice Number, 3) Invoice Date, 4) Customer ka naam aur pata (aur GSTIN agar registered hai), 5) HSN/SAC code, 6) Description, 7) Quantity aur Rate, 8) Taxable Value aur GST Amount, aur 9) Signature."
    }
  ];

  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        "name": "GST Bill Kaise Banaye Online - Step by Step Guide",
        "description": "Indian dukandaaron aur small businesses ke liye mobile aur computer se GST bill banane ka saral tarika.",
        "step": steps.map((s, idx) => ({
          "@type": "HowToStep",
          "position": idx + 1,
          "name": s.title,
          "text": s.desc,
          "url": `https://gstbillo.com/gst-bill-kaise-banaye#step-${idx + 1}`
        }))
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
            "name": "GST Bill Kaise Banaye",
            "item": "https://gstbillo.com/gst-bill-kaise-banaye"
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
        title="GST Bill Kaise Banaye? 20 Second Me Online Free Bill Maker | GSTBillo"
        description="GST bill kaise banaye mobile se? Step-by-step Hindi guide. GSTIN, HSN code, CGST/SGST ke saath 20 second me free bill banayein aur WhatsApp par bhejein."
        canonicalUrl="https://gstbillo.com/gst-bill-kaise-banaye"
        schemaData={pageSchema}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">GST Bill Kaise Banaye</span>
          </nav>
        </div>
      </div>

      {/* Main Content Article */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header */}
        <header className="mb-10 text-left">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium mb-4">
            <Clock className="w-3.5 h-3.5" />
            <span>20 Second Process | Free Bill Maker</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            GST Bill Kaise Banaye? Step-by-Step Hindi Guide for Indian Shopkeepers
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
            Agar aap apni dukaan, trading ya service business ke liye GST compliant bill banana chahte hain, toh ye saral guide padhein. GSTBillo par aap bina kisi software download ke turant bill bana sakte hain.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Naya Bill Banayein (Bina Signup)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#steps-list"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Guide Padhein</span>
            </a>
          </div>
        </header>

        {/* 5 Steps Section */}
        <section id="steps-list" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-6">
            Mobile ya Computer Se GST Bill Banane ke 5 Saral Steps
          </h2>
          <div className="space-y-6">
            {steps.map((step, idx) => (
              <div 
                key={idx} 
                id={`step-${idx + 1}`}
                className="flex items-start gap-4 pb-6 border-b border-slate-100 last:border-b-0 last:pb-0"
              >
                <div className="flex-shrink-0 w-9 h-9 rounded bg-blue-50 text-blue-700 font-bold flex items-center justify-center text-sm border border-blue-200">
                  {step.num}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 mb-1">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* GST Invoice Mandatory Fields Checklist */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Valid GST Invoice Me Kya-Kya Hona Zaroori Hai?
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            CBIC Rule 46 ke tehat ek legal GST Tax Invoice me yeh details hona anivarya (mandatory) hai:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            {[
              "Supplier Name, Pata aur 15-digit GSTIN",
              "Consecutive Unique Serial Number (Bill No.)",
              "Date of Issue (Bill ki Tarikh)",
              "Customer / Buyer Name & Address",
              "B2B Customer ka GSTIN (Input Tax Credit ke liye)",
              "HSN Code (Goods) ya SAC Code (Services)",
              "Product Description aur Unit Quantity (Pcs, Kg, Box)",
              "Taxable Value aur Discount ki Details",
              "Tax Rate (CGST, SGST ya IGST Slabs)",
              "Total Tax Amount aur Total Bill Amount (in INR)",
              "Place of Supply (Customer ka State)",
              "Digital ya Physical Authorized Signature"
            ].map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 p-2.5 bg-slate-50 border border-slate-100 rounded">
                <Check className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
                <span className="text-slate-800">{item}</span>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
            <strong>GSTBillo Fayda:</strong> Jab aap GSTBillo par bill banate hain, toh ye sabhi 12 mandatory rules apne aap format me add ho jaate hain. Aapko alag se koi format design nahi karna padta.
          </div>
        </section>

        {/* Difference: Intra-state vs Inter-state */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">
            CGST, SGST aur IGST me Kya Antar Hai?
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="border border-slate-200 p-4 rounded bg-slate-50">
              <h3 className="font-semibold text-slate-900 mb-2">1. Intra-State Sale (Same State)</h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                Jab seller aur buyer dono ek hi state me hain (jaise Maharashtra se Maharashtra):
              </p>
              <ul className="text-xs text-slate-700 space-y-1.5 list-disc list-inside">
                <li>Tax do hisso me bat-ta hai: <strong>CGST + SGST</strong>.</li>
                <li>Udaharan: 18% GST item par <strong>9% CGST</strong> aur <strong>9% SGST</strong> lagta hai.</li>
              </ul>
            </div>
            <div className="border border-slate-200 p-4 rounded bg-slate-50">
              <h3 className="font-semibold text-slate-900 mb-2">2. Inter-State Sale (Alag State)</h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                Jab seller kisi dusre state ke customer ko maal bechta hai (jaise Delhi se Haryana):
              </p>
              <ul className="text-xs text-slate-700 space-y-1.5 list-disc list-inside">
                <li>Poora tax <strong>IGST</strong> ke roop me lagta hai.</li>
                <li>Udaharan: 18% GST item par poora <strong>18% IGST</strong> lagta hai.</li>
              </ul>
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
            Apna Pehla Free GST Bill Abhi Banayein
          </h2>
          <p className="text-sm text-blue-100 mb-6 max-w-lg mx-auto">
            Kisi registration ya credit card ki zaroorat nahi hai. Form bharein aur turant PDF download karein.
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
