import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import {
  HSN_DATA_SOURCE,
  HSN_TOTAL_COUNT,
  SAC_TOTAL_COUNT,
  HSN_CHAPTERS_META
} from '../utils/hsnChaptersMeta';
import {
  loadHsnSearchDataLazy,
  loadSacSearchDataLazy,
  searchHsnItems,
  searchSacItems,
  buildHsnInvoicePrefillUrl
} from '../utils/hsnSearch';
import {
  Search,
  Copy,
  Check,
  FilePlus,
  ExternalLink,
  AlertTriangle,
  ChevronDown,
  BookOpen,
  Clock,
  X,
  ArrowRight,
  Package,
  Briefcase
} from 'lucide-react';

export const HSN_FINDER_TITLE = 'HSN Code Finder — HSN/SAC Code List Search (Free)';
export const HSN_FINDER_DESCRIPTION =
  'Kisi bhi item ka HSN code ya service ka SAC code turant search karein. Official GST portal list, 21,000+ codes. Bill mein HSN niyam bhi dekhein.';

export const HSN_FINDER_FAQS = [
  {
    question: 'HSN code kya hota hai aur GST bill mein kyun likha jata hai?',
    answer:
      'HSN (Harmonized System of Nomenclature) ek international product classification system hai jo har saman ko ek unique code deta hai. GST Tax Invoice par sahi HSN code likhne se product ki category aur GSTR-1 HSN summary reporting sahi rehti hai.'
  },
  {
    question: 'Bill mein kitne digit ka HSN code likhna zaroori hai?',
    answer:
      'Agar aapke business ka pichhle financial year mein aggregate turnover ₹5 crore tak hai, toh B2B GST invoices par kam se kam 4-digit HSN code likhna zaroori hai (B2C par optional hai). Agar turnover ₹5 crore se upar hai, toh sabhi B2B aur B2C bills par kam se kam 6-digit HSN code mandatory hai.'
  },
  {
    question: 'SAC code kya hota hai aur kab use hota hai?',
    answer:
      'SAC (Services Accounting Code) services ke liye hota hai, jaise construction, transport, IT software, salon, consulting ya repair service. India mein sabhi GST SAC codes 99 se shuru hote hain (jaise 9954, 9983).'
  },
  {
    question: 'Kya is HSN/SAC list mein GST tax rate bhi diya gaya hai?',
    answer:
      'Nahi. Official GST portal ki HSN_SAC directory mein sirf codes aur unka vivaran diya gaya hai, GST rate nahi. Apne item ya service ka sahi GST rate hamesha CBIC notification ya services.gst.gov.in portal par check karein.'
  },
  {
    question: 'HSN code milne ke baad usse GST bill kaise banayein?',
    answer:
      'Har search result ke saath "Is HSN se bill banao" button diya gaya hai. Is par click karte hi GSTBillo ka free bill generator khul jata hai aur aapke bill mein woh HSN code pehle se fill milta hai.'
  }
];

export const HSN_FINDER_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      name: 'GSTBillo Free HSN & SAC Code Finder',
      url: 'https://gstbillo.com/hsn-code-finder',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android, iOS, Windows, macOS',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR'
      }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://gstbillo.com/' },
        { '@type': 'ListItem', position: 2, name: 'HSN Code Finder', item: 'https://gstbillo.com/hsn-code-finder' }
      ]
    },
    {
      '@type': 'FAQPage',
      mainEntity: HSN_FINDER_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer }
      }))
    }
  ]
};

