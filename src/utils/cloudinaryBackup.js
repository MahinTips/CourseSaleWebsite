/**
 * Cloudinary Permanent JSON Data Backup, Schedule & Restore Utility
 */

import { DEFAULT_CLOUDINARY_CONFIG, resolveCloudinaryConfig } from './imageUploadHelper';

export const DEFAULT_BACKUP_FOLDER = 'WebCMS_Data_Backups';

const FREQUENCY_MS = {
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
  biweekly: 15 * 24 * 60 * 60 * 1000,
  monthly: 30 * 24 * 60 * 60 * 1000
};

export function isBackupDue(tenant, scheduleConfig = {}) {
  if (scheduleConfig.autoBackupEnabled === false) return false;
  const freq = scheduleConfig.backupFrequency || 'weekly';
  const intervalMs = FREQUENCY_MS[freq] || FREQUENCY_MS.weekly;
  if (!tenant?.lastBackupDate) return true;
  const lastMs = new Date(tenant.lastBackupDate).getTime();
  if (Number.isNaN(lastMs)) return true;
  return Date.now() - lastMs >= intervalMs;
}

export function getNextBackupText(tenant, scheduleConfig = {}) {
  if (scheduleConfig.autoBackupEnabled === false) return 'শিডিউল বন্ধ';
  const freq = scheduleConfig.backupFrequency || 'weekly';
  const intervalMs = FREQUENCY_MS[freq] || FREQUENCY_MS.weekly;
  if (!tenant?.lastBackupDate) return 'এখনই ডিউ (প্রথম ব্যাকআপ)';
  const lastMs = new Date(tenant.lastBackupDate).getTime();
  const nextMs = lastMs + intervalMs;
  if (Date.now() >= nextMs) return 'এখনই ডিউ';
  return new Date(nextMs).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' });
}

export async function testCloudinaryBackupAccess(cloudName, uploadPreset, folder = DEFAULT_BACKUP_FOLDER) {
  const cName = (cloudName || DEFAULT_CLOUDINARY_CONFIG.cloudName).trim();
  const cPreset = (uploadPreset || DEFAULT_CLOUDINARY_CONFIG.uploadPreset).trim();
  const cFolder = (folder || DEFAULT_BACKUP_FOLDER).trim();

  if (!cName || !cPreset) {
    throw new Error('Cloudinary Cloud Name এবং Upload Preset দিন।');
  }

  const blob = new Blob(
    [JSON.stringify({ ping: true, service: 'WebCMS Pro Backup Test', timestamp: new Date().toISOString() })],
    { type: 'application/json' }
  );

  const formData = new FormData();
  formData.append('file', blob, `ping_${Date.now()}.json`);
  formData.append('upload_preset', cPreset);
  formData.append('folder', cFolder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cName}/raw/upload`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Cloudinary ব্যাকআপ সংযোগ ব্যর্থ হয়েছে।');
  }

  return {
    success: true,
    url: data.secure_url,
    message: `✅ সফল! Cloudinary (${cName}) ইমেজ ও ডাটা ব্যাকআপের জন্য সম্পূর্ণ প্রস্তুত।`
  };
}

export async function backupTenantToCloudinary(tenantId, customConfig = {}) {
  const { exportTenantData } = await import('./tenantManager');
  const tenantData = await exportTenantData(tenantId);

  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  const cleanId = String(tenantId).trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${cleanId}_backup_${dateStr}_${timeStr}.json`;

  const resolved = await resolveCloudinaryConfig(tenantId, customConfig);
  const cName = (resolved.cloudName || DEFAULT_CLOUDINARY_CONFIG.cloudName).trim();
  const cPreset = (resolved.uploadPreset || DEFAULT_CLOUDINARY_CONFIG.uploadPreset).trim();
  const cFolder = (customConfig.folder || resolved.folder || DEFAULT_BACKUP_FOLDER).trim();

  const blob = new Blob([JSON.stringify(tenantData, null, 2)], { type: 'application/json' });
  const formData = new FormData();
  formData.append('file', blob, fileName);
  formData.append('upload_preset', cPreset);
  formData.append('folder', cFolder);
  formData.append('public_id', `${cleanId}_${dateStr}_${timeStr}`);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cName}/raw/upload`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Cloudinary-তে ডাটা ব্যাকআপ আপলোড ব্যর্থ হয়েছে।');
  }

  const fileUrl = data.secure_url || data.url;

  try {
    const { doc, updateDoc } = await import('firebase/firestore');
    const { defaultDb } = await import('../firebase/config');
    await updateDoc(doc(defaultDb, 'tenants', tenantId), {
      lastBackupDate: new Date().toISOString(),
      lastBackupFileUrl: fileUrl,
      lastBackupSize: data.bytes || blob.size,
      lastBackupStorage: 'Cloudinary'
    });
  } catch {
    // ignore metadata update error
  }

  return {
    success: true,
    fileName,
    fileUrl,
    size: data.bytes || blob.size
  };
}
