import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { BLANK_BILL_VARIANTS } from '../utils/blankBillPdf';
import {
  Download,
  Printer,
  FileText,
  Check,
  ChevronDown,
  ArrowRight,
  Clock,
  AlertTriangle,
  Info,
  Store
} from 'lucide-react';

export const HANDWRITTEN_GUIDE_TITLE =
  'Handwritten GST Bill Format PDF — Free Printable Bill Book';
export const HANDWRITTEN_GUIDE_DESCRIPTION =
  'Free blank GST bill format PDF download karein — A4, A5 bill book aur non-GST cash memo. Apni dukaan ka naam daal ke custom bill book print karein.';

export const HANDWRITTEN_GUIDE_FAQS = [
  {
    question: 'Kya handwritten GST invoice ya haath ka likha GST bill valid hota hai?',
    answer:
      'Haan, CGST Rule 46 ke mutabik paper GST bill book mein haath se banaya gaya bill poori tarah valid hota hai, bas usme supplier GSTIN, unique consecutive invoice number (max 16 characters per financial year), date, customer details, HSN/SAC code, taxable value, CGST/SGST ya IGST amount aur signature saaf likhe hone chahiye.'
  },
  {
    question: 'Blank GST bill format PDF kaise download aur print karein?',
    answer:
      'Upar diye gaye cards se apni zaroorat ke hisaab se A4 Blank GST Tax Invoice, A5 Bill Book (2 per A4 sheet), Bill of Supply (Composition/Exempt), ya Non-GST Cash Memo PDF par click karein. PDF bina kisi signup ya watermark ke download ho jayegi, jise aap kisi bhi black-and-white printer par A4 paper mein print kar sakte hain.'
  },
  {
    question: 'A4 blank GST bill aur A5 bill book mein kya farak hai?',
    answer:
      'A4 format mein 12 item rows aur poore page par likhne ke liye khuli jagah milti hai, jo B2B, wholesale aur hardware bills ke liye best hai. A5 bill book layout mein ek hi A4 sheet par 2 compact bills print hote hain, jinhe beech se kaatkar pocket-size retail bill pad ki tarah use kiya ja sakta hai.'
  },
  {
    question: 'Cash Memo aur Bill of Supply mein kya farak hai — bina GST wale kaunsa use karein?',
    answer:
      'Dono alag situations ke liye hain: agar aapki dukaan ka GST registration nahi hai (non-GST shop), toh bina GSTIN wala Cash Memo format use karein. Agar aap GST-registered Composition dealer hain ya sirf GST-exempt saaman bechte hain, toh Bill of Supply format download karein — isme supplier GSTIN aur HSN/SAC hota hai, par tax charge nahi hota.'
  },
  {
    question: 'Apni dukaan ka naam aur GSTIN print karke custom bill book PDF kaise banayein?',
    answer:
      'Isi page par "Apni Dukaan Ka Custom Bill Book" form mein apni shop ka naam, address, 15-digit GSTIN, phone aur optional UPI ID bharein, format chunein aur Download button dabayein. Aapka saara data sirf aapke browser mein rehta hai aur bina signup ke pre-printed blank bill book PDF turant download ho jati hai.'
  }
];

export const HANDWRITTEN_GUIDE_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: 'https://gstbillo.com/'
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Handwritten GST Bill Format',
          item: 'https://gstbillo.com/handwritten-gst-bill-format'
        }
      ]
    },
    {
      '@type': 'FAQPage',
      mainEntity: HANDWRITTEN_GUIDE_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    }
  ]
};

const STORAGE_KEY = 'gstbillo_custom_billbook_v1';

