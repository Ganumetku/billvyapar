import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { 
  ArrowRight, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  Printer, 
  Share2, 
  ShieldCheck, 
  HelpCircle,
  Clock,
  AlertTriangle,
  Info,
  CheckCircle2
} from 'lucide-react';

export default function GstBillKaiseBanaye() {
  const [activeFaq, setActiveFaq] = useState(0);

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const steps = [
    {
      num: "1",
      title: "Enter Your Shop & Business Details",
      desc: "Fill in your trade name, shop address, contact number, and your 15-digit GSTIN. If you want customers to pay via UPI directly from the bill, add your UPI ID (e.g. yourshop@upi). If your business is unregistered or under the threshold limit, simply select Non-GST mode.",
      image: "/images/landing/step1-shop-details.webp",
      imageAlt: "Adding shop name, address and GSTIN in GSTBillo bill maker"
    },
    {
      num: "2",
      title: "Add Customer Information & Line Items",
      desc: "Enter the customer or buyer name. For business customers (B2B), enter their GSTIN so they can claim Input Tax Credit (ITC). For retail walk-in customers (B2C), a name or mobile number is sufficient. Then add your items with quantity, unit rate, and applicable GST rate.",
      image: "/images/landing/step2-add-items.webp",
      imageAlt: "Entering customer name, items, quantity and GST slab"
    },
    {
      num: "3",
      title: "Review Automatic Tax Calculation",
      desc: "GSTBillo automatically applies the correct tax structure based on state selection: CGST + SGST (50% each) for intra-state sales within the same state, or IGST for inter-state sales across state borders. Subtotals, tax amounts, and grand totals update instantly.",
      image: "/images/landing/feature-gst-toggle.webp",
      imageAlt: "Automatic CGST, SGST and IGST tax calculation"
    },
    {
      num: "4",
      title: "Download A4 PDF or Share on WhatsApp",
      desc: "Click Save & View to generate your invoice. Download a crisp, clean A4 PDF for records, print a 2-inch or 3-inch thermal slip for counter billing, or share directly to your customer's WhatsApp number with one click.",
      image: "/images/landing/step3-share-download.webp",
      imageAlt: "Instant PDF invoice download and WhatsApp sharing"
    }
  ];

  const mandatoryFields = [
    { title: "Supplier Details", desc: "Legal business name, address, and 15-digit GSTIN." },
    { title: "Invoice Serial Number", desc: "Unique consecutive serial number for the financial year." },
    { title: "Date of Issue", desc: "Exact calendar date when the invoice was generated." },
    { title: "Customer Information", desc: "Name and address of recipient (and GSTIN for B2B buyers)." },
    { title: "HSN / SAC Code", desc: "Harmonized System code for goods or Service Accounting Code." },
    { title: "Item Description & Quantity", desc: "Clear description, quantity, and unit of measurement (Pcs, Kg)." },
    { title: "Taxable Value & Discounts", desc: "Price per item, applicable trade discount, and net taxable sum." },
    { title: "Applicable GST Slabs", desc: "Explicit rate of tax applied (0%, 5%, 18%, 40%, custom %, or legacy 12%/28% for bills prior to 22 Sep 2025)." },
    { title: "Tax Breakdown", desc: "Segregated CGST and SGST amounts (or single IGST amount)." },
    { title: "Total Invoice Value", desc: "Total payable amount shown in figures and INR words." },
    { title: "Place of Supply", desc: "Name and code of the destination state for delivery." },
    { title: "Authorized Signature", desc: "Physical signature or digital authorized signatory note." }
  ];

  const commonMistakes = [
    {
      title: "Incorrect GSTIN Format",
      desc: "A valid GSTIN is strictly 15 alphanumeric characters: 2 digits for state code, 10 characters PAN, 1 entity number, 1 alphabet 'Z', and 1 checksum digit. Typing mistakes prevent your B2B customers from receiving Input Tax Credit."
    },
    {
      title: "Duplicate Invoice Numbers",
      desc: "Under GST rules, every invoice serial number must be strictly unique within that financial year (April 1 to March 31). Resetting numbers mid-year causes errors during GSTR-1 return filing."
    },
    {
      title: "Confusing CGST/SGST with IGST",
      desc: "Charging CGST + SGST on an out-of-state sale or IGST on a local sale within your own state is a common error. Always confirm the customer's delivery state before issuing the bill."
    },
    {
      title: "Missing HSN or SAC Codes",
      desc: "HSN codes classify products under standardized tax categories. Providing incorrect or missing HSN codes can lead to clarification notices from tax authorities."
    },
    {
      title: "Not Backing Up Guest Records",
      desc: "If you create bills as a guest without an account, your data stays stored in your current browser cache. Clearing your browser cookies will delete saved bills. Always download your PDF copies or create a free account to back them up."
    }
  ];

  const faqs = [
    {
      question: "GST bill kaise banaye?",
      answer: "To make a GST bill on GSTBillo, click 'Create New Bill', enter your business name and GSTIN, add the customer's details, type the products with their unit price and GST rate, and click Save. You can instantly download an A4 PDF or send the invoice directly to the customer via WhatsApp."
    },
    {
      question: "Can I make an invoice if I do not have a GST number?",
      answer: "Yes. In the bill maker, toggle the 'Non-GST' option. This allows you to generate a standard Bill of Supply or retail cash memo with your shop name, customer info, and items without adding GST calculations."
    },
    {
      question: "When should I charge CGST + SGST versus IGST?",
      answer: "When both you (the supplier) and your customer are in the same state (intra-state sale), the applicable GST is divided equally into CGST and SGST (for example, 9% CGST + 9% SGST on an 18% item). When your customer is in another state (inter-state sale), full IGST (18%) is charged. GSTBillo handles this calculation automatically."
    },
    {
      question: "Is there any charge or subscription to create bills on GSTBillo?",
      answer: "No. Basic invoice generation on GSTBillo is free. There are no mandatory subscriptions, no trial periods, and no watermarks placed on your generated PDF bills."
    },
    {
      question: "Can I print bills on a small thermal receipt printer?",
      answer: "Yes. GSTBillo supports standard full-page A4 printouts as well as 2-inch (58mm) and 3-inch (80mm) POS thermal receipts suitable for retail counters and kirana shops."
    },
    {
      question: "Can I make a handwritten or manual GST bill in a bill book?",
      answer: "Yes, handwritten GST invoices in a pre-printed bill book are valid under CGST Rule 46 if they include a consecutive serial number, date, supplier GSTIN, HSN code, taxable value, and CGST/SGST or IGST breakdown. However, manual bills take longer and risk calculation errors, whereas GSTBillo creates an error-free PDF and WhatsApp bill in 20 seconds."
    }
  ];

  const pageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "HowTo",
        "name": "How to Create a GST Bill Online",
        "description": "Step-by-step guide for Indian shopkeepers and small businesses to create valid GST and Non-GST bills online.",
        "step": steps.map((s, idx) => ({
          "@type": "HowToStep",
          "position": idx + 1,
          "name": s.title,
          "text": s.desc,
          "url": `https://gstbillo.com/gst-bill-kaise-banaye#step-${idx + 1}`
        }))
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://gstbillo.com/"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "GST Bill Kaise Banaye",
            "item": "https://gstbillo.com/gst-bill-kaise-banaye"
          }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqs.map(f => ({
          "@type": "Question",
          "name": f.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": f.answer
          }
        }))
      }
    ]
  };

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO 
        title="GST Bill Kaise Banaye? Free Online Bill Maker | GSTBillo"
        description="GST bill kaise banaye (online & manually)? Step-by-step guide + free GST bill maker. Auto CGST/SGST, A4 PDF, UPI QR & WhatsApp share. Zero watermark."
        canonicalUrl="https://gstbillo.com/gst-bill-kaise-banaye"
        schemaData={pageSchema}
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

      {/* Main Guide Content */}
      <article className="max-w-4xl mx-auto px-4 sm:px-6 py-10 md:py-14">
        {/* Header Section */}
        <header className="mb-10 text-left border-b border-slate-200 pb-8">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium mb-4">
            <Clock className="w-3.5 h-3.5" />
            <span>Fast Online Billing Guide | Free Bill Maker</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-4">
            GST Bill Kaise Banaye? Step-by-Step Guide for Indian Shopkeepers
          </h1>
          <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-3xl mb-6">
            Making a compliant GST tax invoice or retail cash memo does not require complicated accounting software. Whether you run a retail shop, wholesale trading desk, or service business, this guide shows you how to generate accurate bills in simple steps.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 text-white font-medium px-5 py-3 rounded text-sm transition-colors shadow-xs"
            >
              <span>Create Bill Now (No Signup Required)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#step-by-step"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-medium px-5 py-3 rounded text-sm transition-colors"
            >
              <span>Read 4 Steps Below</span>
            </a>
          </div>
        </header>

        {/* Tax Rules Disclaimer Banner */}
        <div className="p-3.5 mb-8 rounded bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Important Notice:</strong> Rates and rules change. Confirm with the latest GST notification or your tax advisor.
          </div>
        </div>

        {/* Section 1: What a GST Bill Must Contain */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <div className="flex items-center gap-2 text-blue-700 mb-2">
            <FileText className="w-5 h-5" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">Legal Invoice Format</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            What a Valid GST Invoice Must Contain (Rule 46 Checklist)
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Under Rule 46 of the Central Goods and Services Tax (CGST) Rules, an official tax invoice issued by a registered supplier must include twelve core particulars to remain valid and allow the recipient to claim tax credits:
          </p>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            {mandatoryFields.map((field, idx) => (
              <div key={idx} className="flex items-start gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded">
                <Check className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900 text-xs sm:text-sm">{field.title}</div>
                  <div className="text-xs text-slate-600 leading-normal mt-0.5">{field.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-700 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Built-in Compliance:</strong> Invoices generated on GSTBillo automatically format these twelve mandatory fields, saving you from having to design custom spreadsheets or manual invoice templates.
            </span>
          </div>
        </section>

        {/* Section 2: Step-by-Step Walkthrough with Screenshots */}
        <section id="step-by-step" className="space-y-8 mb-10">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Practical Walkthrough</span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 mb-2">
              How to Create Your Bill on GSTBillo (Step-by-Step)
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Follow these simple steps in our online bill maker. You can create bills on your mobile phone or laptop browser without installing any app.
            </p>
          </div>

          <div className="space-y-8">
            {steps.map((step, idx) => (
              <div 
                key={idx} 
                id={`step-${idx + 1}`}
                className="bg-white border border-slate-200 rounded p-6 sm:p-8 shadow-xs"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-7 h-7 rounded bg-blue-700 text-white font-bold text-xs flex items-center justify-center flex-shrink-0">
                    {step.num}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                    {step.title}
                  </h3>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  {step.desc}
                </p>
                <div className="rounded border border-slate-200 bg-slate-50 p-2 sm:p-3 overflow-hidden">
                  <img 
                    src={step.image} 
                    alt={step.imageAlt}
                    width={1360}
                    height={500}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className="w-full h-auto object-contain rounded border border-slate-200"
                  />
                  <div className="text-[11px] text-slate-500 mt-2 text-center">
                    Sample screenshot from GSTBillo guest billing interface
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3: GST vs Non-GST Bill Comparison */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Billing Comparison</span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 mb-3">
            GST Bill vs. Non-GST Bill: Which One Should You Issue?
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Depending on your GST registration status and annual turnover, you should choose either a standard Tax Invoice or a Non-GST Bill of Supply / Retail Cash Memo:
          </p>

          <div className="grid md:grid-cols-2 gap-4 text-sm">
            <div className="border border-blue-200 bg-blue-50/50 p-5 rounded">
              <div className="inline-block px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-semibold rounded mb-2">
                Tax Invoice (GST Bill)
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">For GST-Registered Businesses</h3>
              <ul className="text-xs text-slate-700 space-y-2">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-700 flex-shrink-0 mt-0.5" />
                  <span>Issued by dealers with a valid 15-digit GSTIN.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-700 flex-shrink-0 mt-0.5" />
                  <span>Mandatory when annual turnover exceeds ₹40 Lakh for goods (₹20 Lakh in special states) or ₹20 Lakh for services.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-700 flex-shrink-0 mt-0.5" />
                  <span>Shows exact tax breakdown (CGST+SGST or IGST) and item HSN codes.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-blue-700 flex-shrink-0 mt-0.5" />
                  <span>Enables registered B2B buyers to claim Input Tax Credit on their tax returns.</span>
                </li>
              </ul>
            </div>

            <div className="border border-slate-200 bg-slate-50 p-5 rounded">
              <div className="inline-block px-2 py-0.5 bg-slate-200 text-slate-800 text-xs font-semibold rounded mb-2">
                Non-GST Bill (Bill of Supply / Cash Memo)
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-2">For Unregistered &amp; Small Retailers</h3>
              <ul className="text-xs text-slate-700 space-y-2">
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-slate-700 flex-shrink-0 mt-0.5" />
                  <span>Issued by businesses below the GST threshold or under the Composition Scheme.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-slate-700 flex-shrink-0 mt-0.5" />
                  <span>No GSTIN is required; no tax rate or tax amount can be charged to the buyer.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-slate-700 flex-shrink-0 mt-0.5" />
                  <span>Contains shop name, item details, rates, and total payable amount.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="w-3.5 h-3.5 text-slate-700 flex-shrink-0 mt-0.5" />
                  <span>Serves as a valid legal proof of purchase and payment receipt for retail customers.</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 4: Intra-State vs Inter-State Tax Slabs */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Tax Breakdown</span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 mb-3">
            Understanding Tax Slabs: CGST, SGST, and IGST
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            GST tax calculation depends entirely on whether the sale is happening within your state or across state boundaries:
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="border border-slate-200 p-4 rounded bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm mb-2">1. Intra-State Sale (Same State)</h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                When both the supplier and the customer are located in the same state (e.g. Maharashtra to Maharashtra):
              </p>
              <div className="space-y-1 text-xs text-slate-700">
                <div className="p-2 bg-white border border-slate-200 rounded">
                  <strong>CGST (Central GST):</strong> 50% of the total tax rate goes to the Central Government.
                </div>
                <div className="p-2 bg-white border border-slate-200 rounded">
                  <strong>SGST (State GST):</strong> 50% of the total tax rate goes to the State Government.
                </div>
                <div className="text-[11px] text-slate-500 pt-1">
                  Example: On an 18% tax slab item, 9% CGST and 9% SGST are charged.
                </div>
              </div>
            </div>

            <div className="border border-slate-200 p-4 rounded bg-slate-50">
              <h3 className="font-bold text-slate-900 text-sm mb-2">2. Inter-State Sale (Different State)</h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                When the goods or services are delivered to a customer in another state (e.g. Delhi to Haryana):
              </p>
              <div className="space-y-1 text-xs text-slate-700">
                <div className="p-2 bg-white border border-slate-200 rounded">
                  <strong>IGST (Integrated GST):</strong> 100% of the tax rate is charged as single IGST.
                </div>
                <div className="text-[11px] text-slate-500 pt-1">
                  Example: On an 18% tax slab item, the full 18% is billed as IGST with no CGST or SGST split.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4b: Manual / Handwritten GST Bill Book vs Online */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Manual vs. Digital Billing</span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 mb-3">
            How to Make a GST Bill Manually (Handwritten Bill Book) vs. Online
          </h2>
          <p className="text-sm text-slate-600 mb-5 leading-relaxed">
            A handwritten GST invoice on a printed bill book is legally valid if it follows <Link to="/gst-invoice-format" className="text-blue-700 font-semibold hover:underline">CGST Rule 46 invoice format</Link>, but every field must be written and calculated by hand:
          </p>
          <div className="grid md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded border border-slate-200 bg-slate-50 space-y-2">
              <h3 className="font-bold text-slate-900 text-sm">Making a Handwritten GST Bill Manually</h3>
              <ul className="space-y-1.5 text-slate-700 list-disc list-inside">
                <li>Write a unique consecutive invoice number (Rule 46(b)) and bill date.</li>
                <li>Ensure your shop name, address, and 15-digit GSTIN are pre-printed or stamped.</li>
                <li>Fill customer name, address, and buyer GSTIN (for B2B Input Tax Credit).</li>
                <li>Write item description, HSN code, quantity, rate, and taxable value.</li>
                <li>Manually calculate and split tax into CGST + SGST (same state) or IGST (other state).</li>
                <li>Write the grand total in figures and words, plus your signature.</li>
              </ul>
            </div>
            <div className="p-4 rounded border border-blue-200 bg-blue-50/50 space-y-2">
              <h3 className="font-bold text-slate-900 text-sm">Why Shopkeepers Switch to GSTBillo Online</h3>
              <ul className="space-y-1.5 text-slate-700 list-disc list-inside">
                <li>Zero manual math — CGST, SGST, IGST, and round-off compute automatically.</li>
                <li>No printing cost for physical GST bill books; share PDF bills on WhatsApp.</li>
                <li>Dynamic UPI QR code lets customers scan and pay the exact bill amount.</li>
                <li>Clean A4 PDF or 2-inch / 3-inch thermal receipt ready in 20 seconds.</li>
              </ul>
              <div className="pt-2">
                <Link to="/invoices/new" className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:underline">
                  <span>Try Free Online Bill Maker</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: Common Billing Mistakes */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <div className="flex items-center gap-2 text-amber-700 mb-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">Error Prevention</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            5 Common Billing Mistakes to Avoid
          </h2>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Avoiding these frequent invoice mistakes will keep your billing accurate and help prevent disputes or return mismatches:
          </p>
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

        {/* Section 6: FAQ Accordion */}
        <section className="bg-white border border-slate-200 rounded p-6 sm:p-8 mb-10 shadow-xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">Helpful Answers</span>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1 mb-6">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-slate-200">
            {faqs.map((faq, index) => {
              const isOpen = activeFaq === index;
              return (
                <div key={index} className="py-4">
                  <button
                    onClick={() => toggleFaq(index)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm sm:text-base font-semibold text-slate-900 pr-4">
                      {faq.question}
                    </span>
                    <span className="text-slate-500 flex-shrink-0">
                      {isOpen ? <ChevronUp className="w-5 h-5 text-blue-700" /> : <ChevronDown className="w-5 h-5" />}
                    </span>
                  </button>
                  {isOpen && (
                    <div className="mt-3 text-sm text-slate-600 leading-relaxed pr-6">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* General Information Disclaimer */}
        <section className="bg-slate-100 border border-slate-200 rounded p-5 mb-10 text-xs text-slate-600 leading-relaxed">
          <div className="font-semibold text-slate-800 mb-1 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-slate-500" />
            <span>General Information Notice</span>
          </div>
          <p>
            This guide provides general commercial billing information under Indian Goods and Services Tax (GST) provisions (CBIC Rule 46) and is intended for informational reference only. It does not constitute formal legal, taxation, or accounting advice. GST rules, turnover limits, and HSN requirements are subject to periodic CBIC notifications. Please consult a qualified chartered accountant (CA) or certified tax practitioner for specific compliance or return filing matters.
          </p>
        </section>

        <RelatedGuides currentPath="/gst-bill-kaise-banaye" />

        {/* Final CTA Card */}
        <section className="bg-blue-700 text-white rounded p-8 sm:p-10 text-center shadow-xs">
          <h2 className="text-2xl sm:text-3xl font-bold mb-3 tracking-tight">
            Create Your Bill Now in 20 Seconds
          </h2>
          <p className="text-sm sm:text-base text-blue-100 mb-6 max-w-xl mx-auto leading-relaxed">
            No registration or credit card required. Enter your details, get an automatic tax breakdown, and download or share your invoice immediately.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 bg-white text-blue-700 hover:bg-blue-50 font-semibold px-6 py-3 rounded text-sm transition-colors shadow-xs"
            >
              <span>Create New Bill</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
}
