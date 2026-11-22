import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-500 text-xs py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        
        {/* Top Branding & Main Links */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded bg-blue-700 flex items-center justify-center text-white font-black text-xs shadow-xs">
              GB
            </div>
            <span className="font-extrabold text-slate-900 text-base tracking-tight">
              GSTBillo
            </span>
            <span className="text-[11px] bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded border border-slate-200 flex items-center gap-1">
              <Lock className="w-3 h-3 text-slate-500" /> Secure Storage
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 font-medium text-slate-600">
            <Link to="/invoices/new" className="text-blue-700 hover:text-blue-800 font-semibold transition-colors">
              Naya Bill Banayein
            </Link>
            <Link to="/support" className="hover:text-blue-700 transition-colors">
              Support
            </Link>
            <Link to="/privacy-policy" className="hover:text-blue-700 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-use" className="hover:text-blue-700 transition-colors">
              Terms of Use
            </Link>
          </div>
        </div>

        {/* Free Billing & GST Guides Internal Links */}
        <div className="border-t border-slate-100 pt-6">
          <div className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider mb-3">
            Popular Billing Tools &amp; Guides
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
            <Link to="/gst-bill-kaise-banaye" className="hover:text-blue-700 transition-colors">
              GST Bill Kaise Banaye Guide
            </Link>
            <Link to="/vyapar-alternative-free" className="hover:text-blue-700 transition-colors">
              Free Vyapar Alternative
            </Link>
            <Link to="/gst-invoice-format" className="hover:text-blue-700 transition-colors">
              GST Invoice Format (Rule 46)
            </Link>
            <Link to="/free-billing-software-for-shop" className="hover:text-blue-700 transition-colors">
              Free Billing Software for Shop
            </Link>
            <Link to="/invoices/new" className="hover:text-blue-700 transition-colors">
              Free Invoice Generator
            </Link>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} GSTBillo - Free GST Bill Maker &amp; Invoice Generator. All rights reserved.
          </div>
          <div>
            Made for Indian Businesses, Dukandaars &amp; Retailers
          </div>
        </div>

      </div>
    </footer>
  );
}
