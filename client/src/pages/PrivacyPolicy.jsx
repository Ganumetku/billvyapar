import React from 'react';
import SEO from '../components/SEO';
import { ShieldCheck, Lock, Database, Server, CheckCircle2 } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SEO 
        title="Privacy Policy - BillVyapar GST Billing Software"
        description="Learn how BillVyapar protects Indian business data with Supabase Row-Level Security (RLS), end-to-end multi-tenant isolation, direct UPI payments, and DPDP Act 2023 compliance."
        keywords="BillVyapar privacy policy, GST data protection, business billing security, DPDP Act 2023 compliance"
        canonicalUrl="https://billvyapar-gst.vercel.app/privacy-policy"
      />
      
      {/* Header */}
      <div className="space-y-3 text-center sm:text-left border-b border-slate-800 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/20">
          <ShieldCheck className="w-4 h-4" /> Data Protection &amp; Privacy Standard (DPDP Act 2023)
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Privacy Policy</h1>
        <p className="text-slate-400 text-sm">Last updated: October 2026</p>
      </div>

      {/* Content */}
      <div className="bg-slate-800/40 rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6 text-sm text-slate-300 leading-relaxed">
        
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-cyan-400" /> 1. Information Collection &amp; Multi-Tenant Isolation
          </h2>
          <p>
            We collect information provided directly by Indian businesses, including Business Trade Name, GSTIN, mobile contact, email address, bank account details for invoice footers, and customer directory details. Every account is strictly isolated in PostgreSQL using PostgreSQL Row-Level Security (RLS) policies bound directly to the authenticated user ID (`auth.uid() = user_id`).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-cyan-400" /> 2. Data Storage &amp; Encryption
          </h2>
          <p>
            Your business data, customer profiles, and generated invoices are safely stored with multi-region redundancy and SSL/TLS 1.3 encryption in transit. We do not sell, rent, or share your business records or customer lists with any third-party advertisers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-cyan-400" /> 3. Payment Processing &amp; UPI Privacy
          </h2>
          <p>
            BillVyapar subscription activations are completed via Direct Unified Payments Interface (UPI) using our dynamic business QR code / VPA. Payments are validated manually via bank UTR reference. We do not collect, store, or process any debit card PINs, credit card numbers, or online banking passwords.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" /> 4. Data Principal Rights (DPDP Act 2023)
          </h2>
          <p>
            Under the Digital Personal Data Protection Act 2023 (DPDP Act 2023), you hold the following statutory rights over your personal and commercial data:
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
            <li><strong>Right to Access &amp; Portability:</strong> Export your full sales registers, GSTR-1 JSON, and invoice histories at any time.</li>
            <li><strong>Right to Correction &amp; Updation:</strong> Modify or update your business profile, GSTIN, bank info, or party directory instantly from your settings.</li>
            <li><strong>Right to Erasure (Account Deletion):</strong> Permanently wipe your account, invoices, customer directories, and credentials directly via the Danger Zone in your Business Profile settings.</li>
          </ul>
        </section>

      </div>

    </div>
  );
}
