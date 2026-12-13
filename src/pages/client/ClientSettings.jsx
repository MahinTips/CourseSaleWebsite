import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, defaultDb, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { getPresetTemplate } from '../../data/presets';
import { uploadImageSmart } from '../../utils/imageUploadHelper';
import { testCloudinaryBackupAccess } from '../../utils/cloudinaryBackup';
import ClientMediaBackup from './ClientMediaBackup';
import {
  getDefaultWorkerUrl,
  pingCloudflareWorker,
  sendGatewaySms,
  checkGatewaySmsBalance
} from '../../utils/gatewayHelper';
import { toast } from 'react-hot-toast';
import {
  MdSave,
  MdCloudUpload,
  MdSettings,
  MdSms,
  MdPayment,
  MdTune,
  MdCheckCircle,
  MdError,
  MdSend,
  MdBackup
} from 'react-icons/md';

const defaultIntegrations = () => ({
  workerGatewayUrl: getDefaultWorkerUrl(),
  sms: {
    enabled: false,
    provider: 'bulksmsbd', // bulksmsbd | greenweb | mimsms | generic
    apiKey: '',
    senderId: '',
    apiUrl: 'https://bulksmsbd.net/api/smsapi',
    autoSendOnFormSubmit: false,
    formConfirmTemplate: 'ধন্যবাদ {name}! আপনার আবেদন ({trackingId}) সফলভাবে জমা হয়েছে।'
  },
  payment: {
    manualPaymentNote: 'বিকাশ / নগদ মার্চেন্ট: 01700-000000',
    bkash: { enabled: false, isSandbox: true, appKey: '', appSecret: '', username: '', password: '' },
    sslcommerz: { enabled: false, isSandbox: true, storeId: '', storePassword: '' },
    shurjopay: { enabled: false, isSandbox: true, username: '', password: '', prefix: 'SP' }
  },
  cloudinary: {
    cloudName: '',
    uploadPreset: '',
    folder: ''
  },
  extra: {
    whatsappFloatingEnabled: true,
    whatsappNumber: '',
    whatsappMessage: 'আসসালামু আলাইকুম, আমি কোর্স/ভর্তি সম্পর্কে জানতে চাই।',
    facebookPixelId: '',
    maintenanceMode: false,
    maintenanceMessage: 'আমাদের ওয়েবসাইটে উন্নয়নমূলক কাজ চলছে। অনুগ্রহ করে কিছুক্ষণ পর ভিজিট করুন।'
  }
});