export default function HandwrittenGstBillFormat() {
  const [shopName, setShopName] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [upiId, setUpiId] = useState('');
  const [variant, setVariant] = useState(BLANK_BILL_VARIANTS.A4_GST);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.businessName) setShopName(parsed.businessName);
        if (parsed.address) setAddress(parsed.address);
        if (parsed.gstin) setGstin(parsed.gstin);
        if (parsed.phone) setPhone(parsed.phone);
        if (parsed.upiId) setUpiId(parsed.upiId);
      }
    } catch (e) {}
  }, []);

  const persistShopFields = (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
  };

  const handleCustomPdfDownload = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormSuccess('');

    if (!shopName.trim()) {
      setFormError('Kripya apni dukaan / business ka naam daalein.');
      return;
    }

    const shopDetails = {
      businessName: shopName.trim(),
      address: address.trim(),
      gstin: gstin.trim().toUpperCase(),
      phone: phone.trim(),
      upiId: upiId.trim()
    };
    persistShopFields(shopDetails);

    try {
      setGenerating(true);
      const { generateCustomBlankBillPdf } = await import('../utils/blankBillPdfLoader');
      const doc = await generateCustomBlankBillPdf({ variant, shopDetails });
      const slug = shopDetails.businessName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'custom';
      doc.save(`${slug}-${variant}.pdf`);
      setFormSuccess(`Custom bill book PDF (${variant}.pdf) download ho gayi!`);
    } catch (err) {
      console.error('Custom bill book PDF error:', err);
      setFormError('PDF generate nahi ho payi: ' + (err?.message || 'Unknown error'));
    } finally {
      setGenerating(false);
    }
  };

  const downloadCards = [
    {
      id: 'a4-gst',
      badge: 'Full Rule 46 Format • 12 Rows',
      title: 'Blank GST Tax Invoice (A4 Size PDF)',
      desc: 'B2B, wholesale aur proper manual billing ke liye full A4 black-and-white format. Isme Supplier/Buyer GSTIN, Place of Supply, Reverse Charge (Yes/No), HSN/SAC, Discount, Taxable Value aur CGST/SGST/IGST columns ke saath 12 empty rows hain.',
      pdfUrl: '/downloads/gst-tax-invoice-blank-a4.pdf',
      fileName: 'gst-tax-invoice-blank-a4.pdf',
      previewUrl: '/images/downloads/gst-tax-invoice-blank-a4.webp',
      alt: 'Blank A4 printable GST tax invoice PDF format with Rule 46 columns and 12 empty rows',
      eager: true
    },
    {
      id: 'a5-book',
      badge: 'Bill Book Layout • 2 Slips / Sheet',
      title: 'GST Bill Book Format (A5 — 2 per A4 Page)',
      desc: 'Counter par fast manual bill kaatne aur printing press se bill book chhapwane ke liye compact A5 layout. Ek A4 sheet par 2 poore GST Tax Invoice slips beech ke cut guide ke saath print hote hain.',
      pdfUrl: '/downloads/gst-bill-book-a5-2-per-page.pdf',
      fileName: 'gst-bill-book-a5-2-per-page.pdf',
      previewUrl: '/images/downloads/gst-bill-book-a5-2-per-page.webp',
      alt: 'Printable 2 per page A5 GST bill book format PDF for shopkeepers',
      eager: false
    },
    {
      id: 'bill-of-supply',
      badge: 'Composition / Exempt • 13 Rows',
      title: 'Bill of Supply Format (A4 Size PDF)',
      desc: 'Composition dealers aur GST-exempt saaman bechne walo ke liye. Isme Supplier/Buyer GSTIN, HSN/SAC aur upar "Composition taxable person, not eligible to collect tax on supplies" line print hoti hai (exempt sellers ise kaat sakte hain).',
      pdfUrl: '/downloads/bill-of-supply-blank-a4.pdf',
      fileName: 'bill-of-supply-blank-a4.pdf',
      previewUrl: '/images/downloads/bill-of-supply-blank-a4.webp',
      alt: 'Printable blank Bill of Supply A4 PDF format for GST composition dealers and exempt supplies',
      eager: false
    },
    {
      id: 'non-gst-memo',
      badge: 'Unregistered Shops • 15 Rows',
      title: 'Cash Memo Format — Non-GST Shops (A4 PDF)',
      desc: 'Sirf bina GST registration wali dukaano ke liye clean black-and-white "CASH MEMO". Isme na GSTIN column hota hai aur na CGST/SGST tax columns — sirf S.No, Item Description, Qty, Unit, Rate, Amount aur Udhaar/UPI options hain.',
      pdfUrl: '/downloads/non-gst-cash-memo-blank-a4.pdf',
      fileName: 'non-gst-cash-memo-blank-a4.pdf',
      previewUrl: '/images/downloads/non-gst-cash-memo-blank-a4.webp',
      alt: 'Printable blank non-GST Cash Memo A4 PDF format for unregistered retail shops',
      eager: false
    }
  ];

  const manualChecklist = [
    'Supplier details (Shop naam, address, 15-digit GSTIN) aur bill par "Tax Invoice" saaf print/stamp rakhein.',
    'Har bill par financial year (April–March) ke hisaab se unique aur consecutive serial number (max 16 chars) likhein.',
    'Aaj ki exact date, customer ka naam-address aur B2B sale par buyer ka GSTIN zaroor bharein.',
    'Place of Supply (state) aur Reverse Charge (Yes/No) tick karein taaki CGST+SGST vs IGST sahi rahe.',
    'Har item ke saamne HSN/SAC code, Qty, Unit, Rate, Discount ghatakar Taxable Value aur CGST/SGST/IGST split likhein.',
    'Neeche Grand Total figures aur words mein likhkar authorized signature zaroor karein.'
  ];

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title={HANDWRITTEN_GUIDE_TITLE}
        description={HANDWRITTEN_GUIDE_DESCRIPTION}
        canonicalUrl="https://gstbillo.com/handwritten-gst-bill-format"
        schemaData={HANDWRITTEN_GUIDE_SCHEMA}
        exactTitle={true}
      />

      {/* Breadcrumb Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">Handwritten GST Bill Format (PDF)</span>
          </nav>
        </div>
      </div>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header */}
        <header className="mb-10 border-b border-slate-200 pb-8">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
              <Printer className="w-3.5 h-3.5" />
              <span>Black &amp; White Print-Ready PDFs | Rule 46 Compliant</span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              Last updated: 11 December 2026
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            Handwritten GST Bill Format — Free Printable PDF Download
          </h1>

          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-3xl mb-6">
            Agar aapko dukaan par haath se bill kaatne ke liye saaf, printer-friendly blank GST invoice PDF chahiye, toh neeche se A4 Tax Invoice, A5 Bill Book (2 per page), Bill of Supply (Composition/Exempt), ya Non-GST Cash Memo free mein download karke print kar sakte hain. Niche apni dukaan ka naam aur GSTIN daalkar custom pre-printed PDF bhi turant bana sakte hain.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href="#printable-formats"
              className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-5 py-3 rounded-lg text-sm transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Blank PDFs Download Karein</span>
            </a>
            <a
              href="#custom-bill-book"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold px-5 py-3 rounded-lg text-sm transition-colors"
            >
              <Store className="w-4 h-4 text-blue-700" />
              <span>Apni Dukaan Ka Custom Bill Book Banayein</span>
            </a>
          </div>
        </header>

        {/* Section 1: 3 Printable PDF Download Cards */}
        <section id="printable-formats" className="mb-12">
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            Free Printable Blank GST, Bill of Supply &amp; Cash Memo PDFs
          </h2>
          <p className="text-sm text-slate-600 mb-6">
            Charon formats clean black-and-white mein design kiye gaye hain taaki printer ink bache aur likhne ki poori jagah mile. <strong>Cash Memo</strong> bina GST registration wali dukaano ke liye hai, jabki <strong>Bill of Supply</strong> GST-registered Composition dealers aur exempt-goods sellers ke liye hai.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {downloadCards.map((card) => (
              <div
                key={card.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col"
              >
                <div className="bg-slate-100 border-b border-slate-200 p-3">
                  <img
                    src={card.previewUrl}
                    alt={card.alt}
                    width={848}
                    height={1200}
                    loading={card.eager ? 'eager' : 'lazy'}
                    fetchPriority={card.eager ? 'high' : undefined}
                    className="w-full h-auto rounded border border-slate-200 bg-white block"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200 mb-2">
                      {card.badge}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 mb-1.5">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                  <a
                    href={card.pdfUrl}
                    download={card.fileName}
                    className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-black text-white font-semibold py-2.5 px-4 rounded-lg text-xs sm:text-sm transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Free PDF</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: BONUS Custom Bill Book Builder */}
        <section id="custom-bill-book" className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-10 shadow-xs">
          <div className="flex items-center gap-2 text-blue-700 mb-2">
            <Store className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">Free Custom Generator • No Signup</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Apni Dukaan Ka Custom Bill Book Banayein
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Agar aap chahte hain ki blank printable sheet par aapki dukaan ka naam, address, GSTIN aur UPI ID upar pehle se print hokar aaye, toh neeche details daalein aur custom PDF download karein. Aapka data sirf aapke browser mein rehta hai.
          </p>

          <form onSubmit={handleCustomPdfDownload} className="space-y-4">
            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label htmlFor="cbb-shop-name" className="block font-bold text-slate-700 mb-1">
                  Shop / Business Name *
                </label>
                <input
                  id="cbb-shop-name"
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Sharma Kirana & General Store"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cbb-phone" className="block font-bold text-slate-700 mb-1">
                  Mobile / Phone Number
                </label>
                <input
                  id="cbb-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="cbb-address" className="block font-bold text-slate-700 mb-1">
                  Shop Address
                </label>
                <input
                  id="cbb-address"
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Shop No. 12, Main Market, Jaipur, Rajasthan - 302001"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cbb-gstin" className="block font-bold text-slate-700 mb-1">
                  15-Digit GSTIN (Optional)
                </label>
                <input
                  id="cbb-gstin"
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 27AAAAA0000A1Z5"
                  maxLength={15}
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-mono uppercase focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cbb-upi" className="block font-bold text-slate-700 mb-1">
                  UPI ID (Optional)
                </label>
                <input
                  id="cbb-upi"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="e.g. yourshop@paytm"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-1">
              <div className="text-xs font-bold text-slate-700 mb-2">PDF Format Chunein:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                {[
                  { id: BLANK_BILL_VARIANTS.A4_GST, title: 'A4 GST Tax Invoice', sub: 'Full Rule 46 • 12 rows' },
                  { id: BLANK_BILL_VARIANTS.A5_BOOK, title: 'A5 Bill Book (2 / Sheet)', sub: 'Compact • Cut in half' },
                  { id: BLANK_BILL_VARIANTS.A4_BILL_OF_SUPPLY, title: 'A4 Bill of Supply', sub: 'Composition / Exempt' },
                  { id: BLANK_BILL_VARIANTS.A4_NON_GST, title: 'A4 Cash Memo', sub: 'Non-GST shops • 15 rows' }
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors flex items-start gap-2.5 ${
                      variant === opt.id
                        ? 'border-blue-700 bg-blue-50/70 text-blue-950'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="billbook-variant"
                      value={opt.id}
                      checked={variant === opt.id}
                      onChange={() => setVariant(opt.id)}
                      className="mt-0.5 accent-blue-700"
                    />
                    <div>
                      <div className="font-bold">{opt.title}</div>
                      <div className="text-[11px] text-slate-500">{opt.sub}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={generating}
                className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-semibold px-6 py-3 rounded-lg text-sm transition-colors shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>{generating ? 'PDF Ban Rahi Hai...' : 'Custom Bill Book PDF Download Karein'}</span>
              </button>
              <span className="text-xs text-slate-500">
                100% browser mein generate hota hai — koi login nahi.
              </span>
            </div>
          </form>
        </section>

        {/* Section 3: Haath se GST bill bharne ka sahi tarika (Short checklist only) */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Haath Se GST Bill Bharne Ka Sahi Tarika (Short Checklist)
          </h2>
          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
            Printed blank GST invoice par pen se bill likhte waqt har baar yeh 6 points check karein:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-xs sm:text-sm mb-5">
            {manualChecklist.map((point, idx) => (
              <div key={idx} className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200">
                <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span className="text-slate-700 leading-relaxed">{point}</span>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            CGST/SGST aur IGST ki step-by-step calculation aur worked ₹1,000 example dekhne ke liye hamara{' '}
            <Link to="/gst-bill-kaise-banaye" className="text-blue-700 font-semibold hover:underline">
              GST bill kaise banaye (complete guide)
            </Link>{' '}
            padhein. Item ka sahi code chahiye toh{' '}
            <Link to="/hsn-code-finder" className="text-blue-700 font-semibold hover:underline">
              HSN Code Finder
            </Link>{' '}
            se free search karein.
          </p>
        </section>

        {/* Section 4: Bill book print kaise karwayein */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <div className="flex items-center gap-2 text-blue-700 mb-2">
            <FileText className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">Printing &amp; Record Tips</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">
            Bill Book Print Kaise Karwayein (A4 vs A5, Paper &amp; Serial Number)
          </h2>
          <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-700">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">1. Sahi Size Chunein (A4 vs A5)</h3>
              <p className="leading-relaxed text-slate-600">
                Wholesale, machinery, electronics ya 8+ items wale bills ke liye <strong>A4 full page</strong> print karwayein. Kirana, pharmacy ya chhote retail bills ke liye <strong>A5 (2-per-A4)</strong> format sasta aur handy padta hai.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">2. Paper Quality &amp; Ink Setting</h3>
              <p className="leading-relaxed text-slate-600">
                Printer mein standard <strong>70–80 GSM A4 paper</strong> lagayein aur print dialog mein <em>Actual Size / 100% Scale</em> select karein. Sabhi templates black-and-white hain isliye laser ya photocopy machine par kam kharch mein crystal-clear print aata hai.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">3. Financial Year Wise Serial Numbering</h3>
              <p className="leading-relaxed text-slate-600">
                GST Rule 46(b) ke hisaab se har financial year (1 April se 31 March) mein invoice number <strong>unique aur lagatar (serial order)</strong> mein hona chahiye aur 16 characters se bada nahi hona chahiye. Printing press se book bind karate waqt pehle se number dalwana sabse safe rehta hai.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
              <h3 className="font-bold text-slate-900">4. Carbon / Duplicate Copy Zaroor Rakhein</h3>
              <p className="leading-relaxed text-slate-600">
                Bill kaatne ke waqt neeche carbon paper lagakar kam se kam ek <strong>Duplicate / Office Copy</strong> zaroor banayein. Original bill customer ko dein aur duplicate copy GSTR-1 return aur audit ke liye file mein sambhal kar rakhein.
              </p>
            </div>
          </div>
        </section>

        {/* Section 5: Haath ka bill vs online bill */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-10 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Haath Ka Bill Book vs Online GST Bill — Kaunsa Sahi Hai?
          </h2>
          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            Dono tariko ke apne fayde hain. Apni dukaan ki daily billing speed aur zaroorat ke hisaab se decide karein:
          </p>

          <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm mb-6">
            <div className="p-4 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
              <h3 className="font-bold text-slate-900 text-base">Haath Se Paper Bill Book</h3>
              <ul className="space-y-1.5 text-slate-600 list-disc list-inside">
                <li>Internet ya bijli na hone par bhi kaam karta hai.</li>
                <li>Din mein sirf 2–5 bills kaatne wali dukaano ke liye simple rehta hai.</li>
                <li>Har bill par calculator se CGST/SGST aur round-off khud jodna padta hai.</li>
                <li>Printing cost lagti hai aur customer ko WhatsApp PDF nahi bhej sakte.</li>
              </ul>
            </div>
            <div className="p-4 rounded-lg border border-blue-200 bg-blue-50/50 space-y-2">
              <h3 className="font-bold text-slate-900 text-base">Online Free GST Bill (GSTBillo)</h3>
              <ul className="space-y-1.5 text-slate-700 list-disc list-inside">
                <li>CGST, SGST, IGST aur total apne aap calculate hota hai — zero math galti.</li>
                <li>Dynamic UPI QR code ke saath A4 PDF ya 2-inch/3-inch thermal receipt 20 second mein ready.</li>
                <li>1-click WhatsApp share aur free bill history backup.</li>
                <li>Bill book printing aur carbon paper ka zero kharch.</li>
              </ul>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-blue-700 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-bold text-base sm:text-lg">
                Calculator aur Pen Chhodein — 20 Second Mein Online Bill Banayein
              </div>
              <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                Bina signup free A4 PDF, UPI QR code aur WhatsApp bill share.
              </p>
            </div>
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-semibold px-5 py-3 rounded-lg text-sm shrink-0 transition-colors"
            >
              <span>Create Free Online Bill</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Section 6: FAQ */}
        <section id="faq" className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-10 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-5">
            FAQ — Handwritten GST Bill Format Se Jude Aam Sawal
          </h2>
          <div className="divide-y divide-slate-200">
            {HANDWRITTEN_GUIDE_FAQS.map((faq, idx) => (
              <details key={idx} open className="group py-4">
                <summary className="flex items-center justify-between cursor-pointer list-none font-semibold text-sm sm:text-base text-slate-900 pr-2">
                  <span>{faq.question}</span>
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Notice */}
        <section className="bg-slate-100 border border-slate-200 rounded-xl p-5 mb-10 text-xs text-slate-600 leading-relaxed">
          <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-slate-500" />
            <span>General Information Notice</span>
          </div>
          <p>
            Yeh printable blank GST invoice formats CGST Rules ke Rule 46 ke samanya rules ke hisaab se banaye gaye hain. Apne business category aur state notifications ke hisaab se HSN code aur GST rates apne tax advisor ya CA se verify zaroor kar lein.
          </p>
        </section>

        <RelatedGuides currentPath="/handwritten-gst-bill-format" />
      </article>
    </div>
  );
}
