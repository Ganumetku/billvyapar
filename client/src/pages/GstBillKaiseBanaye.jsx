import React from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  BookOpen,
  AlertTriangle,
  Info,
  Clock
} from 'lucide-react';

export const GST_BILL_GUIDE_TITLE = 'GST Bill Kaise Banaye? Free GST Bill Online + Format 2026';
export const GST_BILL_GUIDE_DESCRIPTION =
  'GST bill kaise banaye — online 20 second mein free ya haath se manual tarika. Rule 46 format, CGST/SGST example aur free PDF bill. Koi signup nahi.';

export const GST_BILL_GUIDE_FAQS = [
  {
    question: 'GST bill kaise banaye?',
    answer:
      'Online GST bill banane ke liye GSTBillo par Free GST Bill Banao par click karein, apni shop details aur 15-digit GSTIN daalein, customer aur items ki price/GST rate select karein. CGST, SGST ya IGST auto-calculate hota hai aur aap turant A4 PDF download ya WhatsApp share kar sakte hain.'
  },
  {
    question: 'GST bill kaun bana sakta hai?',
    answer:
      'Jis business ya dukaan ke paas valid 15-digit GSTIN (GST registration) hai, wahi GST Tax Invoice bana sakta hai. Composition scheme ke dealers GST tax invoice ki jagah Bill of Supply issue karte hain, aur bina GST number wale vyapari Non-GST retail bill ya cash memo bana sakte hain.'
  },
  {
    question: 'Kya mobile se GST bill bana sakte hain?',
    answer:
      'Haan, bilkul. GSTBillo seedha aapke mobile phone ke browser (Chrome ya Safari) mein bina kisi app download ya signup ke chalta hai. Aap phone se hi GST bill banakar PDF download kar sakte hain ya customer ko WhatsApp par bhej sakte hain.'
  },
  {
    question: 'GST bill number kaise rakhein?',
    answer:
      'Rule 46 ke hisaab se har financial year (1 April se 31 March) mein invoice number unique aur lagatar (consecutive) hona chahiye, jaise INV-2026-001. Bill number maximum 16 characters ka ho sakta hai aur isme letters, numbers, hyphen (-) ya slash (/) use kar sakte hain.'
  },
  {
    question: 'Bina GSTIN ke bill bana sakte hain?',
    answer:
      'Haan, bina GSTIN ke aap customer ko Non-GST cash memo, retail bill ya estimate de sakte hain, lekin us bill par GST tax alag se charge nahi kar sakte. GSTBillo mein Non-GST mode chunkar aap clean cash memo 20 second mein bana sakte hain.'
  },
  {
    question: 'Haath se manual GST bill kaise banaye aur kya ye valid hai?',
    answer:
      'Paper GST bill book par haath se likha bill tabhi valid hota hai jab usme Rule 46 ki sabhi zaroori jankari ho — jaise shop ka naam-address-GSTIN, unique bill number, date, customer details, HSN/SAC code, taxable value, CGST+SGST ya IGST split, total aur signature. Online generator use karne se calculation galti aur duplicate bill number se bachat hoti hai.'
  },
  {
    question: 'GST bill ka PDF kaise download karein?',
    answer:
      'GSTBillo ke bill maker mein sabhi details bharne ke baad Save & Download PDF par click karein. Bina kisi watermark ke saaf A4 PDF turant aapke phone ya computer mein save ho jata hai.'
  }
];