export default function HsnCodeFinder() {
  const [activeTab, setActiveTab] = useState('HSN'); // 'HSN' | 'SAC'
  const [query, setQuery] = useState('');
  const [hsnState, setHsnState] = useState({ loading: false, items: null, lookupMap: null, error: '' });
  const [sacState, setSacState] = useState({ loading: false, items: null, error: '' });
  const [copiedCode, setCopiedCode] = useState('');
  const searchInputRef = useRef(null);

  const ensureHsnLoaded = async () => {
    if (hsnState.items || hsnState.loading) return;
    setHsnState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await loadHsnSearchDataLazy();
      setHsnState({ loading: false, items: data.items || [], lookupMap: data.lookupMap, error: '' });
    } catch (err) {
      setHsnState({ loading: false, items: null, lookupMap: null, error: 'HSN data load nahi ho paya. Kripya dobara koshish karein.' });
    }
  };

  const ensureSacLoaded = async () => {
    if (sacState.items || sacState.loading) return;
    setSacState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const data = await loadSacSearchDataLazy();
      setSacState({ loading: false, items: data.items || [], error: '' });
    } catch (err) {
      setSacState({ loading: false, items: null, error: 'SAC data load nahi ho paya. Kripya dobara koshish karein.' });
    }
  };

  const handleInteractionStart = (tab = activeTab) => {
    if (tab === 'SAC') {
      ensureSacLoaded();
    } else {
      ensureHsnLoaded();
    }
  };

  // Trigger search load only when user types or switches tabs
  useEffect(() => {
    if (query.trim()) {
      handleInteractionStart(activeTab);
    }
  }, [query, activeTab]);

  const handleSwitchTab = (nextTab) => {
    setActiveTab(nextTab);
    if (query.trim()) {
      handleInteractionStart(nextTab);
    }
  };

  const handleSampleClick = (sampleQuery, tab = 'HSN') => {
    setActiveTab(tab);
    setQuery(sampleQuery);
    handleInteractionStart(tab);
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    if (activeTab === 'SAC') {
      if (!sacState.items) return [];
      return searchSacItems(trimmed, sacState.items, { limit: 60 });
    }
    if (!hsnState.items) return [];
    return searchHsnItems(trimmed, hsnState.items, { limit: 60, lookupMap: hsnState.lookupMap });
  }, [query, activeTab, hsnState.items, hsnState.lookupMap, sacState.items]);

  const handleCopyCode = async (code) => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      }
    } catch {}
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const isLoadingActive = activeTab === 'SAC' ? sacState.loading : hsnState.loading;
  const activeError = activeTab === 'SAC' ? sacState.error : hsnState.error;

  const hsnSamples = ['8544', 'mobile', 'laptop', 'chawal', 'sabun', 'cable', 'fan'];
  const sacSamples = ['9954', 'transport', 'software', 'repair'];

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title={HSN_FINDER_TITLE}
        description={HSN_FINDER_DESCRIPTION}
        canonicalUrl="https://gstbillo.com/hsn-code-finder"
        schemaData={HSN_FINDER_SCHEMA}
        exactTitle={true}
      />

      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">HSN Code Finder</span>
          </nav>
        </div>
      </div>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>{HSN_TOTAL_COUNT.toLocaleString('en-IN')}+ HSN &amp; {SAC_TOTAL_COUNT} SAC Codes</span>
            </span>
            <span className="text-xs font-medium text-slate-600">
              {HSN_DATA_SOURCE} • Last updated: 11 December 2026
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-3">
            HSN Code Finder — HSN aur SAC Code Search Karein
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            Item ke naam (jaise <em>cable, rice, mobile phone</em>) ya shuruati code (jaise <em>8544, 9954</em>) daalkar official GST portal list se turant HSN/SAC code search karein aur seedha bill mein use karein.
          </p>
        </header>

        {/* Interactive Search Tool */}
        <section
          aria-label="HSN and SAC Search Tool"
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5 mb-8"
        >
          {/* Tabs: Goods (HSN) / Services (SAC) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() => handleSwitchTab('HSN')}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-bold flex items-center gap-2 transition-all min-h-[40px] ${
                  activeTab === 'HSN'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Package className="w-4 h-4" />
                <span>Goods (HSN)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchTab('SAC')}
                className={`px-4 py-2 rounded-md text-xs sm:text-sm font-bold flex items-center gap-2 transition-all min-h-[40px] ${
                  activeTab === 'SAC'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>Services (SAC)</span>
              </button>
            </div>

            <Link
              to="/sac-code-list"
              className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              <span>Poori SAC Code List Dekhein</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              id="hsn-finder-search"
              type="text"
              value={query}
              onFocus={() => handleInteractionStart(activeTab)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                activeTab === 'SAC'
                  ? 'Service ka naam ya SAC code likhein (jaise: 9954, software, transport)...'
                  : 'Item ka naam ya HSN code likhein (jaise: 8544, cable, rice, mobile phone)...'
              }
              className="w-full pl-11 pr-10 py-3.5 rounded-lg border border-slate-300 text-sm sm:text-base font-medium text-slate-950 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none bg-white"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Sample Searches */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Try search:</span>
            {(activeTab === 'SAC' ? sacSamples : hsnSamples).map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => handleSampleClick(sample, activeTab)}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 font-medium transition-colors"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Search Status & Results */}
          {activeError && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {activeError}
            </div>
          )}

          {isLoadingActive && (
            <div className="py-6 text-center text-xs sm:text-sm text-slate-500 font-medium">
              Official GST directory load ho rahi hai...
            </div>
          )}

          {!isLoadingActive && query.trim() && (
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                <span>
                  {results.length === 0
                    ? `"${query}" ke liye koi code nahi mila.`
                    : `Top ${results.length} matching ${activeTab} codes dikhaye ja rahe hain:`}
                </span>
              </div>

              <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                {results.map((item) => (
                  <div
                    key={item.code}
                    className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-300 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded bg-blue-700 text-white font-mono font-bold text-xs sm:text-sm tracking-wide">
                          {item.code}
                        </span>
                        {item.isPopular && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                            Popular{item.popularLabel ? ` • ${item.popularLabel}` : ''}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-slate-500">
                          {item.code.length}-digit {activeTab}
                        </span>
                        {item.breadcrumbs?.length > 0 && (
                          <span className="text-[11px] text-slate-500 truncate max-w-full">
                            {item.breadcrumbs.map((b) => b.code).join(' › ')}
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm font-medium text-slate-900 leading-snug">
                        {item.description}
                      </p>

                      {item.breadcrumbs?.length > 0 && (
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {item.breadcrumbs.map((b) => `${b.code}: ${b.label}`).join(' › ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyCode(item.code)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 min-h-[36px]"
                      >
                        {copiedCode === item.code ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <Link
                        to={buildHsnInvoicePrefillUrl(item.code)}
                        className="px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap min-h-[36px]"
                      >
                        <FilePlus className="w-3.5 h-3.5" />
                        <span>Is HSN se bill banao</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mandatory Official Portal Disclaimer */}
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              Is list mein GST rate nahi diya gaya hai. Apne item ka sahi GST rate CBIC / GST portal par check karein:{' '}
              <a
                href="https://services.gst.gov.in"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-blue-800 hover:underline inline-flex items-center gap-1"
              >
                <span>services.gst.gov.in (Services → User Services → Search HSN Code)</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              .
            </div>
          </div>
        </section>

        {/* Section 1: HSN Code Kya Hai */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            HSN Code Kya Hai
          </h2>
          <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
            <p>
              <strong>HSN (Harmonized System of Nomenclature)</strong> ek 2, 4, 6 ya 8 digit ka numerical code hota hai jo duniya bhar mein har beche jaane wale saman (goods) ko pehchanne ke liye use hota hai. India mein GST system isliye HSN code use karta hai taaki kisi bhi product ka naam alag-alag likhe jaane par bhi tax record ek jaisa rahe.
            </p>
            <p>
              Pehle 2 digits <strong>Chapter</strong> batate hain (jaise Chapter 85 = Electrical machinery), agle 2 digits milkar 4-digit <strong>Heading</strong> banate hain (jaise 8544 = Insulated wire &amp; cable), aur uske aage 6-digit ya 8-digit specific sub-items hote hain.
            </p>
          </div>
        </section>

        {/* Section 2: Bill Mein Kitne Digit Ka HSN Likhna Zaroori Hai */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Bill Mein Kitne Digit Ka HSN Likhna Zaroori Hai
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            CBIC niyamon ke mutabik bill par kitne digit ka HSN code likhna hoga, yeh aapke business ke pichhle saal ke annual turnover par depend karta hai:
          </p>
          <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 text-base">Turnover ₹5 Crore Tak</div>
              <p className="text-slate-700 leading-relaxed">
                Sabhi <strong>B2B Tax Invoices</strong> par kam se kam <strong>4-digit HSN</strong> code likhna zaroori hai. B2C (unregistered customer) bills par 4-digit HSN likhna optional hai.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="font-bold text-slate-900 text-base">Turnover ₹5 Crore Se Upar</div>
              <p className="text-slate-700 leading-relaxed">
                Sabhi <strong>B2B aur B2C GST invoices</strong> par kam se kam <strong>6-digit HSN</strong> code likhna mandatory hai (Export bills par aksar 8-digit HSN lagta hai).
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: SAC Code Kya Hai (Services) */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            SAC Code Kya Hai (Services)
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            Jahan saman (goods) ke liye HSN code hota hai, wahin sabhi services — jaise construction, transport, coaching, IT software, accounting, ya repairing — ke liye <strong>SAC (Services Accounting Code)</strong> use hota hai. India mein sabhi SAC codes <strong>99</strong> se shuru hote hain aur aam taur par 6 digit ke hote hain (jaise 995411, 998314).
          </p>
          <Link
            to="/sac-code-list"
            className="text-sm font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
          >
            <span>All 681 Services SAC Codes Table Dekhein (/sac-code-list)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        {/* Section 4: HSN Code Kaise Dhundhein */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            HSN Code Kaise Dhundhein
          </h2>
          <ol className="list-decimal pl-5 space-y-2 text-sm sm:text-base text-slate-700 leading-relaxed">
            <li>Upar diye gaye search box mein apna product word likhein (jaise <em>cable</em>, <em>rice</em>, <em>mobile phone</em>) ya agar prefix yaad ho toh digits daalein (jaise <em>8544</em>).</li>
            <li>Agar aap service billing karte hain toh <strong>Services (SAC)</strong> tab select karein aur service keyword type karein.</li>
            <li>Har result ke upar chapter aur heading path dikhta hai taaki aap <em>&ldquo;Other&rdquo;</em> wali entries ka bhi sahi context samajh sakein.</li>
            <li>Sahi code milte hi <strong>Copy</strong> dabayein ya seedha <strong>Is HSN se bill banao</strong> par click karke GST bill taiyar karein.</li>
          </ol>
        </section>

        {/* Chapter Index Grid Linking to All 98 Chapter Pages */}
        <section id="chapter-index" className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                HSN Code Chapter Index (Chapter 01 se 98)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Kisi bhi chapter par click karke us chapter ke sabhi 4, 6 aur 8-digit HSN codes ki poori table dekhein.
              </p>
            </div>
            <Link
              to="/sac-code-list"
              className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-800 hover:text-blue-800 border border-slate-200 font-semibold text-xs transition-colors"
            >
              Chapter 99 (Services SAC List) →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {HSN_CHAPTERS_META.map((ch) => (
              <Link
                key={ch.code}
                to={`/hsn-code/chapter-${ch.code}`}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50/50 hover:border-blue-300 transition-colors flex items-start gap-2.5 group"
              >
                <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-mono font-bold text-xs shrink-0 mt-0.5">
                  Ch {ch.code}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900 group-hover:text-blue-800 line-clamp-2 leading-snug">
                    {ch.name}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {ch.totalCodes} codes{ch.parts?.length > 1 ? ` • ${ch.parts.length} parts` : ''}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Section 5: FAQ */}
        <section id="faq" className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-10 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-5">
            FAQ — HSN aur SAC Code Se Jude Sawal
          </h2>
          <div className="space-y-4">
            {HSN_FINDER_FAQS.map((faq, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="group border border-slate-200 rounded-lg bg-slate-50 open:bg-white transition-colors"
              >
                <summary className="flex items-center justify-between gap-3 p-4 cursor-pointer font-semibold text-sm sm:text-base text-slate-900 list-none">
                  <span>{faq.question}</span>
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-4 pb-4 text-xs sm:text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>

        <RelatedGuides currentPath="/hsn-code-finder" />
      </article>
    </div>
  );
}
