import React, { useState, useEffect } from 'react';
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
  Clock,
  Sparkles,
  Globe
} from 'lucide-react';

export default function Landing() {
  const [lang, setLang] = useState('en');
  const [activeFaq, setActiveFaq] = useState(null);
  const [sampleTab, setSampleTab] = useState('a4'); // 'a4' | 'thermal'

  useEffect(() => {
    try {
      const saved = localStorage.getItem('gstbillo_lang');
      if (saved === 'hi' || saved === 'en') {
        setLang(saved);
      }
    } catch (e) {}

    const handleLangEvent = (e) => {
      if (e.detail?.lang && (e.detail.lang === 'en' || e.detail.lang === 'hi')) {
        setLang(e.detail.lang);
      }
    };
    window.addEventListener('gstbillo_lang_change', handleLangEvent);
    return () => window.removeEventListener('gstbillo_lang_change', handleLangEvent);
  }, []);

  const switchLanguage = (newLang) => {
    setLang(newLang);
    try {
      localStorage.setItem('gstbillo_lang', newLang);
    } catch (e) {}
    window.dispatchEvent(new CustomEvent('gstbillo_lang_change', { detail: { lang: newLang } }));
  };

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  // Structured Dictionary for English and Devanagari Hindi
  const content = {
    en: {
      banner: "Free billing access for Indian retail shops and small businesses. Create bills without signup.",
      nav: {
        steps: "How It Works",
        sample: "Sample Bill",
        features: "Features",
        faq: "FAQ",
        cta: "Create New Bill",
        login: "Sign In"
      },
      hero: {
        badge: "Fast 20-Second Billing",
        h1: "Simple and Fast GST Bill Maker for Indian Businesses",
        sub: "Create clean GST and Non-GST bills in 20 seconds. Share directly to customer WhatsApp or print on thermal receipt printers. No software installation or mandatory account required.",
        ctaPrimary: "Create New Bill (No Signup)",
        ctaSecondary: "View Sample Bill",
        points: [
          "Zero watermark",
          "Direct WhatsApp share",
          "Dynamic UPI QR code",
          "2-inch thermal POS print"
        ]
      },
      stepsSection: {
        heading: "GST bill kaise banaye? 3 Simple Steps",
        subheading: "Create and share a tax-compliant bill in under a minute.",
        steps: [
          {
            number: "1",
            title: "Enter Business Details",
            desc: "Add your shop name, phone number, address, and GSTIN. If you do not have a GST number, simply choose Non-GST mode."
          },
          {
            number: "2",
            title: "Add Customer & Items",
            desc: "Select or type customer details, add products with quantity, and pick the tax slab (0%, 5%, 12%, 18%, 28%). Tax splits automatically."
          },
          {
            number: "3",
            title: "Download, Print, or WhatsApp",
            desc: "Download a clean A4 PDF, print on a Bluetooth thermal printer, or send an invoice link directly to the customer's WhatsApp."
          }
        ]
      },
      sampleSection: {
        badge: "Real Invoice Preview",
        heading: "Sample Invoices Generated on GSTBillo",
        subheading: "See the exact output format your customers will receive.",
        tabA4: "Standard A4 Tax Invoice",
        tabThermal: "2-Inch Thermal Receipt (58mm)"
      },
      featuresSection: {
        badge: "Built for Counter Sales",
        heading: "Essential Features for Daily Counter Billing",
        subheading: "Designed for small retail counters, distributors, and service providers.",
        list: [
          {
            title: "GST & Non-GST Billing",
            desc: "Issue legal tax invoices with HSN codes or simple cash estimates for retail sales without tax."
          },
          {
            title: "Instant WhatsApp Share",
            desc: "Send PDF invoices and payment totals directly to your customer's WhatsApp with one click."
          },
          {
            title: "Dynamic UPI Payment QR Code",
            desc: "Prints your PhonePe, Google Pay, or Paytm QR code on the bill with the exact total amount."
          },
          {
            title: "Thermal POS Printer Ready",
            desc: "Supports 58mm (2-inch) and 80mm (3-inch) ESC/POS thermal receipt printers via USB or Bluetooth."
          },
          {
            title: "Automatic Tax Calculation",
            desc: "Automatically splits CGST and SGST for sales inside your state, and applies IGST for other states."
          },
          {
            title: "Inventory & Customer Ledger",
            desc: "Track product stock alerts and record customer credit (Khata / Udhaar) in one secure place."
          }
        ]
      },
      faqSection: {
        badge: "Common Questions",
        heading: "Frequently Asked Questions",
        items: [
          {
            question: "GST bill kaise banaye?",
            answer: "Click 'Create New Bill', enter your business details, add the customer name, add products with their applicable GST rate, and click Save. You can download the A4 PDF or send it straight to the customer's WhatsApp."
          },
          {
            question: "Can I create bills without creating an account?",
            answer: "Yes. You can start creating bills immediately without signing up. Your data is stored safely in your browser. When you create a free account, your data syncs securely to the cloud."
          },
          {
            question: "Can I make bills if I do not have a GST number?",
            answer: "Yes. Select the Non-GST option to generate a standard retail cash memo or Bill of Supply with zero tax calculation."
          },
          {
            question: "Is there any watermark on the generated PDF?",
            answer: "No. Invoices generated on GSTBillo have zero watermarks, zero background logos, and zero promotional advertisements."
          },
          {
            question: "How does the UPI QR code work?",
            answer: "Enter your UPI VPA (such as your PhonePe, Google Pay, or Paytm ID) in your business profile. A dynamic QR code with the exact bill amount prints automatically on the invoice."
          },
          {
            question: "How is my business data stored?",
            answer: "Guest data remains stored in your local browser. Registered accounts are securely encrypted and backed up in our enterprise database. We never sell or share your customer data."
          }
        ]
      },
      trustSection: {
        heading: "Safe and Reliable Billing for Indian Retailers",
        dataTitle: "Data Storage & Privacy",
        dataDesc: "Guest data remains strictly in your local device browser. Registered business records are backed up securely in enterprise cloud databases with TLS encryption. We do not sell or monetize your transaction data.",
        contactTitle: "Need Help?",
        contactDesc: "Our team is available to assist you with printer setup, GST slabs, and daily billing questions.",
        email: "developertechx@gmail.com",
        ctaBannerHeading: "Start Creating Free GST Bills Today",
        ctaBannerSub: "No registration fee. No credit card required. Works on any phone, tablet, or PC."
      }
    },
    hi: {
      banner: "भारतीय दुकानदारों और छोटे व्यापारियों के लिए 1 साल का फ्री बिलिंग एक्सेस। बिना साइनअप के तुरंत बिल बनाएं।",
      nav: {
        steps: "कैसे काम करता है",
        sample: "सैंपल बिल",
        features: "सुविधाएं",
        faq: "सवाल-जवाब",
        cta: "नया बिल बनाएं",
        login: "लॉग इन"
      },
      hero: {
        badge: "20 सेकंड में तेज़ बिलिंग",
        h1: "भारतीय व्यापारियों और दुकानदारों के लिए सरल और तेज़ जीएसटी बिल मेकर",
        sub: "20 सेकंड में साफ और कानूनी जीएसटी एवं नॉन-जीएसटी बिल बनाएं। सीधे ग्राहक के व्हाट्सएप पर भेजें या थर्मल प्रिंटर से रसीद निकालें। कोई सॉफ्टवेयर डाउनलोड या अनिवार्य अकाउंट जरूरी नहीं।",
        ctaPrimary: "नया बिल बनाएं (बिना साइनअप)",
        ctaSecondary: "सैंपल बिल देखें",
        points: [
          "जीरो वॉटरमार्क",
          "सीधा व्हाट्सएप शेयर",
          "डायनामिक यूपीआई क्यूआर कोड",
          "2-इंच थर्मल प्रिंटर सपोर्ट"
        ]
      },
      stepsSection: {
        heading: "GST bill kaise banaye? 3 Simple Steps",
        subheading: "1 मिनट से कम समय में टैक्स-मान्य बिल बनाएं और शेयर करें।",
        steps: [
          {
            number: "1",
            title: "व्यापार की जानकारी डालें",
            desc: "अपनी दुकान का नाम, पता, फोन नंबर और जीएसटी नंबर (GSTIN) भरें। यदि जीएसटी नंबर नहीं है, तो नॉन-जीएसटी मोड चुनें।"
          },
          {
            number: "2",
            title: "ग्राहक और सामान जोड़ें",
            desc: "ग्राहक का नाम लिखें, सामान और मात्रा दर्ज करें और सही टैक्स स्लैब चुनें। टैक्स का विभाजन अपने आप हो जाता है।"
          },
          {
            number: "3",
            title: "डाउनलोड करें, प्रिंट करें या व्हाट्सएप भेजें",
            desc: "साफ ए4 पीडीएफ डाउनलोड करें, ब्लूटूथ थर्मल प्रिंटर से रसीद निकालें, या ग्राहक के व्हाट्सएप पर सीधे इनवॉइस भेजें।"
          }
        ]
      },
      sampleSection: {
        badge: "असली इनवॉइस प्रीव्यू",
        heading: "जीएसटीबिल्लो द्वारा तैयार किए गए सैंपल इनवॉइस",
        subheading: "देखें कि आपके ग्राहकों को किस प्रकार का साफ बिल प्राप्त होगा।",
        tabA4: "स्टैंडर्ड ए4 टैक्स इनवॉइस",
        tabThermal: "2-इंच थर्मल रसीद (58mm)"
      },
      featuresSection: {
        badge: "काउंटर बिक्री के लिए निर्मित",
        heading: "दैनिक काउंटर बिलिंग के लिए आवश्यक सुविधाएं",
        subheading: "छोटे खुदरा काउंटर, वितरकों और सेवा प्रदाताओं के लिए खास तौर पर तैयार।",
        list: [
          {
            title: "जीएसटी और नॉन-जीएसटी बिलिंग",
            desc: "एचएसएन कोड के साथ टैक्स इनवॉइस बनाएं या बिना टैक्स वाली खुदरा बिक्री के लिए सामान्य कच्चा बिल बनाएं।"
          },
          {
            title: "तुरंत व्हाट्सएप शेयर",
            desc: "एक क्लिक में ग्राहक के व्हाट्सएप नंबर पर पीडीएफ इनवॉइस और बिल राशि सीधे भेजें।"
          },
          {
            title: "डायनामिक यूपीआई पेमेंट क्यूआर कोड",
            desc: "बिल पर आपका फोनपे, गूगल पे या पेटीएम क्यूआर कोड सही कुल राशि के साथ अपने आप छप जाता है।"
          },
          {
            title: "थर्मल पीओएस प्रिंटर सपोर्ट",
            desc: "यूएसबी या ब्लूटूथ के जरिए 58mm (2-इंच) और 80mm (3-इंच) थर्मल रसीद प्रिंटर के अनुकूल।"
          },
          {
            title: "स्वचालित टैक्स गणना",
            desc: "राज्य के भीतर बिक्री पर सीजीएसटी और एसजीएसटी, तथा अन्य राज्यों के लिए आईजीएसटी स्वतः लागू होता है।"
          },
          {
            title: "स्टॉक और ग्राहक खाता (उधार)",
            desc: "कम स्टॉक की चेतावनी देखें और ग्राहक उधारी का हिसाब एक सुरक्षित जगह पर रखें।"
          }
        ]
      },
      faqSection: {
        badge: "सामान्य प्रश्न",
        heading: "अक्सर पूछे जाने वाले सवाल",
        items: [
          {
            question: "GST bill kaise banaye?",
            answer: "'नया बिल बनाएं' पर क्लिक करें, अपनी दुकान की जानकारी भरें, ग्राहक और सामान का नाम टैक्स दर के साथ डालें और सेव करें। आप पीडीएफ डाउनलोड कर सकते हैं या सीधे व्हाट्सएप पर भेज सकते हैं।"
          },
          {
            question: "क्या बिना अकाउंट बनाए बिल बना सकते हैं?",
            answer: "हाँ। आप बिना साइनअप किए तुरंत बिल बनाना शुरू कर सकते हैं। आपका डेटा आपके ब्राउज़र में सुरक्षित रहता है। फ्री अकाउंट बनाने पर आपका डेटा क्लाउड में सिंक हो जाता है।"
          },
          {
            question: "अगर मेरे पास जीएसटी नंबर नहीं है तो क्या बिल बन सकता है?",
            answer: "हाँ। नॉन-जीएसटी विकल्प चुनकर आप बिना टैक्स का सामान्य खुदरा कैश मेमो या बिल ऑफ सप्लाई बना सकते हैं।"
          },
          {
            question: "क्या पीडीएफ बिल पर कोई वॉटरमार्क आता है?",
            answer: "नहीं। जीएसटीबिल्लो पर बनने वाले हर बिल पर कोई वॉटरमार्क, बैकग्राउंड लोगो या विज्ञापन नहीं होता।"
          },
          {
            question: "बिल पर यूपीआई क्यूआर कोड कैसे काम करता है?",
            answer: "अपनी दुकान का यूपीआई आईडी (फोनपे, गूगल पे या पेटीएम) दर्ज करें। बिल पर सही राशि का डायनामिक क्यूआर कोड अपने आप छप जाता है।"
          },
          {
            question: "मेरा डेटा कहाँ और कैसे सुरक्षित रहता है?",
            answer: "अनरजिस्टर्ड डेटा आपके ब्राउज़र में सुरक्षित रहता है। रजिस्टर्ड अकाउंट का डेटा हमारे एन्क्रिप्टेड क्लाउड डेटाबेस में सुरक्षित रहता है। हम आपका डेटा किसी तीसरे पक्ष को नहीं बेचते।"
          }
        ]
      },
      trustSection: {
        heading: "भारतीय खुदरा व्यापारियों के लिए सुरक्षित और विश्वसनीय बिलिंग",
        dataTitle: "डेटा सुरक्षा और गोपनीयता",
        dataDesc: "अनरजिस्टर्ड डेटा पूरी तरह आपके डिवाइस ब्राउज़र में रहता है। रजिस्टर्ड डेटाबेस रिकॉर्ड टीएलएस एन्क्रिप्शन के साथ एंटरप्राइज क्लाउड सर्वर पर बैकअप होते हैं।",
        contactTitle: "सहायता चाहिए?",
        contactDesc: "हमारी टीम प्रिंटर सेटअप, टैक्स स्लैब और दैनिक बिलिंग प्रश्नों में आपकी सहायता के लिए उपलब्ध है।",
        email: "developertechx@gmail.com",
        ctaBannerHeading: "आज ही अपना फ्री जीएसटी बिल बनाएं",
        ctaBannerSub: "कोई पंजीकरण शुल्क नहीं। क्रेडिट कार्ड की आवश्यकता नहीं। किसी भी फोन या कंप्यूटर पर चलता है।"
      }
    }
  };

  const t = content[lang] || content.en;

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
        "featureList": [
          "20-Second Fast Billing with Live Invoice Preview",
          "GST & Non-GST Invoicing with Auto Tax Split",
          "Instant WhatsApp Share and PDF Download",
          "Dynamic UPI Payment QR Code on Invoices",
          "Thermal POS 2-inch and 3-inch Print Support",
          "Zero Watermark on Generated Invoices"
        ]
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
        "mainEntity": t.faqSection.items.map(faq => ({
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
        title="GSTBillo - Free GST Bill Maker & Invoice Generator"
        description="GST bill kaise banaye? GSTBillo par 20 second me free GST & Non-GST bill banayein. WhatsApp share, UPI QR code, zero watermark. Free Vyapar alternative."
        canonicalUrl="https://gstbillo.com/"
        schemaData={landingSchema}
      />

      {/* Top Banner */}
      <div className="bg-slate-100 border-b border-slate-200 text-slate-700 text-xs py-2 px-4 text-center">
        <span>{t.banner}</span>
      </div>

      {/* Hero Section with Language Toggle Header Bar */}
      <section className="bg-white border-b border-slate-200 pt-6 pb-16 md:pt-10 md:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          {/* Sub Header Navigation & Language Toggle */}
          <div className="flex items-center justify-between pb-8 mb-8 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">Billing Language:</span>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => switchLanguage('en')}
                  className={`px-3 py-1 rounded transition-colors ${lang === 'en' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => switchLanguage('hi')}
                  className={`px-3 py-1 rounded transition-colors ${lang === 'hi' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  हिंदी
                </button>
              </div>
            </div>

            <nav className="flex items-center space-x-4 sm:space-x-6 text-xs font-medium text-slate-600">
              <a href="#how-it-works" className="hover:text-blue-700 transition-colors">{t.nav.steps}</a>
              <a href="#sample-bill" className="hover:text-blue-700 transition-colors">{t.nav.sample}</a>
              <a href="#features" className="hover:text-blue-700 transition-colors">{t.nav.features}</a>
              <a href="#faq" className="hover:text-blue-700 transition-colors">{t.nav.faq}</a>
            </nav>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
            
            {/* Left Column: Hero Text & CTAs */}
            <div className="lg:col-span-7 space-y-6">
              
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-md text-xs font-semibold">
                <span>{t.hero.badge}</span>
              </div>

              {/* Single English H1 (SEO requirement) */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
                {t.hero.h1}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {t.hero.sub}
              </p>

              {/* Primary Action Button */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/invoices/new"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base rounded-lg transition-colors shadow-xs min-h-[48px]"
                >
                  <span>{t.hero.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#sample-bill"
                  className="inline-flex items-center justify-center px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm rounded-lg border border-slate-200 transition-colors min-h-[48px]"
                >
                  {t.hero.ctaSecondary}
                </a>
              </div>

              {/* Verified Feature Points */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-y-2 gap-x-6 text-xs text-slate-600">
                {t.hero.points.map((pt, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>

            </div>

            {/* Right Column: Authentic Sample Bill Preview */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-xl border border-slate-300 shadow-sm p-5 sm:p-6 text-xs font-sans text-slate-800 space-y-4">
                
                {/* Invoice Header */}
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      TAX INVOICE
                    </span>
                    <div className="font-bold text-sm text-slate-900 mt-1.5">Ganesh Kirana &amp; General Store</div>
                    <div className="text-slate-600 text-[11px]">GSTIN: 27AAAAA0000A1Z5</div>
                    <div className="text-slate-600 text-[11px]">Market Yard, Pune, Maharashtra (27)</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-bold text-slate-900">#INV-001</div>
                    <div className="text-slate-600 text-[11px]">Date: 23-Nov-2026</div>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-600 uppercase">Customer (Billed To)</div>
                  <div className="font-semibold text-slate-900">Sharma Traders</div>
                  <div className="text-slate-600 text-[11px]">Phone: +91 98765 43210 • Pune, MH</div>
                </div>

                {/* Items Table */}
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600 font-semibold">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-center">Qty</th>
                      <th className="py-1 text-right">Rate</th>
                      <th className="py-1 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr>
                      <td className="py-1.5 font-sans font-medium text-slate-900">Basmati Rice (5kg)</td>
                      <td className="py-1.5 text-center">2</td>
                      <td className="py-1.5 text-right">₹380.00</td>
                      <td className="py-1.5 text-right">₹760.00</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 font-sans font-medium text-slate-900">Fortune Oil (1L)</td>
                      <td className="py-1.5 text-center">5</td>
                      <td className="py-1.5 text-right">₹150.00</td>
                      <td className="py-1.5 text-right">₹750.00</td>
                    </tr>
                  </tbody>
                </table>

                {/* Subtotals & Taxes */}
                <div className="border-t border-slate-200 pt-2 space-y-1 text-[11px]">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Amount:</span>
                    <span>₹1,510.00</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST (2.5%) + SGST (2.5%):</span>
                    <span>₹75.50</span>
                  </div>
                  <div className="flex justify-between font-bold text-slate-900 text-sm pt-1 border-t border-slate-200">
                    <span>Total Amount:</span>
                    <span className="text-blue-800">₹1,585.50</span>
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

      {/* Section 2: Hinglish Section Heading (as strictly required) */}
      <section id="how-it-works" className="py-14 sm:py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.stepsSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              {t.stepsSection.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {t.stepsSection.steps.map((st, i) => (
              <div key={i} className="bg-slate-50 border border-slate-200 rounded-lg p-6 space-y-3">
                <div className="w-8 h-8 rounded bg-blue-700 text-white font-bold flex items-center justify-center text-sm">
                  {st.number}
                </div>
                <h3 className="text-base font-bold text-slate-900">{st.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {st.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center sm:text-left">
            <Link
              to="/invoices/new"
              className="inline-flex items-center gap-2 text-blue-700 hover:text-blue-800 font-semibold text-sm transition-colors"
            >
              <span>{t.nav.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </section>

      {/* Section 3: Interactive Sample Bill Previews */}
      <section id="sample-bill" className="py-14 sm:py-16 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          <div className="max-w-2xl mb-8">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
              {t.sampleSection.badge}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.sampleSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              {t.sampleSection.subheading}
            </p>
          </div>

          {/* Format Tabs */}
          <div className="flex gap-2 pb-6 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setSampleTab('a4')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 ${
                sampleTab === 'a4'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>{t.sampleSection.tabA4}</span>
            </button>
            <button
              type="button"
              onClick={() => setSampleTab('thermal')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 ${
                sampleTab === 'thermal'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>{t.sampleSection.tabThermal}</span>
            </button>
          </div>

          {/* A4 Sample Card */}
          {sampleTab === 'a4' ? (
            <div className="mt-8 max-w-3xl mx-auto bg-white border border-slate-300 rounded-lg p-6 sm:p-8 shadow-sm space-y-6 text-xs text-slate-800">
              
              <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 pb-4">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 uppercase">
                    TAX INVOICE
                  </span>
                  <div className="text-base font-bold text-slate-900 mt-2">Ganesh Enterprises Pvt Ltd</div>
                  <div className="text-slate-600 text-xs">GSTIN: 27AABCG1234F1Z9</div>
                  <div className="text-slate-600 text-xs">Shop No. 12, APMC Market, Vashi, Navi Mumbai, Maharashtra (27)</div>
                  <div className="text-slate-600 text-xs">Phone: +91 98200 12345 • Email: contact@ganeshent.com</div>
                </div>
                <div className="text-left sm:text-right space-y-1">
                  <div className="text-sm font-bold font-mono text-slate-900">#INV-2026-089</div>
                  <div className="text-slate-600 text-xs">Date: 23-Nov-2026</div>
                  <div className="text-slate-600 text-xs">Due Date: Immediate</div>
                  <div className="text-slate-600 text-xs">Place of Supply: Maharashtra (27)</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3 rounded border border-slate-200 text-xs">
                <div>
                  <div className="font-bold text-slate-600 uppercase text-[10px]">Billed To (Buyer)</div>
                  <div className="font-semibold text-slate-900 mt-0.5">Sharma Trading Co.</div>
                  <div className="text-slate-600 text-xs">GSTIN: 27AAACS5678K1Z2</div>
                  <div className="text-slate-600 text-xs">Station Road, Pune, Maharashtra (27)</div>
                </div>
                <div>
                  <div className="font-bold text-slate-600 uppercase text-[10px]">Shipping Details</div>
                  <div className="font-semibold text-slate-900 mt-0.5">Sharma Warehouse No. 4</div>
                  <div className="text-slate-600 text-xs">Hadapsar Industrial Estate, Pune, MH</div>
                  <div className="text-slate-600 text-xs">Vehicle No: MH 12 AB 3456</div>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left border-collapse bg-white">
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
                  <tr className="bg-white">
                    <td className="p-2 font-mono">1</td>
                    <td className="p-2 font-medium text-slate-900">Premium Basmati Rice (5kg Bag)</td>
                    <td className="p-2 text-slate-600">1006</td>
                    <td className="p-2 text-center">10 Pcs</td>
                    <td className="p-2 text-right">₹400.00</td>
                    <td className="p-2 text-right">₹4,000.00</td>
                    <td className="p-2 text-right">5%</td>
                    <td className="p-2 text-right font-medium">₹4,200.00</td>
                  </tr>
                  <tr className="bg-white">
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
                  <div className="bg-slate-50 p-3 rounded border border-slate-200 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[10px] font-bold text-slate-600 uppercase">Scan to Pay via UPI</div>
                      <div className="text-xs font-mono font-semibold text-slate-900 mt-0.5">ganeshent@okhdfcbank</div>
                      <div className="text-[10px] text-slate-600">Supports PhonePe, GPay, Paytm, BHIM</div>
                    </div>
                    <div className="w-14 h-14 bg-white border border-slate-300 rounded flex items-center justify-center p-1 shrink-0">
                      <QrCode className="w-10 h-10 text-slate-800" />
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    <span className="font-semibold text-slate-700">Bank Details:</span> HDFC Bank • A/C: 50200012345678 • IFSC: HDFC0000123
                  </div>
                </div>

                <div className="sm:col-span-5 space-y-1 text-xs text-right">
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
          ) : (
            /* Thermal POS Receipt Card */
            <div className="mt-8 max-w-sm mx-auto bg-white border border-slate-300 rounded-lg p-5 shadow-sm font-mono text-[11px] space-y-3 text-slate-800">
              <div className="text-center space-y-0.5 border-b border-slate-200 pb-2">
                <div className="font-bold text-sm text-slate-900">GANESH RETAIL STORE</div>
                <div className="text-[10px] text-slate-600">Pune Station Rd, Pune, MH</div>
                <div className="text-[10px] text-slate-600">GSTIN: 27AAAAA0000A1Z5</div>
                <div className="text-[10px] text-slate-600">Phone: 9876543210</div>
              </div>

              <div className="flex justify-between text-[10px] text-slate-600 border-b border-slate-200 pb-1">
                <span>Rcpt #4812</span>
                <span>23-11-2026 14:32</span>
              </div>

              <div className="space-y-1 border-b border-slate-200 pb-2">
                <div className="flex justify-between">
                  <span className="font-semibold">Sugar (1kg) x 2</span>
                  <span>84.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Tata Tea Gold (250g) x 1</span>
                  <span>145.00</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Aashirvaad Atta (5kg) x 1</span>
                  <span>260.00</span>
                </div>
              </div>

              <div className="space-y-1 text-right border-b border-slate-200 pb-2">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span>465.71</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST (5%):</span>
                  <span>23.29</span>
                </div>
                <div className="flex justify-between font-bold text-xs text-slate-900 pt-1">
                  <span>TOTAL BILL:</span>
                  <span>₹489.00</span>
                </div>
              </div>

              <div className="text-center pt-2 space-y-1">
                <div className="w-16 h-16 bg-white border border-slate-300 rounded mx-auto flex items-center justify-center p-1">
                  <QrCode className="w-12 h-12 text-slate-800" />
                </div>
                <div className="text-[9px] text-slate-600">Scan &amp; Pay via PhonePe / GPay / Paytm</div>
                <div className="text-[9px] text-slate-600 pt-1">Thank you. Visit again!</div>
              </div>
            </div>
          )}

        </div>
      </section>

      {/* Section 4: Plain Feature List */}
      <section id="features" className="py-14 sm:py-16 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          <div className="max-w-2xl mb-12">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
              {t.featuresSection.badge}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.featuresSection.heading}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              {t.featuresSection.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {t.featuresSection.list.map((feat, i) => (
              <div key={i} className="p-5 border border-slate-200 rounded-lg bg-slate-50 space-y-2">
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Section 5: Real FAQ Accordion */}
      <section id="faq" className="py-14 sm:py-16 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          
          <div className="mb-10 text-center sm:text-left">
            <div className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">
              {t.faqSection.badge}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {t.faqSection.heading}
            </h2>
          </div>

          <div className="divide-y divide-slate-200 border-t border-b border-slate-200 bg-white rounded-lg shadow-2xs px-4 sm:px-6">
            {t.faqSection.items.map((faq, idx) => (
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

      {/* Section 6: Trust & Support */}
      <section className="py-14 sm:py-16 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {t.trustSection.heading}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs sm:text-sm text-slate-700">
            <div className="border border-slate-200 rounded-lg p-5 bg-slate-50 space-y-2">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                <Lock className="w-4 h-4 text-slate-600" />
                <span>{t.trustSection.dataTitle}</span>
              </div>
              <p className="text-slate-600 leading-relaxed text-xs">
                {t.trustSection.dataDesc}
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg p-5 bg-slate-50 space-y-2">
              <div className="font-bold text-slate-900 flex items-center gap-1.5 text-sm">
                <Mail className="w-4 h-4 text-slate-600" />
                <span>{t.trustSection.contactTitle}</span>
              </div>
              <p className="text-slate-600 leading-relaxed text-xs">
                {t.trustSection.contactDesc}
              </p>
              <div className="pt-2 flex flex-col gap-3 text-xs">
                <a href={`mailto:${t.trustSection.email}`} className="inline-block py-1 text-blue-700 hover:underline font-semibold">
                  {t.trustSection.email}
                </a>
                <Link to="/contact" className="inline-flex items-center gap-1.5 py-1 text-blue-700 hover:underline font-semibold">
                  <Phone className="w-3.5 h-3.5" /> Support Form &amp; WhatsApp Support
                </Link>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-3 flex flex-wrap gap-4 text-xs text-slate-500">
            <Link to="/privacy-policy" className="hover:text-blue-700 underline">Privacy Policy</Link>
            <Link to="/terms-of-use" className="hover:text-blue-700 underline">Terms of Use</Link>
            <span>Made in India for Indian Small Businesses &amp; Retailers</span>
          </div>

        </div>
      </section>

      {/* Section 7: Final CTA Bar */}
      <section className="py-12 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.trustSection.ctaBannerHeading}
          </h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            {t.trustSection.ctaBannerSub}
          </p>
          <div className="pt-2">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base rounded-lg transition-colors shadow-xs min-h-[48px]"
            >
              <span>{t.nav.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
