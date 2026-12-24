import React, { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import NotFound from './NotFound';
import { HSN_CHAPTERS_META, HSN_DATA_SOURCE } from '../utils/hsnChaptersMeta';
import { buildHsnInvoicePrefillUrl } from '../utils/hsnSearch';
import { getCapturedStaticTable } from '../utils/staticPrerenderCache';
import { ArrowLeft, ArrowRight, FilePlus, AlertTriangle, ExternalLink } from 'lucide-react';

const SEO_TITLE_MAX = 65;

export function shortenChapterName(chapterName, maxLen) {
  const name = String(chapterName || '').trim();
  if (name.length <= maxLen) return name;
  const firstClause = name.split(/[;,]/)[0].trim();
  if (firstClause.length <= maxLen) return firstClause;
  const cut = firstClause.slice(0, maxLen + 1);
  const lastSpace = cut.lastIndexOf(' ');
  let short = (lastSpace > 0 ? cut.slice(0, lastSpace) : cut.slice(0, maxLen)).replace(/[,:;\-\s]+$/, '');
  const danglingWord = /\s+(and|or|of|the|for|with|in|to|made|other|such)$/i;
  while (danglingWord.test(short)) short = short.replace(danglingWord, '');
  return short;
}

export function formatChapterSeoTitle(chapterCode, chapterName, partInfo = null, totalParts = 1) {
  const cleanName = String(chapterName || `Chapter ${chapterCode}`).trim();
  const partSuffix = totalParts > 1 && partInfo
    ? ` (Part ${partInfo.part}: ${partInfo.fromHeading}-${partInfo.toHeading})`
    : '';
  const prefix = `HSN Code Chapter ${chapterCode}${partSuffix}: `;
  const tail = ' — Full List';
  const firstClause = cleanName.split(/[;,]/)[0].trim();
  const candidates = [
    `${prefix}${cleanName}${tail}`,
    `${prefix}${cleanName}`,
    `${prefix}${firstClause}${tail}`,
    `${prefix}${firstClause}`
  ];
  const fitting = candidates.find((title) => title.length <= SEO_TITLE_MAX);
  if (fitting) return fitting;
  return `${prefix}${shortenChapterName(firstClause, Math.max(12, SEO_TITLE_MAX - prefix.length))}`;
}

export function formatChapterSeoDescription(chapterCode, chapterName, partLabel, totalCodes) {
  return `HSN Code Chapter ${chapterCode}${partLabel} (${shortenChapterName(chapterName, 55)}) ke sabhi ${totalCodes} HSN codes ki poori list dekhein.`;
}

export function buildChapterSchema(chapterCode, chapterName, partInfo = null, totalParts = 1) {
  const slug = partInfo?.slug || `chapter-${chapterCode}`;
  const isPart = totalParts > 1 && partInfo;
  const crumbName = isPart
    ? `Chapter ${chapterCode} Part ${partInfo.part}: ${chapterName}`
    : `Chapter ${chapterCode}: ${chapterName}`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://gstbillo.com/' },
          { '@type': 'ListItem', position: 2, name: 'HSN Code Finder', item: 'https://gstbillo.com/hsn-code-finder' },
          {
            '@type': 'ListItem',
            position: 3,
            name: crumbName,
            item: `https://gstbillo.com/hsn-code/${slug}`
          }
        ]
      }
    ]
  };
}

function formatChapterCellDescription(item, headingCode) {
  const rawDisplay = item.displayDescription || item.description || '';
  const rawLeaf = item.description || '';
  if (!rawDisplay.includes('›')) return rawDisplay;
  // Strip repeated leading Chapter ancestor inside heading cards to keep static HTML lean & readable
  const segs = rawDisplay.split('›').map((s) => s.trim()).filter(Boolean);
  if (segs.length >= 2 && item.path?.length > 1) {
    return segs.slice(1).join(' › ');
  }
  return rawLeaf || rawDisplay;
}

