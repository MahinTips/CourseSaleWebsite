/**
 * Super SEO & Social Metadata Engine
 * Supports Site-wide SEO defaults AND Per-Page SEO Overrides (Custom Browser Title, Favicon,
 * Meta Description, Keywords, Canonical URL, OpenGraph, Twitter Card, Google Analytics,
 * Search Console Verification, Facebook Pixel & Schema.org JSON-LD).
 */

import { updateTenantBranding } from './domainResolver';

const setMeta = (attribute, attrValue, content) => {
  if (typeof document === 'undefined') return;
  try {
    const existing = document.querySelector(`meta[${attribute}="${attrValue}"]`);
    if (!content) {
      if (existing) existing.remove();
      return;
    }
    const el = existing || document.createElement('meta');
    el.setAttribute(attribute, attrValue);
    el.setAttribute('content', content);
    if (!existing) document.head.appendChild(el);
  } catch {
    // ignore DOM meta failures
  }
};

const setLink = (rel, href) => {
  if (typeof document === 'undefined' || !href) return;
  try {
    let el = document.querySelector(`link[rel="${rel}"]`);
    if (!el) {
      el = document.createElement('link');
      el.setAttribute('rel', rel);
      document.head.appendChild(el);
    }
    el.setAttribute('href', href);
  } catch {
    // ignore
  }
};

const setSchemaJsonLd = (schemaObj) => {
  if (typeof document === 'undefined') return;
  try {
    const scriptId = 'tenant-seo-jsonld';
    let script = document.getElementById(scriptId);
    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schemaObj, null, 2);
  } catch {
    // ignore
  }
};

const injectGoogleAnalytics = (measurementId) => {
  if (typeof document === 'undefined' || !measurementId?.trim()) return;
  const cleanId = measurementId.trim();
  const scriptId = `ga-script-${cleanId}`;
  if (document.getElementById(scriptId)) return;

  const s = document.createElement('script');
  s.id = scriptId;
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${cleanId}`;
  document.head.appendChild(s);

  const inline = document.createElement('script');
  inline.id = `ga-inline-${cleanId}`;
  inline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${cleanId}');`;
  document.head.appendChild(inline);
};

/**
 * Applies full SEO + Browser Title + Per-Page Favicon + Schema.org JSON-LD.
 */
export const applyTenantSeo = ({
  tenant = {},
  siteConfig = {},
  customPage = null
} = {}) => {
  if (typeof document === 'undefined') return;

  const brandName = (
    siteConfig?.header?.brandNameBn ||
    siteConfig?.header?.brandNameEn ||
    tenant?.brandNameBn ||
    tenant?.brandNameEn ||
    'Smart Academy'
  ).trim();

  const globalSeo = siteConfig?.seo || {};
  const pageSeo = customPage?.seo || {};
  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  // 1. Browser Title (Per-Page overrides Global SEO)
  const pageTitle = (
    pageSeo.browserTitle ||
    (customPage?.title ? `${customPage.title} | ${brandName}` : '') ||
    globalSeo.browserTitle ||
    `${brandName}${siteConfig?.header?.tagline ? ` — ${siteConfig.header.tagline}` : ''}`
  ).trim();

  // 2. Favicon (Per-Page Favicon overrides Site-wide Favicon -> Logo -> Default)
  const effectiveFavicon = (
    pageSeo.faviconUrl ||
    customPage?.faviconUrl ||
    globalSeo.faviconUrl ||
    siteConfig?.header?.faviconUrl ||
    siteConfig?.header?.logoUrl ||
    tenant?.faviconUrl ||
    tenant?.logoUrl ||
    '/favicon.svg'
  ).trim();

  updateTenantBranding({ title: pageTitle, faviconUrl: effectiveFavicon });

  // 3. Meta Description
  let description = pageSeo.metaDescription || '';
  if (!description && customPage?.content) {
    description = String(customPage.content)
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 160);
  }
  if (!description) {
    description =
      globalSeo.metaDescription ||
      siteConfig?.hero?.subtitle ||
      siteConfig?.footer?.aboutText ||
      `${brandName} — অফিশিয়াল ডিজিটাল ওয়েবসাইট ও অনলাইন ভর্তি/কোর্স পোর্টাল।`;
  }
  description = description.slice(0, 160);

  // 4. Keywords
  const keywords = (
    pageSeo.metaKeywords ||
    globalSeo.metaKeywords ||
    `${brandName}, অনলাইন কোর্স, কোচিং সেন্টার, স্কুল কলেজ, অনলাইন ভর্তি ফরম`
  ).trim();

  // 5. OG / Twitter Image
  const ogImage = (
    pageSeo.ogImage ||
    customPage?.featuredImage ||
    globalSeo.ogImage ||
    siteConfig?.hero?.imageUrl ||
    siteConfig?.header?.logoUrl ||
    `${origin}/favicon.svg`
  ).trim();

  // 6. Robots & Canonical
  const robots = (pageSeo.robots || globalSeo.robots || 'index, follow, max-image-preview:large').trim();
  const canonicalUrl = (
    pageSeo.canonicalUrl ||
    globalSeo.canonicalUrl ||
    currentUrl.split('?')[0].split('#')[0]
  ).trim();

  setMeta('name', 'description', description);
  setMeta('name', 'keywords', keywords);
  setMeta('name', 'author', brandName);
  setMeta('name', 'robots', robots);
  setLink('canonical', canonicalUrl);

  // OpenGraph
  setMeta('property', 'og:type', customPage ? 'article' : 'website');
  setMeta('property', 'og:title', pageSeo.ogTitle || pageTitle);
  setMeta('property', 'og:description', pageSeo.ogDescription || description);
  setMeta('property', 'og:image', ogImage);
  setMeta('property', 'og:url', canonicalUrl);
  setMeta('property', 'og:site_name', brandName);
  setMeta('property', 'og:locale', 'bn_BD');

  // Twitter
  setMeta('name', 'twitter:card', 'summary_large_image');
  setMeta('name', 'twitter:title', pageSeo.ogTitle || pageTitle);
  setMeta('name', 'twitter:description', pageSeo.ogDescription || description);
  setMeta('name', 'twitter:image', ogImage);

  // Google Search Console & Analytics
  if (globalSeo.googleSiteVerification) {
    setMeta('name', 'google-site-verification', globalSeo.googleSiteVerification.trim());
  }
  if (globalSeo.googleAnalyticsId) {
    injectGoogleAnalytics(globalSeo.googleAnalyticsId);
  }

  // Schema.org JSON-LD
  const schemaType = pageSeo.schemaType || (customPage ? 'WebPage' : 'EducationalOrganization');
  const socialLinks = Object.values(siteConfig?.footer?.social || {}).filter(Boolean);

  setSchemaJsonLd({
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: customPage ? pageTitle : brandName,
    description,
    url: canonicalUrl,
    image: ogImage,
    publisher: {
      '@type': 'Organization',
      name: brandName,
      logo: siteConfig?.header?.logoUrl || effectiveFavicon
    },
    ...(socialLinks.length ? { sameAs: socialLinks } : {})
  });
};
