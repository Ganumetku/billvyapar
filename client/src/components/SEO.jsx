import React, { useEffect } from 'react';

const SITE_URL = 'https://billvyapar.vercel.app';
const DEFAULT_TITLE = 'BillVyapar - Free GST Invoice Generator & Billing Software India';
const DEFAULT_DESCRIPTION = 'Free online GST invoice generator & billing software for Indian businesses, freelancers, and SMEs. Instant PDF invoicing, HSN/SAC codes, CGST/SGST/IGST tax calculation, and GSTR reporting.';
const DEFAULT_KEYWORDS = 'GST invoice generator, free billing software India, GST invoice format, HSN code billing, GSTR-1 report generator, online invoice maker, Indian tax invoice, GST bill maker';
const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.svg`;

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
    const fullTitle = title.includes('BillVyapar') ? title : `${title} | BillVyapar GST Billing`;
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
    setMetaTag('meta[property="og:site_name"]', 'property', 'og:site_name', 'BillVyapar GST Billing');
    setMetaTag('meta[property="og:image"]', 'property', 'og:image', ogImage);

    const currentUrl = canonicalUrl || (typeof window !== 'undefined' ? window.location.href : SITE_URL);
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
    let jsonLdScript = document.querySelector('script[id="seo-json-ld"]');
    if (schemaData) {
      if (!jsonLdScript) {
        jsonLdScript = document.createElement('script');
        jsonLdScript.setAttribute('type', 'application/ld+json');
        jsonLdScript.setAttribute('id', 'seo-json-ld');
        document.head.appendChild(jsonLdScript);
      }
      jsonLdScript.textContent = JSON.stringify(schemaData);
    } else if (jsonLdScript) {
      jsonLdScript.remove();
    }
  }, [title, description, keywords, canonicalUrl, ogType, ogImage, noindex, schemaData]);

  return null;
}
