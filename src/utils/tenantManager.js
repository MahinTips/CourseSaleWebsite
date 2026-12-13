import { db, defaultDb, getDedicatedTenantFirebase } from '../firebase/config';
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  getDoc,
  updateDoc,
  query,
  where
} from 'firebase/firestore';

export const TENANT_SUBCOLLECTIONS = [
  'settings',
  'pages',
  'forms',
  'submissions',
  'media',
  'activity_logs'
];

async function deleteSubcollectionsFromDb(targetDb, tenantId) {
  for (const subCol of TENANT_SUBCOLLECTIONS) {
    try {
      const snap = await getDocs(collection(targetDb, 'tenants', tenantId, subCol));
      if (snap.empty) continue;
      const docs = snap.docs;
      for (let i = 0; i < docs.length; i += 40) {
        await Promise.all(docs.slice(i, i + 40).map((d) => deleteDoc(d.ref)));
      }
    } catch (err) {
      console.warn(`Cleanup warning on ${tenantId}/${subCol}:`, err?.message);
    }
  }
}

export const deepDeleteTenant = async (tenantId, { deleteUsers = true } = {}) => {
  if (!tenantId) throw new Error('Tenant ID required');

  let rootData = null;
  try {
    const rootSnap = await getDoc(doc(defaultDb, 'tenants', tenantId));
    if (rootSnap.exists()) rootData = rootSnap.data();
  } catch {
    // ignore
  }

  if (rootData?.databaseType === 'Dedicated' && rootData?.dedicatedFirebaseConfig?.projectId) {
    try {
      const dedicated = getDedicatedTenantFirebase(rootData.dedicatedFirebaseConfig, tenantId);
      if (dedicated?.db) {
        await deleteSubcollectionsFromDb(dedicated.db, tenantId);
        await deleteDoc(doc(dedicated.db, 'tenants', tenantId)).catch(() => {});
      }
    } catch {
      // ignore
    }
  }

  await deleteSubcollectionsFromDb(defaultDb, tenantId);

  if (deleteUsers) {
    try {
      const usersSnap = await getDocs(query(collection(defaultDb, 'users'), where('tenantId', '==', tenantId)));
      const deletes = [];
      usersSnap.forEach((u) => {
        if (u.data()?.role !== 'super_admin') deletes.push(deleteDoc(u.ref));
      });
      await Promise.all(deletes);
    } catch {
      // ignore
    }
  }

  await deleteDoc(doc(defaultDb, 'tenants', tenantId));
  return true;
};

export const exportTenantData = async (tenantId) => {
  if (!tenantId) throw new Error('Tenant ID required');

  const exportData = {
    tenantId,
    exportedAt: new Date().toISOString(),
    rootDoc: null,
    subcollections: {}
  };

  let rootSnap = await getDoc(doc(db, 'tenants', tenantId));
  if (!rootSnap.exists()) {
    rootSnap = await getDoc(doc(defaultDb, 'tenants', tenantId));
  }
  if (!rootSnap.exists()) throw new Error('ক্লায়েন্ট টেন্যান্ট পাওয়া যায়নি!');

  exportData.rootDoc = rootSnap.data();

  for (const subCol of TENANT_SUBCOLLECTIONS) {
    exportData.subcollections[subCol] = {};
    const snap = await getDocs(collection(db, 'tenants', tenantId, subCol));
    snap.forEach((d) => {
      exportData.subcollections[subCol][d.id] = d.data();
    });
  }

  return exportData;
};

export const importTenantData = async (importData, targetDb = db) => {
  if (!importData?.tenantId || !importData?.rootDoc) {
    throw new Error('ভুল ব্যাকআপ ফাইল ফরম্যাট!');
  }
  const tenantId = importData.tenantId;
  await setDoc(doc(targetDb, 'tenants', tenantId), importData.rootDoc, { merge: true });

  if (importData.subcollections) {
    for (const [subCol, docsObj] of Object.entries(importData.subcollections)) {
      const entries = Object.entries(docsObj || {});
      for (let i = 0; i < entries.length; i += 30) {
        await Promise.all(
          entries.slice(i, i + 30).map(([docId, docData]) =>
            setDoc(doc(targetDb, 'tenants', tenantId, subCol, docId), docData, { merge: true })
          )
        );
      }
    }
  }
  return tenantId;
};

export const renameTenantId = async (oldTenantId, newTenantId) => {
  if (!oldTenantId || !newTenantId || oldTenantId === newTenantId) return true;

  const data = await exportTenantData(oldTenantId);
  data.tenantId = newTenantId;
  data.rootDoc.tenantId = newTenantId;
  await importTenantData(data);

  const usersSnap = await getDocs(query(collection(defaultDb, 'users'), where('tenantId', '==', oldTenantId)));
  await Promise.all(usersSnap.docs.map((d) => updateDoc(d.ref, { tenantId: newTenantId })));

  await deepDeleteTenant(oldTenantId, { deleteUsers: false });
  return true;
};
