import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ReactDOMServer from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server.mjs';

import Landing from './pages/Landing';
import GstBillKaiseBanaye, {
  GST_BILL_GUIDE_TITLE,
  GST_BILL_GUIDE_DESCRIPTION,
  GST_BILL_GUIDE_SCHEMA
} from './pages/GstBillKaiseBanaye';
import HandwrittenGstBillFormat, {
  HANDWRITTEN_GUIDE_TITLE,
  HANDWRITTEN_GUIDE_DESCRIPTION,
  HANDWRITTEN_GUIDE_SCHEMA
} from './pages/HandwrittenGstBillFormat';
import GstCalculator, {
  GST_CALCULATOR_TITLE,
  GST_CALCULATOR_DESCRIPTION,
  GST_CALCULATOR_SCHEMA
} from './pages/GstCalculator';
import HsnCodeFinder, {
  HSN_FINDER_TITLE,
  HSN_FINDER_DESCRIPTION,
  HSN_FINDER_SCHEMA
} from './pages/HsnCodeFinder';
import HsnChapterPage, {
  formatChapterSeoTitle,
  formatChapterSeoDescription,
  buildChapterSchema
} from './pages/HsnChapterPage';
import SacCodeListPage, {
  SAC_LIST_TITLE,
  SAC_LIST_DESCRIPTION,
  SAC_LIST_SCHEMA
} from './pages/SacCodeListPage';
import { HSN_CHAPTERS_META, SAC_TOTAL_COUNT } from './utils/hsnChaptersMeta';
import VyaparAlternativeFree from './pages/VyaparAlternativeFree';
import GstInvoiceFormat from './pages/GstInvoiceFormat';
import FreeBillingSoftwareForShop from './pages/FreeBillingSoftwareForShop';
import InvoiceTemplates from './pages/InvoiceTemplates';
import About from './pages/About';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsOfUse from './pages/TermsOfUse';
import ContactSupport from './pages/ContactSupport';
import NotFound from './pages/NotFound';
import RelatedGuides from './components/RelatedGuides';
import Footer from './components/Footer';

// Lightweight SSR shell for /invoices/new so crawlers see accurate metadata and tool overview
// without bundling heavy client-only PDF/QR libraries into the SSR pass.
function CreateInvoiceSSRShell() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8 text-slate-900">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="inline-block px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold">
          20-Second Fast Billing • No Signup Required
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Free Online GST Bill Generator &amp; Invoice Maker
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
          Create Rule 46 compliant GST tax invoices and Non-GST retail cash memos online in 20 seconds. Automatic CGST, SGST, and IGST calculation, dynamic UPI payment QR code, 2-inch and 3-inch thermal printing, A4 PDF download with zero watermark, and 1-click WhatsApp sharing.
        </p>
      </div>
      <RelatedGuides currentPath="/invoices/new" />
    </div>
  );
}

// Lightweight SSR shell for auth routes so static HTML contains noindex, follow immediately.
function AuthSSRShell({ heading, subtitle }) {
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-3">
        <h1 className="text-2xl font-extrabold text-slate-900">{heading}</h1>
        <p className="text-xs text-slate-500">{subtitle}</p>
      </div>
    </div>
  );
}

