import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { ArrowRight, Check, FileText, Printer, QrCode, Share2 } from 'lucide-react';

const TEMPLATES = [
  {
    id: 'kirana',
    title: 'Kirana & General Store GST Bill Template',
    desc: 'Ready-to-use retail invoice format for grocery, daily essentials, 0% and 5% GST items, and Non-GST cash memos with dynamic UPI payment QR.',
    image: '/images/landing/template-kirana.webp',
    alt: 'Kirana and general store GST bill template preview with UPI QR code',
    highlights: ['0%, 5%, 18% & Non-GST support', 'Dynamic UPI scan-to-pay QR', 'Works for A4 PDF & thermal slip']
  },
  {
    id: 'electronics',
    title: 'Mobile & Electronics GST Tax Invoice Template',
    desc: 'Structured B2B and B2C tax invoice format with HSN/SAC codes, CGST/SGST/IGST breakdown, and authorized signatory section for warranty records.',
    image: '/images/landing/template-electronics.webp',
    alt: 'Mobile and electronics GST tax invoice template with HSN code and 18% tax split',
    highlights: ['HSN / SAC code column', 'Automatic CGST + SGST / IGST split', 'Rule 46 serial number & GSTIN fields']
  },
  {
    id: 'clothing',
    title: 'Garments, Boutique & Footwear Bill Template',
    desc: 'Clean retail apparel invoice template supporting flat discounts, item rates, customer mobile numbers, and instant WhatsApp bill sharing.',
    image: '/images/landing/template-clothing.webp',
    alt: 'Garments and boutique retail GST bill template preview',
    highlights: ['Item-wise rate & quantity', 'Flat bill discount support', 'Zero watermark on exported PDF']
  },
  {
    id: 'hardware',
    title: 'Hardware, Paints & Electrical Wholesale Template',
    desc: 'Professional A4 tax invoice template designed for hardware traders, wholesalers, and B2B supply chains with Place of Supply and transport notes.',
    image: '/images/landing/template-hardware.webp',
    alt: 'Hardware and electrical wholesale GST invoice template preview',
    highlights: ['B2B GSTIN & Place of Supply', 'Transport / E-Way metadata fields', 'Amount in INR words & round-off']
  }
];

export default function InvoiceTemplates() {
  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "name": "Free GST Invoice Templates for Indian Businesses",
        "url": "https://gstbillo.com/invoice-templates",
        "description": "Free GST and Non-GST invoice templates for kirana, electronics, garments, hardware shops, A4 PDF download, and 2-inch/3-inch thermal receipts."
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
          { "@type": "ListItem", "position": 2, "name": "Free GST Invoice Templates", "item": "https://gstbillo.com/invoice-templates" }
        ]
      }
    ]
  };

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title="Free GST Invoice Templates (A4 PDF & Thermal) | GSTBillo"
        description="Explore free GST and Non-GST invoice templates for Indian retail shops, kirana stores, electronics, garments, and wholesalers. Customize and download PDF in 20 seconds."
        canonicalUrl="https://gstbillo.com/invoice-templates"
        schemaData={pageSchema}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">Free GST Invoice Templates</span>
          </nav>
        </div>
      </div>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        <header className="mb-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium mb-4">
            <FileText className="w-3.5 h-3.5" />
            <span>Zero Watermark | Rule 46 Compliant Formats</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            Free GST Invoice Templates for Indian Shops &amp; Businesses
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed mb-6">
            Skip broken Excel spreadsheets and Word templates. Pick a GST Tax Invoice or Non-GST Cash Memo layout below, enter your shop and item details, and export a clean A4 PDF or thermal receipt in 20 seconds.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-5 py-3 rounded-lg text-sm transition-colors shadow-xs"
            >
              <span>Create Bill with These Templates</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/gst-invoice-format"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3 rounded-lg text-sm transition-colors"
            >
              <span>Read Rule 46 Checklist</span>
            </Link>
          </div>
        </header>

        <section className="grid md:grid-cols-2 gap-6 mb-12">
          {TEMPLATES.map((tmpl) => (
            <div key={tmpl.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h2 className="text-lg font-bold text-slate-900">{tmpl.title}</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{tmpl.desc}</p>
                <div className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
                  <img
                    src={tmpl.image}
                    alt={tmpl.alt}
                    loading="lazy"
                    className="w-full h-auto object-contain block"
                  />
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                  {tmpl.highlights.map((pt, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                to="/invoices/new"
                className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors"
              >
                <span>Use This Template Free</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-10 shadow-xs">
          <h2 className="text-xl font-bold text-slate-900 mb-4">
            Included Across Every GSTBillo Template
          </h2>
          <div className="grid sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <Printer className="w-5 h-5 text-blue-700" />
              <div className="font-bold text-slate-900 text-sm">A4 &amp; Thermal Formats</div>
              <p className="text-slate-600 leading-relaxed">
                Print standard full-page A4 tax invoices or compact 2-inch (58mm) and 3-inch (80mm) POS counter receipts.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <QrCode className="w-5 h-5 text-blue-700" />
              <div className="font-bold text-slate-900 text-sm">Dynamic UPI QR Code</div>
              <p className="text-slate-600 leading-relaxed">
                Add your PhonePe, Google Pay, or Paytm UPI ID to embed an exact-amount scan-to-pay QR code on bills.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <Share2 className="w-5 h-5 text-blue-700" />
              <div className="font-bold text-slate-900 text-sm">1-Click WhatsApp Share</div>
              <p className="text-slate-600 leading-relaxed">
                Send itemized billing summaries and downloaded PDF bills directly to customers on WhatsApp.
              </p>
            </div>
          </div>
        </section>

        <RelatedGuides currentPath="/invoice-templates" />
      </article>
    </div>
  );
}
