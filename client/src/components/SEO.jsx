import React, { useEffect } from 'react';

const SITE_URL = typeof window !== 'undefined' && window.location.origin ? window.location.origin : (import.meta.env.VITE_APP_URL || 'https://gstbillo.com');
const DEFAULT_TITLE = 'GST Bill Maker & Free Online Invoice Generator - GSTBillo (20-Sec Billing)';
const DEFAULT_DESCRIPTION = 'GST bill kaise banaye? GSTBillo par 20 second me free GST & Non-GST invoice banayein, live preview dekhein aur WhatsApp par share karein. 100% Free Vyapar alternative with UPI QR.';
const DEFAULT_KEYWORDS = 'GST bill maker, free GST bill kaise banaye, online GST invoice generator, bill banane wala software, vyapar alternative free, gst bill with whatsapp share, mobile billing software india, fast gst invoice maker, 20 second billing';
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.svg`;

const DEFAULT_SOFTWARE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "GSTBillo",
  "alternateName": "GST Bill Maker",
  "operatingSystem": "Web, iOS, Android, Windows, macOS",
  "applicationCategory": "BusinessApplication",
  "offers": {
    "@type": "Offer",
    "price": "0",
    "priceCurrency": "INR"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.9",
    "ratingCount": "1420"
  },
  "featureList": [
    "20-Second Fast Billing with Live Invoice Preview",
    "GST Bill Maker with Instant WhatsApp Share",
    "Auto CGST, SGST & IGST Tax Calculator",
    "Dynamic UPI Payment QR Code on Bills",
    "GSTR-1 JSON & Excel Tax Reports Export",
    "Parties Khata & Inventory Stock Tracking"
  ]
};

export default function SEO({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  canonicalUrl,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  noindex = false,
  schemaData = null,
}) {
  useEffect(() => {
    // Update Title
    const fullTitle = title.includes('GSTBillo') ? title : `${title} | GSTBillo - GST Bill Maker`;
    document.title = fullTitle;

    // Helper to update or create meta tags
    const setMetaTag = (selector, attributeName, attributeValue, content) => {
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attributeName, attributeValue);
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // Standard Meta Tags
    setMetaTag('meta[name="description"]', 'name', 'description', description);
    setMetaTag('meta[name="keywords"]', 'name', 'keywords', keywords);
    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    // OpenGraph Tags
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', ogType);
    setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'GSTBillo GST Billing');
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage);

    const currentUrl = canonicalUrl
      ? (canonicalUrl.replace(/https:\/\/(billvyapar\.vercel\.app|billvyapar-gst\.vercel\.app)/g, 'https://gstbillo.com'))
      : (typeof window !== 'undefined' ? window.location.href : SITE_URL);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', currentUrl);

    // Twitter Card Tags
    setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', fullTitle);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description);
    setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', ogImage);

    // Canonical Tag
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', currentUrl);

    // JSON-LD Structured Data Script
    const activeSchema = schemaData || DEFAULT_SOFTWARE_SCHEMA;
    let jsonLdScript = document.querySelector('script[id="seo-json-ld"]');
    if (activeSchema) {
      if (!jsonLdScript) {
        jsonLdScript = document.createElement('script');
        jsonLdScript.setAttribute('type', 'application/ld+json');
        jsonLdScript.setAttribute('id', 'seo-json-ld');
        document.head.appendChild(jsonLdScript);
      }
      jsonLdScript.textContent = JSON.stringify(activeSchema);
    } else if (jsonLdScript) {
      jsonLdScript.remove();
    }
  }, [title, description, keywords, canonicalUrl, ogType, ogImage, noindex, schemaData]);

  return null;
}
