import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, defaultDb, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { getPresetTemplate, PRESET_META } from '../../data/presets';
import { uploadImageSmart } from '../../utils/imageUploadHelper';
import { toast } from 'react-hot-toast';
import { MdSave, MdCloudUpload, MdAdd, MdDelete, MdPalette, MdRefresh } from 'react-icons/md';

const ClientSiteCms = () => {
  const { userProfile } = useAuth();
  const tenantId = userProfile?.tenantId || 'demo-course';
  const [site, setSite] = useState(null);
  const [activeTab, setActiveTab] = useState('header'); // header | hero | offerings | about | mentors | footer | theme
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');

  useEffect(() => {
    async function load() {
      const fallback = getPresetTemplate(userProfile?.preset || 'course').site;
      if (!isFirebaseConfigured()) {
        const local = localStorage.getItem(`demo_site_${tenantId}`);
        setSite(local ? JSON.parse(local) : fallback);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'tenants', tenantId, 'settings', 'site'));
        setSite(snap.exists() ? snap.data() : fallback);
      } catch {
        setSite(fallback);
      }
    }
    load();
  }, [tenantId, userProfile?.preset]);

  const handleSave = async () => {
    if (!site) return;
    setSaving(true);
    try {
      if (!isFirebaseConfigured()) {
        localStorage.setItem(`demo_site_${tenantId}`, JSON.stringify(site));
        toast.success('ডেমো সেটিংস লোকালি সেভ হয়েছে!');
        return;
      }
      await setDoc(doc(db, 'tenants', tenantId, 'settings', 'site'), {
        ...site,
        updatedAt: new Date().toISOString()
      });
      await setDoc(
        doc(defaultDb, 'tenants', tenantId),
        {
          brandNameBn: site.header?.brandNameBn || '',
          brandNameEn: site.header?.brandNameEn || '',
          logoUrl: site.header?.logoUrl || '',
          faviconUrl: site.header?.faviconUrl || site.header?.logoUrl || '',
          preset: site.preset || 'course'
        },
        { merge: true }
      ).catch(() => {});
      toast.success('✅ ওয়েবসাইট ও ল্যান্ডিং পেজ সেটিংস সফলভাবে সেভ হয়েছে!');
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
      const res = await uploadImageSmart(file, { tenantId, folder: 'site_assets' });
      onDone(res.url);
      toast.success('ছবি আপলোড হয়েছে (WebP কম্প্রেসড)!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingKey('');
    }
  };

  const applyPreset = (presetKey) => {
    if (!window.confirm(`আপনি কি "${PRESET_META[presetKey].labelBn}" প্রিসেট টেমপ্লেট লোড করতে চান? বর্তমান কন্টেন্ট আপডেট হবে।`)) return;
    const tpl = getPresetTemplate(presetKey, {
      brandNameBn: site?.header?.brandNameBn,
      brandNameEn: site?.header?.brandNameEn,
      phone: site?.header?.topPhone,
      email: site?.header?.topEmail
    });
    setSite(tpl.site);
    toast.success(`${PRESET_META[presetKey].labelBn} প্রিসেট লোড হয়েছে! সেভ বাটনে ক্লিক করুন।`);
  };

  if (!site) return <p>লোড হচ্ছে...</p>;

  const tabs = [
    { id: 'header', label: 'হেডার ও মেনু' },
    { id: 'hero', label: 'হিরো স্লাইডার ও স্ট্যাটস' },
    { id: 'offerings', label: 'কোর্স / ব্যাচ / শাখা' },
    { id: 'about', label: 'আমাদের সম্পর্কে' },
    { id: 'mentors', label: 'মেনটর / শিক্ষক' },
    { id: 'extra', label: 'ফিচার, রিভিউ, FAQ ও CTA' },
    { id: 'footer', label: 'ফুটার (২/৩/৪ কলাম)' },
    { id: 'theme', label: 'থিম ও প্রিসেট' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Top Action Bar */}
      <div style={{ background: '#ffffff', padding: '14px 18px', borderRadius: '14px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: '1px solid',
                borderColor: activeTab === t.id ? '#2563eb' : '#e2e8f0',
                background: activeTab === t.id ? '#2563eb' : '#f8fafc',
                color: activeTab === t.id ? '#fff' : '#334155',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          style={{
            background: '#059669',
            color: '#fff',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '10px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <MdSave size={18} /> {saving ? 'সেভ হচ্ছে...' : 'পরিবর্তন সেভ করুন'}
        </button>
      </div>

      {/* Panel Body */}
      <div style={cardStyle}>
        {activeTab === 'header' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={secTitle}>হেডার, লোগো, অ্যানাউন্সমেন্ট ও নেভিগেশন মেনু</h3>
            <div style={grid2}>
              <div>
                <label style={lbl}>প্রতিষ্ঠানের নাম (বাংলা)</label>
                <input
                  style={inp}
                  value={site.header?.brandNameBn || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, brandNameBn: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>প্রতিষ্ঠানের নাম (ইংরেজি)</label>
                <input
                  style={inp}
                  value={site.header?.brandNameEn || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, brandNameEn: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>ট্যাগলাইন / স্লোগান</label>
                <input
                  style={inp}
                  value={site.header?.tagline || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, tagline: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>টপ অ্যানাউন্সমেন্ট বার (নোটিশ)</label>
                <input
                  style={inp}
                  value={site.header?.announcementBar || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, announcementBar: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>টপ ফোন নম্বর</label>
                <input
                  style={inp}
                  value={site.header?.topPhone || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, topPhone: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>টপ ইমেইল</label>
                <input
                  style={inp}
                  value={site.header?.topEmail || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, topEmail: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>হেডার CTA বাটন টেক্সট</label>
                <input
                  style={inp}
                  value={site.header?.ctaText || ''}
                  onChange={(e) => setSite({ ...site, header: { ...site.header, ctaText: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>হেডার লোগো (Cloudinary আপলোড বা URL)</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    style={inp}
                    value={site.header?.logoUrl || ''}
                    onChange={(e) => setSite({ ...site, header: { ...site.header, logoUrl: e.target.value } })}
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
                          setSite((prev) => ({ ...prev, header: { ...prev.header, logoUrl: url } }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: 800 }}>নেভিগেশন মেনু লিংকসমূহ</h4>
                <button
                  type="button"
                  style={smallBtn}
                  onClick={() =>
                    setSite({
                      ...site,
                      header: {
                        ...site.header,
                        navItems: [...(site.header?.navItems || []), { id: `n${Date.now()}`, label: 'নতুন পেজ', url: '/p/about-us' }]
                      }
                    })
                  }
                >
                  <MdAdd /> মেনু যোগ করুন
                </button>
              </div>

              {(site.header?.navItems || []).map((nav, idx) => (
                <div key={nav.id || idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px', marginBottom: '8px' }}>
                  <input
                    style={inp}
                    placeholder="মেনুর নাম"
                    value={nav.label}
                    onChange={(e) => {
                      const arr = [...site.header.navItems];
                      arr[idx] = { ...arr[idx], label: e.target.value };
                      setSite({ ...site, header: { ...site.header, navItems: arr } });
                    }}
                  />
                  <input
                    style={inp}
                    placeholder="#offerings অথবা /p/page-slug"
                    value={nav.url}
                    onChange={(e) => {
                      const arr = [...site.header.navItems];
                      arr[idx] = { ...arr[idx], url: e.target.value };
                      setSite({ ...site, header: { ...site.header, navItems: arr } });
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const arr = site.header.navItems.filter((_, i) => i !== idx);
                      setSite({ ...site, header: { ...site.header, navItems: arr } });
                    }}
                    style={delBtn}
                  >
                    <MdDelete size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'hero' && (() => {
          const heroObj = site.hero || {};
          const slides =
            Array.isArray(heroObj.slides) && heroObj.slides.length > 0
              ? heroObj.slides
              : [
                  {
                    id: 'sl1',
                    badge: heroObj.badge || '',
                    title: heroObj.title || '',
                    highlight: heroObj.highlight || '',
                    subtitle: heroObj.subtitle || '',
                    imageUrl: heroObj.imageUrl || '',
                    videoUrl: heroObj.videoUrl || '',
                    primaryBtnText: heroObj.primaryBtnText || '',
                    primaryBtnLink: heroObj.primaryBtnLink || '#offerings',
                    secondaryBtnText: heroObj.secondaryBtnText || '',
                    secondaryBtnLink: heroObj.secondaryBtnLink || '#enroll-form'
                  }
                ];

          const updateSlide = (idx, patch) => {
            const nextSlides = slides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
            const first = nextSlides[0] || {};
            setSite((prev) => ({
              ...prev,
              hero: {
                ...prev.hero,
                slides: nextSlides,
                badge: first.badge ?? prev.hero?.badge,
                title: first.title ?? prev.hero?.title,
                highlight: first.highlight ?? prev.hero?.highlight,
                subtitle: first.subtitle ?? prev.hero?.subtitle,
                imageUrl: first.imageUrl ?? prev.hero?.imageUrl,
                videoUrl: first.videoUrl ?? prev.hero?.videoUrl,
                primaryBtnText: first.primaryBtnText ?? prev.hero?.primaryBtnText,
                primaryBtnLink: first.primaryBtnLink ?? prev.hero?.primaryBtnLink,
                secondaryBtnText: first.secondaryBtnText ?? prev.hero?.secondaryBtnText,
                secondaryBtnLink: first.secondaryBtnLink ?? prev.hero?.secondaryBtnLink
              }
            }));
          };

          const statsArr = Array.isArray(heroObj.stats) ? heroObj.stats : [];

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={secTitle}>হিরো ভিডিও-স্টাইল স্লাইডার ও ব্যানার ({slides.length} টি স্লাইড)</h3>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>একাধিক স্লাইড যোগ করুন — অটো জুম-প্যান অ্যানিমেশন ও ভিডিও ব্যাকগ্রাউন্ড সাপোর্টসহ।</p>
                </div>
                <button
                  type="button"
                  style={smallBtn}
                  onClick={() => {
                    const nextSlides = [
                      ...slides,
                      {
                        id: `sl-${Date.now()}`,
                        badge: '✨ নতুন স্লাইড অফার',
                        title: 'নতুন স্লাইডের শিরোনাম',
                        highlight: 'রঙিন হাইলাইট টেক্সট',
                        subtitle: 'এখানে নতুন স্লাইডের বিবরণ লিখুন...',
                        imageUrl: slides[0]?.imageUrl || '',
                        videoUrl: '',
                        primaryBtnText: 'বিস্তারিত দেখুন ↗',
                        primaryBtnLink: '#offerings',
                        secondaryBtnText: 'ভর্তি আবেদন',
                        secondaryBtnLink: '#enroll-form'
                      }
                    ];
                    setSite({ ...site, hero: { ...heroObj, slides: nextSlides } });
                  }}
                >
                  <MdAdd /> নতুন স্লাইড যোগ করুন
                </button>
              </div>

              <div style={grid2}>
                <div>
                  <label style={lbl}>স্লাইড পরিবর্তনের সময় (মিলিসেকেন্ড, যেমন: 5500 = ৫.৫ সেকেন্ড)</label>
                  <input
                    type="number"
                    min="2000"
                    step="500"
                    style={inp}
                    value={heroObj.autoPlayMs || 5500}
                    onChange={(e) => setSite({ ...site, hero: { ...heroObj, autoPlayMs: Number(e.target.value) || 5500 } })}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', paddingTop: '20px' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '14px' }}>
                    <input
                      type="checkbox"
                      checked={heroObj.showStats !== false}
                      onChange={(e) => setSite({ ...site, hero: { ...heroObj, showStats: e.target.checked } })}
                    />
                    হিরো নিচের স্ট্যাটস কার্ডগুলো (৪টি বক্স) দেখান
                  </label>
                </div>
              </div>

              {slides.map((sl, idx) => (
                <div key={sl.id || idx} style={{ border: '1.5px solid #cbd5e1', borderRadius: '14px', padding: '16px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '15px', color: '#0f172a' }}>🎬 স্লাইড #{idx + 1}: {sl.title || 'Untitled'}</strong>
                    {slides.length > 1 && (
                      <button
                        type="button"
                        style={delBtn}
                        onClick={() => {
                          const next = slides.filter((_, i) => i !== idx);
                          setSite({ ...site, hero: { ...heroObj, slides: next } });
                        }}
                      >
                        <MdDelete size={16} /> স্লাইড মুছুন
                      </button>
                    )}
                  </div>

                  <div style={grid2}>
                    <div>
                      <label style={lbl}>টপ ব্যাজ টেক্সট</label>
                      <input style={inp} value={sl.badge || ''} onChange={(e) => updateSlide(idx, { badge: e.target.value })} />
                    </div>
                    <div>
                      <label style={lbl}>মেইন টাইটেল</label>
                      <input style={inp} value={sl.title || ''} onChange={(e) => updateSlide(idx, { title: e.target.value })} />
                    </div>
                    <div>
                      <label style={lbl}>হাইলাইটেড টাইটেল (রঙিন অংশ)</label>
                      <input style={inp} value={sl.highlight || ''} onChange={(e) => updateSlide(idx, { highlight: e.target.value })} />
                    </div>
                    <div>
                      <label style={lbl}>স্লাইড ছবি (Cloudinary আপলোড বা URL)</label>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input style={inp} value={sl.imageUrl || ''} onChange={(e) => updateSlide(idx, { imageUrl: e.target.value })} />
                        <label style={uploadBtn}>
                          <MdCloudUpload size={18} /> {uploadingKey === `slide-${idx}` ? '...' : 'আপলোড'}
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) =>
                              handleUpload(`slide-${idx}`, e.target.files?.[0], (url) => updateSlide(idx, { imageUrl: url }))
                            }
                          />
                        </label>
                      </div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={lbl}>ভিডিও URL (ঐচ্ছিক MP4/WebM লিংক — দিলে ছবির বদলে লাইভ ভিডিও প্লে হবে)</label>
                      <input
                        style={inp}
                        value={sl.videoUrl || ''}
                        onChange={(e) => updateSlide(idx, { videoUrl: e.target.value })}
                        placeholder="https://example.com/promo.mp4 (খালি রাখলে ছবি স্লাইড হয়ে ভিডিওর মত জুম-প্যান অ্যানিমেশন হবে)"
                      />
                    </div>
                    <div>
                      <label style={lbl}>বাটন ১ টেক্সট</label>
                      <input style={inp} value={sl.primaryBtnText || ''} onChange={(e) => updateSlide(idx, { primaryBtnText: e.target.value })} />
                    </div>
                    <div>
                      <label style={lbl}>বাটন ১ লিংক</label>
                      <input style={inp} value={sl.primaryBtnLink || ''} onChange={(e) => updateSlide(idx, { primaryBtnLink: e.target.value })} />
                    </div>
                    <div>
                      <label style={lbl}>বাটন ২ টেক্সট</label>
                      <input style={inp} value={sl.secondaryBtnText || ''} onChange={(e) => updateSlide(idx, { secondaryBtnText: e.target.value })} />
                    </div>
                    <div>
                      <label style={lbl}>বাটন ২ লিংক</label>
                      <input style={inp} value={sl.secondaryBtnLink || ''} onChange={(e) => updateSlide(idx, { secondaryBtnLink: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label style={lbl}>সাবটাইটেল / বিবরণ</label>
                    <textarea rows={2} style={inp} value={sl.subtitle || ''} onChange={(e) => updateSlide(idx, { subtitle: e.target.value })} />
                  </div>
                </div>
              ))}

              {/* Hero Stats Boxes Editor */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h4 style={{ fontSize: '15.5px', fontWeight: 800, color: '#0f172a' }}>হিরো স্ট্যাটস বক্সসমূহ (যেমন: ১৫,০০০+ শিক্ষার্থী, ৩৫+ কোর্স)</h4>
                    <p style={{ fontSize: '12.5px', color: '#64748b' }}>হিরো সেকশনের নিচের পরিসংখ্যান কার্ডগুলো এখান থেকে এডিট, যোগ বা ডিলিট করুন।</p>
                  </div>
                  <button
                    type="button"
                    style={smallBtn}
                    onClick={() =>
                      setSite({
                        ...site,
                        hero: { ...heroObj, stats: [...statsArr, { value: '১০০%', label: 'সাফল্যের হার' }] }
                      })
                    }
                  >
                    <MdAdd /> স্ট্যাটস বক্স যোগ করুন
                  </button>
                </div>

                {statsArr.map((st, idx) => (
                  <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1.4fr auto', gap: '10px', marginBottom: '8px', alignItems: 'center' }}>
                    <input
                      style={inp}
                      placeholder="সংখ্যা (যেমন: ১৫,০০০+)"
                      value={st.value || ''}
                      onChange={(e) => {
                        const next = statsArr.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item));
                        setSite({ ...site, hero: { ...heroObj, stats: next } });
                      }}
                    />
                    <input
                      style={inp}
                      placeholder="লেবেল (যেমন: সফল শিক্ষার্থী)"
                      value={st.label || ''}
                      onChange={(e) => {
                        const next = statsArr.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item));
                        setSite({ ...site, hero: { ...heroObj, stats: next } });
                      }}
                    />
                    <button
                      type="button"
                      style={delBtn}
                      onClick={() => {
                        const next = statsArr.filter((_, i) => i !== idx);
                        setSite({ ...site, hero: { ...heroObj, stats: next } });
                      }}
                    >
                      <MdDelete size={17} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {activeTab === 'offerings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <h3 style={secTitle}>কোর্স / কোচিং ব্যাচ / একাডেমিক শাখা সমূহ</h3>
              <button
                type="button"
                style={smallBtn}
                onClick={() =>
                  setSite({
                    ...site,
                    offeringsSection: {
                      ...site.offeringsSection,
                      items: [
                        ...(site.offeringsSection?.items || []),
                        {
                          id: `item-${Date.now()}`,
                          badge: 'নতুন',
                          title: 'নতুন কোর্স বা ব্যাচের নাম',
                          category: 'Featured',
                          duration: '৩ মাস',
                          price: '৳২,০০০',
                          oldPrice: '',
                          image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
                          highlights: ['লাইভ সাপোর্ট', 'প্র্যাকটিক্যাল নোটস']
                        }
                      ]
                    }
                  })
                }
              >
                <MdAdd /> নতুন আইটেম যোগ করুন
              </button>
            </div>

            <div style={grid2}>
              <div>
                <label style={lbl}>সেকশন হেডিং</label>
                <input
                  style={inp}
                  value={site.offeringsSection?.heading || ''}
                  onChange={(e) => setSite({ ...site, offeringsSection: { ...site.offeringsSection, heading: e.target.value } })}
                />
              </div>
              <div>
                <label style={lbl}>সেকশন সাবহেডিং</label>
                <input
                  style={inp}
                  value={site.offeringsSection?.subheading || ''}
                  onChange={(e) => setSite({ ...site, offeringsSection: { ...site.offeringsSection, subheading: e.target.value } })}
                />
              </div>
            </div>

            {(site.offeringsSection?.items || []).map((item, idx) => (
              <div key={item.id || idx} style={{ border: '1px solid #cbd5e1', borderRadius: '14px', padding: '16px', background: '#f8fafc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <strong>আইটেম #{idx + 1}: {item.title}</strong>
                  <button
                    type="button"
                    style={delBtn}
                    onClick={() => {
                      const arr = site.offeringsSection.items.filter((_, i) => i !== idx);
                      setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                    }}
                  >
                    <MdDelete size={17} /> মুছুন
                  </button>
                </div>
                <div style={grid2}>
                  <div>
                    <label style={lbl}>শিরোনাম</label>
                    <input
                      style={inp}
                      value={item.title}
                      onChange={(e) => {
                        const arr = [...site.offeringsSection.items];
                        arr[idx] = { ...arr[idx], title: e.target.value };
                        setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                      }}
                    />
                  </div>
                  <div>
                    <label style={lbl}>ব্যাজ (যেমন: বেস্টসেলার / ভর্তি চলছে)</label>
                    <input
                      style={inp}
                      value={item.badge || ''}
                      onChange={(e) => {
                        const arr = [...site.offeringsSection.items];
                        arr[idx] = { ...arr[idx], badge: e.target.value };
                        setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                      }}
                    />
                  </div>
                  <div>
                    <label style={lbl}>বর্তমান ফি / মূল্য</label>
                    <input
                      style={inp}
                      value={item.price || ''}
                      onChange={(e) => {
                        const arr = [...site.offeringsSection.items];
                        arr[idx] = { ...arr[idx], price: e.target.value };
                        setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                      }}
                    />
                  </div>
                  <div>
                    <label style={lbl}>সময়কাল / শিফট</label>
                    <input
                      style={inp}
                      value={item.duration || ''}
                      onChange={(e) => {
                        const arr = [...site.offeringsSection.items];
                        arr[idx] = { ...arr[idx], duration: e.target.value };
                        setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                      }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={lbl}>ছবি URL (অথবা Cloudinary আপলোড)</label>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        style={inp}
                        value={item.image || ''}
                        onChange={(e) => {
                          const arr = [...site.offeringsSection.items];
                          arr[idx] = { ...arr[idx], image: e.target.value };
                          setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                        }}
                      />
                      <label style={uploadBtn}>
                        <MdCloudUpload size={18} /> আপলোড
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) =>
                            handleUpload(`off-${idx}`, e.target.files?.[0], (url) => {
                              setSite((prev) => {
                                const arr = [...prev.offeringsSection.items];
                                arr[idx] = { ...arr[idx], image: url };
                                return { ...prev, offeringsSection: { ...prev.offeringsSection, items: arr } };
                              });
                            })
                          }
                        />
                      </label>
                    </div>
                  </div>

                  {/* Zoom / Google Meet Live Class Details */}
                  <div style={{ gridColumn: '1 / -1', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '12px', marginTop: '4px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 800, color: '#1e40af', marginBottom: '10px' }}>
                      🎥 Zoom / Google Meet লাইভ ক্লাস ও এনরোলমেন্ট সেটিংস (লিংক শুধুমাত্র Approved শিক্ষার্থীরাই দেখবে)
                    </div>
                    <div style={grid2}>
                      <div>
                        <label style={lbl}>ক্লাসের ধরন (Delivery Mode)</label>
                        <select
                          style={inp}
                          value={item.deliveryMode || 'Zoom Live + Recorded'}
                          onChange={(e) => {
                            const arr = [...site.offeringsSection.items];
                            arr[idx] = { ...arr[idx], deliveryMode: e.target.value };
                            setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                          }}
                        >
                          <option value="Zoom Live Class">Zoom Live Class</option>
                          <option value="Google Meet Live">Google Meet Live</option>
                          <option value="Zoom Live + Recorded">Zoom Live + Recorded</option>
                          <option value="Meet + Recorded">Google Meet + Recorded</option>
                          <option value="Offline + Zoom Live">Offline + Zoom Live</option>
                          <option value="Recorded Course">Recorded Video Course</option>
                        </select>
                      </div>
                      <div>
                        <label style={lbl}>লাইভ ক্লাসের সময়সূচি (Schedule)</label>
                        <input
                          style={inp}
                          placeholder="যেমন: শনি, সোম, বুধ • রাত ৮:৩০ টা"
                          value={item.liveSchedule || ''}
                          onChange={(e) => {
                            const arr = [...site.offeringsSection.items];
                            arr[idx] = { ...arr[idx], liveSchedule: e.target.value };
                            setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                          }}
                        />
                      </div>
                      <div>
                        <label style={lbl}>Zoom / Google Meet লিংক (প্রাইভেট)</label>
                        <input
                          style={inp}
                          placeholder="https://zoom.us/j/... বা https://meet.google.com/..."
                          value={item.meetingLink || ''}
                          onChange={(e) => {
                            const arr = [...site.offeringsSection.items];
                            arr[idx] = { ...arr[idx], meetingLink: e.target.value };
                            setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                          }}
                        />
                      </div>
                      <div>
                        <label style={lbl}>মিটিং আইডি / পাসকোড (ঐচ্ছিক)</label>
                        <input
                          style={inp}
                          placeholder="যেমন: Pass: 2026"
                          value={item.meetingPasscode || ''}
                          onChange={(e) => {
                            const arr = [...site.offeringsSection.items];
                            arr[idx] = { ...arr[idx], meetingPasscode: e.target.value };
                            setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                          }}
                        />
                      </div>
                      <div style={{ gridColumn: '1 / -1' }}>
                        <label style={lbl}>স্টুডেন্ট WhatsApp / টেলিগ্রাম গ্রুপ লিংক (ঐচ্ছিক)</label>
                        <input
                          style={inp}
                          placeholder="https://chat.whatsapp.com/..."
                          value={item.communityLink || ''}
                          onChange={(e) => {
                            const arr = [...site.offeringsSection.items];
                            arr[idx] = { ...arr[idx], communityLink: e.target.value };
                            setSite({ ...site, offeringsSection: { ...site.offeringsSection, items: arr } });
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'about' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={secTitle}>আমাদের সম্পর্কে ও পরিচিতি সেকশন</h3>
            <div style={grid2}>
              <div>
                <label style={lbl}>ব্যাজ</label>
                <input style={inp} value={site.aboutSection?.badge || ''} onChange={(e) => setSite({ ...site, aboutSection: { ...site.aboutSection, badge: e.target.value } })} />
              </div>
              <div>
                <label style={lbl}>টাইটেল</label>
                <input style={inp} value={site.aboutSection?.title || ''} onChange={(e) => setSite({ ...site, aboutSection: { ...site.aboutSection, title: e.target.value } })} />
              </div>
            </div>
            <div>
              <label style={lbl}>বিস্তারিত বিবরণ</label>
              <textarea rows={4} style={inp} value={site.aboutSection?.description || ''} onChange={(e) => setSite({ ...site, aboutSection: { ...site.aboutSection, description: e.target.value } })} />
            </div>
            <div>
              <label style={lbl}>ছবি URL</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input style={inp} value={site.aboutSection?.imageUrl || ''} onChange={(e) => setSite({ ...site, aboutSection: { ...site.aboutSection, imageUrl: e.target.value } })} />
                <label style={uploadBtn}>
                  <MdCloudUpload size={18} /> আপলোড
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={(e) =>
                      handleUpload('about', e.target.files?.[0], (url) =>
                        setSite((prev) => ({ ...prev, aboutSection: { ...prev.aboutSection, imageUrl: url } }))
                      )
                    }
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'mentors' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={secTitle}>মেনটর / শিক্ষকমণ্ডলী</h3>
              <button
                type="button"
                style={smallBtn}
                onClick={() =>
                  setSite({
                    ...site,
                    mentorsSection: {
                      ...site.mentorsSection,
                      items: [
                        ...(site.mentorsSection?.items || []),
                        { name: 'নতুন শিক্ষক / মেনটর', role: 'Senior Instructor', exp: '৫ বছরের অভিজ্ঞতা', avatar: '' }
                      ]
                    }
                  })
                }
              >
                <MdAdd /> মেনটর যোগ করুন
              </button>
            </div>
            {(site.mentorsSection?.items || []).map((m, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '10px', alignItems: 'center' }}>
                <input
                  style={inp}
                  placeholder="নাম"
                  value={m.name}
                  onChange={(e) => {
                    const arr = [...site.mentorsSection.items];
                    arr[idx] = { ...arr[idx], name: e.target.value };
                    setSite({ ...site, mentorsSection: { ...site.mentorsSection, items: arr } });
                  }}
                />
                <input
                  style={inp}
                  placeholder="পদবি"
                  value={m.role}
                  onChange={(e) => {
                    const arr = [...site.mentorsSection.items];
                    arr[idx] = { ...arr[idx], role: e.target.value };
                    setSite({ ...site, mentorsSection: { ...site.mentorsSection, items: arr } });
                  }}
                />
                <input
                  style={inp}
                  placeholder="ছবি URL"
                  value={m.avatar || ''}
                  onChange={(e) => {
                    const arr = [...site.mentorsSection.items];
                    arr[idx] = { ...arr[idx], avatar: e.target.value };
                    setSite({ ...site, mentorsSection: { ...site.mentorsSection, items: arr } });
                  }}
                />
                <button
                  type="button"
                  style={delBtn}
                  onClick={() => {
                    const arr = site.mentorsSection.items.filter((_, i) => i !== idx);
                    setSite({ ...site, mentorsSection: { ...site.mentorsSection, items: arr } });
                  }}
                >
                  <MdDelete size={18} />
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'extra' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Features Section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 style={secTitle}>ফিচার / বিশেষ সুবিধা সেকশন</h3>
                <button
                  type="button"
                  style={smallBtn}
                  onClick={() =>
                    setSite({
                      ...site,
                      featuresSection: {
                        ...site.featuresSection,
                        items: [...(site.featuresSection?.items || []), { icon: '✨', title: 'নতুন সুবিধা', desc: 'সংক্ষিপ্ত বিবরণ' }]
                      }
                    })
                  }
                >
                  <MdAdd /> ফিচার যোগ করুন
                </button>
              </div>
              <div style={{ ...grid2, marginBottom: '10px' }}>
                <input
                  style={inp}
                  placeholder="সেকশন শিরোনাম"
                  value={site.featuresSection?.heading || ''}
                  onChange={(e) => setSite({ ...site, featuresSection: { ...site.featuresSection, heading: e.target.value } })}
                />
                <input
                  style={inp}
                  placeholder="সাব-শিরোনাম"
                  value={site.featuresSection?.subheading || ''}
                  onChange={(e) => setSite({ ...site, featuresSection: { ...site.featuresSection, subheading: e.target.value } })}
                />
              </div>
              {(site.featuresSection?.items || []).map((f, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '70px 1fr 1.5fr auto', gap: '8px', marginBottom: '8px' }}>
                  <input
                    style={inp}
                    value={f.icon || ''}
                    onChange={(e) => {
                      const arr = [...site.featuresSection.items];
                      arr[idx] = { ...arr[idx], icon: e.target.value };
                      setSite({ ...site, featuresSection: { ...site.featuresSection, items: arr } });
                    }}
                  />
                  <input
                    style={inp}
                    value={f.title || ''}
                    onChange={(e) => {
                      const arr = [...site.featuresSection.items];
                      arr[idx] = { ...arr[idx], title: e.target.value };
                      setSite({ ...site, featuresSection: { ...site.featuresSection, items: arr } });
                    }}
                  />
                  <input
                    style={inp}
                    value={f.desc || ''}
                    onChange={(e) => {
                      const arr = [...site.featuresSection.items];
                      arr[idx] = { ...arr[idx], desc: e.target.value };
                      setSite({ ...site, featuresSection: { ...site.featuresSection, items: arr } });
                    }}
                  />
                  <button
                    type="button"
                    style={delBtn}
                    onClick={() =>
                      setSite({
                        ...site,
                        featuresSection: { ...site.featuresSection, items: site.featuresSection.items.filter((_, i) => i !== idx) }
                      })
                    }
                  >
                    <MdDelete size={16} />
                  </button>
                </div>
              ))}
            </div>

            {/* Testimonials */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 style={secTitle}>শিক্ষার্থী / অভিভাবকদের রিভিউ</h3>
                <button
                  type="button"
                  style={smallBtn}
                  onClick={() =>
                    setSite({
                      ...site,
                      testimonialsSection: {
                        ...site.testimonialsSection,
                        items: [...(site.testimonialsSection?.items || []), { name: 'নাম', tag: 'ব্যাচ', quote: 'মতামত লিখুন...' }]
                      }
                    })
                  }
                >
                  <MdAdd /> রিভিউ যোগ করুন
                </button>
              </div>
              {(site.testimonialsSection?.items || []).map((t, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.6fr auto', gap: '8px', marginBottom: '8px' }}>
                  <input
                    style={inp}
                    placeholder="নাম"
                    value={t.name || ''}
                    onChange={(e) => {
                      const arr = [...site.testimonialsSection.items];
                      arr[idx] = { ...arr[idx], name: e.target.value };
                      setSite({ ...site, testimonialsSection: { ...site.testimonialsSection, items: arr } });
                    }}
                  />
                  <input
                    style={inp}
                    placeholder="ব্যাচ / পদবি"
                    value={t.tag || ''}
                    onChange={(e) => {
                      const arr = [...site.testimonialsSection.items];
                      arr[idx] = { ...arr[idx], tag: e.target.value };
                      setSite({ ...site, testimonialsSection: { ...site.testimonialsSection, items: arr } });
                    }}
                  />
                  <input
                    style={inp}
                    placeholder="মতামত"
                    value={t.quote || ''}
                    onChange={(e) => {
                      const arr = [...site.testimonialsSection.items];
                      arr[idx] = { ...arr[idx], quote: e.target.value };
                      setSite({ ...site, testimonialsSection: { ...site.testimonialsSection, items: arr } });
                    }}
                  />
                  <button
                    type="button"
                    style={delBtn}
                    onClick={() =>
                      setSite({
                        ...site,
                        testimonialsSection: { ...site.testimonialsSection, items: site.testimonialsSection.items.filter((_, i) => i !== idx) }
                      })
                    }
                  >
                    <MdDelete size={16} />
                  </button>
                </div>
              ))}
            </div>

            {/* FAQ */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <h3 style={secTitle}>সাধারণ জিজ্ঞাসা (FAQ)</h3>
                <button
                  type="button"
                  style={smallBtn}
                  onClick={() =>
                    setSite({
                      ...site,
                      faqSection: {
                        ...site.faqSection,
                        items: [...(site.faqSection?.items || []), { q: 'প্রশ্ন লিখুন?', a: 'উত্তর লিখুন...' }]
                      }
                    })
                  }
                >
                  <MdAdd /> প্রশ্ন যোগ করুন
                </button>
              </div>
              {(site.faqSection?.items || []).map((fq, idx) => (
                <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr auto', gap: '8px', marginBottom: '8px' }}>
                  <input
                    style={inp}
                    placeholder="প্রশ্ন"
                    value={fq.q || ''}
                    onChange={(e) => {
                      const arr = [...site.faqSection.items];
                      arr[idx] = { ...arr[idx], q: e.target.value };
                      setSite({ ...site, faqSection: { ...site.faqSection, items: arr } });
                    }}
                  />
                  <input
                    style={inp}
                    placeholder="উত্তর"
                    value={fq.a || ''}
                    onChange={(e) => {
                      const arr = [...site.faqSection.items];
                      arr[idx] = { ...arr[idx], a: e.target.value };
                      setSite({ ...site, faqSection: { ...site.faqSection, items: arr } });
                    }}
                  />
                  <button
                    type="button"
                    style={delBtn}
                    onClick={() =>
                      setSite({
                        ...site,
                        faqSection: { ...site.faqSection, items: site.faqSection.items.filter((_, i) => i !== idx) }
                      })
                    }
                  >
                    <MdDelete size={16} />
                  </button>
                </div>
              ))}
            </div>

            {/* Form Header & CTA Banner */}
            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <h3 style={secTitle}>অনলাইন ফর্ম সেকশন ও বটম CTA ব্যানার</h3>
              <div style={{ ...grid2, marginTop: '10px' }}>
                <div>
                  <label style={lbl}>ফর্ম সেকশন হেডিং</label>
                  <input
                    style={inp}
                    value={site.formSection?.heading || ''}
                    onChange={(e) => setSite({ ...site, formSection: { ...site.formSection, heading: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={lbl}>পেমেন্ট / নির্দেশনা নোট</label>
                  <input
                    style={inp}
                    value={site.formSection?.paymentNote || ''}
                    onChange={(e) => setSite({ ...site, formSection: { ...site.formSection, paymentNote: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={lbl}>CTA ব্যানার শিরোনাম</label>
                  <input
                    style={inp}
                    value={site.ctaSection?.title || ''}
                    onChange={(e) => setSite({ ...site, ctaSection: { ...site.ctaSection, title: e.target.value } })}
                  />
                </div>
                <div>
                  <label style={lbl}>CTA বাটন টেক্সট</label>
                  <input
                    style={inp}
                    value={site.ctaSection?.btnText || ''}
                    onChange={(e) => setSite({ ...site, ctaSection: { ...site.ctaSection, btnText: e.target.value } })}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'footer' && (() => {
          const fObj = site.footer || {};
          const colCount = [2, 3, 4].includes(Number(fObj.columnCount)) ? Number(fObj.columnCount) : 3;
          const cols =
            Array.isArray(fObj.columns) && fObj.columns.length > 0
              ? fObj.columns
              : [
                  { id: 'col-about', title: site.header?.brandNameBn || 'প্রতিষ্ঠান', type: 'about', content: fObj.aboutText || '' },
                  { id: 'col-links', title: 'প্রয়োজনীয় লিংক', type: 'links', links: fObj.quickLinks || [] },
                  { id: 'col-contact', title: 'যোগাযোগ', type: 'contact', content: '' }
                ];

          const updateCols = (nextCols) => {
            setSite((prev) => ({
              ...prev,
              footer: { ...prev.footer, columns: nextCols }
            }));
          };

          const handleColCountChange = (count) => {
            let nextCols = [...cols];
            while (nextCols.length < count) {
              nextCols.push({
                id: `col-${Date.now()}-${nextCols.length}`,
                title: `নতুন কলাম ${nextCols.length + 1}`,
                type: 'links',
                links: [{ label: 'নতুন লিংক', url: '/p/about-us' }]
              });
            }
            setSite((prev) => ({
              ...prev,
              footer: { ...prev.footer, columnCount: count, columns: nextCols }
            }));
          };

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={secTitle}>ডাইনামিক ফুটার বিল্ডার (২ / ৩ / ৪ কলাম)</h3>
                  <p style={{ fontSize: '13px', color: '#64748b' }}>ফুটারে কতগুলো কলাম দেখাবে তা নির্বাচন করুন এবং প্রতিটি কলামের কন্টেন্ট ও লিংক নিজের মত সাজান।</p>
                </div>

                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>কলাম সংখ্যা:</span>
                  {[2, 3, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleColCountChange(cnt)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: '9px',
                        border: '1.5px solid',
                        borderColor: colCount === cnt ? '#2563eb' : '#cbd5e1',
                        background: colCount === cnt ? '#2563eb' : '#fff',
                        color: colCount === cnt ? '#fff' : '#0f172a',
                        fontWeight: 800,
                        cursor: 'pointer'
                      }}
                    >
                      {cnt} কলাম
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Columns Editor */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {cols.slice(0, colCount).map((col, cIdx) => (
                  <div key={col.id || cIdx} style={{ border: '1.5px solid #cbd5e1', borderRadius: '14px', padding: '16px', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                      <strong style={{ color: '#0f172a' }}>📌 কলাম #{cIdx + 1}</strong>
                    </div>
                    <div style={grid2}>
                      <div>
                        <label style={lbl}>কলামের শিরোনাম</label>
                        <input
                          style={inp}
                          value={col.title || ''}
                          onChange={(e) => {
                            const next = cols.map((c, i) => (i === cIdx ? { ...c, title: e.target.value } : c));
                            updateCols(next);
                          }}
                        />
                      </div>
                      <div>
                        <label style={lbl}>কলামের ধরন</label>
                        <select
                          style={inp}
                          value={col.type || 'links'}
                          onChange={(e) => {
                            const nextType = e.target.value;
                            const next = cols.map((c, i) =>
                              i === cIdx
                                ? {
                                    ...c,
                                    type: nextType,
                                    links: nextType === 'links' && !c.links?.length ? [{ label: 'নতুন লিংক', url: '/p/about-us' }] : c.links
                                  }
                                : c
                            );
                            updateCols(next);
                          }}
                        >
                          <option value="about">পরিচিতি ও সোশ্যাল আইকন (About + Social)</option>
                          <option value="links">কাস্টম লিংক তালিকা (Links List)</option>
                          <option value="contact">যোগাযোগ তথ্য (Phone, Email, Address)</option>
                          <option value="text">কাস্টম টেক্সট / নোটিশ ব্লক (Text Block)</option>
                        </select>
                      </div>
                    </div>

                    {(col.type === 'about' || col.type === 'text' || col.type === 'contact') && (
                      <div>
                        <label style={lbl}>{col.type === 'contact' ? 'অতিরিক্ত নোট (যেমন: অফিস সময়)' : 'কলামের বিবরণ / টেক্সট'}</label>
                        <textarea
                          rows={2}
                          style={inp}
                          value={col.content || ''}
                          onChange={(e) => {
                            const next = cols.map((c, i) => (i === cIdx ? { ...c, content: e.target.value } : c));
                            updateCols(next);
                          }}
                        />
                      </div>
                    )}

                    {col.type === 'links' && (
                      <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 700, color: '#334155' }}>এই কলামের লিংকসমূহ</span>
                          <button
                            type="button"
                            style={smallBtn}
                            onClick={() => {
                              const next = cols.map((c, i) =>
                                i === cIdx ? { ...c, links: [...(c.links || []), { label: 'নতুন লিংক', url: '/p/' }] } : c
                              );
                              updateCols(next);
                            }}
                          >
                            <MdAdd /> লিংক যোগ করুন
                          </button>
                        </div>
                        {(col.links || []).map((lnk, lIdx) => (
                          <div key={lIdx} style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr auto', gap: '8px', marginBottom: '8px' }}>
                            <input
                              style={inp}
                              placeholder="লিংকের নাম"
                              value={lnk.label || ''}
                              onChange={(e) => {
                                const next = cols.map((c, i) => {
                                  if (i !== cIdx) return c;
                                  const nextLinks = (c.links || []).map((x, j) => (j === lIdx ? { ...x, label: e.target.value } : x));
                                  return { ...c, links: nextLinks };
                                });
                                updateCols(next);
                              }}
                            />
                            <input
                              style={inp}
                              placeholder="/p/slug অথবা #section অথবা https://..."
                              value={lnk.url || ''}
                              onChange={(e) => {
                                const next = cols.map((c, i) => {
                                  if (i !== cIdx) return c;
                                  const nextLinks = (c.links || []).map((x, j) => (j === lIdx ? { ...x, url: e.target.value } : x));
                                  return { ...c, links: nextLinks };
                                });
                                updateCols(next);
                              }}
                            />
                            <button
                              type="button"
                              style={delBtn}
                              onClick={() => {
                                const next = cols.map((c, i) => {
                                  if (i !== cIdx) return c;
                                  return { ...c, links: (c.links || []).filter((_, j) => j !== lIdx) };
                                });
                                updateCols(next);
                              }}
                            >
                              <MdDelete size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Contact, Social & Copyright */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
                <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '12px' }}>যোগাযোগ, সোশ্যাল মিডিয়া ও কপিরাইট</h4>
                <div style={grid2}>
                  <div>
                    <label style={lbl}>ফোন</label>
                    <input style={inp} value={fObj.phone || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, phone: e.target.value } })} />
                  </div>
                  <div>
                    <label style={lbl}>ইমেইল</label>
                    <input style={inp} value={fObj.email || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, email: e.target.value } })} />
                  </div>
                  <div>
                    <label style={lbl}>ঠিকানা</label>
                    <input style={inp} value={fObj.address || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, address: e.target.value } })} />
                  </div>
                  <div>
                    <label style={lbl}>Facebook লিংক</label>
                    <input style={inp} value={fObj.social?.facebook || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, social: { ...(fObj.social || {}), facebook: e.target.value } } })} />
                  </div>
                  <div>
                    <label style={lbl}>YouTube লিংক</label>
                    <input style={inp} value={fObj.social?.youtube || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, social: { ...(fObj.social || {}), youtube: e.target.value } } })} />
                  </div>
                  <div>
                    <label style={lbl}>WhatsApp লিংক (https://wa.me/8801...)</label>
                    <input style={inp} value={fObj.social?.whatsapp || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, social: { ...(fObj.social || {}), whatsapp: e.target.value } } })} />
                  </div>
                  <div>
                    <label style={lbl}>কপিরাইট টেক্সট (নিচের বাম পাশে)</label>
                    <input style={inp} value={fObj.copyright || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, copyright: e.target.value } })} />
                  </div>
                  <div>
                    <label style={lbl}>বটম রাইট টেক্সট (নিচের ডান পাশে)</label>
                    <input style={inp} value={fObj.bottomRightText || ''} onChange={(e) => setSite({ ...site, footer: { ...fObj, bottomRightText: e.target.value } })} placeholder="Powered by ..." />
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {activeTab === 'theme' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={secTitle}>
              <MdPalette /> থিম কালার, সেকশন ভিজিবিলিটি ও প্রিসেট সুইচার
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
              <div>
                <label style={lbl}>প্রাইমারি কালার</label>
                <input type="color" value={site.theme?.primaryColor || '#2563eb'} onChange={(e) => setSite({ ...site, theme: { ...site.theme, primaryColor: e.target.value } })} style={{ width: '100%', height: '44px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <div>
                <label style={lbl}>সেকেন্ডারি কালার</label>
                <input type="color" value={site.theme?.secondaryColor || '#0ea5e9'} onChange={(e) => setSite({ ...site, theme: { ...site.theme, secondaryColor: e.target.value } })} style={{ width: '100%', height: '44px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
              <div>
                <label style={lbl}>ডার্ক ব্যাকগ্রাউন্ড</label>
                <input type="color" value={site.theme?.darkBg || '#0f172a'} onChange={(e) => setSite({ ...site, theme: { ...site.theme, darkBg: e.target.value } })} style={{ width: '100%', height: '44px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
              </div>
            </div>

            <div>
              <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '10px' }}>সেকশন চালু/বন্ধ করুন</h4>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                {Object.keys(site.visibility || {}).map((k) => (
                  <label key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#f8fafc', padding: '8px 14px', borderRadius: '10px', border: '1px solid #cbd5e1', cursor: 'pointer', fontSize: '13.5px', fontWeight: 700 }}>
                    <input
                      type="checkbox"
                      checked={site.visibility[k] !== false}
                      onChange={(e) =>
                        setSite({
                          ...site,
                          visibility: { ...site.visibility, [k]: e.target.checked }
                        })
                      }
                    />
                    {k.toUpperCase()}
                  </label>
                ))}
              </div>
            </div>

            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '16px' }}>
              <h4 style={{ fontSize: '15px', fontWeight: 800, marginBottom: '10px' }}>
                <MdRefresh /> প্রিসেট পরিবর্তন করুন (কোর্স সেল / কোচিং সেন্টার)
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                {Object.values(PRESET_META).map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => applyPreset(p.key)}
                    style={{
                      textAlign: 'left',
                      padding: '14px',
                      borderRadius: '12px',
                      border: `2px solid ${site.preset === p.key ? p.accent : '#e2e8f0'}`,
                      background: site.preset === p.key ? '#eff6ff' : '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <strong style={{ display: 'block', color: '#0f172a', marginBottom: '4px' }}>{p.badge}</strong>
                    <span style={{ fontSize: '12.5px', color: '#64748b' }}>{p.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const cardStyle = { background: '#ffffff', borderRadius: '16px', padding: '24px', border: '1px solid #e2e8f0' };
const secTitle = { fontSize: '17px', fontWeight: 800, color: '#0f172a', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' };
const grid2 = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' };
const lbl = { display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '6px' };
const inp = { width: '100%', padding: '10px 12px', borderRadius: '9px', border: '1.5px solid #cbd5e1', background: '#fff', fontSize: '14px', color: '#0f172a' };
const uploadBtn = { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '0 14px', borderRadius: '9px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', fontWeight: 700, fontSize: '13px', cursor: 'pointer', whiteSpace: 'nowrap' };
const smallBtn = { display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '7px 14px', borderRadius: '9px', background: '#2563eb', color: '#fff', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer' };
const delBtn = { display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '8px 12px', borderRadius: '9px', background: '#fee2e2', color: '#dc2626', border: 'none', fontWeight: 700, fontSize: '13px', cursor: 'pointer' };

export default ClientSiteCms;
