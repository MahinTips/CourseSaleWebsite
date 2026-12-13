import React, { useState, useEffect, useMemo } from 'react';
import { doc, getDoc, setDoc, deleteDoc, collection, getDocs } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { getPresetTemplate } from '../../data/presets';
import { uploadImageSmart } from '../../utils/imageUploadHelper';
import { toast } from 'react-hot-toast';
import {
  MdAdd,
  MdEdit,
  MdDelete,
  MdSearch,
  MdSave,
  MdOpenInNew,
  MdCloudUpload,
  MdArrowBack,
  MdContentCopy
} from 'react-icons/md';

const HTML_SNIPPETS = {
  promoCard: `<div style="background:linear-gradient(135deg,#2563eb,#0ea5e9);color:#fff;padding:24px;border-radius:14px;margin:16px 0;">
  <h3 style="margin:0 0 8px;color:#fff;">✨ স্পেশাল অফার / নোটিশ</h3>
  <p style="margin:0;opacity:0.95;">এখানে আপনার কোর্স বা প্রতিষ্ঠানের বিশেষ ঘোষণা লিখুন।</p>
</div>`,
  twoCol: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin:18px 0;">
  <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:18px;border-radius:12px;">
    <h4>🎯 আমাদের লক্ষ্য</h4>
    <p>আধুনিক প্রযুক্তি ও দক্ষতাভিত্তিক শিক্ষা নিশ্চিত করা।</p>
  </div>
  <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:18px;border-radius:12px;">
    <h4>🏆 আমাদের অর্জন</h4>
    <p>হাজারো সফল শিক্ষার্থী ও ১০০% সন্তুষ্টি।</p>
  </div>
</div>`,
  table: `<table style="width:100%;border-collapse:collapse;margin:18px 0;">
  <thead>
    <tr style="background:#0f172a;color:#fff;">
      <th style="padding:10px;border:1px solid #cbd5e1;text-align:left;">বিষয় / মডিউল</th>
      <th style="padding:10px;border:1px solid #cbd5e1;text-align:left;">সময়কাল</th>
      <th style="padding:10px;border:1px solid #cbd5e1;text-align:left;">ফি</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="padding:10px;border:1px solid #cbd5e1;">মডিউল ০১</td>
      <td style="padding:10px;border:1px solid #cbd5e1;">৪ সপ্তাহ</td>
      <td style="padding:10px;border:1px solid #cbd5e1;">৳১,৫০০</td>
    </tr>
  </tbody>
</table>`
};

const emptyPage = () => ({
  id: '',
  title: '',
  slug: '',
  status: 'published',
  template: 'standard',
  featuredImage: '',
  content: '<h2>নতুন পেজের শিরোনাম</h2><p>এখানে বিস্তারিত কন্টেন্ট লিখুন...</p>',
  embeddedFormId: '',
  seo: {
    browserTitle: '',
    faviconUrl: '',
    metaDescription: '',
    metaKeywords: '',
    ogImage: '',
    canonicalUrl: '',
    robots: 'index, follow',
    schemaType: 'WebPage'
  }
});

const ClientPagesManager = () => {
  const { userProfile } = useAuth();
  const tenantId = userProfile?.tenantId || 'demo-course';

  const [pagesIndex, setPagesIndex] = useState([]);
  const [formsList, setFormsList] = useState([]);
  const [search, setSearch] = useState('');
  const [currentPageNum, setCurrentPageNum] = useState(1);
  const [editingPage, setEditingPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const PER_PAGE = 15;

  useEffect(() => {
    loadIndexAndForms();
  }, [tenantId]);

  async function loadIndexAndForms() {
    setLoading(true);
    const tpl = getPresetTemplate(userProfile?.preset || 'course');

    if (!isFirebaseConfigured()) {
      const localPages = JSON.parse(localStorage.getItem(`demo_pages_${tenantId}`) || 'null') || tpl.pages;
      setPagesIndex(localPages);
      setFormsList(tpl.forms);
      setLoading(false);
      return;
    }

    try {
      const [idxSnap, formsSnap] = await Promise.all([
        getDoc(doc(db, 'tenants', tenantId, 'settings', 'page_index')),
        getDocs(collection(db, 'tenants', tenantId, 'forms'))
      ]);

      if (idxSnap.exists() && Array.isArray(idxSnap.data().items)) {
        setPagesIndex(idxSnap.data().items);
      } else {
        // Fallback: read pages collection once and build index
        const pagesSnap = await getDocs(collection(db, 'tenants', tenantId, 'pages'));
        const list = pagesSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title,
            slug: data.slug || d.id,
            status: data.status || 'published',
            browserTitle: data.seo?.browserTitle || data.title,
            faviconUrl: data.seo?.faviconUrl || '',
            updatedAt: data.updatedAt || ''
          };
        });
        setPagesIndex(list);
      }

      setFormsList(formsSnap.empty ? tpl.forms : formsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Pages load error:', err);
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pagesIndex;
    return pagesIndex.filter(
      (p) =>
        (p.title || '').toLowerCase().includes(q) ||
        (p.slug || '').toLowerCase().includes(q) ||
        (p.browserTitle || '').toLowerCase().includes(q)
    );
  }, [pagesIndex, search]);

  const totalPagesCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const paginated = filtered.slice((currentPageNum - 1) * PER_PAGE, currentPageNum * PER_PAGE);

  const openEditor = async (item = null) => {
    if (!item) {
      setEditingPage(emptyPage());
      return;
    }
    if (!isFirebaseConfigured()) {
      setEditingPage({ ...emptyPage(), ...item, seo: { ...emptyPage().seo, ...(item.seo || {}) } });
      return;
    }
    try {
      const pSnap = await getDoc(doc(db, 'tenants', tenantId, 'pages', item.id));
      if (pSnap.exists()) {
        const d = pSnap.data();
        setEditingPage({ ...emptyPage(), id: pSnap.id, ...d, seo: { ...emptyPage().seo, ...(d.seo || {}) } });
      } else {
        setEditingPage({ ...emptyPage(), ...item });
      }
    } catch {
      setEditingPage({ ...emptyPage(), ...item });
    }
  };

  const slugify = (text) =>
    (text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || `page-${Date.now()}`;

  const handleSavePage = async (e) => {
    e.preventDefault();
    if (!editingPage.title.trim()) {
      toast.error('পেজের শিরোনাম লিখুন।');
      return;
    }

    const cleanSlug = (editingPage.slug || slugify(editingPage.title)).toLowerCase().trim().replace(/[^a-z0-9-_]/g, '-');
    const docId = editingPage.id || cleanSlug;
    const pagePayload = {
      ...editingPage,
      id: docId,
      slug: cleanSlug,
      updatedAt: new Date().toISOString()
    };

    const indexEntry = {
      id: docId,
      title: pagePayload.title,
      slug: cleanSlug,
      status: pagePayload.status,
      browserTitle: pagePayload.seo?.browserTitle || pagePayload.title,
      faviconUrl: pagePayload.seo?.faviconUrl || '',
      updatedAt: pagePayload.updatedAt
    };

    setSaving(true);
    try {
      const nextIndex = [
        indexEntry,
        ...pagesIndex.filter((p) => p.id !== docId)
      ];

      if (!isFirebaseConfigured()) {
        const nextFull = [pagePayload, ...pagesIndex.filter((p) => p.id !== docId)];
        localStorage.setItem(`demo_pages_${tenantId}`, JSON.stringify(nextFull));
        setPagesIndex(nextFull);
        setEditingPage(null);
        toast.success('ডেমো পেজ সেভ হয়েছে!');
        return;
      }

      await Promise.all([
        setDoc(doc(db, 'tenants', tenantId, 'pages', docId), pagePayload),
        setDoc(doc(db, 'tenants', tenantId, 'settings', 'page_index'), {
          items: nextIndex,
          updatedAt: new Date().toISOString()
        })
      ]);

      setPagesIndex(nextIndex);
      setEditingPage(null);
      toast.success('✅ পেজ ও পেজের SEO/Favicon সেভ হয়েছে!');
    } catch (err) {
      toast.error(err.message || 'পেজ সেভ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePage = async (pageId) => {
    if (!window.confirm('আপনি কি এই পেজটি ডিলিট করতে চান?')) return;
    try {
      const nextIndex = pagesIndex.filter((p) => p.id !== pageId);
      if (!isFirebaseConfigured()) {
        localStorage.setItem(`demo_pages_${tenantId}`, JSON.stringify(nextIndex));
        setPagesIndex(nextIndex);
        toast.success('পেজ ডিলিট হয়েছে।');
        return;
      }
      await Promise.all([
        deleteDoc(doc(db, 'tenants', tenantId, 'pages', pageId)),
        setDoc(doc(db, 'tenants', tenantId, 'settings', 'page_index'), {
          items: nextIndex,
          updatedAt: new Date().toISOString()
        })
      ]);
      setPagesIndex(nextIndex);
      toast.success('পেজ ডিলিট হয়েছে।');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUploadAsset = async (file, fieldPath) => {
    if (!file) return;
    try {
      const res = await uploadImageSmart(file, { tenantId, folder: 'page_assets' });
      if (fieldPath === 'featuredImage') {
        setEditingPage((p) => ({ ...p, featuredImage: res.url }));
      } else if (fieldPath === 'faviconUrl') {
        setEditingPage((p) => ({ ...p, seo: { ...p.seo, faviconUrl: res.url } }));
      } else if (fieldPath === 'ogImage') {
        setEditingPage((p) => ({ ...p, seo: { ...p.seo, ogImage: res.url } }));
      }
      toast.success('ছবি আপলোড সম্পন্ন!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (editingPage) {
    const previewTitle = editingPage.seo?.browserTitle || editingPage.title || 'Page Title';
    const previewDesc =
      editingPage.seo?.metaDescription || 'এখানে আপনার পেজের মেটা ডেসক্রিপশন Google সার্চে প্রদর্শিত হবে...';

    return (
      <form onSubmit={handleSavePage} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            onClick={() => setEditingPage(null)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#fff', border: '1px solid #cbd5e1', padding: '9px 14px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}
          >
            <MdArrowBack /> পেজ তালিকায় ফিরুন
          </button>

          <button
            type="submit"
            disabled={saving}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#059669', color: '#fff', border: 'none', padding: '10px 22px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}
          >
            <MdSave size={18} /> {saving ? 'সেভ হচ্ছে...' : 'পেজ পাবলিশ / সেভ করুন'}
          </button>
        </div>

        {/* Basic Info */}
        <div style={cardStyle}>
          <h3 style={secTitle}>১. পেজের মূল তথ্য ও কন্টেন্ট</h3>
          <div style={grid2}>
            <div>
              <label style={lbl}>পেজের শিরোনাম *</label>
              <input
                style={inp}
                required
                value={editingPage.title}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditingPage((prev) => ({
                    ...prev,
                    title: val,
                    slug: prev.id ? prev.slug : slugify(val)
                  }));
                }}
                placeholder="যেমন: ওয়েব ডেভেলপমেন্ট কোর্স"
              />
            </div>
            <div>
              <label style={lbl}>URL Slug (ইংরেজিতে, যেমন: web-dev-course)</label>
              <input
                style={inp}
                required
                value={editingPage.slug}
                onChange={(e) => setEditingPage({ ...editingPage, slug: e.target.value })}
                placeholder="web-dev-course"
              />
            </div>
            <div>
              <label style={lbl}>স্ট্যাটাস</label>
              <select style={inp} value={editingPage.status} onChange={(e) => setEditingPage({ ...editingPage, status: e.target.value })}>
                <option value="published">Published (পাবলিক)</option>
                <option value="draft">Draft (খসড়া)</option>
              </select>
            </div>
            <div>
              <label style={lbl}>পেজে অনলাইন ফর্ম যুক্ত করুন (ঐচ্ছিক)</label>
              <select
                style={inp}
                value={editingPage.embeddedFormId || ''}
                onChange={(e) => setEditingPage({ ...editingPage, embeddedFormId: e.target.value })}
              >
                <option value="">-- কোনো ফর্ম নেই --</option>
                {formsList.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginTop: '14px' }}>
            <label style={lbl}>ফিচার্ড ইমেজ (Cloudinary আপলোড বা URL)</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                style={inp}
                value={editingPage.featuredImage || ''}
                onChange={(e) => setEditingPage({ ...editingPage, featuredImage: e.target.value })}
              />
              <label style={uploadBtn}>
                <MdCloudUpload size={18} /> আপলোড
                <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUploadAsset(e.target.files?.[0], 'featuredImage')} />
              </label>
            </div>
          </div>

          <div style={{ marginTop: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <label style={{ ...lbl, marginBottom: 0 }}>পেজ কন্টেন্ট (HTML / Rich Block)</label>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button type="button" style={snippetBtn} onClick={() => setEditingPage((p) => ({ ...p, content: (p.content || '') + '\n' + HTML_SNIPPETS.promoCard }))}>+ প্রোমো কার্ড</button>
                <button type="button" style={snippetBtn} onClick={() => setEditingPage((p) => ({ ...p, content: (p.content || '') + '\n' + HTML_SNIPPETS.twoCol }))}>+ ২-কলাম গ্রিড</button>
                <button type="button" style={snippetBtn} onClick={() => setEditingPage((p) => ({ ...p, content: (p.content || '') + '\n' + HTML_SNIPPETS.table }))}>+ সিলেবাস/ফি টেবিল</button>
              </div>
            </div>
            <textarea
              rows={9}
              style={{ ...inp, fontFamily: 'monospace', fontSize: '13.5px' }}
              value={editingPage.content || ''}
              onChange={(e) => setEditingPage({ ...editingPage, content: e.target.value })}
            />
          </div>
        </div>

        {/* Per-Page Super SEO & Browser Title + Favicon */}
        <div style={cardStyle}>
          <h3 style={secTitle}>২. পেজ-ভিত্তিক Super SEO, ব্রাউজার টাইটেল ও কাস্টম Favicon</h3>

          {/* Live Google SERP Preview */}
          <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '14px 16px', marginBottom: '16px' }}>
            <div style={{ fontSize: '12px', color: '#475569', marginBottom: '4px' }}>
              Google সার্চ প্রিভিউ • {window.location.origin}/p/{editingPage.slug || 'slug'}
            </div>
            <div style={{ fontSize: '18px', color: '#1a0dab', fontWeight: 600 }}>{previewTitle}</div>
            <div style={{ fontSize: '13.5px', color: '#4d5156', marginTop: '3px' }}>{previewDesc}</div>
          </div>

          <div style={grid2}>
            <div>
              <label style={lbl}>ব্রাউজার টাইটেল (Browser Title / &lt;title&gt;)</label>
              <input
                style={inp}
                value={editingPage.seo?.browserTitle || ''}
                onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, browserTitle: e.target.value } })}
                placeholder="যেমন: Web Development Course | Bright Skill"
              />
            </div>

            <div>
              <label style={lbl}>এই পেজের আলাদা Favicon (ঐচ্ছিক)</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  style={inp}
                  value={editingPage.seo?.faviconUrl || ''}
                  onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, faviconUrl: e.target.value } })}
                  placeholder="খালি রাখলে সাইটের ডিফল্ট favicon দেখাবে"
                />
                <label style={uploadBtn}>
                  <MdCloudUpload size={18} /> আপলোড
                  <input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => handleUploadAsset(e.target.files?.[0], 'faviconUrl')} />
                </label>
              </div>
            </div>

            <div>
              <label style={lbl}>মেটা কিওয়ার্ডস (কমা দিয়ে)</label>
              <input
                style={inp}
                value={editingPage.seo?.metaKeywords || ''}
                onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, metaKeywords: e.target.value } })}
                placeholder="online course, react bangla, admission"
              />
            </div>

            <div>
              <label style={lbl}>Canonical URL (ঐচ্ছিক)</label>
              <input
                style={inp}
                value={editingPage.seo?.canonicalUrl || ''}
                onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, canonicalUrl: e.target.value } })}
                placeholder="https://yourdomain.com/p/slug"
              />
            </div>

            <div>
              <label style={lbl}>Robots Indexing</label>
              <select
                style={inp}
                value={editingPage.seo?.robots || 'index, follow'}
                onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, robots: e.target.value } })}
              >
                <option value="index, follow">Index & Follow (Google-এ দেখাবে)</option>
                <option value="noindex, nofollow">NoIndex (সার্চে লুকানো)</option>
              </select>
            </div>

            <div>
              <label style={lbl}>Schema.org Type</label>
              <select
                style={inp}
                value={editingPage.seo?.schemaType || 'WebPage'}
                onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, schemaType: e.target.value } })}
              >
                <option value="WebPage">WebPage</option>
                <option value="Course">Course (অনলাইন কোর্স)</option>
                <option value="Article">Article / Blog</option>
                <option value="AboutPage">AboutPage</option>
                <option value="FAQPage">FAQPage</option>
              </select>
            </div>
          </div>

          <div style={{ marginTop: '12px' }}>
            <label style={lbl}>মেটা ডেসক্রিপশন (সর্বোচ্চ ১৬০ অক্ষর — বর্তমান: {(editingPage.seo?.metaDescription || '').length})</label>
            <textarea
              rows={2}
              maxLength={170}
              style={inp}
              value={editingPage.seo?.metaDescription || ''}
              onChange={(e) => setEditingPage({ ...editingPage, seo: { ...editingPage.seo, metaDescription: e.target.value } })}
              placeholder="Google সার্চ রেজাল্টে পেজের সংক্ষিপ্ত বিবরণ..."
            />
          </div>
        </div>
      </form>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ background: '#ffffff', padding: '18px 20px', borderRadius: '16px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>
            কাস্টম পেজ ম্যানেজার ({pagesIndex.length} টি পেজ — ১০০+ পেজ সাপোর্টেড)
          </h3>
          <p style={{ fontSize: '13px', color: '#64748b' }}>
            প্রতিটি পেজের জন্য আলাদা URL Slug, Browser Title, Favicon, Meta Description ও ফর্ম সেট করা যাবে।
          </p>
        </div>

        <button
          type="button"
          onClick={() => openEditor(null)}
          style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <MdAdd size={19} /> নতুন পেজ তৈরি করুন
        </button>
      </div>

      {/* Search */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', background: '#fff', padding: '10px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <MdSearch size={20} color="#64748b" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setCurrentPageNum(1);
          }}
          placeholder="পেজের নাম, স্লাগ বা ব্রাউজার টাইটেল দিয়ে খুঁজুন..."
          style={{ border: 'none', outline: 'none', width: '100%', fontSize: '14px' }}
        />
      </div>

      {/* Table */}
      <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
        {loading ? (
          <p style={{ padding: '24px' }}>লোড হচ্ছে...</p>
        ) : paginated.length === 0 ? (
          <p style={{ padding: '24px', color: '#64748b' }}>কোনো পেজ পাওয়া যায়নি। নতুন পেজ যোগ করুন!</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                <th style={thStyle}>শিরোনাম</th>
                <th style={thStyle}>URL Slug</th>
                <th style={thStyle}>ব্রাউজার টাইটেল</th>
                <th style={thStyle}>স্ট্যাটাস</th>
                <th style={thStyle}>অ্যাকশন</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((p) => (
                <tr key={p.id} style={{ borderTop: '1px solid #e2e8f0' }}>
                  <td style={tdStyle}><strong>{p.title}</strong></td>
                  <td style={tdStyle}>
                    <code>/p/{p.slug}</code>
                  </td>
                  <td style={tdStyle}>{p.browserTitle || p.title}</td>
                  <td style={tdStyle}>
                    <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, background: p.status === 'published' ? '#ecfdf5' : '#fef3c7', color: p.status === 'published' ? '#047857' : '#b45309' }}>
                      {p.status}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => openEditor(p)} style={actBtn('#eff6ff', '#1d4ed8')}>
                        <MdEdit size={15} /> এডিট
                      </button>
                      <a href={`/t/${tenantId}/p/${p.slug}`} target="_blank" rel="noreferrer" style={actBtn('#f0fdf4', '#15803d')}>
                        <MdOpenInNew size={15} /> দেখুন
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(`/p/${p.slug}`);
                          toast.success('স্লাগ কপি হয়েছে!');
                        }}
                        style={actBtn('#f1f5f9', '#334155')}
                      >
                        <MdContentCopy size={14} />
                      </button>
                      <button type="button" onClick={() => handleDeletePage(p.id)} style={actBtn('#fee2e2', '#dc2626')}>
                        <MdDelete size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPagesCount > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
          {Array.from({ length: totalPagesCount }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => setCurrentPageNum(num)}
              style={{
                padding: '7px 13px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: currentPageNum === num ? '#2563eb' : '#fff',
                color: currentPageNum === num ? '#fff' : '#0f172a',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {num}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const cardStyle = { background: '#ffffff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0' };
const secTitle = { fontSize: '16.5px', fontWeight: 800, color: '#0f172a', marginBottom: '14px' };
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' };
const lbl = { display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' };
const inp = { width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', background: '#fff', fontSize: '14px', color: '#0f172a' };
const uploadBtn = { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0 14px', borderRadius: '9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' };
const snippetBtn = { padding: '5px 10px', borderRadius: '7px', background: '#f1f5f9', border: '1px solid #cbd5e1', fontSize: '12px', fontWeight: 700, cursor: 'pointer' };
const thStyle = { padding: '11px 14px', color: '#475569', fontWeight: 700 };
const tdStyle = { padding: '11px 14px', color: '#0f172a' };
const actBtn = (bg, color) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '5px 10px',
  borderRadius: '7px',
  background: bg,
  color,
  border: 'none',
  fontWeight: 700,
  fontSize: '12.5px',
  cursor: 'pointer',
  textDecoration: 'none'
});

export default ClientPagesManager;
