import React from 'react';
import SEO from '../components/SEO';
import { ShieldCheck, Lock, Database, Server, CheckCircle2 } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <SEO 
        title="Privacy Policy - BillVyapar GST Billing Software"
        description="Learn how BillVyapar protects Indian business data with multi-tenant isolation, encrypted storage, and Razorpay PCI-DSS compliant payments."
        keywords="BillVyapar privacy policy, GST data protection, business billing security"
        canonicalUrl="https://billvyapar.vercel.app/privacy-policy"
      />
      
      {/* Header */}
      <div className="space-y-3 text-center sm:text-left border-b border-slate-800 pb-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-semibold border border-cyan-500/20">
          <ShieldCheck className="w-4 h-4" /> Data Protection &amp; Privacy Standard
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Privacy Policy</h1>
        <p className="text-slate-400 text-sm">Last updated: July 2026</p>
      </div>

      {/* Content */}
      <div className="bg-slate-800/40 rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-6 text-sm text-slate-300 leading-relaxed">
        
        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Lock className="w-5 h-5 text-cyan-400" /> 1. Information Collection &amp; Multi-Tenant Isolation
          </h2>
          <p>
            We collect information provided directly by Indian businesses, including Business Name, GSTIN, mobile contact, email address, bank account details for invoice footers, and customer catalog details. Every account is strictly isolated using dedicated tenant IDs (`req.tenantId`).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Database className="w-5 h-5 text-cyan-400" /> 2. Data Storage &amp; Automated Backups
          </h2>
          <p>
            Your business data, customer profiles, and generated invoices are safely stored with automatic daily rolling backups (`db_backup_YYYY-MM-DD.json`). We do not sell, rent, or share your business records or customer lists with any third-party advertisers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Server className="w-5 h-5 text-cyan-400" /> 3. Payment Processing Security
          </h2>
          <p>
            All online subscription payments are processed securely via Razorpay PCI-DSS compliant infrastructure. We do not store credit card numbers, debit card PINs, or net banking passwords on our servers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" /> 4. Data Rights &amp; Exports
          </h2>
          <p>
            You retain full ownership of all invoice data and customer records. You can export your monthly GST filing data in `.csv` format at any time from the Reports tab.
          </p>
        </section>

      </div>

    </div>
  );
}
