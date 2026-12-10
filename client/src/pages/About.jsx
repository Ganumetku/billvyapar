import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { ArrowRight, CheckCircle2, FileText, Lock, Printer, ShieldCheck, Smartphone } from 'lucide-react';

export default function About() {
  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "name": "About GSTBillo",
        "url": "https://gstbillo.com/about",
        "description": "Learn about GSTBillo, a free web-based GST and Non-GST bill maker built for Indian shopkeepers, retailers, wholesalers, and small businesses."
      },
      {
        "@type": "Organization",
        "name": "GSTBillo",
        "url": "https://gstbillo.com",
        "logo": "https://gstbillo.com/og-image.png"
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
          { "@type": "ListItem", "position": 2, "name": "About GSTBillo", "item": "https://gstbillo.com/about" }
        ]
      }
    ]
  };

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title="About GSTBillo - Free GST Bill Maker for India"
        description="About GSTBillo: a fast, browser-based GST and Non-GST invoice generator designed for Indian retailers, kirana shops, distributors, and freelancers."
        canonicalUrl="https://gstbillo.com/about"
        schemaData={pageSchema}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">About GSTBillo</span>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14 space-y-10">
        <header className="space-y-4">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Built for Indian Small Businesses &amp; Retailers</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight">
            About GSTBillo
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed">
            GSTBillo is a fast, browser-based GST and Non-GST invoice generator built so Indian shopkeepers, wholesalers, freelancers, and small businesses can issue clean, compliant bills in 20 seconds without installing heavy desktop software or paying watermark-removal fees.
          </p>
        </header>

        <section className="grid sm:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2 shadow-xs">
            <Smartphone className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">Works in Any Browser</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Use GSTBillo directly from Chrome or Safari on your mobile phone, tablet, or desktop computer — no mandatory app download required.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2 shadow-xs">
            <FileText className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">Rule 46 Invoice Structure</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Includes supplier GSTIN, buyer details, HSN/SAC codes, automatic intra-state CGST+SGST or inter-state IGST calculation, and amount in INR words.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2 shadow-xs">
            <Printer className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">A4 PDF, Thermal POS &amp; UPI QR</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Download watermark-free A4 PDFs, print 2-inch (58mm) or 3-inch (80mm) thermal receipts, add dynamic UPI QR codes, and share bills on WhatsApp.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2 shadow-xs">
            <Lock className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">Transparent Data Control</h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Guest drafts stay in your local browser storage, while optional free registered accounts sync with isolated multi-tenant PostgreSQL Row-Level Security (RLS).
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900">What You Can Do on GSTBillo</h2>
          <ul className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Create GST Tax Invoices and Non-GST Cash Memos without signup</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Manage Party / Customer Khata and track Paid vs. Udhaar dues</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Track product inventory stock and low-stock alerts</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Export sales registers, B2B/HSN summaries, and GSTR-1 helper JSON</span>
            </li>
          </ul>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors"
            >
              <span>Create Free Bill Now</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-2.5 rounded-lg text-sm transition-colors"
            >
              <span>Contact Us</span>
            </Link>
          </div>
        </section>

        <RelatedGuides currentPath="/about" />
      </article>
    </div>
  );
}
