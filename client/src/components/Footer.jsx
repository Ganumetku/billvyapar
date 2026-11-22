import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-500 text-xs py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-blue-700 flex items-center justify-center text-white font-black text-xs shadow-xs">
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
            <Link to="/privacy-policy" className="hover:text-blue-700 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-use" className="hover:text-blue-700 transition-colors">
              Terms of Use
            </Link>
            <Link to="/reports" className="hover:text-blue-700 transition-colors">
              GST Reports
            </Link>
            <Link to="/contact" className="hover:text-blue-700 transition-colors">
              Contact Support
            </Link>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} GSTBillo - Free GST Bill Maker. All rights reserved.
          </div>
          <div>
            Made for Indian Businesses &amp; Retailers
          </div>
        </div>

      </div>
    </footer>
  );
}
