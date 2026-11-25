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
  Zap,
  Building2,
  Receipt,
  Headphones,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export default function Landing() {
  const [lang, setLang] = useState('en');
  const [activeFaq, setActiveFaq] = useState(null);
  const [activeTemplate, setActiveTemplate] = useState('kirana'); // 'kirana' | 'electronics' | 'clothing' | 'hardware'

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
        features: "Features",
        steps: "How It Works",
        templates: "Templates",
        faq: "FAQ",
        support: "Support",
        cta: "Create New Bill",
        login: "Sign In"
      },
      hero: {
        badge: "Fast 20-Second Billing • No Account Required",
        h1: "Free GST Bill Maker & Invoice Generator for Indian Businesses",
        sub: "Create clean GST and Non-GST bills in 20 seconds. Download professional A4 PDF, print on thermal receipt printers, or share directly to customer WhatsApp. Works instantly on any phone, tablet, or PC.",
        ctaPrimary: "Create New Bill (No Signup Required)",
        ctaSecondary: "View Sample Templates",
        points: [
          "Zero watermark on bills",
          "1-Click WhatsApp share",
          "Dynamic UPI payment QR code",
          "Thermal POS 2-inch & 3-inch print"
        ]
      },
      stepsSection: {
        badge: "Quick 3-Step Guide",
        heading: "GST bill kaise banaye? 3 Simple Steps",
        subheading: "Create, download, and share your first tax-compliant bill in under 1 minute.",
        steps: [
          {
            number: "1",
            title: "Enter Your Shop Details",
            desc: "Add your store name, phone number, and optional UPI ID. Your shop details save to your browser automatically so you never re-type them.",
            image: "/images/landing/step1-shop-details.webp",
            mobileImage: "/images/landing/step1-shop-details-mobile.webp",
            alt: "Step 1: Enter shop name, phone number, GSTIN and UPI ID"
          },
          {
            number: "2",
            title: "Add Products & Tax Slabs",
            desc: "Type item name, quantity, and price. Select applicable GST rate (0%, 5%, 18%, 40%, custom %, or legacy slabs for backdated bills) or Non-GST. CGST, SGST, IGST, and round-off calculate automatically.",
            image: "/images/landing/step2-add-items.webp",
            mobileImage: "/images/landing/step2-add-items-mobile.webp",
            alt: "Step 2: Add line items with automatic CGST and SGST tax calculation"
          },
          {
            number: "3",
            title: "Download PDF or WhatsApp",
            desc: "Click Download PDF to get a clean A4 invoice, print on Bluetooth thermal printers, or share directly to customer WhatsApp with one click.",
            image: "/images/landing/step3-share-download.webp",
            mobileImage: "/images/landing/step3-share-download-mobile.webp",
            alt: "Step 3: Download A4 PDF or send invoice to customer WhatsApp"
          }
        ]
      },
      featuresSection: {
        heading: "Essential Features for Daily Counter Billing",
        subheading: "Designed specifically for Indian retail shops, shopkeepers, distributors, and service providers.",
        rows: [
          {
            title: "Instant WhatsApp Sharing with Pre‑Filled Bill Summary",
            desc: "Send professional bills straight to your customer's WhatsApp in one tap. On supported phones, the PDF attaches directly; on computers, it pre-fills the customer greeting, bill number, total amount, and balance summary.",
            points: [
              "Pre-filled customer greeting, bill amount, and date",
              "Direct PDF attachment on supported mobile devices",
              "No app or login required for customers to receive bills"
            ],
            image: "/images/landing/feature-whatsapp.webp",
            mobileImage: "/images/landing/feature-whatsapp-mobile.webp",
            alt: "WhatsApp share preview on mobile phone showing invoice link and bill summary",
            reverse: false
          },
          {
            title: "Dynamic UPI Payment QR Code on Every Invoice",
            desc: "Enter your PhonePe, Google Pay, BHIM, or Paytm UPI VPA in your shop details. GSTBillo automatically prints a dynamic QR code on the invoice with the exact bill amount pre-encoded, letting customers scan and pay instantly.",
            points: [
              "Zero payment gateway fee—money goes directly to your bank account",
              "Exact bill amount embedded to eliminate manual payment errors",
              "Prints crisply on both standard A4 PDFs and thermal POS receipts"
            ],
            image: "/images/landing/feature-upi-qr.webp",
            mobileImage: "/images/landing/feature-upi-qr-mobile.webp",
            alt: "Dynamic UPI QR code on generated invoice for instant customer payment",
            reverse: true
          },
          {
            title: "GST Tax Invoice & Non‑GST Retail Cash Memo",
            desc: "Easily switch between full GST Tax Invoices (with CGST, SGST, IGST, and HSN codes under Rule 46) and simple Bill of Supply or retail cash memos without tax calculation for exempt goods, composition dealers, and unregistered shops.",
            points: [
              "Auto-splits tax into CGST + SGST (intra-state) or IGST (inter-state)",
              "Compliant with Indian GST Act Rule 46 invoice standards",
              "1-click toggle between Tax Invoice and Non-GST mode"
            ],
            image: "/images/landing/feature-gst-toggle.webp",
            mobileImage: "/images/landing/feature-gst-toggle-mobile.webp",
            alt: "Document classification toggle between GST Tax Invoice and Non-GST Bill of Supply",
            reverse: false
          },
          {
            title: "Thermal POS 2‑Inch & 3‑Inch Receipt Printing",
            desc: "Connect any standard Bluetooth or USB thermal receipt printer (58mm or 80mm). Print compact cash receipts with itemized pricing, tax summary, and UPI QR code directly at your retail counter.",
            points: [
              "Supports all standard ESC/POS 58mm and 80mm receipt printers",
              "Compact receipt format saves paper roll costs",
              "Instant print from any mobile, tablet, or billing PC"
            ],
            image: "/images/landing/feature-thermal-print.webp",
            mobileImage: "/images/landing/feature-thermal-print-mobile.webp",
            alt: "Thermal POS 2-inch cash receipt format with itemized bill and UPI QR code",
            reverse: true
          }
        ]
      },
      templatesSection: {
        badge: "Ready-to-Use Formats",
        heading: "Real Invoice Formats for Every Indian Trade",
        subheading: "See the exact invoice layouts generated by GSTBillo for different retail trades.",
        tabs: [
          { id: 'kirana', label: 'Kirana & Grocery', image: '/images/landing/template-kirana.webp', desc: 'FMCG items, food grains, edible oils with 0% & 5% GST breakdown and UPI QR.' },
          { id: 'electronics', label: 'Mobiles & Electronics', image: '/images/landing/template-electronics.webp', desc: 'Smartphones, earbuds, fast chargers with HSN codes, warranty serial numbers & 18% GST.' },
          { id: 'clothing', label: 'Clothing & Garments', image: '/images/landing/template-clothing.webp', desc: 'Kurtis, jeans, readymade apparel with sizes, MRP discounts, and applicable GST slabs (rates depend on the product value and notified rules; check the current notification).' },
          { id: 'hardware', label: 'Hardware & Electricals', image: '/images/landing/template-hardware.webp', desc: 'PVC pipes, modular switches, paints with HSN codes, 18% GST breakdown and UPI QR.' }
        ]
      },
      faqSection: {
        badge: "Clear Answers",
        heading: "Frequently Asked Questions",
        subheading: "Everything you need to know about creating GST and retail bills on GSTBillo.",
        items: [
          {
            question: "GST bill kaise banaye?",
            answer: "Click 'Create New Bill', enter your shop details, add the customer name, add products with their applicable GST rate (0%, 5%, 18%, 40%, or custom %), and click Download PDF or WhatsApp. You can download the A4 invoice immediately without registration."
          },
          {
            question: "Can I create bills without creating an account?",
            answer: "Yes. You can start creating bills immediately as a guest without signing up. Your data is stored safely in your browser. When you create a free account, your data syncs securely to our cloud database."
          },
          {
            question: "Where are my guest bills stored?",
            answer: "Guest bills and shop details are stored directly in your local browser storage (localStorage). They remain on this specific device. Please note that clearing your browser cookies or cache will erase guest bills. We recommend creating a free account to back up your records permanently."
          },
          {
            question: "Can I make bills if I do not have a GST number?",
            answer: "Yes. Select the Non-GST option (Bill of Supply) to generate a standard retail cash memo or quotation with zero tax calculation."
          },
          {
            question: "Is there any watermark on the generated PDF?",
            answer: "No. Invoices generated on GSTBillo have zero watermarks, zero background logos, and zero promotional advertisements."
          },
          {
            question: "How does the UPI payment QR code work?",
            answer: "Enter your UPI VPA (such as your PhonePe, Google Pay, or Paytm ID) in your shop profile. A dynamic QR code with the exact bill amount prints automatically on the invoice. Customers scan it with their phone camera or UPI app to pay directly into your bank account."
          },
          {
            question: "Can I print on thermal POS receipt printers?",
            answer: "Yes. GSTBillo supports both standard A4 desktop printing and 2-inch (58mm) or 3-inch (80mm) thermal POS printers."
          }
        ]
      },
      trustSection: {
        badge: "Security & Support",
        heading: "Transparent, Secure & Indian MSME Focused",
        subheading: "Real contact channels, transparent data policies, and dedicated support.",
        guestNotice: "Important Notice for Guests: Bills created without an account are stored directly in your local browser storage. Clearing your browser cookies or cache will erase them. Create a free account in 30 seconds to back up your records permanently in our secure database.",
        supportTitle: "Customer & Technical Support",
        supportDesc: "Our team is available to assist you with printer configuration, GST rate slabs, and counter billing workflows.",
        email: "developertechx@gmail.com",
        storageTitle: "Data Storage & Privacy Standards",
        storageDesc: "Guest bills remain strictly in your browser storage. Registered accounts are protected with row-level database encryption and backed up continuously.",
        legalTitle: "Regulatory Compliance",
        legalDesc: "Designed according to Rule 46 of the Indian CGST Act 2017 and compliant with data protection standards under DPDP Act 2023."
      },
      ctaSection: {
        heading: "Start Creating Free GST Bills in 20 Seconds",
        subheading: "No registration fee. No credit card required. Works on any phone, tablet, or PC.",
        cta: "Create New Bill (No Signup Required)"
      }
    },
    hi: {
      banner: "भारतीय खुदरा दुकानों और छोटे व्यापारियों के लिए मुफ्त बिलिंग। बिना साइनअप तुरंत बिल बनाएं।",
      nav: {
        features: "सुविधाएं",
        steps: "कैसे बनाएं",
        templates: "बिल फॉर्मेट",
        faq: "सवाल-जवाब",
        support: "सहायता",
        cta: "नया बिल बनाएं",
        login: "लॉग इन"
      },
      hero: {
        badge: "तेज 20-सेकंड बिलिंग • किसी खाते की आवश्यकता नहीं",
        h1: "भारतीय व्यापारियों के लिए मुफ्त जीएसटी बिल मेकर एवं इनवॉइस जनरेटर",
        sub: "20 सेकंड में पेशेवर जीएसटी और गैर-जीएसटी बिल बनाएं। तुरंत A4 पीडीएफ डाउनलोड करें, थर्मल रसीद प्रिंटर पर प्रिंट करें या ग्राहक के व्हाट्सएप पर सीधे भेजें।",
        ctaPrimary: "नया बिल बनाएं (बिना साइनअप)",
        ctaSecondary: "बिल फॉर्मेट देखें",
        points: [
          "बिल पर कोई वॉटरमार्क नहीं",
          "1-क्लिक व्हाट्सएप शेयर",
          "डायनामिक यूपीआई क्यूआर कोड",
          "2-इंच और 3-इंच थर्मल प्रिंट"
        ]
      },
      stepsSection: {
        badge: "आसान 3 स्टेप्स",
        heading: "GST bill kaise banaye? 3 Simple Steps",
        subheading: "1 मिनट से भी कम समय में टैक्स-मान्य बिल बनाएं, डाउनलोड करें और भेजें।",
        steps: [
          {
            number: "1",
            title: "अपनी दुकान का विवरण भरें",
            desc: "दुकान का नाम, फोन नंबर और यूपीआई आईडी दर्ज करें। आपकी दुकान का विवरण ब्राउज़र में सुरक्षित रहता है।",
            image: "/images/landing/step1-shop-details.webp",
            mobileImage: "/images/landing/step1-shop-details-mobile.webp",
            alt: "स्टेप 1: दुकान का नाम, फोन नंबर और यूपीआई आईडी भरें"
          },
          {
            number: "2",
            title: "सामान और जीएसटी दर जोड़ें",
            desc: "सामान का नाम, मात्रा और भाव दर्ज करें। लागू जीएसटी दर (0%, 5%, 18%, 40%, कस्टम % या पुरानी दरें) चुनें। टैक्स अपने-आप कैलकुलेट होता है।",
            image: "/images/landing/step2-add-items.webp",
            mobileImage: "/images/landing/step2-add-items-mobile.webp",
            alt: "स्टेप 2: सामान जोड़ें और टैक्स का हिसाब पाएं"
          },
          {
            number: "3",
            title: "पीडीएफ डाउनलोड या व्हाट्सएप करें",
            desc: "A4 पीडीएफ डाउनलोड करें, थर्मल प्रिंटर पर प्रिंट निकालें या ग्राहक के व्हाट्सएप पर तुरंत इनवॉइस भेजें।",
            image: "/images/landing/step3-share-download.webp",
            mobileImage: "/images/landing/step3-share-download-mobile.webp",
            alt: "स्टेप 3: पीडीएफ डाउनलोड करें या व्हाट्सएप पर भेजें"
          }
        ]
      },
      featuresSection: {
        heading: "दैनिक बिलिंग के लिए आवश्यक सुविधाएं",
        subheading: "भारतीय खुदरा दुकानों, व्यापारियों और सर्विस प्रदाताओं के लिए विशेष रूप से तैयार।",
        rows: [
          {
            title: "ऑटो बिल सारांश के साथ 1-क्लिक व्हाट्सएप शेयरिंग",
            desc: "एक क्लिक में ग्राहक के व्हाट्सएप पर पेशेवर बिल भेजें। समर्थित फोन पर सीधे पीडीएफ फाइल अटैच होती है; कंप्यूटर पर पूरा बिल मैसेज तैयार मिलता है।",
            points: [
              "ग्राहक का नाम, कुल रकम और तारीख का प्री-फिल्ड संदेश",
              "समर्थित मोबाइल फोन पर सीधे पीडीएफ फाइल शेयरिंग",
              "ग्राहक के लिए कोई ऐप या लॉगिन जरूरी नहीं"
            ],
            image: "/images/landing/feature-whatsapp.webp",
            mobileImage: "/images/landing/feature-whatsapp-mobile.webp",
            alt: "मोबाइल पर व्हाट्सएप इनवॉइस शेयरिंग का पूर्वावलोकन",
            reverse: false
          },
          {
            title: "हर बिल पर डायनामिक यूपीआई पेमेंट क्यूआर कोड",
            desc: "PhonePe, Google Pay, BHIM या Paytm यूपीआई आईडी दर्ज करें। बिल पर सही रकम का क्यूआर कोड अपने-आप छपता है जिससे ग्राहक तुरंत स्कैन करके भुगतान कर सकें।",
            points: [
              "शून्य पेमेंट गेटवे शुल्क—पैसे सीधे आपके बैंक खाते में",
              "सही रकम कोडित होने से गलत पेमेंट की कोई गुंजाइश नहीं",
              "A4 पीडीएफ और थर्मल रसीद दोनों पर साफ क्यूआर कोड"
            ],
            image: "/images/landing/feature-upi-qr.webp",
            mobileImage: "/images/landing/feature-upi-qr-mobile.webp",
            alt: "बिल पर डायनामिक यूपीआई क्यूआर कोड",
            reverse: true
          },
          {
            title: "जीएसटी टैक्स इनवॉइस एवं नॉन-जीएसटी कैश मेमो",
            desc: "नियम 46 के तहत कानूनी जीएसटी टैक्स इनवॉइस या बिना टैक्स वाली साधारण बिल ऑफ सप्लाई / कैश मेमो के बीच आसानी से स्विच करें।",
            points: [
              "राज्य के अंदर CGST + SGST और बाहर IGST का ऑटो-कैलकुलेशन",
              "भारतीय जीएसटी नियम 46 के मानकों के पूरी तरह अनुरूप",
              "टैक्स इनवॉइस और नॉन-जीएसटी के बीच 1-क्लिक बदलाव"
            ],
            image: "/images/landing/feature-gst-toggle.webp",
            mobileImage: "/images/landing/feature-gst-toggle-mobile.webp",
            alt: "जीएसटी और नॉन-जीएसटी बिलिंग का टॉगल",
            reverse: false
          },
          {
            title: "थर्मल पीओएस 2-इंच और 3-इंच रसीद प्रिंटिंग",
            desc: "किसी भी ब्लूटूथ या यूएसबी थर्मल रसीद प्रिंटर (58mm या 80mm) को कनेक्ट करें और काउंटर पर तुरंत रसीद निकालें।",
            points: [
              "सभी स्टैंडर्ड ESC/POS 58mm और 80mm प्रिंटर समर्थित",
              "छोटा रसीद फॉर्मेट पेपर रोल की बचत करता है",
              "मोबाइल, टैबलेट या पीसी से तुरंत प्रिंट"
            ],
            image: "/images/landing/feature-thermal-print.webp",
            mobileImage: "/images/landing/feature-thermal-print-mobile.webp",
            alt: "थर्मल पीओएस 2-इंच कैश रसीद फॉर्मेट",
            reverse: true
          }
        ]
      },
      templatesSection: {
        badge: "उपयोग के लिए तैयार फॉर्मेट",
        heading: "विभिन्न भारतीय व्यापारों के लिए वास्तविक बिल फॉर्मेट",
        subheading: "देखें कि जीएसटीबिल्लो विभिन्न व्यापारों के लिए कैसा बिल तैयार करता है।",
        tabs: [
          { id: 'kirana', label: 'किराना एवं जनरल स्टोर', image: '/images/landing/template-kirana.webp', desc: 'अनाज, तेल, किराना सामान के लिए 0% और 5% टैक्स एवं यूपीआई क्यूआर।' },
          { id: 'electronics', label: 'मोबाइल एवं इलेक्ट्रॉनिक्स', image: '/images/landing/template-electronics.webp', desc: 'स्मार्टफोन, चार्जर, ईयरबड्स के लिए HSN कोड और 18% टैक्स।' },
          { id: 'clothing', label: 'कपड़ा एवं गारमेंट्स', image: '/images/landing/template-clothing.webp', desc: 'कुर्ती, जींस, रेडीमेड कपड़ों के लिए साइज और डिस्काउंट के साथ बिल (कपड़ों पर दरें उत्पाद मूल्य और सरकारी नियमों पर निर्भर करती हैं; नवीनतम नोटिफिकेशन देखें)।' },
          { id: 'hardware', label: 'हार्डवेयर एवं इलेक्ट्रिकल', image: '/images/landing/template-hardware.webp', desc: 'पीवीसी पाइप, स्विच, पेंट्स के लिए HSN कोड और 18% जीएसटी इनवॉइस।' }
        ]
      },
      faqSection: {
        badge: "सटीक उत्तर",
        heading: "अक्सर पूछे जाने वाले सवाल (FAQ)",
        subheading: "जीएसटीबिल्लो पर बिल बनाने से जुड़ी सभी जरूरी जानकारियां।",
        items: [
          {
            question: "GST bill kaise banaye?",
            answer: "'नया बिल बनाएं' पर क्लिक करें, दुकान का नाम भरें, ग्राहक का नाम जोड़ें, सामान और लागू जीएसटी दर (0%, 5%, 18%, 40% या कस्टम %) चुनें और पीडीएफ डाउनलोड या व्हाट्सएप करें। बिना रजिस्ट्रेशन तुरंत बिल बन जाता है।"
          },
          {
            question: "क्या बिना खाता बनाए बिल बनाया जा सकता है?",
            answer: "हाँ। आप बिना किसी साइनअप या पासवर्ड के तुरंत गेस्ट के रूप में बिल बना सकते हैं। जब आप मुफ्त खाता बनाते हैं, तो आपके बिल क्लाउड में सुरक्षित हो जाते हैं।"
          },
          {
            question: "गेस्ट मोड में बने बिल कहाँ सुरक्षित रहते हैं?",
            answer: "गेस्ट बिल आपके फोन या कंप्यूटर के लोकल ब्राउज़र में रहते हैं। ध्यान दें: ब्राउज़र कैश या कुकीज़ क्लियर करने पर वे मिट सकते हैं। स्थायी सुरक्षा के लिए 30 सेकंड में मुफ्त खाता बना लें।"
          },
          {
            question: "क्या बिना जीएसटी नंबर के बिल बना सकते हैं?",
            answer: "हाँ। नॉन-जीएसटी (Bill of Supply) विकल्प चुनें जिससे बिना टैक्स वाला रिटेल कैश मेमो तैयार हो जाता है।"
          },
          {
            question: "क्या पीडीएफ बिल पर कोई वॉटरमार्क आता है?",
            answer: "नहीं। जीएसटीबिल्लो से बनने वाले किसी भी बिल पर कोई वॉटरमार्क, बैकग्राउंड लोगो या विज्ञापन नहीं होता।"
          },
          {
            question: "यूपीआई क्यूआर कोड कैसे काम करता है?",
            answer: "दुकान प्रोफाइल में अपनी यूपीआई आईडी (PhonePe, GPay, Paytm) भरें। बिल पर सटीक रकम का क्यूआर कोड छपता है जिसे ग्राहक स्कैन करके सीधे भुगतान कर सकते हैं।"
          },
          {
            question: "क्या थर्मल प्रिंटर पर प्रिंट निकाला जा सकता है?",
            answer: "हाँ। जीएसटीबिल्लो सामान्य A4 प्रिंट के साथ 2-इंच (58mm) और 3-इंच (80mm) थर्मल पीओएस प्रिंटर को पूरी तरह सपोर्ट करता है।"
          }
        ]
      },
      trustSection: {
        badge: "सुरक्षा एवं सहायता",
        heading: "पारदर्शी, सुरक्षित और भारतीय व्यापारियों के लिए समर्पित",
        subheading: "वास्तविक सहायता माध्यम, स्पष्ट डेटा नीति और मजबूत सुरक्षा।",
        guestNotice: "गेस्ट यूज़र्स के लिए महत्वपूर्ण सूचना: बिना खाते के बने बिल केवल आपके इस डिवाइस के ब्राउज़र में रहते हैं। ब्राउज़र डेटा साफ़ करने पर वे हट सकते हैं। अपने बिलों को सुरक्षित रखने के लिए 30 सेकंड में मुफ्त खाता बना लें।",
        supportTitle: "ग्राहक एवं तकनीकी सहायता",
        supportDesc: "प्रिंटर सेटअप, जीएसटी दर या काउंटर बिलिंग में किसी भी सहायता के लिए हमारी टीम तत्पर है।",
        email: "developertechx@gmail.com",
        storageTitle: "डेटा स्टोरेज एवं सुरक्षा मानक",
        storageDesc: "गेस्ट डेटा केवल आपके ब्राउज़र में रहता है। रजिस्टर्ड खाते सुरक्षित डेटाबेस एन्क्रिप्शन द्वारा सुरक्षित रहते हैं।",
        legalTitle: "कानूनी अनुपालन",
        legalDesc: "भारतीय जीएसटी अधिनियम 2017 के नियम 46 और DPDP अधिनियम 2023 के डेटा सुरक्षा मानकों के अनुरूप निर्मित।"
      },
      ctaSection: {
        heading: "20 सेकंड में मुफ्त जीएसटी बिल बनाना शुरू करें",
        subheading: "कोई शुल्क नहीं। कोई क्रेडिट कार्ड नहीं। किसी भी फोन, टैबलेट या पीसी पर काम करता है।",
        cta: "नया बिल बनाएं (बिना साइनअप)"
      }
    }
  };

  const t = content[lang] || content.en;

  // Real Structured JSON-LD Schema
  const landingSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "GSTBillo",
        "alternateName": "Free GST Bill Maker & Invoice Generator",
        "url": "https://gstbillo.com",
        "image": "https://gstbillo.com/og-image.png",
        "operatingSystem": "Web, Android, iOS, Windows, macOS",
        "applicationCategory": "BusinessApplication",
        "featureList": [
          "Fast 20-Second Counter Billing",
          "GST Bill Maker with Instant WhatsApp Share",
          "Auto CGST, SGST & IGST Tax Calculator",
          "Dynamic UPI Payment QR Code on Invoices",
          "Thermal POS 2-inch & 3-inch Print Support",
          "Zero Watermark on Downloaded PDF",
          "No Signup Mandatory for First Bill"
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

  const selectedTmpl = t.templatesSection.tabs.find(tmpl => tmpl.id === activeTemplate) || t.templatesSection.tabs[0];

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased selection:bg-blue-100 selection:text-blue-900">
      <SEO 
        title="GSTBillo - Free GST Bill Maker & Invoice Generator"
        description="GST bill kaise banaye? GSTBillo par 20 second me free GST & Non-GST bill banayein. WhatsApp share, UPI QR code, zero watermark. Free Vyapar alternative."
        canonicalUrl="https://gstbillo.com/"
        schemaData={landingSchema}
      />

      {/* Top Notice Banner */}
      <div className="bg-slate-100 border-b border-slate-200 text-slate-700 text-xs py-2 px-4 text-center">
        <span>{t.banner}</span>
      </div>

      {/* Main Hero Section */}
      <section className="bg-white border-b border-slate-200 pt-8 pb-16 md:pt-12 md:pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          {/* Sub Header Bar with Language Toggle & In-Page Navigation (Visible on tablet/desktop) */}
          <div className="hidden sm:flex items-center justify-between pb-8 mb-8 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">Language:</span>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => switchLanguage('en')}
                  className={`px-3 py-1 rounded transition-colors ${lang === 'en' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                  aria-label="Switch to English"
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => switchLanguage('hi')}
                  className={`px-3 py-1 rounded transition-colors ${lang === 'hi' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                  aria-label="हिंदी में बदलें"
                >
                  हिंदी
                </button>
              </div>
            </div>

            <nav className="flex items-center space-x-4 sm:space-x-6 text-xs font-medium text-slate-600">
              <a href="#how-it-works" className="hover:text-blue-700 transition-colors">{t.nav.steps}</a>
              <a href="#features" className="hover:text-blue-700 transition-colors">{t.nav.features}</a>
              <a href="#templates" className="hover:text-blue-700 transition-colors">{t.nav.templates}</a>
              <a href="#faq" className="hover:text-blue-700 transition-colors">{t.nav.faq}</a>
              <Link to="/support" className="hover:text-blue-700 transition-colors">{t.nav.support}</Link>
            </nav>
          </div>

          {/* Hero Grid: Copy on Left, Real Browser Screenshot on Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
            
            {/* Left Column: Headlines & Actions */}
            <div className="lg:col-span-6 space-y-5">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-tight text-balance">
                {t.hero.h1}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl text-balance">
                {t.hero.sub}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  to="/invoices/new"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base rounded-lg transition-colors shadow-xs min-h-[48px]"
                >
                  <span>{t.hero.ctaPrimary}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <a
                  href="#templates"
                  className="inline-flex items-center justify-center px-5 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-sm rounded-lg border border-slate-200 transition-colors min-h-[48px]"
                >
                  {t.hero.ctaSecondary}
                </a>
              </div>

              {/* Trust Checkpoints */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-y-2.5 gap-x-4 text-xs text-slate-700">
                {t.hero.points.map((pt, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-blue-700 shrink-0" />
                    <span className="font-medium">{pt}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Real Billing Desk Screenshot inside Clean Browser Frame */}
            <div className="lg:col-span-6">
              <div className="bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden">
                {/* Browser Title Bar */}
                <div className="bg-slate-100 border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-300"></div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-600 bg-white border border-slate-200 rounded px-3 py-0.5 max-w-xs truncate">
                    https://gstbillo.com/invoices/new
                  </div>
                  <div className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                    Live Desk
                  </div>
                </div>

                {/* Real Product Screenshot (Responsive with picture/srcset for mobile) */}
                <picture>
                  <source media="(max-width: 640px)" srcSet="/images/landing/hero-billing-desk-mobile.webp" />
                  <img 
                    src="/images/landing/hero-billing-desk.webp"
                    srcSet="/images/landing/hero-billing-desk-sm.webp 720w, /images/landing/hero-billing-desk.webp 1220w"
                    sizes="(max-width: 768px) 100vw, 50vw"
                    alt="GSTBillo fast 20-second online GST invoice generator billing desk with live preview"
                    width="1220"
                    height="750"
                    loading="eager"
                    fetchpriority="high"
                    className="w-full h-auto block bg-slate-50"
                  />
                </picture>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* "How It Works" Section (3 Steps with Real Screenshots) */}
      <section id="how-it-works" className="py-14 sm:py-18 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              {t.stepsSection.heading}
            </h2>
            <p className="text-slate-600 text-sm mt-1 text-balance">
              {t.stepsSection.subheading}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {t.stepsSection.steps.map((st, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs flex flex-col">
                <div className="p-5 flex-1 space-y-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold text-sm">
                    {st.number}
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900 pt-1 text-balance">
                    {st.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {st.desc}
                  </p>
                </div>

                {/* Real Screenshot Preview */}
                <div className="border-t border-slate-200 bg-slate-50 p-2">
                  <div className="rounded-lg overflow-hidden border border-slate-200 bg-white">
                    <picture>
                      <source media="(max-width: 640px)" srcSet={st.mobileImage || st.image} />
                      <img 
                        src={st.image} 
                        alt={st.alt}
                        width="700"
                        height="440"
                        loading="lazy"
                        className="w-full h-auto object-cover max-h-48 block"
                      />
                    </picture>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm rounded-lg transition-colors min-h-[44px]"
            >
              <span>{t.hero.ctaPrimary}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

        </div>
      </section>

      {/* Feature Sections: Alternating Rows (Only Features that Actually Exist) */}
      <section id="features" className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-16 sm:space-y-24">
          
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              {t.featuresSection.heading}
            </h2>
            <p className="text-slate-600 text-sm mt-1 text-balance">
              {t.featuresSection.subheading}
            </p>
          </div>

          {/* Feature Rows */}
          {t.featuresSection.rows.map((row, idx) => (
            <div 
              key={idx} 
              className={`grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center ${
                row.reverse ? 'lg:flex-row-reverse' : ''
              }`}
            >
              {/* Text Side */}
              <div className={`lg:col-span-6 space-y-3.5 ${row.reverse ? 'lg:order-2' : 'lg:order-1'}`}>
                <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight text-balance">
                  {row.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed text-balance">
                  {row.desc}
                </p>

                <div className="space-y-2 pt-1 text-xs text-slate-700">
                  {row.points.map((pt, pIdx) => (
                    <div key={pIdx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Image Side with Clean Single Frame */}
              <div className={`lg:col-span-6 ${row.reverse ? 'lg:order-1' : 'lg:order-2'}`}>
                <div className="rounded-xl overflow-hidden border border-slate-200 bg-white shadow-xs max-w-lg w-full mx-auto">
                  <picture>
                    <source media="(max-width: 640px)" srcSet={row.mobileImage || row.image} />
                    <img 
                      src={row.image} 
                      alt={row.alt}
                      loading="lazy"
                      className="w-full h-auto object-contain max-h-[380px] block"
                    />
                  </picture>
                </div>
              </div>
            </div>
          ))}

        </div>
      </section>

      {/* Invoice Templates Preview Strip */}
      <section id="templates" className="py-16 sm:py-20 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              {t.templatesSection.heading}
            </h2>
            <p className="text-slate-600 text-sm mt-1 text-balance">
              {t.templatesSection.subheading}
            </p>
          </div>

          {/* Interactive Trade Category Tabs */}
          <div className="flex flex-wrap gap-2 pb-6 border-b border-slate-200">
            {t.templatesSection.tabs.map(tmpl => (
              <button
                key={tmpl.id}
                type="button"
                onClick={() => setActiveTemplate(tmpl.id)}
                className={`px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 ${
                  activeTemplate === tmpl.id
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <span>{tmpl.label}</span>
              </button>
            ))}
          </div>

          {/* Active Template Showcase */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 bg-white border border-slate-300 rounded-xl p-4 sm:p-6 shadow-xs flex justify-center">
              <img 
                src={selectedTmpl.image} 
                alt={`${selectedTmpl.label} invoice format template preview with GST calculation and UPI QR`}
                loading="lazy"
                className="w-full max-w-xl h-auto rounded border border-slate-200"
              />
            </div>

            <div className="lg:col-span-4 space-y-5 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 text-balance">
                  {selectedTmpl.label}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  {selectedTmpl.desc}
                </p>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Rule 46 GST Tax Compliant</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Dynamic Scan-to-Pay UPI QR</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>100% Free • Zero Watermark</span>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/invoices/new"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs transition-colors shadow-xs"
                >
                  <span>Use This Format Now</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-16 sm:py-20 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          
          <div className="mb-10 text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              {t.faqSection.heading}
            </h2>
            <p className="text-slate-600 text-sm mt-1 text-balance">
              {t.faqSection.subheading}
            </p>
          </div>

          <div className="space-y-3">
            {t.faqSection.items.map((faq, idx) => (
              <div 
                key={idx} 
                className="border border-slate-200 rounded-xl overflow-hidden bg-[#fafafa] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full text-left py-4 px-5 flex items-center justify-between font-bold text-slate-900 text-sm hover:text-blue-700 min-h-[48px]"
                  aria-expanded={activeFaq === idx}
                >
                  <span>{faq.question}</span>
                  {activeFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>

                {activeFaq === idx && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-200/60 pt-3 bg-white">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Trust & Real Support Information Section */}
      <section id="trust" className="py-16 sm:py-20 bg-[#fafafa] border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight text-balance">
              {t.trustSection.heading}
            </h2>
            <p className="text-slate-600 text-sm mt-1 text-balance">
              {t.trustSection.subheading}
            </p>
          </div>

          {/* Important Notice for Guests */}
          <div className="p-4 sm:p-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm space-y-1">
            <div className="font-extrabold flex items-center gap-2 text-amber-950">
              <ShieldCheck className="w-4 h-4 text-amber-800" />
              <span>Notice on Guest Data Storage</span>
            </div>
            <p className="leading-relaxed text-amber-900/90 text-xs">
              {t.trustSection.guestNotice}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Card 1: Customer Support */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold">
                <Headphones className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900">
                {t.trustSection.supportTitle}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t.trustSection.supportDesc}
              </p>
              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                <div>
                  <span className="text-slate-500 block text-[10px] font-bold uppercase">Official Email</span>
                  <a href={`mailto:${t.trustSection.email}`} className="text-blue-700 font-semibold hover:underline break-all">
                    {t.trustSection.email}
                  </a>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px] font-bold uppercase">Help Desk</span>
                  <Link to="/support" className="text-blue-700 font-semibold hover:underline flex items-center gap-1">
                    <span>Open Support Ticket</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Card 2: Data Storage & Privacy */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900">
                {t.trustSection.storageTitle}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t.trustSection.storageDesc}
              </p>
              <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <div>• Zero sell or sharing of customer records</div>
                <div>• Safe browser storage for guest drafts</div>
                <div>• Encrypted database for registered users</div>
              </div>
            </div>

            {/* Card 3: Regulatory Compliance */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-3">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="font-extrabold text-sm text-slate-900">
                {t.trustSection.legalTitle}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t.trustSection.legalDesc}
              </p>
              <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <Link to="/privacy-policy" className="text-blue-700 font-semibold hover:underline">
                  Privacy Policy
                </Link>
                <Link to="/terms-of-use" className="text-blue-700 font-semibold hover:underline">
                  Terms of Use
                </Link>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Pre-Footer Action Banner */}
      <section className="py-14 sm:py-18 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t.ctaSection.heading}
          </h2>
          <p className="text-slate-600 text-sm max-w-md mx-auto">
            {t.ctaSection.subheading}
          </p>
          <div className="pt-2">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-base rounded-lg transition-colors shadow-xs min-h-[48px]"
            >
              <span>{t.ctaSection.cta}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Clean Structured Trust Footer */}
      <footer className="bg-white text-slate-600 text-xs py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            
            {/* Column 1: Brand Info */}
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded bg-blue-700 flex items-center justify-center text-white font-black text-xs shadow-xs">
                  GB
                </div>
                <span className="font-extrabold text-slate-900 text-base tracking-tight">
                  GSTBillo
                </span>
                <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded border border-blue-200">
                  Free
                </span>
              </div>
              <p className="text-slate-500 text-xs leading-relaxed max-w-sm">
                Fast, professional GST and Non-GST invoice maker for Indian retailers, shopkeepers, distributors, and freelancers.
              </p>
              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                <span>Made in India • Compliant with Indian GST Rule 46</span>
              </div>
            </div>

            {/* Column 2: Product */}
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Product</div>
              <ul className="space-y-2">
                <li><Link to="/invoices/new" className="hover:text-blue-700 transition-colors">Create New Bill</Link></li>
                <li><a href="#features" className="hover:text-blue-700 transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-blue-700 transition-colors">How It Works</a></li>
                <li><a href="#templates" className="hover:text-blue-700 transition-colors">Bill Templates</a></li>
                <li><a href="#faq" className="hover:text-blue-700 transition-colors">FAQ</a></li>
              </ul>
            </div>

            {/* Column 3: Free Tools & Guides (Only Valid Routes) */}
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Free Tools &amp; Guides</div>
              <ul className="space-y-2">
                <li><Link to="/gst-bill-kaise-banaye" className="hover:text-blue-700 transition-colors">GST Bill Kaise Banaye</Link></li>
                <li><Link to="/vyapar-alternative-free" className="hover:text-blue-700 transition-colors">Free Vyapar Alternative</Link></li>
                <li><Link to="/gst-invoice-format" className="hover:text-blue-700 transition-colors">GST Invoice Format (Rule 46)</Link></li>
                <li><Link to="/free-billing-software-for-shop" className="hover:text-blue-700 transition-colors">Shop Billing Software</Link></li>
                <li><Link to="/invoices/new" className="hover:text-blue-700 transition-colors">Free Invoice Generator</Link></li>
              </ul>
            </div>

            {/* Column 4: Legal & Support */}
            <div className="space-y-2.5">
              <div className="font-bold text-slate-900 text-xs uppercase tracking-wider">Legal &amp; Support</div>
              <ul className="space-y-2">
                <li><Link to="/privacy-policy" className="hover:text-blue-700 transition-colors">Privacy Policy</Link></li>
                <li><Link to="/terms-of-use" className="hover:text-blue-700 transition-colors">Terms of Use</Link></li>
                <li><Link to="/support" className="hover:text-blue-700 transition-colors">Support Desk</Link></li>
                <li><Link to="/contact" className="hover:text-blue-700 transition-colors">Contact Form</Link></li>
                <li><a href="mailto:developertechx@gmail.com" className="text-blue-700 font-semibold hover:underline break-all">developertechx@gmail.com</a></li>
              </ul>
            </div>

          </div>

          <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <div>
              © 2026 GSTBillo. Free GST Bill Maker &amp; Invoice Generator. All rights reserved.
            </div>
            <div>
              Made for Indian Retailers, Shopkeepers &amp; Small Businesses
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
}
