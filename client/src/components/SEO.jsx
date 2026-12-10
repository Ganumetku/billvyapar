import React, { useEffect } from 'react';

const CANONICAL_ORIGIN = 'https://gstbillo.com';
const SITE_URL = typeof window !== 'undefined' && window.location.origin ? window.location.origin : (import.meta.env.VITE_APP_URL || CANONICAL_ORIGIN);
const DEFAULT_TITLE = 'GSTBillo - Free GST Bill Maker & Invoice Generator';
const DEFAULT_DESCRIPTION = 'GST bill kaise banaye? GSTBillo par 20 second me free GST & Non-GST bill banayein. WhatsApp share, UPI QR code, zero watermark. Free Vyapar alternative.';
const DEFAULT_OG_IMAGE = `${CANONICAL_ORIGIN}/og-image.png`;

export function normalizeCanonicalUrl(rawUrl, pathnameFallback = '/') {
  const input = (rawUrl || '').trim();
  const basePath = pathnameFallback || '/';
  try {
    const parsed = input
      ? new URL(input.replace(/https:\/\/(billvyapar\.vercel\.app|billvyapar-gst\.vercel\.app)/g, CANONICAL_ORIGIN), CANONICAL_ORIGIN)
      : new URL(basePath, CANONICAL_ORIGIN);
    const cleanPath = parsed.pathname !== '/' ? parsed.pathname.replace(/\/+$/, '') : '/';
    return `${CANONICAL_ORIGIN}${cleanPath}`;
  } catch (e) {
    return `${CANONICAL_ORIGIN}/`;
  }
}

const DEFAULT_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      "name": "GSTBillo",
      "alternateName": "GST Bill Maker & Free Invoice Generator",
      "url": "https://gstbillo.com",
      "image": `${SITE_URL}/og-image.png`,
      "operatingSystem": "Web, iOS, Android, Windows, macOS",
      "applicationCategory": "BusinessApplication",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "INR"
      },
      "featureList": [
        "20-Second Fast Billing with Live Invoice Preview",
        "GST Bill Maker with Instant WhatsApp Share",
        "Auto CGST, SGST & IGST Tax Calculator",
        "Dynamic UPI Payment QR Code on Bills",
        "GSTR-1 JSON & Excel Tax Reports Export",
        "Parties Khata & Inventory Stock Tracking"
      ]
    },
    {
      "@type": "Organization",
      "name": "GSTBillo",
      "url": "https://gstbillo.com",
      "logo": `${SITE_URL}/og-image.png`
    }
  ]
};

export default function SEO({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  canonicalUrl,
  ogType = 'website',
  ogImage = DEFAULT_OG_IMAGE,
  noindex = false,
  schemaData = null,
  exactTitle = false,
}) {
  useEffect(() => {
    // Update Title (Keep under 60 chars)
    const fullTitle = exactTitle || title.includes('GSTBillo') ? title : `${title} | GSTBillo`;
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
    
    // Remove meta keywords tag if present
    const existingKeywords = document.querySelector('meta[name="keywords"]');
    if (existingKeywords) existingKeywords.remove();

    setMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );

    // OpenGraph Tags
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', fullTitle);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', description);
    setMetaTag('meta[property="og:type"]', 'property', 'og:type', ogType);
    setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'GSTBillo');
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage);

    const currentUrl = normalizeCanonicalUrl(
      canonicalUrl,
      typeof window !== 'undefined' ? window.location.pathname : '/'
    );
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
    const activeSchema = schemaData || DEFAULT_SCHEMA;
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
  }, [title, description, canonicalUrl, ogType, ogImage, noindex, schemaData, exactTitle]);

  return null;
}
