import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { initializeApp, deleteApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, doc, setDoc, updateDoc, getDoc } from 'firebase/firestore';
import {
  defaultDb,
  primaryFirebaseConfig,
  isFirebaseConfigured,
  getDedicatedTenantFirebase
} from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { PRESET_META } from '../../data/presets';
import {
  testDedicatedConnection,
  seedTenantStructure,
  cloneTenantToDedicated
} from '../../utils/tenantFirebase';
import { deepDeleteTenant, exportTenantData } from '../../utils/tenantManager';
import { verifyCloudflareDns } from '../../utils/domainResolver';
import {
  backupTenantToCloudinary,
  testCloudinaryBackupAccess,
  DEFAULT_BACKUP_FOLDER,
  isBackupDue,
  getNextBackupText
} from '../../utils/cloudinaryBackup';
import { DEFAULT_CLOUDINARY_CONFIG, invalidateCloudinaryCache } from '../../utils/imageUploadHelper';
import {
  DEFAULT_PLATFORM_SETTINGS,
  invalidatePlatformSettingsCache
} from '../../utils/platformSettings';
import { pingCloudflareWorker } from '../../utils/gatewayHelper';
import { toast } from 'react-hot-toast';
import {
  MdOutlineBusiness,
  MdRefresh,
  MdLogin,
  MdDelete,
  MdOpenInNew,
  MdCloudSync,
  MdCheckCircle,
  MdBackup,
  MdLanguage,
  MdPersonAdd,
  MdDownload,
  MdEdit,
  MdSave
} from 'react-icons/md';

const SuperAdminDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { impersonateTenant } = useAuth();

  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [presetFilter, setPresetFilter] = useState('all');

  // Onboard New Client Form
  const [onboard, setOnboard] = useState({
    tenantId: '',
    preset: 'course',
    brandNameBn: '',
    brandNameEn: '',
    phone: '',
    adminEmail: '',
    adminPassword: '',
    customDomain: '',
    databaseType: 'Shared',
    dedicatedConfig: {
      apiKey: '',
      authDomain: '',
      projectId: '',
      storageBucket: '',
      messagingSenderId: '',
      appId: ''
    }
  });
  const [onboardingBusy, setOnboardingBusy] = useState(false);

  // Hybrid Cloud State
  const [hybridTenantId, setHybridTenantId] = useState('');
  const [hybridConfig, setHybridConfig] = useState({
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: ''
  });
  const [hybridMode, setHybridMode] = useState('Shared');
  const [hybridLog, setHybridLog] = useState('');
  const [hybridBusy, setHybridBusy] = useState(false);

  // Edit Tenant Modal
  const [editingTenant, setEditingTenant] = useState(null);

  // DNS Check Results
  const [dnsStatusMap, setDnsStatusMap] = useState({});

  // Global Platform, Footer Credits, Worker & Scheduled Backup Settings
  const [platformSettings, setPlatformSettings] = useState({
    ...DEFAULT_PLATFORM_SETTINGS,
    cloudinaryCloudName: DEFAULT_CLOUDINARY_CONFIG.cloudName,
    cloudinaryUploadPreset: DEFAULT_CLOUDINARY_CONFIG.uploadPreset,
    cloudinaryBackupFolder: DEFAULT_BACKUP_FOLDER
  });
  const [savingPlatform, setSavingPlatform] = useState(false);
  const [workerTestResult, setWorkerTestResult] = useState(null);
  const [batchBackupRunning, setBatchBackupRunning] = useState(false);

  const activeSection = (() => {
    const p = location.pathname;
    if (p.includes('/tenants')) return 'tenants';
    if (p.includes('/onboard')) return 'onboard';
    if (p.includes('/hybrid-cloud')) return 'hybrid';
    if (p.includes('/domains')) return 'domains';
    if (p.includes('/backups')) return 'backups';
    if (p.includes('/settings')) return 'settings';
    return 'overview';
  })();

  useEffect(() => {
    fetchTenants();
    fetchPlatformSettings();
  }, []);

  async function fetchTenants() {
    setLoading(true);
    if (!isFirebaseConfigured()) {
      setTenants([
        {
          tenantId: 'demo-course',
          preset: 'course',
          brandNameBn: 'ব্রাইট স্কিল একাডেমি',
          brandNameEn: 'Bright Skill Academy',
          adminEmail: 'course@demo.com',
          customDomain: 'courses.example.com',
          databaseType: 'Shared',
          status: 'Active'
        },
        {
          tenantId: 'demo-coaching',
          preset: 'coaching',
          brandNameBn: 'সফলতা এডমিশন কোচিং',
          brandNameEn: 'Safalta Coaching',
          adminEmail: 'coaching@demo.com',
          customDomain: '',
          databaseType: 'Dedicated',
          status: 'Active'
        }
      ]);
      setLoading(false);
      return;
    }

    try {
      const snap = await getDocs(collection(defaultDb, 'tenants'));
      const list = snap.docs.map((d) => ({ tenantId: d.id, ...d.data() }));
      setTenants(list);
      if (list.length > 0 && !hybridTenantId) {
        selectHybridTenant(list[0]);
      }
    } catch (err) {
      toast.error('টেন্যান্ট লোড করতে সমস্যা হয়েছে: ' + err.message);
    } finally {
      setLoading(false);
    }
  }

  async function fetchPlatformSettings() {
    if (!isFirebaseConfigured()) return;
    try {
      const snap = await getDoc(doc(defaultDb, 'platform', 'settings'));
      if (snap.exists()) {
        setPlatformSettings((prev) => ({ ...prev, ...snap.data() }));
      }
    } catch {
      // ignore
    }
  }

  const saveGlobalSettings = async () => {
    setSavingPlatform(true);
    try {
      const cleanPayload = {
        ...platformSettings,
        workerGatewayUrl: (platformSettings.workerGatewayUrl || '').trim().replace(/\/+$/, ''),
        updatedAt: new Date().toISOString()
      };
      if (isFirebaseConfigured()) {
        await setDoc(doc(defaultDb, 'platform', 'settings'), cleanPayload, { merge: true });
        invalidateCloudinaryCache();
        invalidatePlatformSettingsCache();
      }
      setPlatformSettings(cleanPayload);
      toast.success('✅ গ্লোবাল সেটিংস, ফুটার ক্রেডিট ও Worker URL সেভ হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPlatform(false);
    }
  };

  const runBatchBackup = async ({ onlyDue = false } = {}) => {
    if (!isFirebaseConfigured()) {
      toast.error('লাইভ Firebase সংযোগ ছাড়া ক্লাউড ব্যাকআপ চালানো যাবে না।');
      return;
    }
    const targets = onlyDue
      ? tenants.filter((t) => isBackupDue(t, platformSettings))
      : tenants;

    if (targets.length === 0) {
      toast('বর্তমানে কোনো ক্লায়েন্টের শিডিউল ব্যাকআপ বাকি নেই।');
      return;
    }

    setBatchBackupRunning(true);
    let okCount = 0;
    for (const t of targets) {
      try {
        await backupTenantToCloudinary(t.tenantId, {
          cloudName: platformSettings.cloudinaryCloudName,
          uploadPreset: platformSettings.cloudinaryUploadPreset,
          folder: platformSettings.cloudinaryBackupFolder
        });
        okCount++;
      } catch (err) {
        console.warn(`Backup failed for ${t.tenantId}:`, err);
      }
    }
    setBatchBackupRunning(false);
    toast.success(`✅ ${okCount}/${targets.length} টি ক্লায়েন্টের JSON ডাটা Cloudinary-তে ব্যাকআপ সম্পন্ন!`);
    fetchTenants();
  };

  const selectHybridTenant = (t) => {
    if (!t) return;
    setHybridTenantId(t.tenantId);
    setHybridMode(t.databaseType || 'Shared');
    setHybridConfig(
      t.dedicatedFirebaseConfig || {
        apiKey: '',
        authDomain: '',
        projectId: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: ''
      }
    );
    setHybridLog('');
  };

  /**
   * Create Client Tenant + Auth User (via isolated secondary Firebase App so Super Admin stays signed in!)
   */
  const handleOnboardSubmit = async (e) => {
    e.preventDefault();
    const cleanId = onboard.tenantId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
    if (!cleanId) {
      toast.error('সঠিক ইংরেজি টেন্যান্ট আইডি (যেমন: bright-academy) দিন।');
      return;
    }

    if (!isFirebaseConfigured()) {
      setTenants((prev) => [
        {
          tenantId: cleanId,
          preset: onboard.preset,
          brandNameBn: onboard.brandNameBn || cleanId,
          brandNameEn: onboard.brandNameEn || cleanId,
          adminEmail: onboard.adminEmail,
          customDomain: onboard.customDomain.trim().toLowerCase(),
          databaseType: onboard.databaseType,
          status: 'Active'
        },
        ...prev
      ]);
      toast.success('ডেমো মোডে নতুন ক্লায়েন্ট যুক্ত হয়েছে!');
      navigate('/super-admin/tenants');
      return;
    }

    setOnboardingBusy(true);
    let tempAuthApp = null;

    try {
      let targetDb = defaultDb;
      let targetAuthConfig = primaryFirebaseConfig;

      if (onboard.databaseType === 'Dedicated') {
        const test = await testDedicatedConnection(onboard.dedicatedConfig);
        if (!test.success) throw new Error(test.message);
        const ded = getDedicatedTenantFirebase(onboard.dedicatedConfig, cleanId);
        targetDb = ded.db;
        targetAuthConfig = onboard.dedicatedConfig;
      }

      // 1. Seed Website, Starter Pages & Online Form in Target DB (Shared or Dedicated)
      await seedTenantStructure(targetDb, cleanId, onboard);

      // 2. Always register root pointer in Central defaultDb so Domain Resolver & Super Admin can route it!
      await setDoc(
        doc(defaultDb, 'tenants', cleanId),
        {
          tenantId: cleanId,
          preset: onboard.preset,
          brandNameBn: onboard.brandNameBn,
          brandNameEn: onboard.brandNameEn,
          phone: onboard.phone,
          adminEmail: onboard.adminEmail.trim().toLowerCase(),
          customDomain: onboard.customDomain.trim().toLowerCase(),
          databaseType: onboard.databaseType,
          dedicatedFirebaseConfig: onboard.databaseType === 'Dedicated' ? onboard.dedicatedConfig : null,
          status: 'Active',
          createdAt: new Date().toISOString()
        },
        { merge: true }
      );

      // 3. Create Client Admin Auth Account without logging out Super Admin
      if (onboard.adminEmail && onboard.adminPassword) {
        tempAuthApp = initializeApp(targetAuthConfig, `onboard_auth_${Date.now()}`);
        const tempAuth = getAuth(tempAuthApp);
        try {
          const userCred = await createUserWithEmailAndPassword(
            tempAuth,
            onboard.adminEmail.trim().toLowerCase(),
            onboard.adminPassword
          );
          await setDoc(doc(defaultDb, 'users', userCred.user.uid), {
            uid: userCred.user.uid,
            email: onboard.adminEmail.trim().toLowerCase(),
            role: 'client_admin',
            tenantId: cleanId,
            createdAt: new Date().toISOString()
          });
        } catch (authErr) {
          if (authErr.code === 'auth/email-already-in-use') {
            toast('এই ইমেইল আগে থেকেই Firebase Auth-এ আছে, টেন্যান্ট প্রোফাইল লিংক করা হয়েছে।');
          } else {
            throw authErr;
          }
        }
      }

      toast.success(`✅ ক্লায়েন্ট "${cleanId}" (${PRESET_META[onboard.preset].labelBn}) সফলভাবে তৈরি হয়েছে!`);
      setOnboard({
        tenantId: '',
        preset: 'course',
        brandNameBn: '',
        brandNameEn: '',
        phone: '',
        adminEmail: '',
        adminPassword: '',
        customDomain: '',
        databaseType: 'Shared',
        dedicatedConfig: { apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' }
      });
      await fetchTenants();
      navigate('/super-admin/tenants');
    } catch (err) {
      toast.error(err.message || 'অনবোর্ডিং ব্যর্থ হয়েছে।');
    } finally {
      if (tempAuthApp) await deleteApp(tempAuthApp).catch(() => {});
      setOnboardingBusy(false);
    }
  };

  const handleSaveHybrid = async ({ migrate = false } = {}) => {
    if (!hybridTenantId) return;
    setHybridBusy(true);
    setHybridLog('সংযোগ পরীক্ষা করা হচ্ছে...');
    try {
      if (hybridMode === 'Dedicated') {
        const test = await testDedicatedConnection(hybridConfig);
        setHybridLog(test.message);
        if (!test.success) {
          setHybridBusy(false);
          return;
        }

        const ded = getDedicatedTenantFirebase(hybridConfig, hybridTenantId);
        if (migrate) {
          await cloneTenantToDedicated(hybridTenantId, ded.db, (msg) => setHybridLog(msg));
        } else {
          const currentTenant = tenants.find((t) => t.tenantId === hybridTenantId) || {};
          await seedTenantStructure(ded.db, hybridTenantId, {
            ...currentTenant,
            databaseType: 'Dedicated'
          });
          setHybridLog('✅ ডেডিকেটেড Firebase-এ বেস ওয়েবসাইট স্ট্রাকচার তৈরি হয়েছে!');
        }
      }

      if (isFirebaseConfigured()) {
        await updateDoc(doc(defaultDb, 'tenants', hybridTenantId), {
          databaseType: hybridMode,
          dedicatedFirebaseConfig: hybridMode === 'Dedicated' ? hybridConfig : null,
          updatedAt: new Date().toISOString()
        });
      }

      toast.success('✅ হাইব্রিড Firebase কনফিগারেশন আপডেট হয়েছে!');
      await fetchTenants();
    } catch (err) {
      setHybridLog('❌ ত্রুটি: ' + err.message);
      toast.error(err.message);
    } finally {
      setHybridBusy(false);
    }
  };

  const handleImpersonate = async (tenant) => {
    await impersonateTenant(tenant);
    toast.success(`${tenant.brandNameBn || tenant.tenantId} এর এডমিন প্যানেলে প্রবেশ করা হচ্ছে...`);
    navigate('/dashboard');
  };

  const handleDeleteTenant = async (tenantId) => {
    if (!window.confirm(`সতর্কতা! "${tenantId}" এবং এর সকল পেজ, ফর্ম ও ডাটা স্থায়ীভাবে মুছে যাবে। নিশ্চিত?`)) return;
    try {
      if (isFirebaseConfigured()) {
        await deepDeleteTenant(tenantId);
      }
      setTenants((prev) => prev.filter((t) => t.tenantId !== tenantId));
      toast.success('ক্লায়েন্ট ডিলিট সম্পন্ন হয়েছে।');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveTenantEdit = async (e) => {
    e.preventDefault();
    if (!editingTenant) return;
    try {
      const cleanDomain = (editingTenant.customDomain || '').trim().toLowerCase();
      if (isFirebaseConfigured()) {
        await updateDoc(doc(defaultDb, 'tenants', editingTenant.tenantId), {
          brandNameBn: editingTenant.brandNameBn || '',
          brandNameEn: editingTenant.brandNameEn || '',
          preset: editingTenant.preset || 'course',
          customDomain: cleanDomain,
          status: editingTenant.status || 'Active',
          subscriptionExpiry: editingTenant.subscriptionExpiry || '2028-12-31'
        });
      }
      setTenants((prev) =>
        prev.map((t) => (t.tenantId === editingTenant.tenantId ? { ...editingTenant, customDomain: cleanDomain } : t))
      );
      setEditingTenant(null);
      toast.success('✅ ক্লায়েন্ট তথ্য আপডেট হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredTenants = tenants.filter((t) => {
    const matchesPreset = presetFilter === 'all' || t.preset === presetFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (t.tenantId || '').toLowerCase().includes(q) ||
      (t.brandNameBn || '').toLowerCase().includes(q) ||
      (t.brandNameEn || '').toLowerCase().includes(q) ||
      (t.customDomain || '').toLowerCase().includes(q);
    return matchesPreset && matchesSearch;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* OVERVIEW */}
      {activeSection === 'overview' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px' }}>
            <StatBox label="মোট ক্লায়েন্ট সাইট" value={tenants.length} color="#2563eb" />
            <StatBox label="অনলাইন কোর্স প্রিসেট" value={tenants.filter((t) => t.preset === 'course').length} color="#0284c7" />
            <StatBox label="কোচিং সেন্টার প্রিসেট" value={tenants.filter((t) => t.preset === 'coaching').length} color="#0f766e" />
            <StatBox label="Dedicated Firebase" value={tenants.filter((t) => t.databaseType === 'Dedicated').length} color="#7c3aed" />
          </div>

          <div style={card}>
            <h3 style={h3}>কুইক অ্যাকশন (MahinERP-3 আর্কিটেকচার)</h3>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '12px' }}>
              <button type="button" onClick={() => navigate('/super-admin/onboard')} style={btn('#2563eb')}>
                <MdPersonAdd size={18} /> নতুন ক্লায়েন্ট তৈরি করুন
              </button>
              <button type="button" onClick={() => navigate('/super-admin/hybrid-cloud')} style={btn('#7c3aed')}>
                <MdCloudSync size={18} /> Shared / Dedicated Firebase কনফিগার
              </button>
              <button type="button" onClick={() => navigate('/super-admin/domains')} style={btn('#0f766e')}>
                <MdLanguage size={18} /> Cloudflare কাস্টম ডোমেইন
              </button>
              <button type="button" onClick={() => navigate('/super-admin/backups')} style={btn('#0f172a')}>
                <MdBackup size={18} /> Cloudinary ডাটা ব্যাকআপ
              </button>
            </div>
          </div>
        </>
      )}

      {/* CLIENT TENANTS LIST */}
      {(activeSection === 'overview' || activeSection === 'tenants') && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
            <h3 style={h3}>
              <MdOutlineBusiness /> সকল ক্লায়েন্ট ওয়েবসাইট তালিকা ({filteredTenants.length})
            </h3>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                style={{ ...inp, width: '210px' }}
                placeholder="আইডি, নাম বা ডোমেইন খুঁজুন..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select style={{ ...inp, width: 'auto' }} value={presetFilter} onChange={(e) => setPresetFilter(e.target.value)}>
                <option value="all">সকল প্রিসেট</option>
                <option value="course">Course Sale</option>
                <option value="coaching">Coaching Center</option>
              </select>
              <button type="button" onClick={fetchTenants} style={btn('#0f172a')}>
                <MdRefresh size={17} /> রিফ্রেশ
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={th}>টেন্যান্ট আইডি</th>
                  <th style={th}>প্রতিষ্ঠান</th>
                  <th style={th}>প্রিসেট</th>
                  <th style={th}>ডাটাবেস মোড</th>
                  <th style={th}>কাস্টম ডোমেইন</th>
                  <th style={th}>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: '20px' }}>লোড হচ্ছে...</td></tr>
                ) : (
                  filteredTenants.map((t) => (
                    <tr key={t.tenantId} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={td}>
                        <strong>{t.tenantId}</strong>
                        <div style={{ fontSize: '11.5px', color: t.status === 'Suspended' ? '#dc2626' : '#059669', fontWeight: 700 }}>
                          {t.status || 'Active'}
                        </div>
                      </td>
                      <td style={td}>
                        <div><strong>{t.brandNameBn || t.brandNameEn}</strong></div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>{t.adminEmail}</div>
                      </td>
                      <td style={td}>
                        <span style={{ padding: '3px 9px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, fontSize: '12px' }}>
                          {PRESET_META[t.preset]?.labelBn || t.preset}
                        </span>
                      </td>
                      <td style={td}>
                        <span style={{ padding: '3px 9px', borderRadius: '999px', background: t.databaseType === 'Dedicated' ? '#ecfdf5' : '#f1f5f9', color: t.databaseType === 'Dedicated' ? '#047857' : '#334155', fontWeight: 700, fontSize: '12px' }}>
                          {t.databaseType === 'Dedicated' ? '🟢 Dedicated' : '🔵 Shared'}
                        </span>
                      </td>
                      <td style={td}>{t.customDomain || <span style={{ color: '#94a3b8' }}>—</span>}</td>
                      <td style={td}>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button type="button" onClick={() => handleImpersonate(t)} style={miniBtn('#4f46e5', '#fff')}>
                            <MdLogin size={14} /> প্যানেলে প্রবেশ
                          </button>
                          <a href={`/t/${t.tenantId}`} target="_blank" rel="noreferrer" style={miniBtn('#ecfdf5', '#047857')}>
                            <MdOpenInNew size={14} /> সাইট
                          </a>
                          <button type="button" onClick={() => setEditingTenant(t)} style={miniBtn('#eff6ff', '#1d4ed8')}>
                            <MdEdit size={14} />
                          </button>
                          <button type="button" onClick={() => handleDeleteTenant(t.tenantId)} style={miniBtn('#fee2e2', '#dc2626')}>
                            <MdDelete size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ONBOARD NEW CLIENT */}
      {activeSection === 'onboard' && (
        <form onSubmit={handleOnboardSubmit} style={card}>
          <h3 style={h3}>
            <MdPersonAdd /> নতুন ক্লায়েন্ট তৈরি করুন (Shared অথবা Dedicated Firebase)
          </h3>
          <div style={{ ...grid2, marginTop: '14px' }}>
            <div>
              <label style={lbl}>টেন্যান্ট আইডি / Slug * (ইংরেজিতে, যেমন: skill-bd)</label>
              <input style={inp} required value={onboard.tenantId} onChange={(e) => setOnboard({ ...onboard, tenantId: e.target.value })} placeholder="bright-academy" />
            </div>
            <div>
              <label style={lbl}>ইন্ডাস্ট্রি প্রিসেট নির্বাচন করুন *</label>
              <select style={inp} value={onboard.preset} onChange={(e) => setOnboard({ ...onboard, preset: e.target.value })}>
                <option value="course">🎓 অনলাইন কোর্স সেল (Course Sale)</option>
                <option value="coaching">🚀 কোচিং সেন্টার (Coaching Center)</option>
              </select>
            </div>
            <div>
              <label style={lbl}>প্রতিষ্ঠানের নাম (বাংলা)</label>
              <input style={inp} required value={onboard.brandNameBn} onChange={(e) => setOnboard({ ...onboard, brandNameBn: e.target.value })} placeholder="ব্রাইট স্কিল একাডেমি" />
            </div>
            <div>
              <label style={lbl}>প্রতিষ্ঠানের নাম (ইংরেজি)</label>
              <input style={inp} value={onboard.brandNameEn} onChange={(e) => setOnboard({ ...onboard, brandNameEn: e.target.value })} placeholder="Bright Skill Academy" />
            </div>
            <div>
              <label style={lbl}>মোবাইল নম্বর</label>
              <input style={inp} value={onboard.phone} onChange={(e) => setOnboard({ ...onboard, phone: e.target.value })} placeholder="017XXXXXXXX" />
            </div>
            <div>
              <label style={lbl}>Cloudflare কাস্টম ডোমেইন (ঐচ্ছিক)</label>
              <input style={inp} value={onboard.customDomain} onChange={(e) => setOnboard({ ...onboard, customDomain: e.target.value })} placeholder="academy.com" />
            </div>
            <div>
              <label style={lbl}>ক্লায়েন্ট এডমিন ইমেইল *</label>
              <input type="email" style={inp} required value={onboard.adminEmail} onChange={(e) => setOnboard({ ...onboard, adminEmail: e.target.value })} placeholder="client@academy.com" />
            </div>
            <div>
              <label style={lbl}>ক্লায়েন্ট এডমিন পাসওয়ার্ড *</label>
              <input type="password" style={inp} required value={onboard.adminPassword} onChange={(e) => setOnboard({ ...onboard, adminPassword: e.target.value })} placeholder="কমপক্ষে ৬ অক্ষর" />
            </div>
          </div>

          <div style={{ marginTop: '18px', padding: '16px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #cbd5e1' }}>
            <label style={lbl}>Firebase ডাটাবেস আর্কিটেকচার নির্বাচন করুন</label>
            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 700 }}>
                <input type="radio" name="dbType" checked={onboard.databaseType === 'Shared'} onChange={() => setOnboard({ ...onboard, databaseType: 'Shared' })} />
                🔵 শেয়ার্ড প্রাইমারি Firebase (Spark Plan)
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontWeight: 700 }}>
                <input type="radio" name="dbType" checked={onboard.databaseType === 'Dedicated'} onChange={() => setOnboard({ ...onboard, databaseType: 'Dedicated' })} />
                🟢 ক্লায়েন্টের আলাদা ডেডিকেটেড Firebase প্রজেক্ট
              </label>
            </div>

            {onboard.databaseType === 'Dedicated' && (
              <div style={grid2}>
                {['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'].map((field) => (
                  <div key={field}>
                    <label style={lbl}>{field}</label>
                    <input
                      style={inp}
                      required={field === 'apiKey' || field === 'projectId'}
                      value={onboard.dedicatedConfig[field]}
                      onChange={(e) =>
                        setOnboard({
                          ...onboard,
                          dedicatedConfig: { ...onboard.dedicatedConfig, [field]: e.target.value }
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <button type="submit" disabled={onboardingBusy} style={{ ...btn('#059669'), marginTop: '18px' }}>
            <MdCheckCircle size={18} /> {onboardingBusy ? 'তৈরি হচ্ছে...' : 'ক্লায়েন্ট সাইট তৈরি ও প্রিসেট সিড করুন'}
          </button>
        </form>
      )}

      {/* HYBRID CLOUD & DEDICATED FIREBASE */}
      {activeSection === 'hybrid' && (
        <div style={card}>
          <h3 style={h3}>
            <MdCloudSync /> Hybrid Cloud: Shared ↔ Dedicated Firebase সুইচ ও ১-ক্লিক মাইগ্রেশন
          </h3>
          <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
            যেকোনো ক্লায়েন্টকে আপনার শেয়ার্ড ফায়ারবেস থেকে ক্লায়েন্টের নিজস্ব ফায়ারবেস স্পার্ক প্রজেক্টে ট্রান্সফার করুন।
          </p>

          <div style={grid2}>
            <div>
              <label style={lbl}>ক্লায়েন্ট নির্বাচন করুন</label>
              <select
                style={inp}
                value={hybridTenantId}
                onChange={(e) => {
                  const found = tenants.find((t) => t.tenantId === e.target.value);
                  selectHybridTenant(found);
                }}
              >
                {tenants.map((t) => (
                  <option key={t.tenantId} value={t.tenantId}>
                    {t.tenantId} — {t.brandNameBn || t.brandNameEn} ({t.databaseType || 'Shared'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={lbl}>ডাটাবেস মোড</label>
              <select style={inp} value={hybridMode} onChange={(e) => setHybridMode(e.target.value)}>
                <option value="Shared">🔵 Shared Primary Firebase</option>
                <option value="Dedicated">🟢 Dedicated Client Firebase</option>
              </select>
            </div>
          </div>

          {hybridMode === 'Dedicated' && (
            <div style={{ ...grid2, marginTop: '14px' }}>
              {['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'].map((field) => (
                <div key={field}>
                  <label style={lbl}>{field}</label>
                  <input
                    style={inp}
                    value={hybridConfig[field] || ''}
                    onChange={(e) => setHybridConfig({ ...hybridConfig, [field]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          )}

          {hybridLog && (
            <div style={{ marginTop: '14px', padding: '12px', borderRadius: '10px', background: '#f8fafc', border: '1px solid #cbd5e1', fontSize: '13.5px', fontWeight: 700 }}>
              {hybridLog}
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '16px' }}>
            {hybridMode === 'Dedicated' && (
              <button
                type="button"
                disabled={hybridBusy}
                onClick={async () => {
                  const res = await testDedicatedConnection(hybridConfig);
                  setHybridLog(res.message);
                }}
                style={btn('#0f172a')}
              >
                কানেকশন টেস্ট করুন
              </button>
            )}
            <button type="button" disabled={hybridBusy} onClick={() => handleSaveHybrid({ migrate: false })} style={btn('#2563eb')}>
              <MdSave size={17} /> কনফিগারেশন সেভ / সিড করুন
            </button>
            {hybridMode === 'Dedicated' && (
              <button type="button" disabled={hybridBusy} onClick={() => handleSaveHybrid({ migrate: true })} style={btn('#059669')}>
                <MdCloudSync size={17} /> ১-ক্লিক ডাটা ক্লোন (Shared → Dedicated)
              </button>
            )}
          </div>
        </div>
      )}

      {/* CLOUDFLARE DOMAINS */}
      {activeSection === 'domains' && (
        <div style={card}>
          <h3 style={h3}>
            <MdLanguage /> Cloudflare কাস্টম ডোমেইন ও DNS যাচাইকরণ
          </h3>
          <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '14px' }}>
            ক্লায়েন্টদের ডোমেইন Cloudflare Pages / Worker Custom Domains-এ যুক্ত করুন এবং এখান থেকে লাইভ DNS চেক করুন।
          </p>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={th}>ক্লায়েন্ট</th>
                  <th style={th}>কাস্টম ডোমেইন</th>
                  <th style={th}>DNS স্ট্যাটাস</th>
                  <th style={th}>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((t) => {
                  const st = dnsStatusMap[t.tenantId];
                  return (
                    <tr key={t.tenantId} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={td}><strong>{t.tenantId}</strong> ({t.brandNameBn})</td>
                      <td style={td}>{t.customDomain || 'যুক্ত করা হয়নি'}</td>
                      <td style={td}>
                        {st ? (
                          <span style={{ color: st.ok ? '#059669' : '#dc2626', fontWeight: 700 }}>{st.message}</span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>চেক করা হয়নি</span>
                        )}
                      </td>
                      <td style={td}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            disabled={!t.customDomain}
                            onClick={async () => {
                              const res = await verifyCloudflareDns(t.customDomain);
                              setDnsStatusMap((prev) => ({ ...prev, [t.tenantId]: res }));
                            }}
                            style={miniBtn('#0f172a', '#fff')}
                          >
                            DNS চেক
                          </button>
                          <button type="button" onClick={() => setEditingTenant(t)} style={miniBtn('#eff6ff', '#1d4ed8')}>
                            ডোমেইন সেট
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CLOUDINARY BACKUPS */}
      {activeSection === 'backups' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <h3 style={h3}>
                  <MdBackup /> Cloudinary JSON শিডিউল ও অন-ডিমান্ড ব্যাকআপ ম্যানেজার
                </h3>
                <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                  শিডিউল: <strong>{platformSettings.autoBackupEnabled ? `চালু (${platformSettings.backupFrequency || 'weekly'})` : 'বন্ধ'}</strong> • যেকোনো সময় ১-ক্লিকে একটি বা সব ক্লায়েন্টের পুরো JSON ডাটা ব্যাকআপ নিন।
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" disabled={batchBackupRunning} onClick={() => runBatchBackup({ onlyDue: true })} style={btn('#0284c7')}>
                  {batchBackupRunning ? 'ব্যাকআপ চলছে...' : 'Due হওয়া অটো-ব্যাকআপ চালান'}
                </button>
                <button type="button" disabled={batchBackupRunning} onClick={() => runBatchBackup({ onlyDue: false })} style={btn('#059669')}>
                  <MdBackup size={17} /> {batchBackupRunning ? 'চলছে...' : 'সব ক্লায়েন্ট একসাথে ব্যাকআপ'}
                </button>
              </div>
            </div>

            <div style={{ ...grid2, marginTop: '14px', marginBottom: '16px' }}>
              <div>
                <label style={lbl}>Cloudinary Cloud Name</label>
                <input style={inp} value={platformSettings.cloudinaryCloudName} onChange={(e) => setPlatformSettings({ ...platformSettings, cloudinaryCloudName: e.target.value })} />
              </div>
              <div>
                <label style={lbl}>Upload Preset (Unsigned)</label>
                <input style={inp} value={platformSettings.cloudinaryUploadPreset} onChange={(e) => setPlatformSettings({ ...platformSettings, cloudinaryUploadPreset: e.target.value })} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await testCloudinaryBackupAccess(platformSettings.cloudinaryCloudName, platformSettings.cloudinaryUploadPreset);
                    toast.success(res.message);
                  } catch (err) {
                    toast.error(err.message);
                  }
                }}
                style={btn('#0f172a')}
              >
                Cloudinary টেস্ট করুন
              </button>
              <button type="button" onClick={saveGlobalSettings} disabled={savingPlatform} style={btn('#2563eb')}>
                <MdSave size={17} /> সেভ করুন
              </button>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                    <th style={th}>টেন্যান্ট</th>
                    <th style={th}>সর্বশেষ ব্যাকআপ</th>
                    <th style={th}>পরবর্তী শিডিউল</th>
                    <th style={th}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((t) => {
                    const due = isBackupDue(t, platformSettings);
                    return (
                      <tr key={t.tenantId} style={{ borderTop: '1px solid #e2e8f0' }}>
                        <td style={td}><strong>{t.tenantId}</strong> ({t.brandNameBn})</td>
                        <td style={td}>
                          {t.lastBackupDate ? (
                            <div>
                              <span>{new Date(t.lastBackupDate).toLocaleString('bn-BD')}</span>
                              {t.lastBackupFileUrl && (
                                <>
                                  {' • '}
                                  <a href={t.lastBackupFileUrl} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700 }}>
                                    JSON দেখুন
                                  </a>
                                </>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: '#94a3b8' }}>এখনো ব্যাকআপ নেওয়া হয়নি</span>
                          )}
                        </td>
                        <td style={td}>
                          <span style={{ padding: '3px 9px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, background: due ? '#fef3c7' : '#ecfdf5', color: due ? '#b45309' : '#047857' }}>
                            {getNextBackupText(t, platformSettings)}
                          </span>
                        </td>
                        <td style={td}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!isFirebaseConfigured()) return toast.error('লাইভ Firebase সংযোগ প্রয়োজন');
                                try {
                                  await backupTenantToCloudinary(t.tenantId, {
                                    cloudName: platformSettings.cloudinaryCloudName,
                                    uploadPreset: platformSettings.cloudinaryUploadPreset,
                                    folder: platformSettings.cloudinaryBackupFolder
                                  });
                                  toast.success(`✅ ${t.tenantId} ব্যাকআপ সম্পন্ন!`);
                                  fetchTenants();
                                } catch (err) {
                                  toast.error(err.message);
                                }
                              }}
                              style={miniBtn('#2563eb', '#fff')}
                            >
                              <MdBackup size={14} /> এখনই ব্যাকআপ
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!isFirebaseConfigured()) return;
                                const d = await exportTenantData(t.tenantId);
                                const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
                                const url = URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = url;
                                a.download = `${t.tenantId}_backup.json`;
                                a.click();
                              }}
                              style={miniBtn('#f1f5f9', '#0f172a')}
                            >
                              <MdDownload size={14} /> JSON
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* GLOBAL SETTINGS */}
      {activeSection === 'settings' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* 1. Footer Credit Control */}
          <div style={card}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
              <div>
                <h3 style={h3}>১. সকল ক্লায়েন্ট ওয়েবসাইটের ফুটার ক্রেডিট কন্ট্রোল</h3>
                <p style={{ fontSize: '13px', color: '#64748b' }}>ক্লায়েন্টের ওয়েবসাইটের একদম নিচে ডান পাশে কোন ক্রেডিট লেখা ও লিংক দেখাবে তা এখান থেকে ঠিক করুন।</p>
              </div>
              <button type="button" onClick={saveGlobalSettings} disabled={savingPlatform} style={btn('#059669')}>
                <MdSave size={17} /> {savingPlatform ? 'সেভ হচ্ছে...' : 'গ্লোবাল সেটিংস সেভ করুন'}
              </button>
            </div>

            <div style={grid2}>
              <div>
                <label style={lbl}>ফুটার ক্রেডিট টেক্সট (যেমন: Developed by MahinSaaS)</label>
                <input
                  style={inp}
                  value={platformSettings.footerCreditText || ''}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, footerCreditText: e.target.value })}
                  placeholder="Powered by MahinSaaS"
                />
              </div>
              <div>
                <label style={lbl}>ফুটার ক্রেডিট লিংক URL (ক্লিক করলে যেখানে যাবে, ঐচ্ছিক)</label>
                <input
                  style={inp}
                  value={platformSettings.footerCreditUrl || ''}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, footerCreditUrl: e.target.value })}
                  placeholder="https://youragency.com"
                />
              </div>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '12px', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={platformSettings.enforceFooterCredit !== false}
                onChange={(e) => setPlatformSettings({ ...platformSettings, enforceFooterCredit: e.target.checked })}
              />
              সকল ক্লায়েন্টের ওয়েবসাইটে এই ফুটার ক্রেডিট লক/বাধ্যতামূলক করুন (ক্লায়েন্ট পরিবর্তন করতে পারবে না)
            </label>
          </div>

          {/* 2. Scheduled JSON Backup Config */}
          <div style={card}>
            <h3 style={h3}>২. ক্লায়েন্ট JSON ডাটা শিডিউল ব্যাকআপ সেটিংস (Cloudinary)</h3>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 14px' }}>
              নির্ধারিত সময় পরপর স্বয়ংক্রিয়ভাবে ব্যাকআপ Due দেখাবে এবং এক ক্লিকেই সব ক্লায়েন্টের পুরো JSON ডাটা ব্যাকআপ নেওয়া যাবে।
            </p>
            <div style={grid2}>
              <div>
                <label style={lbl}>ব্যাকআপ ফ্রিকোয়েন্সি (শিডিউল)</label>
                <select
                  style={inp}
                  value={platformSettings.backupFrequency || 'weekly'}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, backupFrequency: e.target.value })}
                >
                  <option value="daily">প্রতিদিন (Daily)</option>
                  <option value="weekly">প্রতি ৭ দিনে (Weekly)</option>
                  <option value="biweekly">প্রতি ১৫ দিনে (Bi-Weekly)</option>
                  <option value="monthly">প্রতি ৩০ দিনে (Monthly)</option>
                </select>
              </div>
              <div>
                <label style={lbl}>Cloudinary ব্যাকআপ ফোল্ডার নাম</label>
                <input
                  style={inp}
                  value={platformSettings.cloudinaryBackupFolder || DEFAULT_BACKUP_FOLDER}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, cloudinaryBackupFolder: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', marginTop: '12px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={platformSettings.autoBackupEnabled !== false}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, autoBackupEnabled: e.target.checked })}
                />
                শিডিউল ব্যাকআপ সক্রিয় রাখুন
              </label>
              <button type="button" onClick={() => navigate('/super-admin/backups')} style={btn('#2563eb')}>
                <MdBackup size={16} /> এখনই ব্যাকআপ ম্যানেজারে যান
              </button>
            </div>
          </div>

          {/* 3. Cloudflare Worker Link (Dynamic & Updatable!) */}
          <div style={card}>
            <h3 style={h3}>৩. Cloudflare Worker লিংক (যেকোনো সময় এখান থেকেই আপডেট করুন)</h3>
            <p style={{ fontSize: '13.5px', color: '#64748b', margin: '4px 0 12px' }}>
              ভবিষ্যতে আপনার Worker-এর লিংক পরিবর্তন হলে কোড বা GitHub পরিবর্তন না করেই এখানে নতুন URL বসিয়ে Save করলে সব ক্লায়েন্ট সাইট নতুন Worker ব্যবহার করবে।
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                style={{ ...inp, flex: 1, minWidth: '260px' }}
                value={platformSettings.workerGatewayUrl || ''}
                onChange={(e) => setPlatformSettings({ ...platformSettings, workerGatewayUrl: e.target.value })}
                placeholder="https://coursesalewebsite.mahintips.workers.dev"
              />
              <button
                type="button"
                onClick={async () => {
                  const res = await pingCloudflareWorker(platformSettings.workerGatewayUrl);
                  setWorkerTestResult(res);
                }}
                style={btn('#0f172a')}
              >
                Worker টেস্ট করুন
              </button>
              <button type="button" onClick={saveGlobalSettings} disabled={savingPlatform} style={btn('#059669')}>
                <MdSave size={17} /> লিংক সেভ করুন
              </button>
            </div>

            {workerTestResult && (
              <div style={{ marginTop: '10px', padding: '10px 14px', borderRadius: '10px', background: workerTestResult.ok ? '#ecfdf5' : '#fef2f2', color: workerTestResult.ok ? '#065f46' : '#991b1b', fontWeight: 700, fontSize: '13.5px' }}>
                {workerTestResult.message}
              </div>
            )}

            <div style={{ marginTop: '14px', padding: '14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #cbd5e1', fontSize: '13.5px', color: '#334155', lineHeight: 1.7 }}>
              <strong>Cloudflare Worker-এ কোন কোড দিবেন?</strong>
              <br />
              আপনার GitHub রিপোর <code>cloudflare-worker/worker.js</code> ফাইলের সম্পূর্ণ কোডটি কপি করে Cloudflare Dashboard → Workers → <code>coursesalewebsite</code> → <strong>Edit Code</strong>-এ পেস্ট করে <strong>Deploy</strong> দিন এবং Worker Settings → Variables-এ <code>ORIGIN_URL = https://coursesalewebsite.pages.dev</code> সেট করুন।
            </div>
          </div>
        </div>
      )}

      {/* EDIT TENANT MODAL */}
      {editingTenant && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200, padding: '16px' }}>
          <form onSubmit={handleSaveTenantEdit} style={{ background: '#fff', borderRadius: '18px', padding: '24px', maxWidth: '480px', width: '100%', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>এডিট টেন্যান্ট: {editingTenant.tenantId}</h3>
            <div>
              <label style={lbl}>নাম (বাংলা)</label>
              <input style={inp} value={editingTenant.brandNameBn || ''} onChange={(e) => setEditingTenant({ ...editingTenant, brandNameBn: e.target.value })} />
            </div>
            <div>
              <label style={lbl}>প্রিসেট</label>
              <select style={inp} value={editingTenant.preset || 'course'} onChange={(e) => setEditingTenant({ ...editingTenant, preset: e.target.value })}>
                <option value="course">Course Sale</option>
                <option value="coaching">Coaching Center</option>
              </select>
            </div>
            <div>
              <label style={lbl}>Cloudflare কাস্টম ডোমেইন</label>
              <input style={inp} value={editingTenant.customDomain || ''} onChange={(e) => setEditingTenant({ ...editingTenant, customDomain: e.target.value })} placeholder="academy.com" />
            </div>
            <div>
              <label style={lbl}>স্ট্যাটাস</label>
              <select style={inp} value={editingTenant.status || 'Active'} onChange={(e) => setEditingTenant({ ...editingTenant, status: e.target.value })}>
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '8px' }}>
              <button type="button" onClick={() => setEditingTenant(null)} style={btn('#64748b')}>বাতিল</button>
              <button type="submit" style={btn('#2563eb')}>সেভ করুন</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

const StatBox = ({ label, value, color }) => (
  <div style={{ background: '#fff', borderRadius: '14px', padding: '18px', border: '1px solid #e2e8f0', borderLeft: `4px solid ${color}` }}>
    <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 700 }}>{label}</div>
    <div style={{ fontSize: '26px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{value}</div>
  </div>
);

const card = { background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0' };
const h3 = { fontSize: '17px', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' };
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '14px' };
const lbl = { display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '5px' };
const inp = { width: '100%', padding: '9px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '13.5px' };
const btn = (bg) => ({ display: 'inline-flex', alignItems: 'center', gap: '7px', background: bg, color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '10px', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' });
const miniBtn = (bg, color) => ({ display: 'inline-flex', alignItems: 'center', gap: '4px', background: bg, color, border: 'none', padding: '5px 10px', borderRadius: '7px', fontWeight: 700, fontSize: '12px', cursor: 'pointer', textDecoration: 'none' });
const th = { padding: '10px 12px', color: '#475569', fontWeight: 700 };
const td = { padding: '10px 12px' };

export default SuperAdminDashboard;
