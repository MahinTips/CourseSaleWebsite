import { doc, getDoc } from 'firebase/firestore';
import { db, defaultDb, isFirebaseConfigured } from '../firebase/config';

export const DEFAULT_CLOUDINARY_CONFIG = {
  cloudName: import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'jekaqst5',
  uploadPreset: import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'school_preset'
};

let cachedGlobalCloudinary = null;
let lastFetch = 0;

export function invalidateCloudinaryCache() {
  cachedGlobalCloudinary = null;
  lastFetch = 0;
}

/**
 * Compresses an image in the browser into lightweight WebP before uploading to Cloudinary.
 */
export async function compressImage(file, { maxWidth = 1200, maxHeight = 1200, quality = 0.84 } = {}) {
  if (!file || !file.type || !file.type.startsWith('image/')) return file;
  if (file.type === 'image/svg+xml' || file.type === 'image/x-icon') return file;

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(file);

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) return resolve(file);
            const cleanName = (file.name || 'image').replace(/\.[^/.]+$/, '');
            resolve(new File([blob], `${cleanName}.webp`, { type: 'image/webp', lastModified: Date.now() }));
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => resolve(file);
    };
    reader.onerror = () => resolve(file);
  });
}

/**
 * Resolves Cloudinary credentials: Tenant Setting -> Platform Global -> Env/Default.
 */
export async function resolveCloudinaryConfig(tenantId, customConfig = null) {
  if (customConfig?.cloudName?.trim() && customConfig?.uploadPreset?.trim()) {
    return {
      cloudName: customConfig.cloudName.trim(),
      uploadPreset: customConfig.uploadPreset.trim(),
      source: 'custom'
    };
  }

  if (tenantId && isFirebaseConfigured()) {
    try {
      const [intSnap, siteSnap] = await Promise.all([
        getDoc(doc(db, 'tenants', tenantId, 'settings', 'integrations')),
        getDoc(doc(db, 'tenants', tenantId, 'settings', 'site'))
      ]);
      const intCloud = intSnap.exists() ? intSnap.data()?.cloudinary : null;
      if (intCloud?.cloudName?.trim() && intCloud?.uploadPreset?.trim()) {
        return {
          cloudName: intCloud.cloudName.trim(),
          uploadPreset: intCloud.uploadPreset.trim(),
          folder: intCloud.folder?.trim() || '',
          source: 'tenant'
        };
      }
      const siteCloud = siteSnap.exists() ? siteSnap.data()?.cloudinary : null;
      if (siteCloud?.cloudName?.trim() && siteCloud?.uploadPreset?.trim()) {
        return {
          cloudName: siteCloud.cloudName.trim(),
          uploadPreset: siteCloud.uploadPreset.trim(),
          folder: siteCloud.folder?.trim() || '',
          source: 'tenant'
        };
      }
    } catch {
      // ignore
    }
  }

  const now = Date.now();
  if (cachedGlobalCloudinary && now - lastFetch < 60000) {
    return cachedGlobalCloudinary;
  }

  if (isFirebaseConfigured()) {
    try {
      const platSnap = await getDoc(doc(defaultDb, 'platform', 'settings'));
      if (platSnap.exists()) {
        const p = platSnap.data();
        if (p?.cloudinaryCloudName?.trim() && p?.cloudinaryUploadPreset?.trim()) {
          cachedGlobalCloudinary = {
            cloudName: p.cloudinaryCloudName.trim(),
            uploadPreset: p.cloudinaryUploadPreset.trim(),
            folder: p.cloudinaryBackupFolder?.trim() || '',
            source: 'platform'
          };
          lastFetch = now;
          return cachedGlobalCloudinary;
        }
      }
    } catch {
      // ignore
    }
  }

  return { ...DEFAULT_CLOUDINARY_CONFIG, folder: '', source: 'default' };
}

/**
 * Uploads an image to Cloudinary with automatic WebP compression.
 */
export async function uploadImageSmart(file, { tenantId = '', folder = 'webcms_media', maxWidth = 1400, quality = 0.85, customConfig = null } = {}) {
  if (!file) throw new Error('কোনো ফাইল নির্বাচন করা হয়নি।');

  const config = await resolveCloudinaryConfig(tenantId, customConfig);
  const processed = await compressImage(file, { maxWidth, maxHeight: maxWidth, quality });

  const formData = new FormData();
  formData.append('file', processed);
  formData.append('upload_preset', config.uploadPreset);
  const fullFolder = tenantId ? `${folder}/${tenantId}` : folder;
  formData.append('folder', fullFolder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error?.message || 'Cloudinary-তে ছবি আপলোড ব্যর্থ হয়েছে।');
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height,
    bytes: data.bytes,
    format: data.format
  };
}
