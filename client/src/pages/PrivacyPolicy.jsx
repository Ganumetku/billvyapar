import React from 'react';
import SEO from '../components/SEO';
import { ShieldCheck, Lock, Database, Server, CheckCircle2, BarChart3 } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SEO 
        title="Privacy Policy | GSTBillo Free GST Billing"
        description="Privacy policy and user data storage protection standards for GSTBillo free GST invoice generator."
        canonicalUrl="https://gstbillo.com/privacy-policy"
        noindex={true}
      />
      
      {/* Header */}
      <div className="space-y-3 text-center sm:text-left border-b border-slate-200 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200/80">
          <ShieldCheck className="w-4 h-4 text-indigo-600" /> Data Protection &amp; Privacy Standard (DPDP Act 2023)
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Privacy Policy</h1>
        <p className="text-slate-500 text-sm">Last updated: October 2026</p>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-8 text-sm text-slate-600 leading-relaxed">
        
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Lock className="w-4 h-4" />
            </div>
            1. Information We Collect &amp; How Accounts Are Kept Separate
          </h2>
          <p>
            We collect information provided directly by Indian businesses, including Business Trade Name, GSTIN, mobile contact, email address, bank account details for invoice footers, and customer directory details. Every account is kept separate: database access rules allow only the signed-in owner of an account to read or change its records.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Database className="w-4 h-4" />
            </div>
            2. Data Storage &amp; Encryption
          </h2>
          <p>
            Your business data, customer profiles, and generated invoices are stored in a managed PostgreSQL database (Supabase) with encryption at rest, HTTPS/TLS encryption in transit, and Row-Level Security so each account can only access its own records. We do not sell, rent, or share your business records or customer lists with any third-party advertisers.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Server className="w-4 h-4" />
            </div>
            3. Payment Processing &amp; Security
          </h2>
          <p>
            GSTBillo uses direct digital UPI and verified banking rails. We do not collect, store, or process any debit/credit card PINs, passwords, or sensitive payment credentials on our servers.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            4. Data Principal Rights (DPDP Act 2023)
          </h2>
          <p>
            Under the Digital Personal Data Protection Act 2023 (DPDP Act 2023), you hold the following statutory rights over your personal and commercial data:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600">
            <li><strong className="text-slate-800">Right to Access &amp; Portability:</strong> Export your full sales registers, GSTR-1 JSON, and invoice histories at any time in CSV or JSON.</li>
            <li><strong className="text-slate-800">Right to Correction &amp; Updation:</strong> Modify or update your business profile, GSTIN, bank info, or party directory instantly from your settings.</li>
            <li><strong className="text-slate-800">Right to Erasure (Account Deletion):</strong> Permanently wipe your account, invoices, customer directories, and credentials directly via your Business Profile settings.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600">
              <BarChart3 className="w-4 h-4" />
            </div>
            5. Web Analytics &amp; Tag Management
          </h2>
          <p>
            GSTBillo utilizes Google Tag Manager and Google Analytics (GTM-W6PN9FM8) to monitor aggregated traffic trends, page loading performance, and application stability. No sensitive customer invoice data, GSTINs, bank accounts, or financial records are ever sent to analytics services.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">6. Contact &amp; Grievances</h2>
          <p>
            For privacy questions, data access or deletion requests, or any grievance, write to us at{' '}
            <a href="mailto:developertechx@gmail.com" className="text-indigo-600 font-semibold underline">developertechx@gmail.com</a>.
          </p>
        </section>

      </div>

    </div>
  );
}