export default function HsnChapterPage({
  chapterCode: propChapterCode = null,
  partNumber: propPartNumber = 1,
  initialChapterData = null
}) {
  const params = useParams();
  const navigate = useNavigate();
  const rawSlug = propChapterCode
    ? propPartNumber > 1
      ? `chapter-${propChapterCode}-part-${propPartNumber}`
      : `chapter-${propChapterCode}`
    : (params?.chapterSlug || '');

  const slugMatch = rawSlug.match(/^chapter-(\d{2})(?:-part-(\d+))?$/);
  const chapterCode = slugMatch ? slugMatch[1] : null;
  const partNumber = slugMatch && slugMatch[2] ? Number(slugMatch[2]) : propPartNumber;

  const metaIndex = chapterCode
    ? HSN_CHAPTERS_META.findIndex((c) => c.code === chapterCode)
    : -1;
  const chapterMeta = metaIndex >= 0 ? HSN_CHAPTERS_META[metaIndex] : null;

  const parts = chapterMeta?.parts?.length
    ? chapterMeta.parts
    : chapterMeta
      ? [{ part: 1, slug: `chapter-${chapterCode}`, fromHeading: `${chapterCode}00`, toHeading: `${chapterCode}99`, totalCodes: chapterMeta.totalCodes }]
      : [];

  const partIndex = parts.findIndex((p) => p.part === partNumber);
  const partInfo = partIndex >= 0 ? parts[partIndex] : null;
  const canonicalPath = partInfo ? `/hsn-code/${partInfo.slug}` : '';

  const capturedStaticHtml = typeof window !== 'undefined' && !initialChapterData
    ? getCapturedStaticTable(canonicalPath)
    : null;

  const [chapterData, setChapterData] = useState(initialChapterData);
  const [loading, setLoading] = useState(!initialChapterData && !capturedStaticHtml && Boolean(chapterMeta && partInfo));
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!chapterMeta || !partInfo) return;
    if (initialChapterData && initialChapterData.chapter === chapterCode) {
      setChapterData(initialChapterData);
      setLoading(false);
      return;
    }
    if (capturedStaticHtml) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setLoadError('');
    fetch(`/data/hsn/ch-${chapterCode}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (!cancelled) {
          setChapterData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Chapter data load nahi ho paya.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [chapterCode, chapterMeta, partInfo, initialChapterData, capturedStaticHtml]);

  const visibleHeadings = useMemo(() => {
    if (!chapterData?.headings || !partInfo) return [];
    if (parts.length <= 1) return chapterData.headings;
    return chapterData.headings.filter(
      (h) => h.code >= partInfo.fromHeading && h.code <= partInfo.toHeading
    );
  }, [chapterData, partInfo, parts.length]);

  if (!chapterMeta || !partInfo) {
    return <NotFound />;
  }

  const chapterName = chapterData?.name || chapterMeta.name;
  const seoTitle = formatChapterSeoTitle(chapterCode, chapterName, partInfo, parts.length);
  const partLabel = parts.length > 1 ? ` Part ${partInfo.part} (Headings ${partInfo.fromHeading}–${partInfo.toHeading})` : '';
  const seoDesc = formatChapterSeoDescription(chapterCode, chapterName, partLabel, partInfo.totalCodes);
  const prevPart = partIndex > 0 ? parts[partIndex - 1] : null;
  const nextPart = partIndex < parts.length - 1 ? parts[partIndex + 1] : null;
  const prevChapter = metaIndex > 0 ? HSN_CHAPTERS_META[metaIndex - 1] : null;
  const nextChapter = metaIndex < HSN_CHAPTERS_META.length - 1 ? HSN_CHAPTERS_META[metaIndex + 1] : null;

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
        title={seoTitle}
        description={seoDesc}
        canonicalUrl={`https://gstbillo.com${canonicalPath}`}
        schemaData={buildChapterSchema(chapterCode, chapterName, partInfo, parts.length)}
        exactTitle={true}
      />

      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex flex-wrap items-center text-xs text-slate-500 gap-1.5" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>›</span>
            <Link to="/hsn-code-finder" className="hover:text-blue-700">HSN Code Finder</Link>
            <span>›</span>
            {parts.length > 1 && partInfo.part > 1 ? (
              <>
                <Link to={`/hsn-code/chapter-${chapterCode}`} className="hover:text-blue-700">
                  Chapter {chapterCode}
                </Link>
                <span>›</span>
                <span className="text-slate-800 font-medium">Part {partInfo.part}</span>
              </>
            ) : (
              <span className="text-slate-800 font-medium">Chapter {chapterCode}</span>
            )}
          </nav>
        </div>
      </div>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        <header className="mb-8 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-3 mb-3 text-xs text-slate-600">
            <span className="px-2.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 font-semibold">
              HSN Chapter {chapterCode}{parts.length > 1 ? ` • Part ${partInfo.part} (${partInfo.fromHeading}–${partInfo.toHeading})` : ''} • {partInfo.totalCodes} Codes
            </span>
            <span>{HSN_DATA_SOURCE}</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight leading-snug mb-3">
            HSN Code Chapter {chapterCode}{parts.length > 1 ? ` (Part ${partInfo.part}: Headings ${partInfo.fromHeading}–${partInfo.toHeading})` : ''}: {chapterName} — Full List
          </h1>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-4">
            Neeche official GST Portal HSN Directory ke Chapter {chapterCode}{parts.length > 1 ? ` (Part ${partInfo.part} of ${parts.length})` : ''} ke {partInfo.totalCodes} HSN codes 4-digit heading ke hisaab se diye gaye hain. Kisi bhi code ke saamne &ldquo;Bill Banao&rdquo; par click karke us HSN ke saath seedha invoice bana sakte hain, ya poore 21,000+ codes mein search karne ke liye HSN Finder use karein.
          </p>

          {parts.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {parts.map((p) => (
                <Link
                  key={p.slug}
                  to={`/hsn-code/${p.slug}`}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    p.part === partInfo.part
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  Part {p.part} ({p.fromHeading}–{p.toHeading})
                </Link>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
            <Link
              to="/hsn-code-finder"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>HSN Code Finder Search</span>
            </Link>
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold"
            >
              <span>Free GST Bill Banao</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <div className="p-3.5 mb-8 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            Is chapter table mein GST tax rate shamil nahi hai. Sahi GST rate CBIC /{' '}
            <a
              href="https://services.gst.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-800 hover:underline inline-flex items-center gap-0.5"
            >
              <span>services.gst.gov.in</span>
              <ExternalLink className="w-3 h-3" />
            </a>{' '}
            par confirm karein.
          </div>
        </div>

        {loading && (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Chapter {chapterCode} ki HSN table load ho rahi hai...
          </div>
        )}

        {loadError && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-sm text-rose-800">
            {loadError}
          </div>
        )}

        {capturedStaticHtml ? (
          <div
            data-static-table-route={canonicalPath}
            onClick={handleStaticTableClick}
            dangerouslySetInnerHTML={{ __html: capturedStaticHtml }}
          />
        ) : visibleHeadings.length > 0 && (
          <div data-static-table-route={canonicalPath} onClick={handleStaticTableClick} className="space-y-8">
            {visibleHeadings.map((heading) => (
              <section key={heading.code} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">
                    Heading {heading.code} — {heading.description}
                  </h2>
                  <button
                    type="button"
                    data-nav-to={buildHsnInvoicePrefillUrl(heading.code)}
                    className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <FilePlus className="w-3.5 h-3.5" />
                    <span>Heading {heading.code} se Bill Banao</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600 bg-white">
                        <th className="py-2.5 px-3.5 font-bold w-32">HSN Code</th>
                        <th className="py-2.5 px-3.5 font-bold">Description</th>
                        <th className="py-2.5 px-3.5 font-bold w-28 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 [&_tr:hover]:bg-slate-50/70 [&_td]:py-2 [&_td]:px-3.5 [&_td]:align-top [&_td:first-child]:font-mono [&_td:first-child]:font-bold [&_td:first-child]:text-slate-900 [&_td:first-child]:whitespace-nowrap [&_td:nth-child(2)]:text-slate-700 [&_td:nth-child(2)]:leading-relaxed [&_td:last-child]:text-right [&_td:last-child]:whitespace-nowrap [&_button]:text-xs [&_button]:font-semibold [&_button]:text-blue-700 [&_button:hover]:underline [&_button]:cursor-pointer">
                      {heading.items.map((item) => (
                        <tr key={item.code}>
                          <td>{item.code}</td>
                          <td>{formatChapterCellDescription(item, heading.code)}</td>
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

        {/* Prev / Next Part & Chapter Nav */}
        <nav className="mt-10 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          {prevPart ? (
            <Link
              to={`/hsn-code/${prevPart.slug}`}
              className="px-4 py-2.5 rounded-lg border border-blue-300 bg-blue-50/60 hover:bg-blue-100/70 font-semibold text-blue-800 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Chapter {chapterCode} Part {prevPart.part} ({prevPart.fromHeading}–{prevPart.toHeading})</span>
            </Link>
          ) : prevChapter ? (
            <Link
              to={`/hsn-code/chapter-${prevChapter.code}`}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-800 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Chapter {prevChapter.code}</span>
            </Link>
          ) : (
            <span />
          )}

          <Link
            to="/hsn-code-finder"
            className="text-blue-700 font-semibold hover:underline"
          >
            All Chapters (01–98)
          </Link>

          {nextPart ? (
            <Link
              to={`/hsn-code/${nextPart.slug}`}
              className="px-4 py-2.5 rounded-lg border border-blue-300 bg-blue-50/60 hover:bg-blue-100/70 font-semibold text-blue-800 inline-flex items-center gap-1.5"
            >
              <span>Chapter {chapterCode} Part {nextPart.part} ({nextPart.fromHeading}–{nextPart.toHeading})</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : nextChapter ? (
            <Link
              to={`/hsn-code/chapter-${nextChapter.code}`}
              className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold text-slate-800 inline-flex items-center gap-1.5"
            >
              <span>Chapter {nextChapter.code}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </article>
    </div>
  );
}
