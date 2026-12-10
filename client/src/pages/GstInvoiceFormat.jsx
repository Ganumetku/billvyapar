import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { 
  ArrowRight, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  Printer, 
  Download, 
  AlertCircle,
  HelpCircle,
  ShieldCheck
} from 'lucide-react';

export default function GstInvoiceFormat() {
  const [activeFaq, setActiveFaq] = useState(null);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const mandatoryFields = [
    { num: 1, title: "Supplier Name, Address & GSTIN", desc: "Aapki dukaan ya company ka poora naam, physical address aur 15-digit GSTIN number." },
    { num: 2, title: "Consecutive Invoice Number — Rule 46(b)", desc: "Under Rule 46(b) of the CGST Rules, 2017, every tax invoice must have a consecutive serial number not exceeding 16 characters, unique for a financial year (alphabets, numerals, '-' or '/')." },
    { num: 3, title: "Invoice Issue Date", desc: "Bill banne ki exact date." },
    { num: 4, title: "Recipient Name & Address", desc: "Customer ya buyer ka naam aur pata (B2B aur B2C dono ke liye)." },
    { num: 5, title: "Recipient GSTIN / UIN", desc: "Agar customer GST registered hai, toh unka GSTIN Input Tax Credit (ITC) claim karne ke liye anivarya hai." },
    { num: 6, title: "HSN Code / SAC Code", desc: "Goods ke liye Harmonised System of Nomenclature (HSN) ya services ke liye Services Accounting Code (SAC)." },
    { num: 7, title: "Description of Goods or Services", desc: "Product ya service ka spasht vivaran (specification/name)." },
    { num: 8, title: "Quantity & Unit", desc: "Maal ki sankhya aur unit (jaise Pcs, Kg, Meter, Box, Litre)." },
    { num: 9, title: "Total Value of Supply", desc: "Gross total value bina kisi tax ke." },
    { num: 10, title: "Taxable Value after Discounts", desc: "Item-level ya bill-level discount ghatane ke baad bachi taxable rashi." },
    { num: 11, title: "Applicable Tax Rates", desc: "CGST, SGST, IGST ya Cess ka percentage rate (0%, 5%, 18%, 40%, custom %, ya 22 Sep 2025 se pehle ke bills ke liye purani 12%/28% dar)." },
    { num: 12, title: "Calculated Tax Amount", desc: "CGST, SGST aur IGST ki alag-alag calculate ki hui rashi (in ₹)." },
    { num: 13, title: "Place of Supply & State Name", desc: "Delivery ka rajya (state) jo decide karta hai ki CGST+SGST lagega ya IGST." },
    { num: 14, title: "Delivery Address (agar alag ho)", desc: "Agar recipient ke billing address se shipping address alag hai toh delivery address." },
    { num: 15, title: "Reverse Charge Mechanism (RCM)", desc: "Kya tax reverse charge basis par bhara jana hai (Yes/No flag)." },
    { num: 16, title: "Signature / Digital Signature", desc: "Authorized signatory ka physical dastakhat ya digitally verified signature." }
  ];

  const faqs = [
    {
      question: "Excel ya Word format ke mukable online generator kyun behtar hai?",
      answer: "Excel ya Word templates me formula galti se delete ho jate hain, CGST/SGST ka split manually karna padta hai, aur invoice serial number duplicate hone ka khatra rehta hai. GSTBillo online generator me tax calculation 100% accurate hoti hai aur data cloud me safe rehta hai."
    },
    {
      question: "HSN code kitne digit ka hona chahiye?",
      answer: "Turnover ₹5 Crore tak ke vyapariyon ke liye B2B invoices par kam se kam 4-digit HSN code anivarya hai. ₹5 Crore se adhik turnover walo ke liye 6-digit HSN code zaroori hota hai."
    },
    {
      question: "Kya retail cash memo par GSTIN likhna zaroori hai?",
      answer: "Agar aap GST registered hain, toh aapka apna GSTIN har bill par hona zaroori hai. Retail customer agar unregistered hai toh unka GSTIN hona zaroori nahi hota."
    },
    {
      question: "Invoice serial number ka format kaisa hona chahiye?",
      answer: "GST rules ke tehat invoice number me alphabets, numbers, hyphens (-) aur slashes (/) use kar sakte hain (maximum 16 characters). Har financial year me serial number unique hona chahiye (jaise INV-2026-001)."
    }
  ];

  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "headline": "GST Invoice Format in India: 16 Mandatory Rules & Online Generator",
        "description": "Indian GST law Rule 46 ke tehat valid GST tax invoice ke 16 anivarya niyam aur free online bill generator.",
        "url": "https://gstbillo.com/gst-invoice-format",
        "publisher": {
          "@type": "Organization",
          "name": "GSTBillo",
          "url": "https://gstbillo.com"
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
            "name": "GST Invoice Format",
            "item": "https://gstbillo.com/gst-invoice-format"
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
        title="GST Invoice Format (Rule 46) & Bill Templates | GSTBillo"
        description="Complete GST invoice format under Rule 46 of CGST Rules, 2017 (including Rule 46(b) serial number). Compare Excel, Word, bill book & free online templates."
        canonicalUrl="https://gstbillo.com/gst-invoice-format"
        schemaData={pageSchema}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">GST Invoice Format</span>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header */}
        <header className="mb-10 text-left">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium mb-4">
            <FileText className="w-3.5 h-3.5" />
            <span>Rule 46 CGST Rules Compliant | Free Generator</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            GST Invoice Format in India: Rule 46 Checklist &amp; Free Templates
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
            Complete guide to the official GST tax invoice format under Rule 46 of the CGST Rules, 2017 (including Rule 46(b) consecutive serial number). Skip fragile Excel or Word templates and generate compliant A4 PDF or thermal GST bills online in 20 seconds.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Online GST Bill Banayein</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#rules-list"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>16 Rules Padhein</span>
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

        {/* 16 Mandatory Rules Section */}
        <section id="rules-list" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            GST Tax Invoice Ke 16 Anivarya Elements (Rule 46 Checklist)
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Tax department aur audit ke hisaab se har valid GST invoice me yeh 16 fields honi chahiye:
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            {mandatoryFields.map((field) => (
              <div key={field.num} className="p-3.5 bg-slate-50 border border-slate-200 rounded">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-5 h-5 rounded-full bg-blue-700 text-white text-xs font-bold flex items-center justify-center">
                    {field.num}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {field.title}
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed pl-7">
                  {field.desc}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900">
            <strong>Kanooni Jankari:</strong> Agar bill par HSN code, correct tax split ya valid GSTIN missing hota hai, toh customer ko Input Tax Credit (ITC) claim karne me dikkat aati hai aur invoice invalid mana ja sakta hai.
          </div>
        </section>

        {/* Excel / Word / Handwritten vs Online Format Comparison */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Excel, Word &amp; Handwritten Bill Book vs. Online GST Bill Format
          </h2>
          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            Many businesses start with a Word GST bill format, an invoice format in Excel with GST formulas, or a handwritten GST bill book. Agar aap step-by-step seekhna chahte hain ki{' '}
            <Link to="/gst-bill-kaise-banaye" className="text-blue-700 font-semibold hover:underline">
              GST bill kaise banaye
            </Link>{' '}
            (online ya haath se), toh hamari complete guide padhein aur neeche options compare karein:
          </p>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded border border-slate-200 bg-slate-50 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Word &amp; Handwritten Bill Book</h3>
              <p className="text-slate-600 leading-relaxed">
                Simple to start, but requires manual CGST/SGST/IGST math, manual rounding, and carries risk of duplicate Rule 46(b) invoice numbers.
              </p>
            </div>
            <div className="p-4 rounded border border-slate-200 bg-slate-50 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">Excel GST Invoice Format</h3>
              <p className="text-slate-600 leading-relaxed">
                Good for desktop use, but spreadsheet formulas break easily on mobile and do not generate dynamic UPI payment QR codes or 2-inch thermal slips.
              </p>
            </div>
            <div className="p-4 rounded border border-blue-200 bg-blue-50/50 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-sm">GSTBillo Online Format</h3>
              <p className="text-slate-700 leading-relaxed">
                Auto-formats all 16 Rule 46 fields, calculates taxes accurately, adds a scan-to-pay UPI QR code, and exports clean PDFs with zero watermark.
              </p>
            </div>
          </div>
        </section>

        {/* Format Comparison: A4 vs Thermal */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-sm">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">
            GST Invoice Ke 2 Lokpriya Formats
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="border border-slate-200 p-5 rounded bg-slate-50 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-semibold text-slate-900 mb-2">
                  <FileText className="w-4 h-4 text-blue-700" />
                  <span>1. Standard A4 GST Tax Invoice</span>
                </div>
                <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                  Wholesalers, B2B traders, manufacturers aur service providers ke liye. Isme full party details, bank accounts, UPI QR aur terms & conditions ki poori jagah hoti hai.
                </p>
                <img 
                  src="/images/landing/template-kirana.webp" 
                  alt="Standard A4 GST Tax Invoice layout preview" 
                  className="w-full rounded border border-slate-200 my-3 shadow-xs" 
                  loading="lazy" 
                />
              </div>
              <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                <li>B2B Input Tax Credit (ITC) claims ke liye best.</li>
                <li>WhatsApp PDF aur email ke liye perfect format.</li>
              </ul>
            </div>
            <div className="border border-slate-200 p-5 rounded bg-slate-50 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 font-semibold text-slate-900 mb-2">
                  <Printer className="w-4 h-4 text-blue-700" />
                  <span>2. 2-Inch / 3-Inch Thermal Receipt (POS)</span>
                </div>
                <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                  Kirana dukan, retail clothing, restaurants aur fast counter billing ke liye. Isme compact summary, item list aur QR code print hota hai.
                </p>
                <img 
                  src="/images/landing/feature-thermal-print.webp" 
                  alt="POS Thermal Receipt slip layout preview" 
                  className="w-full rounded border border-slate-200 my-3 shadow-xs" 
                  loading="lazy" 
                />
              </div>
              <ul className="text-xs text-slate-700 space-y-1 list-disc list-inside">
                <li>Paper bachat aur 3 second printing speed.</li>
                <li>Bluetooth thermal printer se direct print.</li>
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

        <RelatedGuides currentPath="/gst-invoice-format" />

        {/* Final CTA Bar */}
        <section className="bg-blue-700 text-white rounded p-6 sm:p-8 text-center">
          <h2 className="text-2xl font-bold mb-2">
            GST Compliant Format Me Bill Banayein
          </h2>
          <p className="text-sm text-blue-100 mb-6 max-w-lg mx-auto">
            Excel formulas aur manual tax calculation ki pareshani chodiye. GSTBillo par turant 20 second me bill banayein.
          </p>
          <Link
            to="/invoices/new"
            className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-medium px-6 py-3 rounded text-sm transition-colors"
          >
            <span>Abhi Bill Banayein</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </article>
    </div>
  );
}
