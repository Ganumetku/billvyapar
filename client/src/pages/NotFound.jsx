import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { ArrowRight, FileText, Home } from 'lucide-react';

/**
 * Clean 404 fallback page with noindex to prevent soft-404 indexing in Search Console.
 */
export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4 py-16 bg-[#fafafa]">
      <SEO
        title="Page Not Found | GSTBillo"
        description="The page you are looking for could not be found on GSTBillo."
        noindex={true}
      />
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5 shadow-xs">
        <div className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 border border-blue-200 inline-block px-3 py-1 rounded-full">
          404 - Page Not Found
        </div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          This page does not exist
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          You can return to the GSTBillo homepage or start creating a free GST or Non-GST bill in 20 seconds.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            to="/invoices/new"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            <FileText className="w-4 h-4" />
            <span>Create New Bill</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-semibold rounded-lg transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>Go Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
