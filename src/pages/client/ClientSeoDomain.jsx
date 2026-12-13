import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, defaultDb, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { getPresetTemplate } from '../../data/presets';
import { uploadImageSmart } from '../../utils/imageUploadHelper';
import { verifyCloudflareDns } from '../../utils/domainResolver';
import { toast } from 'react-hot-toast';
import { MdSave, MdCloudUpload, MdLanguage, MdCheckCircle, MdError } from 'react-icons/md';

const ClientSeoDomain = () => {
  const { userProfile } = useAuth();
  const tenantId = userProfile?.tenantId || 'demo-course';

  const [site, setSite] = useState(null);
  const [customDomain, setCustomDomain] = useState('');
  const [dnsResult, setDnsResult] = useState(null);
  const [checkingDns, setCheckingDns] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      const fallback = getPresetTemplate(userProfile?.preset || 'course').site;
      if (!isFirebaseConfigured()) {
        const local = localStorage.getItem(`demo_site_${tenantId}`);
        setSite(local ? JSON.parse(local) : fallback);
        return;
      }
      try {
        const [sSnap, tSnap] = await Promise.all([
          getDoc(doc(db, 'tenants', tenantId, 'settings', 'site')),
          getDoc(doc(defaultDb, 'tenants', tenantId))
        ]);
        setSite(sSnap.exists() ? sSnap.data() : fallback);
        if (tSnap.exists()) setCustomDomain(tSnap.data().customDomain || '');
      } catch {
        setSite(fallback);
      }
    }
    load();
  }, [tenantId, userProfile?.preset]);

  const handleSave = async () => {
    if (!site) return;
    setSaving(true);
    const cleanDomain = customDomain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').trim().toLowerCase();

    try {
      if (!isFirebaseConfigured()) {
        localStorage.setItem(`demo_site_${tenantId}`, JSON.stringify(site));
        toast.success('ডেমো SEO ও ডোমেইন সেভ হয়েছে!');
        return;
      }

      await setDoc(doc(db, 'tenants', tenantId, 'settings', 'site'), {
        ...site,
        updatedAt: new Date().toISOString()
      });

      await setDoc(
        doc(defaultDb, 'tenants', tenantId),
        {
          customDomain: cleanDomain,
          seoTitle: site.seo?.browserTitle || '',
          faviconUrl: site.seo?.faviconUrl || site.header?.faviconUrl || ''
        },
        { merge: true }
      );

      toast.success('✅ গ্লোবাল SEO, Favicon এবং ডোমেইন সেটিংস সেভ হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const checkDns = async () => {
    setCheckingDns(true);
    const res = await verifyCloudflareDns(customDomain);
    setDnsResult(res);
    setCheckingDns(false);
  };

  if (!site) return <p>লোড হচ্ছে...</p>;
  const seo = site.seo || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Global SEO & Favicon */}
      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800 }}>গ্লোবাল Super SEO, ব্রাউজার টাইটেল ও Favicon</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>সকল পেজের ডিফল্ট ব্রাউজার টাইটেল, Favicon, Google Analytics ও Search Console সেটিংস</p>
          </div>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', background: '#059669', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}
          >
            <MdSave size={18} /> {saving ? 'সেভ হচ্ছে...' : 'সেভ করুন'}
          </button>
        </div>

        <div style={grid2}>
          <div>
            <label style={lbl}>ডিফল্ট ব্রাউজার টাইটেল</label>
            <input
              style={inp}
              value={seo.browserTitle || ''}
              onChange={(e) => setSite({ ...site, seo: { ...seo, browserTitle: e.target.value } })}
            />
          </div>

          <div>
            <label style={lbl}>সাইট Favicon (Cloudinary আপলোড বা URL)</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                style={inp}
                value={seo.faviconUrl || ''}
                onChange={(e) => setSite({ ...site, seo: { ...seo, faviconUrl: e.target.value } })}
                placeholder="https://..."
              />
              <label style={uploadBtn}>
                <MdCloudUpload size={18} /> আপলোড
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const res = await uploadImageSmart(file, { tenantId, folder: 'favicons', maxWidth: 256 });
                      setSite((p) => ({ ...p, seo: { ...p.seo, faviconUrl: res.url } }));
                      toast.success('Favicon আপলোড হয়েছে!');
                    } catch (err) {
                      toast.error(err.message);
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <div>
            <label style={lbl}>Google Analytics 4 ID (যেমন: G-XXXXXXXXXX)</label>
            <input
              style={inp}
              value={seo.googleAnalyticsId || ''}
              onChange={(e) => setSite({ ...site, seo: { ...seo, googleAnalyticsId: e.target.value } })}
            />
          </div>

          <div>
            <label style={lbl}>Google Search Console Verification Code</label>
            <input
              style={inp}
              value={seo.googleSiteVerification || ''}
              onChange={(e) => setSite({ ...site, seo: { ...seo, googleSiteVerification: e.target.value } })}
            />
          </div>
        </div>

        <div style={{ marginTop: '14px' }}>
          <label style={lbl}>গ্লোবাল মেটা ডেসক্রিপশন (১৬০ অক্ষরের মধ্যে)</label>
          <textarea
            rows={2}
            style={inp}
            value={seo.metaDescription || ''}
            onChange={(e) => setSite({ ...site, seo: { ...seo, metaDescription: e.target.value } })}
          />
        </div>

        <div style={{ marginTop: '12px' }}>
          <label style={lbl}>মেটা কিওয়ার্ডস</label>
          <input
            style={inp}
            value={seo.metaKeywords || ''}
            onChange={(e) => setSite({ ...site, seo: { ...seo, metaKeywords: e.target.value } })}
          />
        </div>
      </div>

      {/* Cloudflare Custom Domain */}
      <div style={card}>
        <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MdLanguage color="#2563eb" /> Cloudflare কাস্টম ডোমেইন কানেকশন
        </h3>
        <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
          আপনার নিজস্ব ডোমেইন (যেমন: <code>myacademy.com</code>) Cloudflare Pages বা Custom Hostname-এ পয়েন্ট করে এখানে সেভ করুন।
        </p>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
          <input
            style={{ ...inp, maxWidth: '380px' }}
            value={customDomain}
            onChange={(e) => setCustomDomain(e.target.value)}
            placeholder="example.com অথবা academy.example.com"
          />
          <button
            type="button"
            onClick={checkDns}
            disabled={checkingDns}
            style={{ background: '#0f172a', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '9px', fontWeight: 700, cursor: 'pointer' }}
          >
            {checkingDns ? 'চেক হচ্ছে...' : 'DNS যাচাই করুন'}
          </button>
        </div>

        {dnsResult && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: dnsResult.ok ? '#ecfdf5' : '#fef2f2',
              color: dnsResult.ok ? '#065f46' : '#991b1b',
              fontSize: '13.5px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '14px'
            }}
          >
            {dnsResult.ok ? <MdCheckCircle size={20} /> : <MdError size={20} />}
            <span>{dnsResult.message}</span>
          </div>
        )}

        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px', fontSize: '13.5px', color: '#334155', lineHeight: 1.7 }}>
          <strong>Cloudflare DNS সেটআপ গাইড:</strong>
          <br />
          ১. Cloudflare Dashboard → আপনার ডোমেইন → DNS Records-এ যান।
          <br />
          ২. একটি <code>CNAME</code> রেকর্ড যোগ করুন: Name = <code>@</code> (অথবা <code>www</code> / সাবডোমেইন), Target = আপনার Cloudflare Pages ডোমেইন (<code>your-site.pages.dev</code>), Proxy = <code>Proxied (Orange Cloud)</code>।
          <br />
          ৩. Cloudflare Pages → Custom Domains-এ ডোমেইনটি Add করুন (অটো SSL চালু হবে)।
        </div>
      </div>
    </div>
  );
};

const card = { background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0' };
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' };
const lbl = { display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' };
const inp = { width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', fontSize: '14px' };
const uploadBtn = { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0 14px', borderRadius: '9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' };

export default ClientSeoDomain;