// Define the public routes to pre-render along with their SEO metadata
export const routesConfig = {
  '/': {
    title: 'Free GST Bill Maker & Online Invoice Generator | GSTBillo',
    description: 'Create free GST & Non-GST bills online in 20 seconds. Instant A4 PDF download, WhatsApp share, dynamic UPI QR code, thermal print & zero watermark.',
    canonical: 'https://gstbillo.com/',
    component: Landing,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          "name": "GSTBillo",
          "alternateName": "GST Bill Maker & Free Invoice Generator",
          "url": "https://gstbillo.com",
          "image": "https://gstbillo.com/og-image.png",
          "operatingSystem": "Web, iOS, Android, Windows, macOS",
          "applicationCategory": "BusinessApplication",
          "featureList": [
            "20-Second Fast Billing with Live Invoice Preview",
            "GST Bill Maker with Instant WhatsApp Share",
            "Auto CGST, SGST & IGST Tax Calculator",
            "UPI Payment QR Code on Every Bill",
            "2-inch & 3-inch Thermal Receipt Print",
            "Zero Watermark on Bills"
          ]
        },
        {
          "@type": "Organization",
          "name": "GSTBillo",
          "url": "https://gstbillo.com",
          "logo": "https://gstbillo.com/og-image.png"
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
          "mainEntity": [
            {
              "@type": "Question",
              "name": "GST bill kaise banaye?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Click 'Create New Bill', enter your shop details, add the customer name, add products with their applicable GST rate (0%, 5%, 18%, 40%, or custom %), and click Download PDF or WhatsApp. You can download the A4 invoice immediately without registration."
              }
            },
            {
              "@type": "Question",
              "name": "Can I create bills without creating an account?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. You can start creating bills immediately as a guest without signing up. Your data is stored safely in your browser. When you create a free account, your data syncs securely to our cloud database."
              }
            },
            {
              "@type": "Question",
              "name": "Where are my guest bills stored?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Guest bills and shop details are saved in your browser on this device only. Clearing your browser data will erase them. Create a free account to keep your bills safe and use them on any device."
              }
            },
            {
              "@type": "Question",
              "name": "Can I make bills if I do not have a GST number?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Select the Non-GST option (Bill of Supply) to generate a standard retail cash memo or quotation with zero tax calculation."
              }
            },
            {
              "@type": "Question",
              "name": "Is there any watermark on the generated PDF?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "No. Invoices generated on GSTBillo have zero watermarks, zero background logos, and zero promotional advertisements."
              }
            },
            {
              "@type": "Question",
              "name": "How does the UPI payment QR code work?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Enter your UPI ID (your PhonePe, Google Pay or Paytm ID) in your shop details. A QR code with the exact bill amount prints on every bill. Your customer scans it with any UPI app and the money goes straight to your bank account."
              }
            },
            {
              "@type": "Question",
              "name": "Can I print on a thermal receipt printer?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Tap Print and choose a 2-inch (58mm) or 3-inch (80mm) receipt, or a normal A4 page. Any thermal printer that your phone or computer can print to will work."
              }
            }
          ]
        }
      ]
    }
  },
  '/invoices/new': {
    title: 'Free Online GST Bill Generator (20-Sec Maker) | GSTBillo',
    description: 'Generate free GST tax invoices & Non-GST cash memos online without signup. Auto CGST/SGST/IGST, UPI QR code, A4 PDF, thermal print & WhatsApp share.',
    canonical: 'https://gstbillo.com/invoices/new',
    noindex: true,
    component: CreateInvoiceSSRShell,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          "name": "GSTBillo Online GST Bill Generator",
          "url": "https://gstbillo.com/invoices/new",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web Browser, Android, iOS, Windows, macOS",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "INR"
          }
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
            { "@type": "ListItem", "position": 2, "name": "Create GST Bill Online", "item": "https://gstbillo.com/invoices/new" }
          ]
        }
      ]
    }
  },
  '/gst-bill-kaise-banaye': {
    title: GST_BILL_GUIDE_TITLE,
    description: GST_BILL_GUIDE_DESCRIPTION,
    canonical: 'https://gstbillo.com/gst-bill-kaise-banaye',
    component: GstBillKaiseBanaye,
    schema: GST_BILL_GUIDE_SCHEMA
  },
  '/gst-calculator': {
    title: GST_CALCULATOR_TITLE,
    description: GST_CALCULATOR_DESCRIPTION,
    canonical: 'https://gstbillo.com/gst-calculator',
    component: GstCalculator,
    schema: GST_CALCULATOR_SCHEMA
  },
  '/handwritten-gst-bill-format': {
    title: HANDWRITTEN_GUIDE_TITLE,
    description: HANDWRITTEN_GUIDE_DESCRIPTION,
    canonical: 'https://gstbillo.com/handwritten-gst-bill-format',
    component: HandwrittenGstBillFormat,
    schema: HANDWRITTEN_GUIDE_SCHEMA
  },
  '/vyapar-alternative-free': {
    title: 'Free Vyapar Alternative - Online GST Billing | GSTBillo',
    description: 'Looking for a free Vyapar alternative? Create GST & Non-GST bills in your browser in 20 sec with WhatsApp share, UPI QR, thermal print & zero watermark.',
    canonical: 'https://gstbillo.com/vyapar-alternative-free',
    component: VyaparAlternativeFree,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          "name": "GSTBillo - Free Vyapar Alternative",
          "url": "https://gstbillo.com/vyapar-alternative-free",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web Browser, Android, iOS, Windows, macOS"
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
            { "@type": "ListItem", "position": 2, "name": "Vyapar Alternative Free", "item": "https://gstbillo.com/vyapar-alternative-free" }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "What makes GSTBillo a convenient billing software?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "GSTBillo is built for small business owners and retail shops who want to create bills quickly without downloading heavy software. It offers instant PDF creation, WhatsApp sharing, dynamic UPI QR codes, and thermal printing directly from the web browser."
              }
            },
            {
              "@type": "Question",
              "name": "Can I use GSTBillo without installing an application?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. GSTBillo runs entirely inside modern web browsers on mobile phones, tablets, and computers without requiring local installation or software updates."
              }
            },
            {
              "@type": "Question",
              "name": "Is my billing data secure?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Guest bills are stored securely in your browser, and registered accounts synchronize with encrypted cloud storage so you can access your bills safely."
              }
            },
            {
              "@type": "Question",
              "name": "Can I import existing customer and item catalogs?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes, you can import item catalogs and customer directories via CSV spreadsheet formats."
              }
            }
          ]
        }
      ]
    }
  },
  '/gst-invoice-format': {
    title: 'GST Invoice Format (Rule 46) & Bill Templates | GSTBillo',
    description: 'Complete GST invoice format under Rule 46 of CGST Rules, 2017 (including Rule 46(b) serial number). Compare Excel, Word, bill book & free online templates.',
    canonical: 'https://gstbillo.com/gst-invoice-format',
    component: GstInvoiceFormat,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Article",
          "headline": "GST Invoice Format in India: 16 Mandatory Rules & Online Generator",
          "url": "https://gstbillo.com/gst-invoice-format"
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
            { "@type": "ListItem", "position": 2, "name": "GST Invoice Format", "item": "https://gstbillo.com/gst-invoice-format" }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Excel ya Word format ke mukable online generator kyun behtar hai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Excel ya Word templates me formula galti se delete ho jate hain, CGST/SGST ka split manually karna padta hai, aur invoice serial number duplicate hone ka khatra rehta hai. GSTBillo online generator me tax calculation 100% accurate hoti hai aur data cloud me safe rehta hai."
              }
            },
            {
              "@type": "Question",
              "name": "HSN code kitne digit ka hona chahiye?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Turnover ₹5 Crore tak ke vyapariyon ke liye B2B invoices par kam se kam 4-digit HSN code anivarya hai. ₹5 Crore se adhik turnover walo ke liye 6-digit HSN code zaroori hota hai."
              }
            },
            {
              "@type": "Question",
              "name": "Kya retail cash memo par GSTIN likhna zaroori hai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Agar aap GST registered hain, toh aapka apna GSTIN har bill par hona zaroori hai. Retail customer agar unregistered hai toh unka GSTIN hona zaroori nahi hota."
              }
            },
            {
              "@type": "Question",
              "name": "Invoice serial number ka format kaisa hona chahiye?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "GST rules ke tehat invoice number me alphabets, numbers, hyphens (-) aur slashes (/) use kar sakte hain (maximum 16 characters). Har financial year me serial number unique hona chahiye (jaise INV-2026-001)."
              }
            }
          ]
        }
      ]
    }
  },
  '/free-billing-software-for-shop': {
    title: 'Free Billing Software for Retail Shop & Kirana | GSTBillo',
    description: 'Free billing software for retail shops, kirana & dukaan in India. Make GST/Non-GST bills in 20 sec, 2-inch thermal print, UPI QR & WhatsApp bill share.',
    canonical: 'https://gstbillo.com/free-billing-software-for-shop',
    component: FreeBillingSoftwareForShop,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "SoftwareApplication",
          "name": "GSTBillo - Free Billing Software for Shop",
          "url": "https://gstbillo.com/free-billing-software-for-shop",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web Browser, Android, iOS, Windows, macOS"
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
            { "@type": "ListItem", "position": 2, "name": "Free Billing Software for Shop", "item": "https://gstbillo.com/free-billing-software-for-shop" }
          ]
        },
        {
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Dukaan me billing ke liye kya computer zaroori hai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Nahi, bilkul zaroori nahi hai. GSTBillo aapke mobile phone, tablet ya laptop kisi par bhi browser me chalta hai. Aap apne smartphone se poori dukaan ki billing chala sakte hain."
              }
            },
            {
              "@type": "Question",
              "name": "Kya ye software kirana dukaan ke kachhe bill (non-GST) bana sakta hai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Haa, GSTBillo me aap 'Non-GST / Estimate' chunein. Isme bina tax ke seedha item aur rate jodkar raseed ban jaati hai."
              }
            },
            {
              "@type": "Question",
              "name": "Thermal printer kaise connect hota hai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Mobile se Bluetooth thermal printer connect karein, ya computer se USB cable lagayein. GSTBillo me 'Print' dabate hi seedha print dialog khul jata hai."
              }
            },
            {
              "@type": "Question",
              "name": "Kya billing ke liye internet hona zaroori hai?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "GSTBillo offline-friendly storage use karta hai. Agar internet thodi der ke liye band bhi ho jaye, toh bhi aapka local bill data browser me surakshit rehta hai."
              }
            }
          ]
        }
      ]
    }
  },
  '/invoice-templates': {
    title: 'Free GST Invoice Templates (A4 PDF & Thermal) | GSTBillo',
    description: 'Free GST and Non-GST invoice templates for kirana, electronics, garments and wholesale shops. Fill in your details and download the PDF in 20 seconds.',
    canonical: 'https://gstbillo.com/invoice-templates',
    component: InvoiceTemplates,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          "name": "Free GST Invoice Templates for Indian Businesses",
          "url": "https://gstbillo.com/invoice-templates"
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
            { "@type": "ListItem", "position": 2, "name": "Free GST Invoice Templates", "item": "https://gstbillo.com/invoice-templates" }
          ]
        }
      ]
    }
  },
  '/about': {
    title: 'About GSTBillo - Free GST Bill Maker for India',
    description: 'About GSTBillo: a fast, browser-based GST and Non-GST invoice generator designed for Indian retailers, kirana shops, distributors, and freelancers.',
    canonical: 'https://gstbillo.com/about',
    component: About,
    schema: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "AboutPage",
          "name": "About GSTBillo",
          "url": "https://gstbillo.com/about"
        },
        {
          "@type": "Organization",
          "name": "GSTBillo",
          "url": "https://gstbillo.com",
          "logo": "https://gstbillo.com/og-image.png"
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://gstbillo.com/" },
            { "@type": "ListItem", "position": 2, "name": "About GSTBillo", "item": "https://gstbillo.com/about" }
          ]
        }
      ]
    }
  },
  '/privacy-policy': {
    title: 'Privacy Policy | GSTBillo Free GST Billing',
    description: 'Privacy policy and user data storage protection standards for GSTBillo free GST invoice generator.',
    canonical: 'https://gstbillo.com/privacy-policy',
    noindex: true,
    component: PrivacyPolicy
  },
  '/terms-of-use': {
    title: 'Terms of Use | GSTBillo Free GST Billing',
    description: 'Terms and conditions for using GSTBillo free GST billing and invoice generator platform.',
    canonical: 'https://gstbillo.com/terms-of-use',
    noindex: true,
    component: TermsOfUse
  },
  '/contact': {
    title: 'Contact Us - GSTBillo Free GST Billing',
    description: 'Contact the GSTBillo team for questions about GST invoicing, thermal printing, or business billing support.',
    canonical: 'https://gstbillo.com/contact',
    component: ContactSupport,
    props: { canonicalPath: '/contact' }
  },
  '/support': {
    title: 'Contact Support & Help | GSTBillo',
    description: 'Customer support and help desk for GSTBillo free GST invoice generator. Submit a ticket for billing, printer, or GST invoice help.',
    canonical: 'https://gstbillo.com/contact',
    component: ContactSupport,
    props: { canonicalPath: '/support' }
  },
  '/login': {
    title: 'Sign In - GSTBillo GST Bill Maker',
    description: 'Sign in to your GSTBillo account to manage invoices, products, customers, and tax returns.',
    canonical: 'https://gstbillo.com/login',
    noindex: true,
    component: AuthSSRShell,
    props: { heading: 'Welcome Back to GSTBillo', subtitle: 'Sign in to manage your GST invoices & customer ledger' }
  },
  '/signup': {
    title: 'Create Free Business Account - GSTBillo GST Bill Maker',
    description: 'Register for GSTBillo free online GST invoice generator and billing software.',
    canonical: 'https://gstbillo.com/signup',
    noindex: true,
    component: AuthSSRShell,
    props: { heading: 'Create Free GSTBillo Account', subtitle: 'Start issuing GST compliant tax invoices in 20 seconds' }
  },
  '/forgot-password': {
    title: 'Reset Password - GSTBillo GST Bill Maker',
    description: 'Securely reset your password using email verification.',
    canonical: 'https://gstbillo.com/forgot-password',
    noindex: true,
    component: AuthSSRShell,
    props: { heading: 'Forgot Password?', subtitle: 'Enter your registered email address to receive a password recovery link.' }
  },
  '/reset-password': {
    title: 'Set New Password | GSTBillo',
    description: 'Set a new password for your GSTBillo account.',
    canonical: 'https://gstbillo.com/reset-password',
    noindex: true,
    component: AuthSSRShell,
    props: { heading: 'Set New Password', subtitle: 'Enter a new password for your GSTBillo account.' }
  },
  '/404': {
    title: 'Page Not Found | GSTBillo',
    description: 'The page you are looking for could not be found on GSTBillo.',
    canonical: 'https://gstbillo.com/404',
    noindex: true,
    component: NotFound,
    exactTitle: true
  },
  '/hsn-code-finder': {
    title: HSN_FINDER_TITLE,
    description: HSN_FINDER_DESCRIPTION,
    canonical: 'https://gstbillo.com/hsn-code-finder',
    component: HsnCodeFinder,
    schema: HSN_FINDER_SCHEMA,
    exactTitle: true
  },
  '/sac-code-list': {
    title: SAC_LIST_TITLE,
    description: SAC_LIST_DESCRIPTION,
    canonical: 'https://gstbillo.com/sac-code-list',
    component: SacCodeListPage,
    schema: SAC_LIST_SCHEMA,
    exactTitle: true,
    ssrDataFile: 'data/sac.json',
    ssrDataProp: 'initialSacData'
  },
  ...Object.fromEntries(
    HSN_CHAPTERS_META.flatMap((ch) => {
      const chParts = ch.parts?.length
        ? ch.parts
        : [{ part: 1, slug: `chapter-${ch.code}`, fromHeading: `${ch.code}00`, toHeading: `${ch.code}99`, totalCodes: ch.totalCodes }];
      return chParts.map((partInfo) => {
        const partLabel = chParts.length > 1
          ? ` Part ${partInfo.part} (Headings ${partInfo.fromHeading}–${partInfo.toHeading})`
          : '';
        return [
          `/hsn-code/${partInfo.slug}`,
          {
            title: formatChapterSeoTitle(ch.code, ch.name, partInfo, chParts.length),
            description: formatChapterSeoDescription(ch.code, ch.name, partLabel, partInfo.totalCodes),
            canonical: `https://gstbillo.com/hsn-code/${partInfo.slug}`,
            component: HsnChapterPage,
            schema: buildChapterSchema(ch.code, ch.name, partInfo, chParts.length),
            exactTitle: true,
            props: { chapterCode: ch.code, partNumber: partInfo.part },
            ssrDataFile: `data/hsn/ch-${ch.code}.json`,
            ssrDataProp: 'initialChapterData'
          }
        ];
      });
    })
  )
};

