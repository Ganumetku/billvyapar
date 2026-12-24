import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';

const GUIDES = [
  {
    to: '/invoices/new',
    title: 'Free Online GST Bill Generator',
    desc: 'Create & download A4 PDF or thermal receipt in 20 seconds without signup.'
  },
  {
    to: '/gst-calculator',
    title: 'Free GST Calculator Online',
    desc: 'Exclusive aur Inclusive (Reverse) GST calculate karein + CGST/SGST/IGST breakup dekhein.'
  },
  {
    to: '/hsn-code-finder',
    title: 'HSN Code Finder',
    desc: '21,000+ official HSN & SAC codes search karein, chapter list dekhein aur seedhe invoice mein bharein.'
  },
  {
    to: '/gst-bill-kaise-banaye',
    title: 'GST Bill Kaise Banaye (Step-by-Step)',
    desc: 'Complete guide to making GST & Non-GST bills online or manually.'
  },
  {
    to: '/gst-invoice-format',
    title: 'GST Invoice Format (Rule 46 Checklist)',
    desc: 'All 16 mandatory CGST Rule 46 fields, Rule 46(b) serial format & templates.'
  },
  {
    to: '/invoice-templates',
    title: 'Free GST Invoice Templates',
    desc: 'Ready A4 PDF and thermal templates for kirana, electronics, garments & hardware.'
  },
  {
    to: '/handwritten-gst-bill-format',
    title: 'Handwritten GST Bill Format (PDF)',
    desc: 'Printable blank A4, A5 bill book, Bill of Supply & Non-GST cash memo PDFs + custom maker.'
  },
  {
    to: '/free-billing-software-for-shop',
    title: 'Free Billing Software for Retail Shop',
    desc: 'Fast counter billing, 2-inch thermal print, UPI QR & WhatsApp bill share.'
  },
  {
    to: '/vyapar-alternative-free',
    title: 'Free Vyapar Alternative (Browser App)',
    desc: 'Zero-watermark online GST billing with no mandatory software install.'
  }
];

/**
 * Renders contextual cross-links to core GSTBillo billing guides and the live generator.
 */
export default function RelatedGuides({ currentPath }) {
  const items = GUIDES.filter((item) => item.to !== currentPath);

  return (
    <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
      <div className="flex items-center gap-2 text-blue-700 mb-2">
        <BookOpen className="w-4 h-4" />
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          More Free Billing Guides &amp; Tools
        </span>
      </div>
      <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-4">
        Explore GSTBillo Resources
      </h2>
      <div className="grid sm:grid-cols-2 gap-3">
        {items.map((guide) => (
          <Link
            key={guide.to}
            to={guide.to}
            className="group px-4 py-3 sm:p-4 rounded border border-slate-200 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-300 transition-colors flex items-start justify-between gap-3"
          >
            <div>
              <div className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                {guide.title}
              </div>
              <p className="hidden sm:block text-xs text-slate-600 mt-1 leading-relaxed">
                {guide.desc}
              </p>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-700 shrink-0 mt-0.5" />
          </Link>
        ))}
      </div>
    </section>
  );
}
