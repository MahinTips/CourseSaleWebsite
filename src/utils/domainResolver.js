import { collection, query, where, getDocs, limit, doc, getDoc } from 'firebase/firestore';
import {
  defaultDb,
  isFirebaseConfigured,
  getDedicatedTenantFirebase,
  switchActiveTenantDb,
  resetActiveTenantDb
} from '../firebase/config';

const envPlatformHosts = (import.meta.env.VITE_PLATFORM_HOSTNAMES || '')
  .split(',')
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const PLATFORM_HOSTNAMES = [
  'localhost',
  '127.0.0.1',
  ...envPlatformHosts
];

/**
 * Checks if the current hostname is a client custom domain (Cloudflare CNAME/A).
 */
export const isCustomDomain = () => {
  if (typeof window === 'undefined') return null;

  const urlParams = new URLSearchParams(window.location.search);
  const testDomain = urlParams.get('custom_domain') || urlParams.get('test_domain');
  if (testDomain) return testDomain.toLowerCase().trim();

  const hostname = window.location.hostname.toLowerCase();
  if (
    PLATFORM_HOSTNAMES.includes(hostname) ||
    hostname.endsWith('.web.app') ||
    hostname.endsWith('.firebaseapp.com') ||
    hostname.endsWith('.pages.dev') ||
    hostname.endsWith('.workers.dev') ||
    hostname.endsWith('.github.io') ||
    hostname.includes('localhost')
  ) {
    return null;
  }
  return hostname;
};

/**
 * Updates document title and favicon dynamically.
 */
export const updateTenantBranding = ({ title, faviconUrl }) => {
  if (typeof document === 'undefined') return;

  if (title && title.trim()) {
    document.title = title.trim();
  }

  if (faviconUrl && faviconUrl.trim()) {
    const cleanIcon = faviconUrl.trim();
    const selectors = [
      "link[rel='icon']",
      "link[rel='shortcut icon']",
      "link[rel='apple-touch-icon']",
      "link[rel*='icon']"
    ];
    let updated = false;
    selectors.forEach((sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        el.setAttribute('href', cleanIcon);
        updated = true;
      });
    });
    if (!updated) {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.href = cleanIcon;
      document.head.appendChild(link);
    }
  }
};

/**
 * Applies tenant branding and switches to Dedicated Firebase if configured.
 */
export const applyTenantEnvironment = (tenantData) => {
  if (!tenantData) return;

  const brandTitle = (
    tenantData.seoTitle ||
    tenantData.brandNameEn ||
    tenantData.brandNameBn ||
    tenantData.tenantId ||
    'WebCMS Portal'
  ).trim();

  updateTenantBranding({
    title: brandTitle,
    faviconUrl: tenantData.faviconUrl || tenantData.logoUrl || ''
  });

  if (tenantData.databaseType === 'Dedicated' && tenantData.dedicatedFirebaseConfig?.projectId) {
    try {
      const dedicated = getDedicatedTenantFirebase(tenantData.dedicatedFirebaseConfig, tenantData.tenantId);
      switchActiveTenantDb(dedicated.db, dedicated.auth, tenantData.tenantId);
    } catch (err) {
      console.error('Dedicated tenant DB switch failed:', err);
    }
  } else {
    resetActiveTenantDb();
  }
};

/**
 * Resolves a Cloudflare Custom Domain or Subdomain to its tenant record.
 */
export const resolveCustomDomain = async () => {
  const domain = isCustomDomain();
  if (!domain || !isFirebaseConfigured()) return null;

  const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase().trim();
  const domainNoWww = cleanDomain.replace(/^www\./, '');
  const domainWithWww = `www.${domainNoWww}`;
  const domainVariants = [...new Set([cleanDomain, domainNoWww, domainWithWww])];

  const cacheKey = `tenant_domain_cache_${cleanDomain}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed?.tenantId && Date.now() - (parsed.cachedAt || 0) < 15 * 60 * 1000) {
        applyTenantEnvironment(parsed);
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  try {
    // Tier 1: Match customDomain field in central registry
    const q1 = query(
      collection(defaultDb, 'tenants'),
      where('customDomain', 'in', domainVariants),
      limit(1)
    );
    const snap1 = await getDocs(q1);
    if (!snap1.empty) {
      const docSnap = snap1.docs[0];
      const data = { tenantId: docSnap.id, ...docSnap.data(), cachedAt: Date.now() };
      localStorage.setItem(cacheKey, JSON.stringify(data));
      applyTenantEnvironment(data);
      return data;
    }

    // Tier 2: Subdomain lookup (e.g. academy.yourdomain.com -> academy)
    const candidateSlug = domainNoWww.split('.')[0];
    const reserved = ['www', 'app', 'api', 'admin', 'mahinerp', 'weberp', 'mail', 'cdn'];
    if (candidateSlug && !reserved.includes(candidateSlug)) {
      const directSnap = await getDoc(doc(defaultDb, 'tenants', candidateSlug));
      if (directSnap.exists()) {
        const data = { tenantId: directSnap.id, ...directSnap.data(), cachedAt: Date.now() };
        localStorage.setItem(cacheKey, JSON.stringify(data));
        applyTenantEnvironment(data);
        return data;
      }
    }
  } catch (error) {
    console.error('Custom domain resolution failed:', error);
  }

  return null;
};

/**
 * Verifies live DNS records for a Cloudflare custom domain using Cloudflare DNS-over-HTTPS (DoH).
 */
export const verifyCloudflareDns = async (domain) => {
  const clean = (domain || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').trim().toLowerCase();
  if (!clean) return { ok: false, message: 'সঠিক ডোমেইন নাম লিখুন (যেমন: academy.com)' };

  try {
    const [aRes, cnameRes] = await Promise.all([
      fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(clean)}&type=A`, {
        headers: { Accept: 'application/dns-json' }
      }).then((r) => r.json()),
      fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(clean)}&type=CNAME`, {
        headers: { Accept: 'application/dns-json' }
      }).then((r) => r.json())
    ]);

    const aAnswers = aRes?.Answer || [];
    const cnameAnswers = cnameRes?.Answer || [];
    const records = [...cnameAnswers, ...aAnswers].map((a) => `${a.type === 5 ? 'CNAME' : 'A'}: ${a.data}`);

    if (records.length > 0) {
      return {
        ok: true,
        records,
        message: `DNS সক্রিয় পাওয়া গেছে (${records.join(' | ')})`
      };
    }

    return {
      ok: false,
      records: [],
      message: 'কোনো A বা CNAME রেকর্ড পাওয়া যায়নি। Cloudflare DNS-এ CNAME যোগ করুন।'
    };
  } catch (err) {
    return {
      ok: false,
      records: [],
      message: `DNS যাচাই করা যায়নি: ${err.message}`
    };
  }
};
