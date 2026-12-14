import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import { HSN_DATA_SOURCE, SAC_TOTAL_COUNT } from '../utils/hsnChaptersMeta';
import { buildHsnInvoicePrefillUrl, loadSacSearchDataLazy } from '../utils/hsnSearch';
import { getCapturedStaticTable } from '../utils/staticPrerenderCache';
import { ArrowLeft, ArrowRight, AlertTriangle, ExternalLink } from 'lucide-react';

export const SAC_LIST_TITLE = 'SAC Code List for Services in India — Full GST Directory';
export const SAC_LIST_DESCRIPTION =
  'Official GST SAC code list (99xx) for all services in India — construction, IT software, transport, consulting & repair. Searchable SAC table.';

export const SAC_LIST_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://gstbillo.com/' },
        { '@type': 'ListItem', position: 2, name: 'HSN Code Finder', item: 'https://gstbillo.com/hsn-code-finder' },
        { '@type': 'ListItem', position: 3, name: 'SAC Code List', item: 'https://gstbillo.com/sac-code-list' }
      ]
    }
  ]
};

function groupSacItemsByHeading(items = []) {
  const groups = new Map();
  for (const item of items) {
    const code = item.c || item.code;
    const desc = item.d || item.description;
    if (!code || code.length <= 2) continue;
    const h4 = code.slice(0, 4);
    if (!groups.has(h4)) {
      const parent = items.find((x) => (x.c || x.code) === h4);
      groups.set(h4, {
        code: h4,
        description: parent?.d || parent?.description || `Service Heading ${h4}`,
        items: []
      });
    }
    groups.get(h4).items.push({ code, description: desc });
  }
  return Array.from(groups.values());
}

export default function SacCodeListPage({ initialSacData = null }) {
  const navigate = useNavigate();
  const capturedStaticHtml = typeof window !== 'undefined' && !initialSacData
    ? getCapturedStaticTable('/sac-code-list')
    : null;

  const [sacData, setSacData] = useState(initialSacData);
  const [loading, setLoading] = useState(!initialSacData && !capturedStaticHtml);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialSacData) {
      setSacData(initialSacData);
      setLoading(false);
      return;
    }
    if (capturedStaticHtml) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    loadSacSearchDataLazy()
      .then((json) => {
        if (!cancelled) {
          setSacData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('SAC code list load nahi ho payi.');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [initialSacData, capturedStaticHtml]);

  const headings = useMemo(() => groupSacItemsByHeading(sacData?.items || []), [sacData]);

  const handleStaticTableClick = (e) => {
    const navTarget = e.target?.closest?.('[data-nav-to], a[href^="/"]');
    if (!navTarget) return;
    const href = navTarget.getAttribute('data-nav-to') || navTarget.getAttribute('href');
    if (href) {
      e.preventDefault();
      navigate(href);
    }
  };

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title={SAC_LIST_TITLE}
        description={SAC_LIST_DESCRIPTION}
        canonicalUrl="https://gstbillo.com/sac-code-list"
        schemaData={SAC_LIST_SCHEMA}
        exactTitle={true}
      />

      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex flex-wrap items-center text-xs text-slate-500 gap-1.5" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>›</span>
            <Link to="/hsn-code-finder" className="hover:text-blue-700">HSN Code Finder</Link>
            <span>›</span>
            <span className="text-slate-800 font-medium">SAC Code List</span>
          </nav>
        </div>
      </div>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <header className="mb-8 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-3 mb-3 text-xs text-slate-600">
            <span className="px-2.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 font-semibold">
              Services SAC List • {SAC_TOTAL_COUNT} Codes
            </span>
            <span>{HSN_DATA_SOURCE}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight leading-snug mb-3">
            SAC Code List — GST Services Directory (99xx)
          </h1>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-4">
            Services (kaam ya sewa dene wale business) ke liye GST Tax Invoice par 6-digit SAC code likhna hota hai. Neeche official GST portal directory ke sabhi {SAC_TOTAL_COUNT} SAC codes 4-digit service category ke hisaab se diye gaye hain.
          </p>

          <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
            <Link
              to="/hsn-code-finder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>HSN &amp; SAC Search Tool</span>
            </Link>
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold"
            >
              <span>Service GST Bill Banao</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <div className="p-3.5 mb-8 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            Is table mein GST tax rate nahi diya gaya hai. Apni service ka sahi GST rate CBIC /{' '}
            <a
              href="https://services.gst.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-800 hover:underline inline-flex items-center gap-0.5"
            >
              <span>services.gst.gov.in</span>
              <ExternalLink className="w-3 h-3" />
            </a>{' '}
            par check karein.
          </div>
        </div>

        {loading && (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            SAC code list load ho rahi hai...
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">
            {error}
          </div>
        )}

        {capturedStaticHtml ? (
          <div
            data-static-table-route="/sac-code-list"
            onClick={handleStaticTableClick}
            dangerouslySetInnerHTML={{ __html: capturedStaticHtml }}
          />
        ) : (
          <div data-static-table-route="/sac-code-list" onClick={handleStaticTableClick} className="space-y-8">
            {headings.map((group) => (
              <section key={group.code} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    SAC {group.code} — {group.description}
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600 bg-white">
                        <th className="py-2.5 px-3.5 font-bold w-32">SAC Code</th>
                        <th className="py-2.5 px-3.5 font-bold">Service Description</th>
                        <th className="py-2.5 px-3.5 font-bold w-28 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 [&_tr:hover]:bg-slate-50/70 [&_td]:py-2 [&_td]:px-3.5 [&_td]:align-top [&_td:first-child]:font-mono [&_td:first-child]:font-bold [&_td:first-child]:text-slate-900 [&_td:first-child]:whitespace-nowrap [&_td:nth-child(2)]:text-slate-700 [&_td:nth-child(2)]:leading-relaxed [&_td:last-child]:text-right [&_td:last-child]:whitespace-nowrap [&_button]:text-xs [&_button]:font-semibold [&_button]:text-blue-700 [&_button:hover]:underline [&_button]:cursor-pointer">
                      {group.items.map((item) => (
                        <tr key={item.code}>
                          <td>{item.code}</td>
                          <td>{item.description}</td>
                          <td>
                            <button type="button" data-nav-to={buildHsnInvoicePrefillUrl(item.code)}>
                              Bill Banao →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        )}
      </article>
    </div>
  );
}
