import React from 'react';
import SEO from '../components/SEO';
import { FileText, CheckCircle2, ShieldCheck, Scale } from 'lucide-react';

export default function TermsOfUse() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SEO 
        title="Terms of Use - BillVyapar GST Billing Software"
        description="Terms of service and subscription agreement for using BillVyapar GST billing platform in India."
        keywords="BillVyapar terms of use, GST software terms, billing SaaS agreement"
        canonicalUrl="https://billvyapar.vercel.app/terms-of-use"
      />
      
      {/* Header */}
      <div className="space-y-3 text-center sm:text-left border-b border-slate-800 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/20">
          <Scale className="w-4 h-4" /> Legal Terms &amp; Service Agreement
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Terms of Use</h1>
        <p className="text-slate-400 text-sm">Last updated: July 2026</p>
      </div>

      {/* Content */}
      <div className="bg-slate-800/40 rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6 text-sm text-slate-300 leading-relaxed">
        
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-400" /> 1. Service Scope
          </h2>
          <p>
            GST Invoice Generator is a multi-tenant SaaS application designed for Indian small business owners, freelancers, wholesalers, and service providers to create GST-compliant tax invoices, track receivables, and generate monthly GSTR-1 summaries.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-cyan-400" /> 2. GST Compliance &amp; Accuracy
          </h2>
          <p>
            While the application provides automated calculation of CGST, SGST, and IGST based on State Codes, users are responsible for ensuring their registered GSTIN and tax rates accurately comply with Central Board of Indirect Taxes and Customs (CBIC) regulations.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-cyan-400" /> 3. 15-Day Trial &amp; Subscription Terms
          </h2>
          <p>
            Every new business account includes a 15-day free trial. Following trial completion, creation of new invoices requires an active Pro subscription (₹499/month). Previously generated invoices remain accessible for viewing and PDF download.
          </p>
        </section>

      </div>

    </div>
  );
}