export const GST_BILL_GUIDE_SCHEMA = {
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
          name: 'GST Bill Kaise Banaye',
          item: 'https://gstbillo.com/gst-bill-kaise-banaye'
        }
      ]
    },
    {
      '@type': 'FAQPage',
      mainEntity: GST_BILL_GUIDE_FAQS.map((faq) => ({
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

export default function GstBillKaiseBanaye() {
  const rule46Checklist = [
    { title: 'Supplier Name, Address & GSTIN', desc: 'Bechne wale ki dukaan ya business ka naam, poora pata aur 15-digit GSTIN.' },
    { title: 'Unique Consecutive Invoice Number', desc: 'Har financial year ke liye unique aur lagatar bill number — maximum 16 characters (letters, numbers, - ya /).' },
    { title: 'Bill Date (Date of Issue)', desc: 'Jis tarikh ko invoice ya bill banaya gaya hai.' },
    { title: 'Buyer Name & Address', desc: 'Kharidne wale customer ya party ka naam aur pata.' },
    { title: 'Buyer GSTIN (agar registered ho)', desc: 'Agar B2B buyer GST registered hai toh unka 15-digit GSTIN likhna zaroori hai.' },
    { title: 'HSN / SAC Code', desc: 'Goods ke liye HSN code aur services ke liye SAC code.' },
    { title: 'Item Description', desc: 'Saaman ya service ka saaf naam aur vivaran.' },
    { title: 'Quantity & Unit', desc: 'Maal ki matra aur naap (jaise Pcs, Kg, Box, Litre).' },
    { title: 'Total Value', desc: 'Har item ki kul keemat (quantity x rate).' },
    { title: 'Taxable Value after Discount', desc: 'Koi trade discount ghatane ke baad jis rashi par GST calculate hoga.' },
    { title: 'GST Rate (%)', desc: 'Laagu GST tax dar (jaise 0%, 5%, 18%, 40%).' },
    { title: 'CGST / SGST ya IGST Amount', desc: 'Tax ke rupees (same state mein CGST+SGST, doosre state mein IGST).' },
    { title: 'Place of Supply', desc: 'Inter-state sale ke liye delivery state ka naam aur code.' },
    { title: 'Reverse Charge (Yes / No)', desc: 'Kya is supply par Reverse Charge Mechanism (RCM) laagu hota hai ya nahi.' },
    { title: 'Authorized Signature', desc: 'Dukaan malik ya authorized person ka haath ka signature ya digital signature.' }
  ];

  const onlineSteps = [
    {
      num: '1',
      title: 'Shop aur Customer Details Daalein',
      desc: 'Sabse pehle GSTBillo bill maker kholein. Apni dukaan ka naam, phone, address, 15-digit GSTIN aur optional UPI ID bharein. Phir customer ka naam (aur B2B bill ke liye unka GSTIN) aur Place of Supply state chunein.',
      image: '/images/landing/step1-shop-details.webp',
      alt: 'GSTBillo mein shop name, address, GSTIN aur customer details bharne ka step',
      width: 1360,
      height: 534
    },
    {
      num: '2',
      title: 'Items, Quantity aur GST Rate Chunein',
      desc: 'Ab har item ka naam, HSN/SAC code, quantity, rate aur applicable GST slab select karein. Same state aur different state ke hisaab se CGST + SGST ya IGST apne aap calculate ho jata hai.',
      image: '/images/landing/step2-add-items.webp',
      alt: 'GST bill mein items, HSN code, quantity aur GST rate select karne ka preview',
      width: 1398,
      height: 514
    },
    {
      num: '3',
      title: 'Free A4 PDF Download ya WhatsApp Share Karein',
      desc: 'Preview check karke Save par click karein. Bina watermark wala saaf A4 PDF download karein, 2-inch ya 3-inch thermal receipt print nikalein ya seedha customer ke WhatsApp par bill bhej dein.',
      image: '/images/landing/step3-share-download.webp',
      alt: 'Generated GST bill PDF download aur WhatsApp par share karne ka step',
      width: 1120,
      height: 960
    }
  ];

  const manualSteps = [
    'Pre-printed ya stamped bill book lein jisme aapki shop ka naam, address, 15-digit GSTIN aur consecutive serial number (16 characters ke andar) likha ho.',
    'Upar "Tax Invoice" likha check karein, bill number aur aaj ki date (DD/MM/YYYY) saaf likhein.',
    'Customer ka naam, address, state (Place of Supply) aur agar customer registered hai toh unka GSTIN bharein.',
    'Table mein har item ka description, HSN/SAC code, quantity, unit, rate aur total value likhein.',
    'Discount ho toh ghatakar Taxable Value nikalein, phir same state ke liye CGST + SGST aur different state ke liye IGST rupayon mein jodein.',
    'Grand total figures aur words (shabdon) mein likhein, Reverse Charge status tick karein aur neeche sign aur shop stamp lagayein. Original copy buyer ko dein aur duplicate carbon copy apne record mein rakhein.'
  ];

  const commonMistakes = [
    {
      title: 'Galat 15-Digit GSTIN Likhna',
      desc: 'Customer ya apna GSTIN likhte waqt ek bhi character galat hone se B2B buyer ko Input Tax Credit (ITC) nahi milta. Hamesha 15 characters check karein.'
    },
    {
      title: 'Duplicate Ya Random Invoice Number Daalna',
      desc: 'Har financial year mein bill number unique aur consecutive hona chahiye aur 16 characters se bada nahi hona chahiye. Beech saal mein serial reset karne se GSTR-1 mein mismatch aata hai.'
    },
    {
      title: 'CGST + SGST aur IGST Mix Kar Dena',
      desc: 'Apne hi state ki bikri par IGST laga dena ya doosre state ki delivery par CGST+SGST laga dena bahut common galti hai. Pehle Place of Supply state check karein.'
    },
    {
      title: 'HSN / SAC Code aur Discounted Taxable Value Chhod Dena',
      desc: 'Discount item rate se ghatane ke baad bachi rashi (Taxable Value) par hi GST calculate hona chahiye, aur saath mein sahi HSN/SAC code likhna zaroori hai.'
    },
    {
      title: 'Bina GST Number Ke Tax Charge Karna Ya Backup Na Rakhna',
      desc: 'Agar GST registration nahi hai toh bill par GST tax mat jodein (Non-GST cash memo dein). Aur agar aap browser mein bina signup guest bill banate hain, toh hamesha PDF download karke backup zaroor save karein.'
    }
  ];

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title={GST_BILL_GUIDE_TITLE}
        description={GST_BILL_GUIDE_DESCRIPTION}
        canonicalUrl="https://gstbillo.com/gst-bill-kaise-banaye"
        schemaData={GST_BILL_GUIDE_SCHEMA}
        exactTitle={true}
      />

      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">GST Bill Kaise Banaye</span>
          </nav>
        </div>
      </div>

      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header + Quick Answer Box + CTA + Top Sample Image */}
        <header className="mb-10 border-b border-slate-200 pb-8">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>2026 Hinglish Guide | Online &amp; Manual Bill</span>
            </span>
            <span className="text-xs font-medium text-slate-600">
              Last updated: 10 December 2026
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-5">
            GST Bill Kaise Banaye — Online aur Manual Tarika (2026)
          </h1>

          {/* 40-60 word direct answer box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 sm:p-5 mb-6 text-sm sm:text-base text-slate-800 leading-relaxed">
            <p>
              <strong>Quick Answer:</strong> GST bill banane ke do tarike hain: online free tool se ya haath se bill book mein. Online GST bill banane ke liye GSTBillo par shop details, customer aur items daalein — CGST, SGST ya IGST apne aap calculate hota hai aur 20 second mein bina signup ke free PDF bill download ho jata hai.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-7">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-6 py-3.5 rounded-lg text-base transition-colors shadow-xs"
            >
              <span>Free GST Bill Banao</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#manual-gst-bill"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3.5 rounded-lg text-sm transition-colors"
            >
              <span>Haath Se Manual Tarika Padhein</span>
            </a>
          </div>

          {/* Sample Bill Image (eagerly loaded top image with explicit width/height) */}
          <figure className="bg-white border border-slate-200 rounded-lg p-3 sm:p-4 shadow-xs">
            <img
              src="/images/landing/template-kirana.webp"
              alt="Sample GST bill format India — supplier GSTIN, HSN code, CGST SGST calculation aur UPI payment QR"
              width={1280}
              height={946}
              loading="eager"
              fetchPriority="high"
              className="w-full h-auto rounded border border-slate-200 block"
            />
            <figcaption className="text-xs text-slate-500 mt-2.5 text-center">
              Sample GST Tax Invoice layout — Rule 46 ke hisaab se shop GSTIN, HSN code, CGST/SGST aur UPI QR ke saath.
            </figcaption>
          </figure>
        </header>

        {/* Disclaimer */}
        <div className="p-3.5 mb-8 rounded bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Dhyan Dein:</strong> GST rates aur niyam samay ke saath badal sakte hain. Apne latest CBIC notification ya tax advisor se confirm zaroor karein.
          </div>
        </div>

        {/* Section a) GST Bill Kya Hota Hai? */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            GST Bill Kya Hota Hai?
          </h2>
          <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
            <p>
              <strong>GST Bill (Tax Invoice)</strong> ek pakka kanooni bill hota hai jo koi bhi <strong>GST-registered seller</strong> maal bechne ya service dene par customer ko deta hai. Is bill mein item ki keemat ke saath laagu GST rate aur tax (CGST, SGST ya IGST) alag se likha hota hai. B2B customers isi bill ke base par Input Tax Credit (ITC) claim karte hain.
            </p>
            <p>
              <strong>Kaun issue kar sakta hai?</strong> Sirf wahi dukaan ya business GST Tax Invoice bana sakte hain jinke paas active 15-digit GSTIN number ho. Agar koi vyapari <strong>Composition Scheme</strong> ke andar registered hai, toh woh Tax Invoice nahi balki <strong>&ldquo;Bill of Supply&rdquo;</strong> issue karta hai aur customer se alag se GST charge nahi kar sakta.
            </p>
          </div>
        </section>

        {/* Section b) GST Bill Mein Kya-Kya Likhna Zaroori Hai */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <div className="flex items-center gap-2 text-blue-700 mb-2">
            <FileText className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">Rule 46 Checklist</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            GST Bill Mein Kya-Kya Likhna Zaroori Hai
          </h2>
          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            CGST Rules ke <strong>Rule 46</strong> ke mutabik har pakke GST bill mein yeh zaroori fields honi chahiye:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-sm mb-5">
            {rule46Checklist.map((item, idx) => (
              <div key={idx} className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded">
                <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 text-xs sm:text-sm">{item.title}</div>
                  <div className="text-xs text-slate-600 leading-normal mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-slate-700 leading-relaxed">
            Sabhi mandatory rules aur examples detail mein dekhne ke liye hamara{' '}
            <Link to="/gst-invoice-format" className="text-blue-700 font-semibold hover:underline">
              GST Invoice Format (Rule 46 full checklist)
            </Link>{' '}
            page padhein, aur kisi bhi item ka HSN/SAC code dhoondhne ke liye{' '}
            <Link to="/hsn-code-finder" className="text-blue-700 font-semibold hover:underline">
              HSN Code Finder
            </Link>{' '}
            use karein.
          </p>
        </section>

        {/* Section c) Online GST Bill Kaise Banaye */}
        <section id="online-gst-bill" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Online GST Bill Kaise Banaye (3 Aasan Steps)
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-6 leading-relaxed">
            Agar aap bina calculation galti kiye mobile ya computer se bill banana chahte hain, toh{' '}
            <Link to="/invoices/new" className="text-blue-700 font-semibold hover:underline">
              GSTBillo Online GST Bill Maker
            </Link>{' '}
            par 3 aasan steps follow karein:
          </p>
          <div className="space-y-6">
            {onlineSteps.map((step) => (
              <div key={step.num} className="border border-slate-200 rounded-lg p-4 sm:p-5 bg-slate-50">
                <div className="flex items-center gap-3 mb-2">
                  <span className="w-7 h-7 rounded bg-blue-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {step.num}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    Step {step.num}: {step.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-4">
                  {step.desc}
                </p>
                <img
                  src={step.image}
                  alt={step.alt}
                  width={step.width}
                  height={step.height}
                  loading="lazy"
                  className="w-full h-auto rounded border border-slate-200 bg-white block"
                />
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold px-5 py-3 rounded-lg text-sm transition-colors"
            >
              <span>Abhi Online Bill Banayein (/invoices/new)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Section d) Haath Se (Manual) GST Bill Kaise Banaye */}
        <section id="manual-gst-bill" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <div className="flex items-center gap-2 text-blue-700 mb-2">
            <BookOpen className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">Paper Bill Book Tarika</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Haath Se (Manual) GST Bill Kaise Banaye
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            Agar aap dukaan mein paper GST bill book use karte hain, toh haath se bill banate waqt yeh 6 steps follow karein:
          </p>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-slate-700 mb-6 leading-relaxed">
            {manualSteps.map((stepText, i) => (
              <li key={i}>{stepText}</li>
            ))}
          </ol>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3">
            Worked Example: ₹1,000 ke Item par 18% GST Calculation
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">
            Maan lijiye aapne ₹1,000 taxable value ka ek product becha jis par 18% GST lagta hai. Dekhein same state aur doosre state mein bill kaise banega:
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-900">
                  <th className="py-3 px-4 font-semibold">Sale Type</th>
                  <th className="py-3 px-4 font-semibold">Taxable Value</th>
                  <th className="py-3 px-4 font-semibold">CGST (9%)</th>
                  <th className="py-3 px-4 font-semibold">SGST (9%)</th>
                  <th className="py-3 px-4 font-semibold">IGST (18%)</th>
                  <th className="py-3 px-4 font-semibold">Total Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-900">Intra-State (Same State)</td>
                  <td className="py-3 px-4 text-slate-700">₹1,000</td>
                  <td className="py-3 px-4 text-slate-700">₹90</td>
                  <td className="py-3 px-4 text-slate-700">₹90</td>
                  <td className="py-3 px-4 text-slate-400">₹0</td>
                  <td className="py-3 px-4 font-bold text-blue-700">₹1,180</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold text-slate-900">Inter-State (Different State)</td>
                  <td className="py-3 px-4 text-slate-700">₹1,000</td>
                  <td className="py-3 px-4 text-slate-400">₹0</td>
                  <td className="py-3 px-4 text-slate-400">₹0</td>
                  <td className="py-3 px-4 text-slate-700">₹180</td>
                  <td className="py-3 px-4 font-bold text-blue-700">₹1,180</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p className="mt-5 text-sm text-slate-700">
            Agar aapko print karke haath se bharne ke liye ready blank PDF chahiye, toh{' '}
            <Link to="/handwritten-gst-bill-format" className="text-blue-700 font-semibold hover:underline">
              Printable blank GST bill format yahan download karein
            </Link>
            .
          </p>
        </section>

        {/* Section e) CGST + SGST vs IGST — Kab Kaunsa Lagega */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            CGST + SGST vs IGST — Kab Kaunsa Lagega
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-5 leading-relaxed">
            GST bill mein kaunsa tax lagega, iska seedha rule buyer aur seller ke state (Place of Supply) par depend karta hai:
          </p>
          <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded border border-slate-200 bg-slate-50 space-y-2">
              <h3 className="font-bold text-slate-900 text-base">Same State = CGST + SGST</h3>
              <p className="text-slate-600 leading-relaxed">
                Jab aapki dukaan aur customer ka Place of Supply <strong>ek hi state</strong> mein ho (jaise Jaipur se Udaipur ya Pune se Nashik), toh kul GST 50%-50% split hota hai — aadha <strong>CGST</strong> aur aadha <strong>SGST</strong> (example: 18% par 9% CGST + 9% SGST).
              </p>
            </div>
            <div className="p-4 rounded border border-slate-200 bg-slate-50 space-y-2">
              <h3 className="font-bold text-slate-900 text-base">Different State = IGST</h3>
              <p className="text-slate-600 leading-relaxed">
                Jab supplier ek state mein ho aur customer ya delivery <strong>doosre state</strong> mein ho (jaise Delhi se Haryana ya Gujarat se Maharashtra), toh tax split nahi hota — poora 100% tax ek saath <strong>IGST</strong> ke roop mein lagta hai (example: 18% par poora 18% IGST).
              </p>
            </div>
          </div>
          <p className="mt-4 text-sm text-slate-700">
            Kisi bhi amount par exact CGST, SGST ya IGST turant nikaalne ke liye hamara free{' '}
            <Link to="/gst-calculator" className="text-blue-700 font-semibold hover:underline">
              GST Calculator online
            </Link>{' '}
            use karein.
          </p>
        </section>

        {/* Section f) GST Bill Format */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            GST Bill Format
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            India mein aap apni zaroorat ke hisaab se full A4 Tax Invoice format (B2B aur wholesale ke liye) ya 2-inch (58mm) / 3-inch (80mm) thermal counter slip format use kar sakte hain. Excel ya Word templates ki jagah ready digital format use karne se Rule 46 ke sabhi columns apne aap sahi set rehte hain.
          </p>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <Link to="/gst-invoice-format" className="text-blue-700 hover:underline inline-flex items-center gap-1">
              <span>GST Invoice Format (Rule 46 Guide) Dekhein</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link to="/invoice-templates" className="text-blue-700 hover:underline inline-flex items-center gap-1">
              <span>Free GST Invoice Templates Dekhein</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

        {/* Section g) Bina GST Number Ke Bill */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Bina GST Number Ke Bill (Non-GST / Cash Memo / Bill of Supply)
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            Agar aapka business turnover GST registration threshold ke neeche hai ya aap Composition Scheme mein hain, toh aap customer ko <strong>Non-GST Cash Memo, Retail Bill ya Bill of Supply</strong> de sakte hain. Dhyan rakhein ki bina active GSTIN ke aap bill par &ldquo;Tax Invoice&rdquo; nahi likh sakte aur na hi alag se GST tax charge kar sakte hain — bill mein sirf dukaan ka naam, date, items, rate aur total amount likha jata hai.
          </p>
          <Link to="/invoices/new" className="text-sm font-semibold text-blue-700 hover:underline inline-flex items-center gap-1">
            <span>GSTBillo par Non-GST Cash Memo Banayein</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        {/* Section h) GST Bill Banate Waqt 5 Common Galtiyan */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4">
            GST Bill Banate Waqt 5 Common Galtiyan
          </h2>
          <div className="space-y-3">
            {commonMistakes.map((mistake, idx) => (
              <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded">
                <h3 className="font-semibold text-slate-900 text-sm mb-1">
                  {idx + 1}. {mistake.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {mistake.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section i) FAQ */}
        <section id="faq" className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-5">
            FAQ — GST Bill Se Jude Aam Sawal
          </h2>
          <div className="divide-y divide-slate-200">
            {GST_BILL_GUIDE_FAQS.map((faq, idx) => (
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

        {/* General Notice */}
        <section className="bg-slate-100 border border-slate-200 rounded p-5 mb-10 text-xs text-slate-600 leading-relaxed">
          <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-slate-500" />
            <span>General Information Notice</span>
          </div>
          <p>
            Yeh guide sirf samanya jankari ke liye hai aur formal tax ya legal advice nahi hai. GST rules, HSN requirements aur turnover limits samay-samay par CBIC notifications ke hisaab se badal sakte hain — vishesh salah ke liye apne CA ya tax consultant se sampark karein.
          </p>
        </section>

        <RelatedGuides currentPath="/gst-bill-kaise-banaye" />

        {/* Final CTA Box */}
        <section className="bg-blue-700 text-white rounded p-8 sm:p-10 text-center shadow-xs">
          <div className="text-2xl sm:text-3xl font-bold mb-3 tracking-tight">
            20 Second Mein Apna Free GST Bill Banayein
          </div>
          <p className="text-sm sm:text-base text-blue-100 mb-6 max-w-xl mx-auto leading-relaxed">
            Koi registration ya subscription fees nahi. Shop aur item details daalein aur turant PDF download karein.
          </p>
          <Link
            to="/invoices/new"
            className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-semibold px-6 py-3 rounded text-sm transition-colors shadow-xs"
          >
            <span>Free GST Bill Banao</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </article>
    </div>
  );
}
