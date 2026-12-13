import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, deleteDoc, doc, orderBy, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { uploadImageSmart } from '../../utils/imageUploadHelper';
import { exportTenantData, importTenantData } from '../../utils/tenantManager';
import { backupTenantToCloudinary } from '../../utils/cloudinaryBackup';
import { toast } from 'react-hot-toast';
import { MdCloudUpload, MdContentCopy, MdDelete, MdDownload, MdBackup, MdRestore } from 'react-icons/md';

const ClientMediaBackup = () => {
  const { userProfile } = useAuth();
  const tenantId = userProfile?.tenantId || 'demo-course';

  const [media, setMedia] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [lastBackupUrl, setLastBackupUrl] = useState('');

  useEffect(() => {
    loadMedia();
  }, [tenantId]);

  async function loadMedia() {
    if (!isFirebaseConfigured()) {
      setMedia(JSON.parse(localStorage.getItem(`demo_media_${tenantId}`) || '[]'));
      return;
    }
    try {
      const snap = await getDocs(query(collection(db, 'tenants', tenantId, 'media'), orderBy('uploadedAt', 'desc')));
      setMedia(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {
      // ignore
    }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadImageSmart(file, { tenantId, folder: 'media_library' });
      const item = {
        name: file.name,
        url: res.url,
        bytes: res.bytes,
        uploadedAt: new Date().toISOString()
      };
      if (isFirebaseConfigured()) {
        const docRef = await addDoc(collection(db, 'tenants', tenantId, 'media'), item);
        setMedia((prev) => [{ id: docRef.id, ...item }, ...prev]);
      } else {
        const next = [{ id: `m_${Date.now()}`, ...item }, ...media];
        localStorage.setItem(`demo_media_${tenantId}`, JSON.stringify(next));
        setMedia(next);
      }
      toast.success('ছবি WebP ফরম্যাটে Cloudinary-তে আপলোড হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleCloudBackup = async () => {
    if (!isFirebaseConfigured()) {
      toast.error('লাইভ Firebase সংযোগ ছাড়া ক্লাউড ব্যাকআপ চলবে না।');
      return;
    }
    setBackingUp(true);
    try {
      const res = await backupTenantToCloudinary(tenantId);
      setLastBackupUrl(res.fileUrl);
      toast.success('✅ সম্পূর্ণ ডাটা Cloudinary-তে ব্যাকআপ সম্পন্ন!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBackingUp(false);
    }
  };

  const handleDownloadJson = async () => {
    try {
      const data = isFirebaseConfigured()
        ? await exportTenantData(tenantId)
        : {
            tenantId,
            exportedAt: new Date().toISOString(),
            site: JSON.parse(localStorage.getItem(`demo_site_${tenantId}`) || '{}'),
            pages: JSON.parse(localStorage.getItem(`demo_pages_${tenantId}`) || '[]')
          };

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tenantId}_full_backup.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('JSON ব্যাকআপ ফাইল ডাউনলোড হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRestoreJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (isFirebaseConfigured()) {
        await importTenantData({ ...parsed, tenantId });
      }
      toast.success('✅ ব্যাকআপ থেকে ডাটা রিস্টোর সম্পন্ন হয়েছে!');
    } catch (err) {
      toast.error(err.message || 'ভুল JSON ব্যাকআপ ফাইল');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Data Backup Card */}
      <div style={card}>
        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px' }}>
          Cloudinary ডাটা ব্যাকআপ ও JSON রিস্টোর
        </h3>
        <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
          আপনার ওয়েবসাইটের সকল কন্টেন্ট, ১০০+ পেজ, ফর্ম ও আবেদনসমূহ Cloudinary Raw Storage-এ স্থায়ী ব্যাকআপ রাখুন।
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button type="button" onClick={handleCloudBackup} disabled={backingUp} style={btn('#2563eb')}>
            <MdBackup size={18} /> {backingUp ? 'ব্যাকআপ হচ্ছে...' : 'Cloudinary-তে ১-ক্লিক ব্যাকআপ'}
          </button>
          <button type="button" onClick={handleDownloadJson} style={btn('#0f172a')}>
            <MdDownload size={18} /> JSON ডাউনলোড করুন
          </button>
          <label style={{ ...btn('#059669'), cursor: 'pointer' }}>
            <MdRestore size={18} /> JSON থেকে রিস্টোর
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={handleRestoreJson} />
          </label>
        </div>

        {lastBackupUrl && (
          <div style={{ marginTop: '14px', padding: '10px 14px', borderRadius: '10px', background: '#ecfdf5', color: '#065f46', fontSize: '13px' }}>
            ✅ সর্বশেষ ক্লাউড ব্যাকআপ লিংক:{' '}
            <a href={lastBackupUrl} target="_blank" rel="noreferrer" style={{ fontWeight: 700, textDecoration: 'underline' }}>
              ফাইল ডাউনলোড করুন
            </a>
          </div>
        )}
      </div>

      {/* Media Library */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>Cloudinary ইমেজ ও মিডিয়া লাইব্রেরি</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>আপলোডকৃত ছবি স্বয়ংক্রিয়ভাবে WebP ফরম্যাটে অপ্টিমাইজ হয়</p>
          </div>
          <label style={{ ...btn('#2563eb'), cursor: 'pointer' }}>
            <MdCloudUpload size={18} /> {uploading ? 'আপলোড হচ্ছে...' : 'নতুন ছবি আপলোড'}
            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
          </label>
        </div>

        {media.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '14px' }}>এখনো কোনো ছবি আপলোড করা হয়নি।</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '14px' }}>
            {media.map((m) => (
              <div key={m.id} style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', background: '#f8fafc' }}>
                <img src={m.url} alt={m.name} style={{ width: '100%', height: '130px', objectFit: 'cover' }} />
                <div style={{ padding: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(m.url);
                      toast.success('ইমেজ URL কপি হয়েছে!');
                    }}
                    style={{ flex: 1, padding: '6px', borderRadius: '7px', border: '1px solid #cbd5e1', background: '#fff', fontSize: '12px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                  >
                    <MdContentCopy size={13} /> URL কপি
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (isFirebaseConfigured()) {
                        await deleteDoc(doc(db, 'tenants', tenantId, 'media', m.id));
                      }
                      const next = media.filter((x) => x.id !== m.id);
                      setMedia(next);
                      if (!isFirebaseConfigured()) {
                        localStorage.setItem(`demo_media_${tenantId}`, JSON.stringify(next));
                      }
                    }}
                    style={{ padding: '6px 8px', borderRadius: '7px', border: 'none', background: '#fee2e2', color: '#dc2626', cursor: 'pointer' }}
                  >
                    <MdDelete size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const card = { background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0' };
const btn = (bg) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '7px',
  background: bg,
  color: '#fff',
  border: 'none',
  padding: '10px 16px',
  borderRadius: '10px',
  fontWeight: 700,
  fontSize: '13.5px',
  cursor: 'pointer'
});

export default ClientMediaBackup;
