import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Heart, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white text-slate-500 text-xs py-8 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black text-xs shadow-sm">
              GB
            </div>
            <span className="font-extrabold text-slate-900 text-base tracking-tight">
              GSTBillo
            </span>
            <span className="text-[11px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
              <Lock className="w-3 h-3 text-emerald-600" /> Secure & Encrypted
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 font-semibold text-slate-600">
            <Link to="/privacy-policy" className="hover:text-indigo-600 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-use" className="hover:text-indigo-600 transition-colors">
              Terms of Use
            </Link>
            <Link to="/reports" className="hover:text-indigo-600 transition-colors">
              GST Reports
            </Link>
            {/* Pro Subscription hidden for 1-Year Free Startup Offer */}
            {/* 
            <Link to="/subscription" className="hover:text-amber-600 transition-colors">
              Pro Subscription
            </Link>
            */}
            <Link to="/contact" className="hover:text-indigo-600 transition-colors">
              Contact Support
            </Link>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <div>
            © {new Date().getFullYear()} GSTBillo - GST Bill Maker. All rights reserved.
          </div>
          <div className="flex items-center gap-1">
            Made for Indian Businesses & Freelancers <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 inline" />
          </div>
        </div>

      </div>
    </footer>
  );
}