const ssrJsonCache = new Map();
function readPublicSsrJson(relPath) {
  if (!relPath) return null;
  if (ssrJsonCache.has(relPath)) return ssrJsonCache.get(relPath);
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.resolve(process.cwd(), 'public', relPath),
    path.resolve(process.cwd(), 'client/public', relPath),
    path.resolve(currentDir, '../public', relPath),
    path.resolve(currentDir, '../../public', relPath)
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8'));
      ssrJsonCache.set(relPath, parsed);
      return parsed;
    }
  }
  return null;
}

// Top SSR Navigation Bar
function SSRNavbar() {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <a href="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="h-7 w-7 sm:h-8 sm:w-8 rounded-lg bg-blue-700 flex items-center justify-center text-white font-extrabold text-xs sm:text-sm shadow-xs shrink-0">
              GB
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-slate-900 text-base sm:text-lg tracking-tight whitespace-nowrap">
                GSTBillo
              </span>
              <span className="hidden sm:inline-block bg-slate-100 text-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-slate-200 whitespace-nowrap">
                Free Bill Maker
              </span>
            </div>
          </a>
        </div>
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6 h-full shrink-0 text-xs lg:text-sm font-medium text-slate-600 whitespace-nowrap">
          <a href="/#how-it-works" className="hover:text-slate-900 transition-colors">How It Works</a>
          <a href="/#templates" className="hover:text-slate-900 transition-colors">Sample Bills</a>
          <a href="/#features" className="hover:text-slate-900 transition-colors">Features</a>
          <a href="/#faq" className="hover:text-slate-900 transition-colors">FAQ</a>
          <a href="/gst-calculator" className="hover:text-slate-900 transition-colors">GST Calculator</a>
          <a href="/gst-bill-kaise-banaye" className="hover:text-slate-900 transition-colors">Guide</a>
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Header Language Toggle EN | हिंदी */}
          <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px] sm:text-xs font-semibold shrink-0">
            <span className="px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded bg-blue-700 text-white shadow-xs">EN</span>
            <span className="px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded text-slate-600">हिंदी</span>
          </div>
          <a
            href="/login"
            className="hidden sm:flex px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors whitespace-nowrap min-h-[40px] items-center"
          >
            Sign In
          </a>
          <a
            href="/invoices/new"
            className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white hover:bg-blue-800 transition-colors shadow-xs whitespace-nowrap flex items-center shrink-0"
          >
            <span className="hidden sm:inline">Create&nbsp;</span>New Bill
          </a>
        </div>
      </div>
    </header>
  );
}

export function renderRoute(url) {
  const config = routesConfig[url] || routesConfig['/'];
  const Component = config.component;
  const extraProps = {};
  if (config.ssrDataFile && config.ssrDataProp) {
    extraProps[config.ssrDataProp] = readPublicSsrJson(config.ssrDataFile);
  }

  const html = ReactDOMServer.renderToString(
    <StaticRouter location={url}>
      <div className="min-h-screen bg-[#fafafa] text-slate-900 flex flex-col font-sans pb-16 md:pb-0">
        <SSRNavbar />
        <main className="flex-1">
          <Component {...(config.props || {})} {...extraProps} />
        </main>
        <Footer />
      </div>
    </StaticRouter>
  );

  return {
    html,
    metadata: config
  };
}
