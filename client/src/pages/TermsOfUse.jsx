import React from 'react';
import SEO from '../components/SEO';
import { FileText, CheckCircle2, ShieldCheck, Scale, Award } from 'lucide-react';

export default function TermsOfUse() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SEO 
        title="Terms of Use | GSTBillo Free GST Billing"
        description="Terms and conditions for using GSTBillo free GST billing and invoice generator platform."
        canonicalUrl="https://gstbillo.com/terms-of-use"
        noindex={true}
      />
      
      {/* Header */}
      <div className="space-y-3 text-center sm:text-left border-b border-slate-200 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200/80">
          <Scale className="w-4 h-4 text-indigo-600" /> Legal Terms &amp; Service Agreement
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Terms of Use</h1>
        <p className="text-slate-500 text-sm">Last updated: October 2026</p>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-slate-600 leading-relaxed">
        
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <FileText className="w-4 h-4" />
            </div>
            1. Service Scope
          </h2>
          <p>
            GSTBillo is a cloud-based GST billing and invoicing software engineered for Indian businesses, freelancers, traders, manufacturers, and service enterprises to issue GST-compliant tax invoices, credit notes, purchase bills, manage party ledgers, track inventory movements, and export GSTR-1 filings.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            2. GST Compliance &amp; Accuracy
          </h2>
          <p>
            While the application provides automated calculation of CGST, SGST, and IGST based on Indian State Codes and tax slabs, businesses remain responsible for ensuring their registered GSTIN, HSN/SAC codes, and tax rates accurately comply with current Central Board of Indirect Taxes and Customs (CBIC) and GST Council regulations.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Award className="w-4 h-4" />
            </div>
            3. 1-Year Startup Free Plan Access
          </h2>
          <p>
            Every new registered Indian business receives complimentary 1-Year Full Access to GSTBillo Pro Unlimited features at no cost, counted from the date of signup. This includes unlimited tax invoice generation, instant multi-page PDF downloads, direct WhatsApp sharing, customer and inventory masters, and 1-click GSTR-1 JSON exports. After the free year, Pro can be continued for ₹49 per month. Creating bills as a guest without an account remains free.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
            4. Data Ownership &amp; Security
          </h2>
          <p>
            You retain 100% ownership over your business data, party ledgers, and invoice records. All data is securely isolated with Row-Level Security (RLS) and SSL encryption in accordance with the Indian Digital Personal Data Protection Act 2023.
          </p>
        </section>

      </div>

    </div>
  );
}
