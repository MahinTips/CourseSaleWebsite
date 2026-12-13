import { doc, getDoc } from 'firebase/firestore';
import { defaultDb, isFirebaseConfigured } from '../firebase/config';

const CACHE_KEY = 'webcms_platform_settings_cache';
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'MahinSaaS WebCMS',
  footerCreditText: 'Powered by MahinSaaS',
  footerCreditUrl: '',
  enforceFooterCredit: true,
  workerGatewayUrl:
    import.meta.env.VITE_WORKER_GATEWAY_URL || 'https://coursesalewebsite.mahintips.workers.dev',
  cloudinaryCloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'jekaqst5',
  cloudinaryUploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'school_preset',
  cloudinaryBackupFolder: 'WebCMS_Data_Backups',
  autoBackupEnabled: true,
  backupFrequency: 'weekly' // daily | weekly | biweekly | monthly
};

let memoryCache = null;
let memoryFetchedAt = 0;

export function invalidatePlatformSettingsCache() {
  memoryCache = null;
  memoryFetchedAt = 0;
  try {
    localStorage.removeItem(CACHE_KEY);
  } catch {
    // ignore
  }
}

export async function getPlatformSettings({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && memoryCache && now - memoryFetchedAt < CACHE_TTL) {
    return memoryCache;
  }

  if (!forceRefresh) {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.data && now - (parsed.cachedAt || 0) < CACHE_TTL) {
          memoryCache = { ...DEFAULT_PLATFORM_SETTINGS, ...parsed.data };
          memoryFetchedAt = now;
          return memoryCache;
        }
      }
    } catch {
      // ignore
    }
  }

  if (!isFirebaseConfigured()) {
    return DEFAULT_PLATFORM_SETTINGS;
  }

  try {
    const snap = await getDoc(doc(defaultDb, 'platform', 'settings'));
    const merged = snap.exists()
      ? { ...DEFAULT_PLATFORM_SETTINGS, ...snap.data() }
      : DEFAULT_PLATFORM_SETTINGS;
    memoryCache = merged;
    memoryFetchedAt = now;
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ data: merged, cachedAt: now }));
    } catch {
      // ignore
    }
    return merged;
  } catch {
    return DEFAULT_PLATFORM_SETTINGS;
  }
}
