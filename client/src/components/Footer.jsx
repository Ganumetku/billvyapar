import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

// Set to support email when configured, e.g. 'support@gstbillo.com'.
// If empty, no email link is displayed in the footer.
const SUPPORT_EMAIL = '';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 text-xs pt-10 pb-24 sm:pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Column 1: Brand Info */}
          <div className="col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded bg-blue-700 flex items-center justify-center text-white font-black text-xs shadow-xs">
                GB
              </div>
              <span className="font-extrabold text-slate-900 text-base tracking-tight">
                GSTBillo
              </span>
              <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded border border-blue-200">
                Free
              </span>
            </div>
            <p className="text-slate-500 text-xs leading-relaxed max-w-sm">
              Fast, professional GST and Non-GST invoice maker for Indian retailers, shopkeepers, distributors, and freelancers.
            </p>
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-700 shrink-0" />
              <span>Built around GST Rule 46 invoice fields</span>
            </div>
          </div>

          {/* Column 2: Product */}
          <div className="space-y-2.5">
            <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Product</div>
            <ul className="space-y-2">
              <li><Link to="/invoices/new" className="hover:text-blue-700 transition-colors">Create New Bill</Link></li>
              <li><a href="/#features" className="hover:text-blue-700 transition-colors">Features</a></li>
              <li><a href="/#how-it-works" className="hover:text-blue-700 transition-colors">How It Works</a></li>
              <li><a href="/#templates" className="hover:text-blue-700 transition-colors">Bill Templates</a></li>
              <li><a href="/#faq" className="hover:text-blue-700 transition-colors">FAQ</a></li>
            </ul>
          </div>

          {/* Column 3: Free Tools & Guides */}
          <div className="space-y-2.5">
            <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Free Tools &amp; Guides</div>
            <ul className="space-y-2">
              <li><Link to="/gst-bill-kaise-banaye" className="hover:text-blue-700 transition-colors">GST Bill Kaise Banaye</Link></li>
              <li><Link to="/vyapar-alternative-free" className="hover:text-blue-700 transition-colors">Free Vyapar Alternative</Link></li>
              <li><Link to="/gst-invoice-format" className="hover:text-blue-700 transition-colors">GST Invoice Format (Rule 46)</Link></li>
              <li><Link to="/invoice-templates" className="hover:text-blue-700 transition-colors">Free GST Invoice Templates</Link></li>
              <li><Link to="/handwritten-gst-bill-format" className="hover:text-blue-700 transition-colors">Handwritten GST Bill Format (PDF)</Link></li>
              <li><Link to="/hsn-code-finder" className="hover:text-blue-700 transition-colors">HSN Code Finder</Link></li>
              <li><Link to="/gst-calculator" className="hover:text-blue-700 transition-colors">GST Calculator</Link></li>
              <li><Link to="/free-billing-software-for-shop" className="hover:text-blue-700 transition-colors">Shop Billing Software</Link></li>
              <li><Link to="/invoices/new" className="hover:text-blue-700 transition-colors">Free Invoice Generator</Link></li>
            </ul>
          </div>

          {/* Column 4: Legal & Support */}
          <div className="space-y-2.5">
            <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Legal &amp; Support</div>
            <ul className="space-y-2">
              <li><Link to="/about" className="hover:text-blue-700 transition-colors">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-blue-700 transition-colors">Contact Us</Link></li>
              <li><Link to="/support" className="hover:text-blue-700 transition-colors">Support Desk</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-blue-700 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms-of-use" className="hover:text-blue-700 transition-colors">Terms of Use</Link></li>
              {SUPPORT_EMAIL ? (
                <li>
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-blue-700 font-semibold hover:underline break-all">
                    {SUPPORT_EMAIL}
                  </a>
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        {/* Single Copyright Row */}
        <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} GSTBillo. Free GST Bill Maker &amp; Invoice Generator. All rights reserved.
          </div>
          <div>
            Made for Indian Retailers, Shopkeepers &amp; Small Businesses
          </div>
        </div>

      </div>
    </footer>
  );
}
