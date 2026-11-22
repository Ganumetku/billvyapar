import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { 
  Check, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  Printer, 
  Share2, 
  QrCode, 
  ShieldCheck, 
  Lock, 
  Mail, 
  Phone,
  HelpCircle,
  ExternalLink
} from 'lucide-react';

export default function Landing() {
  const [activeFaq, setActiveFaq] = useState(null);
  const [sampleTab, setSampleTab] = useState('a4'); // 'a4' | 'thermal'

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const faqs = [
    {
      question: "Bina account banaye bill bana sakte hain?",
      answer: "Haa. Aapko pehle sign up ya mobile number verify karne ki zaroorat nahi hai. Seedha 'Naya Bill Banayein' par click karke turant bill bana sakte hain aur PDF download kar sakte hain."
    },
    {
      question: "Agar mere paas GST number nahi hai toh kya Non-GST bill ban sakta hai?",
      answer: "Bilkul. Agar aapka GST registration nahi hai ya aap composition scheme me hain, toh aap 'Bill of Supply' ya simple 'Estimate bill' chunein. Isme bina GST calculate kiye seedha raseed ban jaati hai."
    },
    {
      question: "Kya PDF bill par GSTBillo ka watermark aata hai?",
      answer: "Nahi. Bill par koi background watermark, bada advertisement ya watermark logo nahi lagta. Aapka bill bilkul clean aur professional format me nikalta hai."
    },
    {
      question: "Customer ke WhatsApp par bill kaise bhejte hain?",
      answer: "Bill banane ke baad 'Save & WhatsApp' dabayein. Agar aapne customer ka 10-digit mobile number dala hai, toh seedha unki WhatsApp chat khul jayegi jisme bill ka hisab aur invoice link pehle se likha hoga."
    },
    {
      question: "Bill par UPI QR code kaise aayega?",
      answer: "Aap apne dukaan ka UPI ID (jaise PhonePe, Google Pay ya Paytm UPI VPA) likhein. Bill ke niche payment QR code apne aap ban jata hai. Customer apne phone se scan karke seedha aapke bank account me payment kar sakta hai."
    },
    {
      question: "Mera data kahan save hota hai?",
      answer: "Jab tak aap account nahi banate, aapka data aapke phone ya computer ke browser storage me rehta hai. Jab aap apna free account register karte hain, tab aapka data secure encrypted cloud database me sync ho jata hai taaki phone badalne par bhi records safe rahein."
    }
  ];

  // Schema.org Structured Data
  const landingSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "GSTBillo",
        "alternateName": "GST Bill Maker",
        "url": "https://gstbillo.com",
        "image": "https://gstbillo.com/og-image.png",
        "operatingSystem": "Web Browser, Android, iOS, Windows, macOS",
        "applicationCategory": "BusinessApplication",
        "offers": {
          "@type": "Offer",
          "price": "0",
          "priceCurrency": "INR"
        },
        "description": "Dukaan aur vyapar ke liye free online GST bill maker aur invoice generator software. Fast billing, WhatsApp share, dynamic UPI QR code, aur zero watermark."
      },
      {
        "@type": "Organization",
        "name": "GSTBillo",
        "url": "https://gstbillo.com",
        "logo": "https://gstbillo.com/og-image.png",
        "contactPoint": {
          "@type": "ContactPoint",
          "email": "developertechx@gmail.com",
          "contactType": "customer support",
          "areaServed": "IN"
        }
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://gstbillo.com/"
          }
        ]
      },
      {
        "@type": "FAQPage",
        "mainEntity": faqs.map(faq => ({
          "@type": "Question",
          "name": faq.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": faq.answer
          }
        }))
      }
    ]
  };

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
      <SEO 
        title="GSTBillo - Free GST Bill Maker &amp; Invoice Generator"
        description="GST bill kaise banaye? GSTBillo par 20 second me free GST &amp; Non-GST bill banayein. WhatsApp share, UPI QR code, zero watermark. Free Vyapar alternative."
        canonicalUrl="https://gstbillo.com/"
        schemaData={landingSchema}
      />

      {/* 1. Top Announcement Bar */}
      <div className="bg-slate-100 border-b border-slate-200 text-slate-700 text-xs py-2 px-4 text-center">
        <span>Indian dukandaaron aur vyapariyon ke liye 1 saal ka free billing access. Bina signup ke turant bill banayein.</span>
      </div>

      {/* 2. Hero Section */}
      <section className="bg-white border-b border-slate-200 pt-10 pb-16 md:pt-16 md:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
            
            {/* Left Column: Headline & Action */}
            <div className="lg:col-span-7 space-y-6">
              
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-xs font-semibold">
                <span>Free GST &amp; Non-GST Bill Maker</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
                Dukaan aur vyapar ke liye seedha aur aasan GST Bill Maker
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Sirf 20 second me bill banayein. WhatsApp par seedha bhejein ya print nikalein. Koi software install karne ya account banane ki zaroorat nahi.
              </p>

              {/* Primary Call to Action */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/invoices/new"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base rounded-lg transition-colors shadow-xs min-h-[48px]"
                >
                  <span>Naya Bill Banayein</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#sample-bill"
                  className="inline-flex items-center justify-center px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm rounded-lg border border-slate-200 transition-colors min-h-[48px]"
                >
                  Sample Bill Dekhein
                </a>
              </div>

              {/* Plain Trust Badges (No Emojis, No Fake Numbers) */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-y-2 gap-x-6 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Zero watermark</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Seedha WhatsApp share</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Bill par UPI QR code</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>2-inch thermal POS print</span>
                </div>
              </div>

            </div>

            {/* Right Column: Authentic Clean Sample Bill Card */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5 sm:p-6 text-xs font-sans text-slate-800 space-y-4">
                
                {/* Invoice Top Bar */}
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      TAX INVOICE
                    </span>
                    <div className="font-bold text-sm text-slate-900 mt-1.5">Ganesh Kirana &amp; General Store</div>
                    <div className="text-slate-500 text-[11px]">GSTIN: 27AAAAA0000A1Z5</div>
                    <div className="text-slate-500 text-[11px]">Market Yard, Pune, Maharashtra (27)</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-slate-900">#INV-001</div>
                    <div className="text-slate-500 text-[11px]">Date: 23-Nov-2026</div>
                  </div>
                </div>

                {/* Billed To Customer */}
                <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Customer (Billed To)</div>
                  <div className="font-semibold text-slate-900">Sharma Traders</div>
                  <div className="text-slate-500 text-[11px]">Phone: +91 98765 43210 • Pune, MH</div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-center">Qty</th>
                      <th className="py-1 text-right">Rate</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="py-1.5 font-medium text-slate-900">Basmati Rice (5kg)</td>
                      <td className="py-1.5 text-center">2 Pcs</td>
                      <td className="py-1.5 text-right">₹450</td>
                      <td className="py-1.5 text-right font-medium">₹900.00</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-medium text-slate-900">Sunflower Oil (1L)</td>
                      <td className="py-1.5 text-center">3 Pcs</td>
                      <td className="py-1.5 text-right">₹160</td>
                      <td className="py-1.5 text-right font-medium">₹480.00</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-medium text-slate-900">Tata Salt (1kg)</td>
                      <td className="py-1.5 text-center">5 Pcs</td>
                      <td className="py-1.5 text-right">₹28</td>
                      <td className="py-1.5 text-right font-medium">₹140.00</td>
                    </tr>
                  </tbody>
                </table>

                {/* Tax Breakdown & Grand Total */}
                <div className="border-t border-slate-200 pt-2 space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Value:</span>
                    <span>₹1,520.00</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST (2.5%):</span>
                    <span>₹34.50</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST (2.5%):</span>
                    <span>₹34.50</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-200">
                    <span>Grand Total:</span>
                    <span className="text-blue-800">₹1,589.00</span>
                  </div>
                </div>

                {/* UPI QR Payment Block */}
                <div className="bg-slate-50 p-2.5 rounded border border-slate-200 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-[10px] font-bold uppercase text-slate-600">Scan &amp; Pay via UPI</div>
                    <div className="text-[11px] font-mono text-slate-800">UPI: ganesh@okhdfcbank</div>
                    <div className="text-[10px] text-slate-600">PhonePe • GPay • Paytm</div>
                  </div>
                  <div className="w-12 h-12 bg-white border border-slate-300 rounded flex items-center justify-center p-1 shrink-0">
                    <QrCode className="w-9 h-9 text-slate-800" />
                  </div>
                </div>

                <div className="text-center text-[10px] text-slate-600 pt-1">
                  Computer generated bill • Valid without signature
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 3. How It Works (3 Short Numbered Steps) */}
      <section id="how-it-works" className="py-14 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
          
          <div className="text-left space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              3 aasan steps me bill banayein
            </h2>
            <p className="text-slate-600 text-sm">
              Bill banayein, WhatsApp par bhejein, ho gaya. Kisi training ki zaroorat nahi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">Step 1</div>
              <h3 className="text-base font-bold text-slate-900">Dukaan aur Customer details daalein</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Apna business naam aur customer ka naam/phone likhein. GST number ho toh daalein, nahi toh seedha Non-GST chunein.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">Step 2</div>
              <h3 className="text-base font-bold text-slate-900">Items aur Rate jodein</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Samaan ka naam, quantity aur rate likhein. CGST, SGST ya IGST tax rate ke hisab se apne aap calculate ho jayega.
              </p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
              <div className="text-xs font-bold text-blue-700 uppercase tracking-wider">Step 3</div>
              <h3 className="text-base font-bold text-slate-900">WhatsApp karein ya Print nikalein</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Ek click me customer ke phone par PDF bill WhatsApp ho jayega ya thermal POS printer se raseed print kar lijiye.
              </p>
            </div>

          </div>

          <div className="pt-2 text-left">
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm rounded-lg transition-colors"
            >
              <span>Abhi Naya Bill Banayein</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </section>

      {/* 4. Sample Bill Preview (Real PDF & Thermal formats) */}
      <section id="sample-bill" className="py-14 bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
          
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Aapka bill kaisa dikhega
            </h2>
            <p className="text-slate-600 text-sm">
              Clean aur professional design, bina kisi watermark ke. Dono formats available hain:
            </p>
          </div>

          {/* Format Selector Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              onClick={() => setSampleTab('a4')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${sampleTab === 'a4' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              Standard A4 GST Tax Invoice
            </button>
            <button
              onClick={() => setSampleTab('thermal')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${sampleTab === 'thermal' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              2-inch Thermal POS Receipt
            </button>
          </div>

          {/* Sample Render: A4 Invoice */}
          {sampleTab === 'a4' && (
            <div className="max-w-3xl mx-auto bg-white border border-slate-300 rounded-lg p-6 sm:p-8 space-y-6 shadow-xs text-xs text-slate-800">
              
              <div className="flex flex-col sm:flex-row justify-between border-b border-slate-200 pb-4 gap-4">
                <div>
                  <span className="text-xs font-bold text-blue-800 uppercase bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    TAX INVOICE
                  </span>
                  <div className="font-bold text-base text-slate-900 mt-2">Ganesh Enterprises Pvt Ltd</div>
                  <div className="text-slate-500">GSTIN: 27AAAAA0000A1Z5</div>
                  <div className="text-slate-500">Address: Shop No. 4, Market Yard, Pune, Maharashtra (27)</div>
                  <div className="text-slate-500">Email: sales@ganeshenterprises.in • Phone: +91 8433877355</div>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <div className="font-mono font-bold text-slate-900 text-sm">Invoice #: INV-2026-089</div>
                  <div className="text-slate-500">Date: 23-Nov-2026</div>
                  <div className="text-slate-500">Due Date: Immediate / On Delivery</div>
                  <div className="text-slate-500">Place of Supply: Maharashtra (27)</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3 rounded border border-slate-200">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Billed To (Customer)</div>
                  <div className="font-bold text-slate-900 text-xs">Sharma Wholesale Traders</div>
                  <div className="text-slate-600">GSTIN: 27BBBBB1111B1Z2</div>
                  <div className="text-slate-500">Hadapsar Industrial Estate, Pune, Maharashtra</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-500">Payment Status</div>
                  <div className="text-emerald-700 font-bold">Paid in Full via UPI</div>
                  <div className="text-slate-500">UTR / Ref: 421876543210</div>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-600 font-bold bg-slate-100">
                    <th className="p-2">#</th>
                    <th className="p-2">Item Description</th>
                    <th className="p-2">HSN</th>
                    <th className="p-2 text-center">Qty</th>
                    <th className="p-2 text-right">Rate</th>
                    <th className="p-2 text-right">Taxable</th>
                    <th className="p-2 text-right">GST</th>
                    <th className="p-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="p-2 font-mono">1</td>
                    <td className="p-2 font-medium text-slate-900">Premium Basmati Rice (5kg Bag)</td>
                    <td className="p-2 text-slate-600">1006</td>
                    <td className="p-2 text-center">10 Pcs</td>
                    <td className="p-2 text-right">₹400.00</td>
                    <td className="p-2 text-right">₹4,000.00</td>
                    <td className="p-2 text-right">5%</td>
                    <td className="p-2 text-right font-medium">₹4,200.00</td>
                  </tr>
                  <tr>
                    <td className="p-2 font-mono">2</td>
                    <td className="p-2 font-medium text-slate-900">Refined Sunflower Oil (15L Tin)</td>
                    <td className="p-2 text-slate-600">1512</td>
                    <td className="p-2 text-center">2 Pcs</td>
                    <td className="p-2 text-right">₹1,800.00</td>
                    <td className="p-2 text-right">₹3,600.00</td>
                    <td className="p-2 text-right">5%</td>
                    <td className="p-2 text-right font-medium">₹3,780.00</td>
                  </tr>
                </tbody>
              </table>

              {/* Totals & UPI Section */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2 border-t border-slate-200">
                <div className="sm:col-span-7 space-y-2">
                  <div className="text-[11px] text-slate-600">
                    <span className="font-bold text-slate-800">Amount in Words: </span>
                    Seven Thousand Nine Hundred Eighty Rupees Only
                  </div>
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 space-y-1">
                    <div className="text-[10px] font-bold uppercase text-slate-500">Bank Details</div>
                    <div className="text-slate-700">State Bank of India • A/c: 38290192831 • IFSC: SBIN0001234</div>
                  </div>
                </div>

                <div className="sm:col-span-5 space-y-1.5 text-right">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Amount:</span>
                    <span>₹7,600.00</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST (2.5%):</span>
                    <span>₹190.00</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST (2.5%):</span>
                    <span>₹190.00</span>
                  </div>
                  <div className="flex justify-between font-bold text-sm text-slate-900 pt-1 border-t border-slate-300">
                    <span>Total Amount:</span>
                    <span className="text-blue-800">₹7,980.00</span>
                  </div>
                </div>
              </div>

              {/* Bottom Signatory */}
              <div className="flex items-end justify-between border-t border-slate-200 pt-4">
                <div className="text-[10px] text-slate-600">
                  This is a computer generated invoice generated via GSTBillo (https://gstbillo.com).
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-600">For Ganesh Enterprises Pvt Ltd</div>
                  <div className="h-8"></div>
                  <div className="font-semibold text-slate-800 text-[11px]">Authorized Signatory</div>
                </div>
              </div>

            </div>
          )}

          {/* Sample Render: Thermal Receipt */}
          {sampleTab === 'thermal' && (
            <div className="max-w-xs mx-auto bg-white border border-slate-300 rounded p-4 font-mono text-[11px] text-slate-900 space-y-3 shadow-xs">
              <div className="text-center space-y-0.5 border-b border-dashed border-slate-300 pb-2">
                <div className="font-bold text-xs uppercase">Ganesh Kirana Store</div>
                <div className="text-[10px] text-slate-500">Market Yard, Pune • Ph: 8433877355</div>
                <div className="text-[10px] text-slate-500">GSTIN: 27AAAAA0000A1Z5</div>
                <div className="font-bold text-[10px] mt-1">RETAIL TAX INVOICE</div>
              </div>

              <div className="text-[10px] text-slate-600 space-y-0.5">
                <div className="flex justify-between">
                  <span>Bill: #001</span>
                  <span>23-Nov-2026 14:30</span>
                </div>
                <div>Customer: Cash / Retail</div>
              </div>

              <div className="border-t border-b border-dashed border-slate-300 py-1.5 space-y-1">
                <div className="flex justify-between font-bold text-[10px]">
                  <span>Item</span>
                  <span>Qty</span>
                  <span>Amt</span>
                </div>
                <div className="flex justify-between text-slate-800">
                  <span>Basmati Rice (5kg)</span>
                  <span>1</span>
                  <span>₹450.00</span>
                </div>
                <div className="flex justify-between text-slate-800">
                  <span>Sunflower Oil (1L)</span>
                  <span>2</span>
                  <span>₹320.00</span>
                </div>
                <div className="flex justify-between text-slate-800">
                  <span>Tata Salt (1kg)</span>
                  <span>2</span>
                  <span>₹56.00</span>
                </div>
              </div>

              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹826.00</span>
                </div>
                <div className="flex justify-between text-slate-600 text-[10px]">
                  <span>CGST + SGST (5%):</span>
                  <span>₹38.50</span>
                </div>
                <div className="flex justify-between font-bold text-xs pt-1 border-t border-slate-300">
                  <span>GRAND TOTAL:</span>
                  <span>₹864.50</span>
                </div>
              </div>

              <div className="text-center pt-2 border-t border-dashed border-slate-300 text-[10px] text-slate-500 space-y-0.5">
                <div>Paid via UPI QR Code</div>
                <div>Thank you! Phir zaroor aayein.</div>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* 5. Short Feature List (Only real existing features) */}
      <section id="features" className="py-14 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
          
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Dukaan ke liye zaroori sabhi features
            </h2>
            <p className="text-slate-600 text-sm">
              Faltu ke jhanjhat ke bina, sirf wahi cheezein jo aapko roz billing me chahiye:
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">GST aur Non-GST dono bills</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tax Invoice, Bill of Supply ya kachha estimate quotation — aapki dukaan ke hisab se jo chahiye wahi bill banayein.
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Seedha WhatsApp par bhejein</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Customer ka phone number save kiye bina 1-click me unke WhatsApp par formatted bill aur PDF invoice chala jata hai.
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Bill par UPI QR code</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Apna UPI ID profile me daalein. Har bill ke niche scan-and-pay QR code apne aap banta hai taaki customer turant payment kare.
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Thermal Printer Support (POS)</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Counter billing ke liye 2-inch aur 3-inch thermal printer se turant slip nikalne ka option har invoice me available hai.
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Auto CGST, SGST aur IGST calculation</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                State code ke hisab se system apne aap intra-state (50%/50% split) ya inter-state (IGST) tax jod deta hai. Galti ka chance zero.
              </p>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-700" />
                <h3 className="font-bold text-sm text-slate-900">Stock aur Khata Management</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Item list me stock balance aur low-stock alert dekhein. Customer directory me har party ka bacha hua udhaar track karein.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* 6. Frequently Asked Questions */}
      <section id="faq" className="py-14 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
          
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Aksar pooche jaane wale sawaal (FAQ)
            </h2>
            <p className="text-slate-600 text-sm">
              GSTBillo ke baare me dukandaaron ke zaroori sawaal aur seedhe jawaab:
            </p>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {faqs.map((faq, idx) => (
              <div key={idx} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full flex items-center justify-between text-left font-semibold text-slate-900 hover:text-blue-700 text-sm sm:text-base transition-colors"
                >
                  <span>{faq.question}</span>
                  {activeFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-blue-700 shrink-0 ml-2" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-600 shrink-0 ml-2" />
                  )}
                </button>
                {activeFaq === idx && (
                  <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {faq.answer}
                  </p>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 7. Trust & Security Section (Real Information Only) */}
      <section className="py-14 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
          
          <div className="space-y-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Bharosa aur Data Security
            </h2>
            <p className="text-slate-600 text-sm">
              Aapka business data sirf aapka hai. Hum koi jhoothe claims ya fake ratings nahi dikhate.
            </p>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4 text-xs text-slate-700 leading-relaxed">
            <div>
              <span className="font-bold text-slate-900 text-sm block mb-1">Data Storage &amp; Privacy</span>
              <p>
                Jab aap guest mode me bill banate hain, data sirf aapke local browser storage me rehta hai. Jab aap free account banate hain, tab data secure PostgreSQL cloud server par Row-Level Security (RLS) ke saath isolate karke save hota hai. Kisi dusre user ya third party ko aapke bills dekhne ki permission nahi hoti.
              </p>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <span className="font-bold text-slate-900 text-sm block mb-1">Direct Developer &amp; Customer Support</span>
              <p>
                Agar bill banane me koi dikkat aaye ya koi naya feature chahiye, toh aap seedha support par connect kar sakte hain:
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs">
                <a 
                  href="mailto:developertechx@gmail.com" 
                  className="inline-flex items-center gap-1.5 text-blue-700 hover:underline font-semibold"
                >
                  <Mail className="w-3.5 h-3.5" /> developertechx@gmail.com
                </a>
                <Link 
                  to="/contact" 
                  className="inline-flex items-center gap-1.5 text-blue-700 hover:underline font-semibold"
                >
                  <Phone className="w-3.5 h-3.5" /> Support Form &amp; WhatsApp Support
                </Link>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3 flex flex-wrap gap-4 text-xs text-slate-500">
              <Link to="/privacy-policy" className="hover:text-blue-700 underline">Privacy Policy</Link>
              <Link to="/terms-of-use" className="hover:text-blue-700 underline">Terms of Use</Link>
              <span>Made in India for Indian Small Businesses &amp; Retailers</span>
            </div>
          </div>

        </div>
      </section>

      {/* 8. Bottom Action Banner */}
      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Apna pehla GST bill abhi banayein
          </h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            Bina registration, bina download. Seedha bill banayein aur customer ko WhatsApp karein.
          </p>
          <div className="pt-2">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base rounded-lg transition-colors shadow-xs min-h-[48px]"
            >
              <span>Naya Bill Banayein</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
