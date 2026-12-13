import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs, limit, query } from 'firebase/firestore';
import { exportTenantData } from './tenantManager';
import { getPresetTemplate } from '../data/presets';

/**
 * Tests connection to a client's Dedicated Firebase Project (Spark Plan compatible).
 */
export const testDedicatedConnection = async (config) => {
  if (!config?.projectId || !config?.apiKey) {
    return { success: false, message: 'Project ID এবং API Key অবশ্যই দিতে হবে।' };
  }

  const testAppName = `test_conn_${Date.now()}`;
  let tempApp = null;

  try {
    tempApp = initializeApp(config, testAppName);
    const tempDb = getFirestore(tempApp);
    const probeQuery = query(collection(tempDb, '_system_probe_'), limit(1));
    await getDocs(probeQuery);

    return {
      success: true,
      message: `✅ সফলভাবে Firebase প্রজেক্ট (${config.projectId}) এর সাথে সংযুক্ত হয়েছে!`
    };
  } catch (error) {
    if (error.code === 'permission-denied') {
      return {
        success: true,
        message: '⚠️ প্রজেক্ট সংযুক্ত হয়েছে, তবে ক্লায়েন্টের Firestore Rules চেক করুন (Permission Denied)।'
      };
    }
    return {
      success: false,
      message: `❌ সংযোগ ব্যর্থ: ${error.message || 'Firebase Credentials সঠিক নয়।'}`
    };
  } finally {
    if (tempApp) {
      try {
        await deleteApp(tempApp);
      } catch {
        // ignore
      }
    }
  }
};

/**
 * Seeds a complete preset website, default pages, and online forms into targetDb (Shared or Dedicated).
 */
export const seedTenantStructure = async (targetDb, tenantId, tenantInfo = {}) => {
  if (!targetDb || !tenantId) throw new Error('Target DB and Tenant ID are required.');

  const cleanId = tenantId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  const presetKey = tenantInfo.preset || 'course';
  const presetData = getPresetTemplate(presetKey, {
    brandNameBn: tenantInfo.brandNameBn,
    brandNameEn: tenantInfo.brandNameEn,
    phone: tenantInfo.phone,
    email: tenantInfo.adminEmail,
    address: tenantInfo.address
  });

  // 1. Root Tenant Doc
  await setDoc(
    doc(targetDb, 'tenants', cleanId),
    {
      tenantId: cleanId,
      preset: presetKey,
      brandNameBn: tenantInfo.brandNameBn || presetData.site.header.brandNameBn,
      brandNameEn: tenantInfo.brandNameEn || presetData.site.header.brandNameEn,
      adminEmail: tenantInfo.adminEmail || '',
      phone: tenantInfo.phone || presetData.site.header.topPhone,
      customDomain: (tenantInfo.customDomain || '').trim().toLowerCase(),
      logoUrl: tenantInfo.logoUrl || presetData.site.header.logoUrl || '',
      faviconUrl: tenantInfo.faviconUrl || tenantInfo.logoUrl || '',
      seoTitle: presetData.site.seo.browserTitle,
      status: tenantInfo.status || 'Active',
      databaseType: tenantInfo.databaseType || 'Shared',
      subscriptionExpiry: tenantInfo.subscriptionExpiry || '2028-12-31',
      plan: tenantInfo.plan || 'Pro Multi-Page',
      createdAt: tenantInfo.createdAt || new Date().toISOString()
    },
    { merge: true }
  );

  // 2. Site CMS Configuration
  await setDoc(doc(targetDb, 'tenants', cleanId, 'settings', 'site'), {
    ...presetData.site,
    updatedAt: new Date().toISOString()
  });

  // 3. Seed Starter Custom Pages (part of 100+ scalable pages)
  const pageIndex = [];
  for (const p of presetData.pages) {
    await setDoc(doc(targetDb, 'tenants', cleanId, 'pages', p.id), {
      ...p,
      updatedAt: new Date().toISOString()
    });
    pageIndex.push({
      id: p.id,
      title: p.title,
      slug: p.slug,
      status: p.status,
      template: p.template,
      browserTitle: p.seo?.browserTitle || p.title,
      updatedAt: new Date().toISOString()
    });
  }

  // Lightweight index doc for instant 100+ page listing in 1 Firestore read (Spark plan friendly)
  await setDoc(doc(targetDb, 'tenants', cleanId, 'settings', 'page_index'), {
    items: pageIndex,
    updatedAt: new Date().toISOString()
  });

  // 4. Seed Default Online Forms
  for (const f of presetData.forms) {
    await setDoc(doc(targetDb, 'tenants', cleanId, 'forms', f.id), {
      ...f,
      updatedAt: new Date().toISOString()
    });
  }

  return { success: true, tenantId: cleanId };
};

/**
 * 1-Click Clone: Migrates a tenant from Central Shared DB to Dedicated Firebase Project.
 */
export const cloneTenantToDedicated = async (tenantId, targetDb, onProgress = () => {}) => {
  if (!tenantId || !targetDb) throw new Error('Tenant ID and Target DB required.');

  onProgress('১/৩: সেন্ট্রাল শেয়ার্ড ডাটাবেস থেকে সকল ওয়েবসাইট, পেজ ও ফর্ম ডাটা সংগ্রহ করা হচ্ছে...');
  const exported = await exportTenantData(tenantId);

  onProgress('২/৩: ক্লায়েন্টের ডেডিকেটেড ফায়ারবেস প্রজেক্টে রুট কনফিগারেশন সেট করা হচ্ছে...');
  await setDoc(doc(targetDb, 'tenants', tenantId), {
    ...exported.rootDoc,
    databaseType: 'Dedicated',
    migratedAt: new Date().toISOString()
  });

  onProgress('৩/৩: সকল পেজ (১০০+ স্কেল), অনলাইন ফর্ম ও সাবমিশন ট্রান্সফার করা হচ্ছে...');
  let count = 0;
  for (const [subCol, docsObj] of Object.entries(exported.subcollections || {})) {
    for (const [docId, docData] of Object.entries(docsObj || {})) {
      await setDoc(doc(targetDb, 'tenants', tenantId, subCol, docId), docData);
      count++;
    }
  }

  onProgress(`✅ সম্পন্ন! সর্বমোট ${count} টি ডকুমেন্ট ডেডিকেটেড Firebase-এ ট্রান্সফার হয়েছে।`);
  return { success: true, totalDocs: count };
};
