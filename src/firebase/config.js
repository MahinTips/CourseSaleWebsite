import { initializeApp, getApps } from 'firebase/app';
import { getAuth, setPersistence, browserLocalPersistence } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';

const createFastFirestore = (app) => {
  try {
    return initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch {
    return getFirestore(app);
  }
};

export const primaryFirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

export const isFirebaseConfigured = () => {
  return Boolean(
    primaryFirebaseConfig.apiKey &&
      primaryFirebaseConfig.projectId &&
      !primaryFirebaseConfig.apiKey.includes('your_api_key') &&
      !primaryFirebaseConfig.projectId.includes('your_project_id')
  );
};

// Initialize Primary Shared Firebase safely (falls back to safe placeholder if .env not yet set)
const safeConfig = isFirebaseConfigured()
  ? primaryFirebaseConfig
  : {
      apiKey: 'demo-api-key',
      authDomain: 'demo-project.firebaseapp.com',
      projectId: 'demo-project',
      storageBucket: 'demo-project.firebasestorage.app',
      messagingSenderId: '000000000000',
      appId: '1:000000000000:web:demo'
    };

export const defaultApp = getApps().find((a) => a.name === '[DEFAULT]') || initializeApp(safeConfig);
export const defaultAuth = getAuth(defaultApp);
setPersistence(defaultAuth, browserLocalPersistence).catch(() => {});
export const defaultDb = createFastFirestore(defaultApp);

// Active pointers for Multi-Tenant Hybrid Architecture (Shared vs Dedicated)
let activeDb = defaultDb;
let activeAuth = defaultAuth;
let activeTenantId = 'shared';

const tenantInstancesCache = new Map();

/**
 * Gets or initializes a Dedicated Firebase project instance for a client tenant.
 */
export const getDedicatedTenantFirebase = (tenantConfig, tenantId) => {
  if (!tenantConfig || !tenantConfig.projectId || !tenantConfig.apiKey) {
    return { app: defaultApp, db: defaultDb, auth: defaultAuth };
  }

  const appName = `tenant_${tenantId || tenantConfig.projectId}`;
  if (tenantInstancesCache.has(appName)) {
    return tenantInstancesCache.get(appName);
  }

  const existingApp = getApps().find((a) => a.name === appName);
  const app = existingApp || initializeApp(tenantConfig, appName);
  const dbInstance = createFastFirestore(app);
  const authInstance = getAuth(app);
  setPersistence(authInstance, browserLocalPersistence).catch(() => {});

  const bundle = { app, db: dbInstance, auth: authInstance };
  tenantInstancesCache.set(appName, bundle);
  return bundle;
};

export const switchActiveTenantDb = (customDb, customAuth, tenantId = 'dedicated') => {
  activeDb = customDb || defaultDb;
  activeAuth = customAuth || defaultAuth;
  activeTenantId = tenantId;
};

export const resetActiveTenantDb = () => {
  activeDb = defaultDb;
  activeAuth = defaultAuth;
  activeTenantId = 'shared';
};

export const getActiveDb = () => activeDb;
export const getActiveAuth = () => activeAuth;
export const getActiveTenantId = () => activeTenantId;

// Smart Proxy for Firestore so all tenant queries hit Shared or Dedicated DB automatically
export const db = new Proxy(defaultDb, {
  get(target, prop) {
    const current = activeDb || target;
    const val = Reflect.get(current, prop, current);
    return typeof val === 'function' ? val.bind(current) : val;
  }
});

// Smart Proxy for Firebase Auth
export const auth = new Proxy(defaultAuth, {
  get(target, prop) {
    const current = activeAuth || target;
    const val = Reflect.get(current, prop, current);
    return typeof val === 'function' ? val.bind(current) : val;
  }
});

export default defaultApp;