const ClientSettings = () => {
  const { userProfile } = useAuth();
  const [searchParams] = useSearchParams();
  const tenantId = userProfile?.tenantId || 'demo-course';

  const [tab, setTab] = useState(() => searchParams.get('tab') || 'general'); // general | sms | payment | cloudinary | extra
  const [site, setSite] = useState(null);
  const [integrations, setIntegrations] = useState(defaultIntegrations());
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [testingCloud, setTestingCloud] = useState(false);

  // Worker & SMS Test states
  const [workerStatus, setWorkerStatus] = useState(null);
  const [testingWorker, setTestingWorker] = useState(false);
  const [testPhone, setTestPhone] = useState('');
  const [testMsg, setTestMsg] = useState('WebCMS Test SMS: আপনার SMS গেটওয়ে সঠিকভাবে সংযুক্ত হয়েছে।');
  const [sendingSms, setSendingSms] = useState(false);
  const [smsBalance, setSmsBalance] = useState(null);

  useEffect(() => {
    async function loadAll() {
      const fallbackSite = getPresetTemplate(userProfile?.preset || 'course').site;
      const fallbackInt = defaultIntegrations();

      if (!isFirebaseConfigured()) {
        const localSite = JSON.parse(localStorage.getItem(`demo_site_${tenantId}`) || 'null');
        const localInt = JSON.parse(localStorage.getItem(`demo_integrations_${tenantId}`) || 'null');
        setSite(localSite || fallbackSite);
        setIntegrations(localInt ? mergeIntegrations(fallbackInt, localInt) : fallbackInt);
        return;
      }

      try {
        const [siteSnap, intSnap] = await Promise.all([
          getDoc(doc(db, 'tenants', tenantId, 'settings', 'site')),
          getDoc(doc(db, 'tenants', tenantId, 'settings', 'integrations'))
        ]);
        setSite(siteSnap.exists() ? siteSnap.data() : fallbackSite);
        setIntegrations(intSnap.exists() ? mergeIntegrations(fallbackInt, intSnap.data()) : fallbackInt);
      } catch {
        setSite(fallbackSite);
        setIntegrations(fallbackInt);
      }
    }
    loadAll();
  }, [tenantId, userProfile?.preset]);

  const mergeIntegrations = (base, loaded) => ({
    ...base,
    ...loaded,
    cloudinary: { ...base.cloudinary, ...(loaded.cloudinary || {}) },
    sms: { ...base.sms, ...(loaded.sms || {}) },
    payment: {
      ...base.payment,
      ...(loaded.payment || {}),
      bkash: { ...base.payment.bkash, ...(loaded.payment?.bkash || {}) },
      sslcommerz: { ...base.payment.sslcommerz, ...(loaded.payment?.sslcommerz || {}) },
      shurjopay: { ...base.payment.shurjopay, ...(loaded.payment?.shurjopay || {}) }
    },
    extra: { ...base.extra, ...(loaded.extra || {}) }
  });

  const handleSaveAll = async () => {
    if (!site) return;
    setSaving(true);
    try {
      const updatedSite = {
        ...site,
        formSection: {
          ...(site.formSection || {}),
          paymentNote: integrations.payment.manualPaymentNote || site.formSection?.paymentNote || ''
        },
        integrationsSummary: {
          whatsappFloatingEnabled: integrations.extra.whatsappFloatingEnabled,
          whatsappNumber: integrations.extra.whatsappNumber || site.header?.topPhone || '',
          whatsappMessage: integrations.extra.whatsappMessage,
          facebookPixelId: integrations.extra.facebookPixelId,
          maintenanceMode: integrations.extra.maintenanceMode,
          maintenanceMessage: integrations.extra.maintenanceMessage,
          workerGatewayUrl: integrations.workerGatewayUrl,
          smsAutoEnabled: Boolean(integrations.sms.enabled && integrations.sms.autoSendOnFormSubmit)
        },
        updatedAt: new Date().toISOString()
      };

      if (!isFirebaseConfigured()) {
        localStorage.setItem(`demo_site_${tenantId}`, JSON.stringify(updatedSite));
        localStorage.setItem(`demo_integrations_${tenantId}`, JSON.stringify(integrations));
        setSite(updatedSite);
        toast.success('ডেমো সেটিংস সেভ হয়েছে!');
        return;
      }

      await Promise.all([
        setDoc(doc(db, 'tenants', tenantId, 'settings', 'site'), updatedSite),
        setDoc(doc(db, 'tenants', tenantId, 'settings', 'integrations'), {
          ...integrations,
          updatedAt: new Date().toISOString()
        }),
        setDoc(
          doc(defaultDb, 'tenants', tenantId),
          {
            brandNameBn: updatedSite.header?.brandNameBn || '',
            brandNameEn: updatedSite.header?.brandNameEn || '',
            phone: updatedSite.header?.topPhone || '',
            logoUrl: updatedSite.header?.logoUrl || '',
            faviconUrl: updatedSite.seo?.faviconUrl || updatedSite.header?.faviconUrl || ''
          },
          { merge: true }
        ).catch(() => {})
      ]);

      setSite(updatedSite);
      toast.success('✅ ওয়েবসাইটের সকল সেটিংস সফলভাবে সেভ হয়েছে!');
    } catch (err) {
      toast.error(err.message || 'সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (key, file, onDone) => {
    if (!file) return;
    setUploadingKey(key);
    try {
      const res = await uploadImageSmart(file, {
        tenantId,
        folder: key === 'favicon' ? 'favicons' : 'site_assets',
        maxWidth: key === 'favicon' ? 256 : 800
      });
      onDone(res.url);
      toast.success('ছবি আপলোড সম্পন্ন!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingKey('');
    }
  };

  const handleTestWorker = async () => {
    setTestingWorker(true);
    const res = await pingCloudflareWorker(integrations.workerGatewayUrl);
    setWorkerStatus(res);
    setTestingWorker(false);
  };

  const handleTestSms = async () => {
    if (!testPhone.trim()) {
      toast.error('টেস্ট করার জন্য একটি মোবাইল নম্বর দিন।');
      return;
    }
    setSendingSms(true);
    try {
      const res = await sendGatewaySms({
        workerUrl: integrations.workerGatewayUrl,
        provider: integrations.sms.provider,
        apiKey: integrations.sms.apiKey,
        senderId: integrations.sms.senderId,
        smsApiUrl: integrations.sms.apiUrl,
        to: testPhone.trim(),
        message: testMsg
      });
      if (res.success) {
        toast.success(`✅ SMS পাঠানো হয়েছে (${res.provider})!`);
      } else {
        toast.error(res.message || res.error || 'SMS পাঠানো যায়নি।');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSendingSms(false);
    }
  };

  const handleCheckBalance = async () => {
    try {
      const res = await checkGatewaySmsBalance({
        workerUrl: integrations.workerGatewayUrl,
        provider: integrations.sms.provider,
        apiKey: integrations.sms.apiKey
      });
      if (res.success) {
        setSmsBalance(`${res.provider}: ${res.balance}`);
        toast.success(`ব্যালেন্স: ${res.balance}`);
      } else {
        toast.error(res.error || 'ব্যালেন্স চেক সাপোর্টেড নয়');
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (!site) return <p>লোড হচ্ছে...</p>;

  const header = site.header || {};
  const footer = site.footer || {};
  const seo = site.seo || {};
  const social = footer.social || {};

  const tabItems = [
    { id: 'general', label: 'ওয়েবসাইট, লোগো ও সোশ্যাল', icon: <MdSettings size={18} /> },
    { id: 'sms', label: 'SMS API (BulkSMSBD / Greenweb / MimSMS)', icon: <MdSms size={18} /> },
    { id: 'payment', label: 'পেমেন্ট গেটওয়ে ও Cloudflare Worker', icon: <MdPayment size={18} /> },
    { id: 'cloudinary', label: 'Cloudinary মিডিয়া ও ব্যাকআপ', icon: <MdBackup size={18} /> },
    { id: 'extra', label: 'WhatsApp চ্যাট, Pixel ও মেইনটেন্যান্স', icon: <MdTune size={18} /> }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Top Bar */}
      <div style={{ background: '#fff', padding: '14px 18px', borderRadius: '14px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {tabItems.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid',
                borderColor: tab === t.id ? '#2563eb' : '#e2e8f0',
                background: tab === t.id ? '#2563eb' : '#f8fafc',
                color: tab === t.id ? '#fff' : '#334155',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer'
              }}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            background: '#059669',
            color: '#fff',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '10px',
            fontWeight: 700,
            cursor: 'pointer'
          }}
        >
          <MdSave size={18} /> {saving ? 'সেভ হচ্ছে...' : 'সকল সেটিংস সেভ করুন'}
        </button>
      </div>

      {/* TAB 1: GENERAL IDENTITY, LOGO, FAVICON & SOCIAL */}
      {tab === 'general' && (
        <div style={card}>
          <h3 style={h3}>ওয়েবসাইট পরিচিতি, লোগো, Favicon ও সোশ্যাল মিডিয়া লিংক</h3>
          <div style={{ ...grid2, marginTop: '14px' }}>
            <div>
              <label style={lbl}>ওয়েবসাইটের নাম (বাংলা)</label>
              <input
                style={inp}
                value={header.brandNameBn || ''}
                onChange={(e) => setSite({ ...site, header: { ...header, brandNameBn: e.target.value } })}
              />
            </div>
            <div>
              <label style={lbl}>ওয়েবসাইটের নাম (ইংরেজি)</label>
              <input
                style={inp}
                value={header.brandNameEn || ''}
                onChange={(e) => setSite({ ...site, header: { ...header, brandNameEn: e.target.value } })}
              />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>ট্যাগলাইন / স্লোগান</label>
              <input
                style={inp}
                value={header.tagline || ''}
                onChange={(e) => setSite({ ...site, header: { ...header, tagline: e.target.value } })}
              />
            </div>

            <div>
              <label style={lbl}>ওয়েবসাইট লোগো (Cloudinary)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  style={inp}
                  value={header.logoUrl || ''}
                  onChange={(e) => setSite({ ...site, header: { ...header, logoUrl: e.target.value } })}
                  placeholder="https://..."
                />
                <label style={uploadBtn}>
                  <MdCloudUpload size={18} /> {uploadingKey === 'logo' ? '...' : 'আপলোড'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) =>
                      handleUpload('logo', e.target.files?.[0], (url) =>
                        setSite((p) => ({ ...p, header: { ...p.header, logoUrl: url } }))
                      )
                    }
                  />
                </label>
              </div>
              {header.logoUrl && (
                <img src={header.logoUrl} alt="Logo" style={{ height: '42px', marginTop: '8px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              )}
            </div>

            <div>
              <label style={lbl}>ব্রাউজার Favicon (Cloudinary)</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  style={inp}
                  value={seo.faviconUrl || header.faviconUrl || ''}
                  onChange={(e) =>
                    setSite({
                      ...site,
                      header: { ...header, faviconUrl: e.target.value },
                      seo: { ...seo, faviconUrl: e.target.value }
                    })
                  }
                  placeholder="https://..."
                />
                <label style={uploadBtn}>
                  <MdCloudUpload size={18} /> {uploadingKey === 'favicon' ? '...' : 'আপলোড'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) =>
                      handleUpload('favicon', e.target.files?.[0], (url) =>
                        setSite((p) => ({
                          ...p,
                          header: { ...p.header, faviconUrl: url },
                          seo: { ...p.seo, faviconUrl: url }
                        }))
                      )
                    }
                  />
                </label>
              </div>
              {(seo.faviconUrl || header.faviconUrl) && (
                <img src={seo.faviconUrl || header.faviconUrl} alt="Favicon" style={{ width: '32px', height: '32px', marginTop: '8px', borderRadius: '6px', border: '1px solid #cbd5e1' }} />
              )}
            </div>

            <div>
              <label style={lbl}>অফিসিয়াল ফোন নম্বর</label>
              <input
                style={inp}
                value={header.topPhone || ''}
                onChange={(e) =>
                  setSite({
                    ...site,
                    header: { ...header, topPhone: e.target.value },
                    footer: { ...footer, phone: e.target.value }
                  })
                }
              />
            </div>

            <div>
              <label style={lbl}>অফিসিয়াল ইমেইল</label>
              <input
                style={inp}
                value={header.topEmail || ''}
                onChange={(e) =>
                  setSite({
                    ...site,
                    header: { ...header, topEmail: e.target.value },
                    footer: { ...footer, email: e.target.value }
                  })
                }
              />
            </div>

            <div style={{ gridColumn: '1 / -1' }}>
              <label style={lbl}>প্রতিষ্ঠানের পূর্ণ ঠিকানা</label>
              <input
                style={inp}
                value={footer.address || ''}
                onChange={(e) => setSite({ ...site, footer: { ...footer, address: e.target.value } })}
                placeholder="যেমন: বাড়ি ১২, রোড ৫, ধানমন্ডি, ঢাকা"
              />
            </div>

            <div>
              <label style={lbl}>WhatsApp লিংক অথবা নম্বর (https://wa.me/8801...)</label>
              <input
                style={inp}
                value={social.whatsapp || ''}
                onChange={(e) =>
                  setSite({
                    ...site,
                    footer: { ...footer, social: { ...social, whatsapp: e.target.value } }
                  })
                }
                placeholder="https://wa.me/8801700000000"
              />
            </div>

            <div>
              <label style={lbl}>Facebook Page লিংক</label>
              <input
                style={inp}
                value={social.facebook || ''}
                onChange={(e) =>
                  setSite({
                    ...site,
                    footer: { ...footer, social: { ...social, facebook: e.target.value } }
                  })
                }
                placeholder="https://facebook.com/yourpage"
              />
            </div>

            <div>
              <label style={lbl}>YouTube Channel লিংক</label>
              <input
                style={inp}
                value={social.youtube || ''}
                onChange={(e) =>
                  setSite({
                    ...site,
                    footer: { ...footer, social: { ...social, youtube: e.target.value } }
                  })
                }
                placeholder="https://youtube.com/@yourchannel"
              />
            </div>

            <div>
              <label style={lbl}>অন্যান্য ওয়েবসাইট / পোর্টাল লিংক (ঐচ্ছিক)</label>
              <input
                style={inp}
                value={social.website || ''}
                onChange={(e) =>
                  setSite({
                    ...site,
                    footer: { ...footer, social: { ...social, website: e.target.value } }
                  })
                }
                placeholder="https://..."
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SMS GATEWAY API */}
      {tab === 'sms' && (
        <div style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <h3 style={h3}>SMS গেটওয়ে API সেটিংস</h3>
              <p style={{ fontSize: '13px', color: '#64748b' }}>
                BulkSMSBD, Greenweb এবং MimSMS সাপোর্টেড (Cloudflare Worker দিয়ে নিরাপদভাবে ডেলিভার হয়)।
              </p>
            </div>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, cursor: 'pointer', background: '#f8fafc', padding: '8px 14px', borderRadius: '10px', border: '1px solid #cbd5e1' }}>
              <input
                type="checkbox"
                checked={integrations.sms.enabled}
                onChange={(e) => setIntegrations({ ...integrations, sms: { ...integrations.sms, enabled: e.target.checked } })}
              />
              SMS সিস্টেম চালু করুন
            </label>
          </div>

          <div style={grid2}>
            <div>
              <label style={lbl}>SMS প্রোভাইডার নির্বাচন করুন</label>
              <select
                style={inp}
                value={integrations.sms.provider}
                onChange={(e) => {
                  const prov = e.target.value;
                  const defaultUrls = {
                    bulksmsbd: 'https://bulksmsbd.net/api/smsapi',
                    greenweb: 'https://api.greenweb.com.bd/api.php',
                    mimsms: 'https://api.mimsms.com/api/SmsSending/Send',
                    generic: ''
                  };
                  setIntegrations({
                    ...integrations,
                    sms: { ...integrations.sms, provider: prov, apiUrl: defaultUrls[prov] ?? '' }
                  });
                }}
              >
                <option value="bulksmsbd">BulkSMSBD (bulksmsbd.net)</option>
                <option value="greenweb">Greenweb BD (greenweb.com.bd)</option>
                <option value="mimsms">MimSMS (mimsms.com)</option>
                <option value="generic">অন্যান্য / Generic HTTP SMS Gateway</option>
              </select>
            </div>

            <div>
              <label style={lbl}>API Key / Token *</label>
              <input
                type="password"
                style={inp}
                value={integrations.sms.apiKey}
                onChange={(e) => setIntegrations({ ...integrations, sms: { ...integrations.sms, apiKey: e.target.value } })}
                placeholder="আপনার SMS API Key বা Token দিন"
              />
            </div>

            <div>
              <label style={lbl}>Sender ID / Masking Name</label>
              <input
                style={inp}
                value={integrations.sms.senderId}
                onChange={(e) => setIntegrations({ ...integrations, sms: { ...integrations.sms, senderId: e.target.value } })}
                placeholder="যেমন: 8809617615000 বা Non-Masking"
              />
            </div>

            <div>
              <label style={lbl}>API Endpoint URL</label>
              <input
                style={inp}
                value={integrations.sms.apiUrl}
                onChange={(e) => setIntegrations({ ...integrations, sms: { ...integrations.sms, apiUrl: e.target.value } })}
              />
            </div>
          </div>

          <div style={{ marginTop: '14px', padding: '14px', borderRadius: '12px', background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 700, cursor: 'pointer', marginBottom: '10px' }}>
              <input
                type="checkbox"
                checked={integrations.sms.autoSendOnFormSubmit}
                onChange={(e) =>
                  setIntegrations({ ...integrations, sms: { ...integrations.sms, autoSendOnFormSubmit: e.target.checked } })
                }
              />
              অনলাইন ফর্ম পূরণের সাথে সাথে আবেদনকারীর ফোনে অটো কনফার্মেশন SMS পাঠান
            </label>
            <label style={lbl}>অটো SMS মেসেজ টেমপ্লেট (ভ্যারিয়েবল: {'{name}'}, {'{trackingId}'})</label>
            <input
              style={inp}
              value={integrations.sms.formConfirmTemplate}
              onChange={(e) =>
                setIntegrations({ ...integrations, sms: { ...integrations.sms, formConfirmTemplate: e.target.value } })
              }
            />
          </div>

          {/* Live SMS Test */}
          <div style={{ marginTop: '18px', borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
            <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '10px' }}>লাইভ SMS টেস্ট ও ব্যালেন্স চেক</h4>
            <div style={grid2}>
              <input
                style={inp}
                placeholder="টেস্ট মোবাইল নম্বর (017XXXXXXXX)"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
              />
              <input
                style={inp}
                placeholder="টেস্ট মেসেজ"
                value={testMsg}
                onChange={(e) => setTestMsg(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '10px', alignItems: 'center' }}>
              <button type="button" onClick={handleTestSms} disabled={sendingSms} style={btn('#2563eb')}>
                <MdSend size={16} /> {sendingSms ? 'পাঠানো হচ্ছে...' : 'টেস্ট SMS পাঠান'}
              </button>
              <button type="button" onClick={handleCheckBalance} style={btn('#0f172a')}>
                ব্যালেন্স চেক করুন
              </button>
              {smsBalance && <strong style={{ color: '#059669', fontSize: '14px' }}>ব্যালেন্স: {smsBalance}</strong>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT GATEWAYS & CLOUDFLARE WORKER CONNECT */}
      {tab === 'payment' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Cloudflare Worker Connect */}
          <div style={card}>
            <h3 style={h3}>⚡ Cloudflare Workers Connect (SMS & Payment Gateway Relay)</h3>
            <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 12px' }}>
              আপনার ডিপ্লয় করা <code>cloudflare-worker/worker.js</code> এর URL এখানে দিন — এর মাধ্যমেই bKash, SSLCOMMERZ, ShurjoPay ও SMS API সুরক্ষিতভাবে কাজ করবে।
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                style={{ ...inp, flex: 1, minWidth: '250px' }}
                value={integrations.workerGatewayUrl}
                onChange={(e) => setIntegrations({ ...integrations, workerGatewayUrl: e.target.value })}
                placeholder="https://your-worker.your-subdomain.workers.dev"
              />
              <button type="button" onClick={handleTestWorker} disabled={testingWorker} style={btn('#0f172a')}>
                {testingWorker ? 'চেক হচ্ছে...' : 'Worker কানেকশন টেস্ট'}
              </button>
            </div>
            {workerStatus && (
              <div
                style={{
                  marginTop: '10px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  background: workerStatus.ok ? '#ecfdf5' : '#fef2f2',
                  color: workerStatus.ok ? '#065f46' : '#991b1b',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {workerStatus.ok ? <MdCheckCircle size={18} /> : <MdError size={18} />}
                <span>{workerStatus.message}</span>
              </div>
            )}
          </div>

          {/* Manual Payment Note */}
          <div style={card}>
            <h3 style={h3}>ম্যানুয়াল / মোবাইল ব্যাংকিং পেমেন্ট নির্দেশনা (অনলাইন ফর্মের জন্য)</h3>
            <input
              style={{ ...inp, marginTop: '10px' }}
              value={integrations.payment.manualPaymentNote}
              onChange={(e) =>
                setIntegrations({
                  ...integrations,
                  payment: { ...integrations.payment, manualPaymentNote: e.target.value }
                })
              }
              placeholder="যেমন: বিকাশ / নগদ মার্চেন্ট: 01700-000000"
            />
          </div>

          {/* bKash */}
          <div style={card}>
            <div style={gwHeader}>
              <h3 style={h3}>🩷 bKash (Tokenized Checkout PGW)</h3>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <label style={chk}>
                  <input
                    type="checkbox"
                    checked={integrations.payment.bkash.isSandbox}
                    onChange={(e) =>
                      setIntegrations({
                        ...integrations,
                        payment: {
                          ...integrations.payment,
                          bkash: { ...integrations.payment.bkash, isSandbox: e.target.checked }
                        }
                      })
                    }
                  />
                  Sandbox (টেস্ট মোড)
                </label>
                <label style={chk}>
                  <input
                    type="checkbox"
                    checked={integrations.payment.bkash.enabled}
                    onChange={(e) =>
                      setIntegrations({
                        ...integrations,
                        payment: {
                          ...integrations.payment,
                          bkash: { ...integrations.payment.bkash, enabled: e.target.checked }
                        }
                      })
                    }
                  />
                  সক্রিয় করুন
                </label>
              </div>
            </div>
            <div style={grid2}>
              <input style={inp} placeholder="App Key" value={integrations.payment.bkash.appKey} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, bkash: { ...integrations.payment.bkash, appKey: e.target.value } } })} />
              <input type="password" style={inp} placeholder="App Secret" value={integrations.payment.bkash.appSecret} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, bkash: { ...integrations.payment.bkash, appSecret: e.target.value } } })} />
              <input style={inp} placeholder="Username" value={integrations.payment.bkash.username} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, bkash: { ...integrations.payment.bkash, username: e.target.value } } })} />
              <input type="password" style={inp} placeholder="Password" value={integrations.payment.bkash.password} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, bkash: { ...integrations.payment.bkash, password: e.target.value } } })} />
            </div>
          </div>

          {/* SSLCOMMERZ */}
          <div style={card}>
            <div style={gwHeader}>
              <h3 style={h3}>💳 SSLCOMMERZ (v4 Hosted Checkout)</h3>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <label style={chk}>
                  <input
                    type="checkbox"
                    checked={integrations.payment.sslcommerz.isSandbox}
                    onChange={(e) =>
                      setIntegrations({
                        ...integrations,
                        payment: {
                          ...integrations.payment,
                          sslcommerz: { ...integrations.payment.sslcommerz, isSandbox: e.target.checked }
                        }
                      })
                    }
                  />
                  Sandbox (টেস্ট মোড)
                </label>
                <label style={chk}>
                  <input
                    type="checkbox"
                    checked={integrations.payment.sslcommerz.enabled}
                    onChange={(e) =>
                      setIntegrations({
                        ...integrations,
                        payment: {
                          ...integrations.payment,
                          sslcommerz: { ...integrations.payment.sslcommerz, enabled: e.target.checked }
                        }
                      })
                    }
                  />
                  সক্রিয় করুন
                </label>
              </div>
            </div>
            <div style={grid2}>
              <input style={inp} placeholder="Store ID" value={integrations.payment.sslcommerz.storeId} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, sslcommerz: { ...integrations.payment.sslcommerz, storeId: e.target.value } } })} />
              <input type="password" style={inp} placeholder="Store Password" value={integrations.payment.sslcommerz.storePassword} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, sslcommerz: { ...integrations.payment.sslcommerz, storePassword: e.target.value } } })} />
            </div>
          </div>

          {/* ShurjoPay */}
          <div style={card}>
            <div style={gwHeader}>
              <h3 style={h3}>🟠 ShurjoPay (SPG v2.0)</h3>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <label style={chk}>
                  <input
                    type="checkbox"
                    checked={integrations.payment.shurjopay.isSandbox}
                    onChange={(e) =>
                      setIntegrations({
                        ...integrations,
                        payment: {
                          ...integrations.payment,
                          shurjopay: { ...integrations.payment.shurjopay, isSandbox: e.target.checked }
                        }
                      })
                    }
                  />
                  Sandbox (টেস্ট মোড)
                </label>
                <label style={chk}>
                  <input
                    type="checkbox"
                    checked={integrations.payment.shurjopay.enabled}
                    onChange={(e) =>
                      setIntegrations({
                        ...integrations,
                        payment: {
                          ...integrations.payment,
                          shurjopay: { ...integrations.payment.shurjopay, enabled: e.target.checked }
                        }
                      })
                    }
                  />
                  সক্রিয় করুন
                </label>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <input style={inp} placeholder="Merchant Username" value={integrations.payment.shurjopay.username} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, shurjopay: { ...integrations.payment.shurjopay, username: e.target.value } } })} />
              <input type="password" style={inp} placeholder="Merchant Password" value={integrations.payment.shurjopay.password} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, shurjopay: { ...integrations.payment.shurjopay, password: e.target.value } } })} />
              <input style={inp} placeholder="Prefix (যেমন: SP)" value={integrations.payment.shurjopay.prefix} onChange={(e) => setIntegrations({ ...integrations, payment: { ...integrations.payment, shurjopay: { ...integrations.payment.shurjopay, prefix: e.target.value } } })} />
            </div>
          </div>
        </div>
      )}

      {/* TAB: CLOUDINARY CUSTOM PRESET + MEDIA & DATA BACKUP */}
      {tab === 'cloudinary' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={card}>
            <h3 style={h3}>Cloudinary কাস্টম Preset ও স্টোরেজ সেটিংস (ঐচ্ছিক)</h3>
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e40af',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '13.5px',
                fontWeight: 600,
                margin: '10px 0 16px'
              }}
            >
              💡 আপনি যদি নিজের Cloudinary অ্যাকাউন্ট ব্যবহার করতে চান তাহলে নিচের তথ্যগুলো দিন। <strong>আর ফাঁকা রাখলে স্বয়ংক্রিয়ভাবে সুপার এডমিনের Cloudinary Preset-এ আপনার সকল ছবি ও ডাটা ব্যাকআপ সেভ হবে।</strong>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
              <div>
                <label style={lbl}>Cloudinary Cloud Name (ফাঁকা = সুপার এডমিন)</label>
                <input
                  style={inp}
                  value={integrations.cloudinary?.cloudName || ''}
                  onChange={(e) =>
                    setIntegrations({
                      ...integrations,
                      cloudinary: { ...(integrations.cloudinary || {}), cloudName: e.target.value }
                    })
                  }
                  placeholder="ফাঁকা রাখলে ডিফল্ট ব্যবহৃত হবে"
                />
              </div>
              <div>
                <label style={lbl}>Upload Preset (Unsigned)</label>
                <input
                  style={inp}
                  value={integrations.cloudinary?.uploadPreset || ''}
                  onChange={(e) =>
                    setIntegrations({
                      ...integrations,
                      cloudinary: { ...(integrations.cloudinary || {}), uploadPreset: e.target.value }
                    })
                  }
                  placeholder="ফাঁকা রাখলে ডিফল্ট ব্যবহৃত হবে"
                />
              </div>
              <div>
                <label style={lbl}>Backup Folder Name (ঐচ্ছিক)</label>
                <input
                  style={inp}
                  value={integrations.cloudinary?.folder || ''}
                  onChange={(e) =>
                    setIntegrations({
                      ...integrations,
                      cloudinary: { ...(integrations.cloudinary || {}), folder: e.target.value }
                    })
                  }
                  placeholder="যেমন: MyAcademy_Backups"
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: '14px' }}>
              <button
                type="button"
                disabled={testingCloud}
                onClick={async () => {
                  setTestingCloud(true);
                  try {
                    const res = await testCloudinaryBackupAccess(
                      integrations.cloudinary?.cloudName,
                      integrations.cloudinary?.uploadPreset,
                      integrations.cloudinary?.folder
                    );
                    toast.success(res.message);
                  } catch (err) {
                    toast.error(err.message);
                  } finally {
                    setTestingCloud(false);
                  }
                }}
                style={btn('#0f172a')}
              >
                {testingCloud ? 'চেক হচ্ছে...' : 'Cloudinary কানেকশন টেস্ট'}
              </button>
              <button type="button" onClick={handleSaveAll} disabled={saving} style={btn('#059669')}>
                <MdSave size={17} /> সেটিংস সেভ করুন
              </button>
            </div>
          </div>

          <ClientMediaBackup />
        </div>
      )}

      {/* TAB 4: EXTRA UTILITIES */}
      {tab === 'extra' && (
        <div style={card}>
          <h3 style={h3}>ভাসমান WhatsApp চ্যাট বাটন, ট্র্যাকিং ও মেইনটেন্যান্স মোড</h3>
          <div style={{ ...grid2, marginTop: '14px' }}>
            <div style={{ gridColumn: '1 / -1', background: '#f8fafc', padding: '14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <label style={{ ...chk, marginBottom: '10px' }}>
                <input
                  type="checkbox"
                  checked={integrations.extra.whatsappFloatingEnabled}
                  onChange={(e) =>
                    setIntegrations({
                      ...integrations,
                      cloudinary: {
    cloudName: '',
    uploadPreset: '',
    folder: ''
  },
  extra: { ...integrations.extra, whatsappFloatingEnabled: e.target.checked }
                    })
                  }
                />
                লাইভ ওয়েবসাইটের নিচে ভাসমান (Floating) WhatsApp চ্যাট বাটন দেখান
              </label>
              <div style={grid2}>
                <div>
                  <label style={lbl}>WhatsApp নম্বর (দেশের কোডসহ, যেমন: 8801700000000)</label>
                  <input
                    style={inp}
                    value={integrations.extra.whatsappNumber}
                    onChange={(e) =>
                      setIntegrations({ ...integrations, extra: { ...integrations.extra, whatsappNumber: e.target.value } })
                    }
                    placeholder="8801700000000"
                  />
                </div>
                <div>
                  <label style={lbl}>ডিফল্ট গ্রিটিং মেসেজ</label>
                  <input
                    style={inp}
                    value={integrations.extra.whatsappMessage}
                    onChange={(e) =>
                      setIntegrations({ ...integrations, extra: { ...integrations.extra, whatsappMessage: e.target.value } })
                    }
                  />
                </div>
              </div>
            </div>

            <div>
              <label style={lbl}>Google Analytics 4 ID (G-XXXXXXXX)</label>
              <input
                style={inp}
                value={seo.googleAnalyticsId || ''}
                onChange={(e) => setSite({ ...site, seo: { ...seo, googleAnalyticsId: e.target.value } })}
              />
            </div>

            <div>
              <label style={lbl}>Facebook / Meta Pixel ID</label>
              <input
                style={inp}
                value={integrations.extra.facebookPixelId}
                onChange={(e) =>
                  setIntegrations({ ...integrations, extra: { ...integrations.extra, facebookPixelId: e.target.value } })
                }
                placeholder="123456789012345"
              />
            </div>

            <div style={{ gridColumn: '1 / -1', background: '#fef2f2', padding: '14px', borderRadius: '12px', border: '1px solid #fecaca' }}>
              <label style={{ ...chk, color: '#991b1b', marginBottom: '8px' }}>
                <input
                  type="checkbox"
                  checked={integrations.extra.maintenanceMode}
                  onChange={(e) =>
                    setIntegrations({
                      ...integrations,
                      cloudinary: {
    cloudName: '',
    uploadPreset: '',
    folder: ''
  },
  extra: { ...integrations.extra, maintenanceMode: e.target.checked }
                    })
                  }
                />
                মেইনটেন্যান্স মোড (সাইট সাময়িকভাবে বন্ধ রেখে নোটিশ দেখান)
              </label>
              <input
                style={inp}
                value={integrations.extra.maintenanceMessage}
                onChange={(e) =>
                  setIntegrations({
                    ...integrations,
                    cloudinary: {
    cloudName: '',
    uploadPreset: '',
    folder: ''
  },
  extra: { ...integrations.extra, maintenanceMessage: e.target.value }
                  })
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const card = { background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0' };
const h3 = { fontSize: '17px', fontWeight: 800, color: '#0f172a' };
const gwHeader = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '10px' };
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' };
const lbl = { display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '5px' };
const inp = { width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '14px', color: '#0f172a', background: '#fff' };
const uploadBtn = { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '9px 14px', borderRadius: '9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' };
const btn = (bg) => ({ display: 'inline-flex', alignItems: 'center', gap: '7px', background: bg, color: '#fff', border: 'none', padding: '10px 16px', borderRadius: '10px', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' });
const chk = { display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13.5px', cursor: 'pointer' };

export default ClientSettings;
