import React, { useState, useEffect } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db, defaultDb, isFirebaseConfigured } from '../../firebase/config';
import { resolveCustomDomain, applyTenantEnvironment } from '../../utils/domainResolver';
import { applyTenantSeo } from '../../utils/seoHelper';
import { getPresetTemplate } from '../../data/presets';
import { getPlatformSettings, DEFAULT_PLATFORM_SETTINGS } from '../../utils/platformSettings';
import DynamicOnlineForm from '../../components/DynamicOnlineForm';
import PageLoader from '../../components/PageLoader';
import styles from './TenantWebsite.module.css';
import {
  MdPhone,
  MdEmail,
  MdLocationOn,
  MdMenu,
  MdClose,
  MdCheckCircle,
  MdKeyboardArrowDown,
  MdArrowBack,
  MdChevronLeft,
  MdChevronRight,
  MdPause,
  MdPlayArrow
} from 'react-icons/md';
import { FaFacebookF, FaYoutube, FaWhatsapp, FaGlobe } from 'react-icons/fa';

const TenantWebsite = ({
  initialTenantId = null,
  isCustomDomain = false,
  demoPreset = null
}) => {
  const params = useParams();
  const location = useLocation();
  const activeTenantId = initialTenantId || params.tenantId || '';
  const activePageSlug = params.pageSlug || '';

  const [loading, setLoading] = useState(true);
  const [tenant, setTenant] = useState(null);
  const [siteConfig, setSiteConfig] = useState(null);
  const [formsList, setFormsList] = useState([]);
  const [customPage, setCustomPage] = useState(null);
  const [pageNotFound, setPageNotFound] = useState(false);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [selectedOffering, setSelectedOffering] = useState('');
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isSliderPlaying, setIsSliderPlaying] = useState(true);
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [lookupTrackingId, setLookupTrackingId] = useState('');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [platformSettings, setPlatformSettings] = useState(DEFAULT_PLATFORM_SETTINGS);

  useEffect(() => {
    getPlatformSettings().then((p) => {
      if (p) setPlatformSettings(p);
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function loadWebsite() {
      setLoading(true);
      setPageNotFound(false);
      setCustomPage(null);

      try {
        // 1. Demo Preview Mode (/demo/course, /demo/coaching, /demo/school)
        if (demoPreset) {
          const tpl = getPresetTemplate(demoPreset);
          if (!active) return;
          setTenant({ tenantId: `demo-${demoPreset}`, preset: demoPreset, status: 'Active' });
          setSiteConfig(tpl.site);
          setFormsList(tpl.forms);

          if (activePageSlug) {
            const matched = tpl.pages.find((p) => p.slug === activePageSlug || p.id === activePageSlug);
            if (matched) {
              setCustomPage(matched);
            } else {
              setPageNotFound(true);
            }
          }
          setLoading(false);
          return;
        }

        // 2. Resolve Live Tenant (from Custom Domain or URL param)
        let resolvedTenant = null;
        if (isCustomDomain && !activeTenantId) {
          resolvedTenant = await resolveCustomDomain();
        } else if (activeTenantId && isFirebaseConfigured()) {
          const tSnap = await getDoc(doc(defaultDb, 'tenants', activeTenantId));
          if (tSnap.exists()) {
            resolvedTenant = { tenantId: tSnap.id, ...tSnap.data() };
            applyTenantEnvironment(resolvedTenant);
          }
        }

        if (!resolvedTenant) {
          // Fallback to demo preset if local/unconfigured
          const fallback = getPresetTemplate('course');
          if (!active) return;
          setTenant({ tenantId: activeTenantId || 'demo', preset: 'course', status: 'Active' });
          setSiteConfig(fallback.site);
          setFormsList(fallback.forms);
          setLoading(false);
          return;
        }

        const tId = resolvedTenant.tenantId;
        const [siteSnap, formsSnap] = await Promise.all([
          getDoc(doc(db, 'tenants', tId, 'settings', 'site')),
          getDocs(collection(db, 'tenants', tId, 'forms'))
        ]);

        const fallbackPreset = getPresetTemplate(resolvedTenant.preset || 'course', resolvedTenant);
        const loadedSite = siteSnap.exists() ? siteSnap.data() : fallbackPreset.site;
        const loadedForms = formsSnap.empty
          ? fallbackPreset.forms
          : formsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        let loadedPage = null;
        if (activePageSlug) {
          // Try direct doc ID first, then slug query (fast for 100+ pages!)
          const directPage = await getDoc(doc(db, 'tenants', tId, 'pages', activePageSlug));
          if (directPage.exists() && directPage.data().status !== 'draft') {
            loadedPage = { id: directPage.id, ...directPage.data() };
          } else {
            const qPage = query(
              collection(db, 'tenants', tId, 'pages'),
              where('slug', '==', activePageSlug),
              limit(1)
            );
            const qSnap = await getDocs(qPage);
            if (!qSnap.empty && qSnap.docs[0].data().status !== 'draft') {
              loadedPage = { id: qSnap.docs[0].id, ...qSnap.docs[0].data() };
            } else {
              setPageNotFound(true);
            }
          }
        }

        if (!active) return;
        setTenant(resolvedTenant);
        setSiteConfig(loadedSite);
        setFormsList(loadedForms);
        setCustomPage(loadedPage);
      } catch (err) {
        console.error('Error loading tenant website:', err);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadWebsite();
    return () => {
      active = false;
    };
  }, [activeTenantId, activePageSlug, isCustomDomain, demoPreset, location.pathname]);

  // Apply Super SEO + Per-Page Browser Title & Favicon whenever page or site updates
  useEffect(() => {
    if (!siteConfig) return;
    applyTenantSeo({
      tenant: tenant || {},
      siteConfig,
      customPage
    });
  }, [tenant, siteConfig, customPage]);

  const header = siteConfig?.header || {};
  const hero = siteConfig?.hero || {};
  const vis = siteConfig?.visibility || {};
  const activeForm =
    formsList.find((f) => f.id === siteConfig?.formSection?.activeFormId) || formsList[0];

  const effectiveSlides =
    Array.isArray(hero.slides) && hero.slides.length > 0
      ? hero.slides
      : [
          {
            id: 'legacy-slide',
            badge: hero.badge,
            title: hero.title,
            highlight: hero.highlight,
            subtitle: hero.subtitle,
            imageUrl: hero.imageUrl,
            videoUrl: hero.videoUrl,
            primaryBtnText: hero.primaryBtnText,
            primaryBtnLink: hero.primaryBtnLink,
            secondaryBtnText: hero.secondaryBtnText,
            secondaryBtnLink: hero.secondaryBtnLink
          }
        ];

  const safeSlideIdx = activeSlideIdx % Math.max(1, effectiveSlides.length);
  const slideDuration = Number(hero.autoPlayMs) > 1500 ? Number(hero.autoPlayMs) : 5500;

  useEffect(() => {
    if (!isSliderPlaying || effectiveSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % effectiveSlides.length);
    }, slideDuration);
    return () => clearInterval(timer);
  }, [isSliderPlaying, effectiveSlides.length, slideDuration]);

  if (loading) return <PageLoader text="ওয়েবসাইট লোড হচ্ছে..." />;

  if (tenant?.status === 'Suspended') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#fff', padding: '24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '420px' }}>
          <h2 style={{ fontSize: '26px', marginBottom: '10px', color: '#f87171' }}>ওয়েবসাইটটি সাময়িকভাবে স্থগিত</h2>
          <p style={{ color: '#cbd5e1', fontSize: '15px' }}>অনুগ্রহ করে সাইট অ্যাডমিনের সাথে যোগাযোগ করুন।</p>
        </div>
      </div>
    );
  }

  if (siteConfig?.integrationsSummary?.maintenanceMode) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: '#fff', padding: '24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '480px', background: '#1e293b', padding: '36px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.1)' }}>
          <div style={{ fontSize: '42px', marginBottom: '12px' }}>🛠️</div>
          <h2 style={{ fontSize: '24px', marginBottom: '10px', color: '#38bdf8' }}>{header.brandNameBn || header.brandNameEn || 'Website'}</h2>
          <p style={{ color: '#cbd5e1', fontSize: '15px', lineHeight: 1.6 }}>
            {siteConfig.integrationsSummary.maintenanceMessage || 'আমাদের ওয়েবসাইটে উন্নয়নমূলক কাজ চলছে।'}
          </p>
        </div>
      </div>
    );
  }

  const basePath = demoPreset
    ? `/demo/${demoPreset}`
    : isCustomDomain
    ? ''
    : `/t/${tenant?.tenantId || activeTenantId}`;

  const resolveLink = (url) => {
    if (!url) return '#home';
    if (url.startsWith('#') || url.startsWith('http')) return url;
    if (url.startsWith('/p/')) return `${basePath}${url}`;
    return url;
  };

  const handleEnrollClick = (itemTitle) => {
    setSelectedOffering(itemTitle);
    const el = document.getElementById('enroll-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const themeVars = {
    '--t-primary': siteConfig?.theme?.primaryColor || '#2563eb',
    '--t-secondary': siteConfig?.theme?.secondaryColor || '#0ea5e9',
    '--t-accent': siteConfig?.theme?.accentColor || '#f59e0b',
    '--t-dark': siteConfig?.theme?.darkBg || '#0f172a'
  };

  const currentSlide = effectiveSlides[safeSlideIdx] || effectiveSlides[0] || {};

  const renderSection = (sectionKey) => {
    if (vis[sectionKey] === false) return null;

    switch (sectionKey) {
      case 'hero': {
        const badgeText = currentSlide.badge ?? hero.badge;
        const titleText = currentSlide.title ?? hero.title;
        const highlightText = currentSlide.highlight ?? hero.highlight;
        const subtitleText = currentSlide.subtitle ?? hero.subtitle;
        const btn1Text = currentSlide.primaryBtnText ?? hero.primaryBtnText;
        const btn1Link = currentSlide.primaryBtnLink ?? hero.primaryBtnLink;
        const btn2Text = currentSlide.secondaryBtnText ?? hero.secondaryBtnText;
        const btn2Link = currentSlide.secondaryBtnLink ?? hero.secondaryBtnLink;

        return (
          <section key="hero" id="home" className={styles.heroSection}>
            <div className={styles.heroGrid}>
              <div key={`slide-text-${safeSlideIdx}`} className={styles.heroTextAnimated}>
                {badgeText && <span className={styles.heroBadge}>{badgeText}</span>}
                <h1 className={styles.heroTitle}>
                  {titleText}
                  {highlightText && <span className={styles.heroHighlight}>{highlightText}</span>}
                </h1>
                <p className={styles.heroSubtitle}>{subtitleText}</p>
                <div className={styles.heroActions}>
                  {btn1Text && (
                    <a href={resolveLink(btn1Link)} className={styles.btnPrimary}>
                      {btn1Text}
                    </a>
                  )}
                  {btn2Text && (
                    <a href={resolveLink(btn2Link)} className={styles.btnOutline}>
                      {btn2Text}
                    </a>
                  )}
                </div>
                {hero.showStats !== false && Array.isArray(hero.stats) && hero.stats.length > 0 && (
                  <div className={styles.heroStats}>
                    {hero.stats.map((st, idx) => (
                      <div key={idx} className={styles.heroStatBox}>
                        <strong>{st.value}</strong>
                        <span>{st.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.heroImageCard}>
                {effectiveSlides.map((sl, idx) => {
                  const isActive = idx === safeSlideIdx;
                  const mediaImg = sl.imageUrl || hero.imageUrl;
                  const mediaVid = sl.videoUrl || '';
                  return (
                    <div
                      key={sl.id || idx}
                      className={`${styles.heroSlideMedia} ${isActive ? styles.active : ''} ${
                        isSliderPlaying ? styles.playing : ''
                      }`}
                    >
                      {mediaVid ? (
                        <video src={mediaVid} autoPlay muted loop playsInline poster={mediaImg} />
                      ) : (
                        mediaImg && <img src={mediaImg} alt={sl.title || titleText} />
                      )}
                      <div className={styles.heroMediaOverlay} />
                    </div>
                  );
                })}

                <div className={styles.heroSliderControls}>
                  <div className={styles.heroDots}>
                    {effectiveSlides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Slide ${idx + 1}`}
                        onClick={() => setActiveSlideIdx(idx)}
                        className={`${styles.heroDot} ${idx === safeSlideIdx ? styles.activeDot : ''}`}
                      />
                    ))}
                  </div>
                  <div className={styles.heroArrowGroup}>
                    <button
                      type="button"
                      className={styles.heroCtrlBtn}
                      onClick={() => setIsSliderPlaying((p) => !p)}
                      title={isSliderPlaying ? 'Pause Animation' : 'Play Animation'}
                    >
                      {isSliderPlaying ? <MdPause size={16} /> : <MdPlayArrow size={16} />}
                    </button>
                    {effectiveSlides.length > 1 && (
                      <>
                        <button
                          type="button"
                          className={styles.heroCtrlBtn}
                          onClick={() =>
                            setActiveSlideIdx((prev) => (prev - 1 + effectiveSlides.length) % effectiveSlides.length)
                          }
                          aria-label="Previous slide"
                        >
                          <MdChevronLeft size={18} />
                        </button>
                        <button
                          type="button"
                          className={styles.heroCtrlBtn}
                          onClick={() => setActiveSlideIdx((prev) => (prev + 1) % effectiveSlides.length)}
                          aria-label="Next slide"
                        >
                          <MdChevronRight size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {isSliderPlaying && effectiveSlides.length > 1 && (
                  <div className={styles.heroVideoTimeline}>
                    <div
                      key={`bar-${safeSlideIdx}-${slideDuration}`}
                      className={styles.heroVideoTimelineFill}
                      style={{ animationDuration: `${slideDuration}ms` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'features': {
        const fs = siteConfig?.featuresSection;
        if (!fs?.items?.length) return null;
        return (
          <section key="features" className={`${styles.section} ${styles.sectionMuted}`}>
            <div className={styles.container}>
              <div className={styles.sectionHeader}>
                <h2>{fs.heading}</h2>
                <p>{fs.subheading}</p>
              </div>
              <div className={styles.grid4}>
                {fs.items.map((item, idx) => (
                  <div key={idx} className={styles.featureCard}>
                    <div className={styles.featureIcon}>{item.icon || '✨'}</div>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'offerings': {
        const os = siteConfig?.offeringsSection;
        if (!os?.items?.length) return null;
        return (
          <section key="offerings" id="offerings" className={styles.section}>
            <div className={styles.container}>
              <div className={styles.sectionHeader}>
                <h2>{os.heading}</h2>
                <p>{os.subheading}</p>
              </div>
              <div className={styles.grid3}>
                {os.items.map((item, idx) => (
                  <article key={item.id || idx} className={styles.offeringCard}>
                    <div className={styles.offeringImgWrap}>
                      {item.image && <img src={item.image} alt={item.title} loading="lazy" />}
                      {item.badge && <span className={styles.offeringBadge}>{item.badge}</span>}
                    </div>
                    <div className={styles.offeringBody}>
                      <div className={styles.offeringMeta}>
                        <span>{item.category}</span>
                        <span>⏱ {item.duration}</span>
                      </div>
                      <h3 className={styles.offeringTitle}>{item.title}</h3>
                      {(item.deliveryMode || item.liveSchedule) && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px', fontSize: '12px', fontWeight: 700 }}>
                          {item.deliveryMode && (
                            <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '3px 9px', borderRadius: '999px' }}>
                              🎥 {item.deliveryMode}
                            </span>
                          )}
                          {item.liveSchedule && (
                            <span style={{ background: '#ecfdf5', color: '#047857', padding: '3px 9px', borderRadius: '999px' }}>
                              🗓️ {item.liveSchedule}
                            </span>
                          )}
                        </div>
                      )}
                      {Array.isArray(item.highlights) && (
                        <ul className={styles.offeringHighlights}>
                          {item.highlights.map((h, i) => (
                            <li key={i}>
                              <MdCheckCircle color="var(--t-primary)" size={16} />
                              <span>{h}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className={styles.offeringFooter}>
                        <div className={styles.priceWrap}>
                          <strong>{item.price}</strong>
                          {item.oldPrice && <del>{item.oldPrice}</del>}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleEnrollClick(item.title)}
                          className={styles.enrollBtn}
                        >
                          ভর্তি / আবেদন
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'about': {
        const ab = siteConfig?.aboutSection;
        if (!ab?.title) return null;
        return (
          <section key="about" id="about" className={`${styles.section} ${styles.sectionMuted}`}>
            <div className={`${styles.container} ${styles.aboutGrid}`}>
              {ab.imageUrl && (
                <div className={styles.aboutImg}>
                  <img src={ab.imageUrl} alt={ab.title} loading="lazy" />
                </div>
              )}
              <div className={styles.aboutContent}>
                {ab.badge && <span className={styles.aboutBadge}>{ab.badge}</span>}
                <h2>{ab.title}</h2>
                <p>{ab.description}</p>
                {Array.isArray(ab.bullets) && (
                  <ul className={styles.bulletList}>
                    {ab.bullets.map((b, i) => (
                      <li key={i}>
                        <MdCheckCircle color="var(--t-primary)" size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'mentors': {
        const ms = siteConfig?.mentorsSection;
        if (!ms?.items?.length) return null;
        return (
          <section key="mentors" id="mentors" className={styles.section}>
            <div className={styles.container}>
              <div className={styles.sectionHeader}>
                <h2>{ms.heading}</h2>
                <p>{ms.subheading}</p>
              </div>
              <div className={styles.grid3}>
                {ms.items.map((m, idx) => (
                  <div key={idx} className={styles.mentorCard}>
                    {m.avatar && <img src={m.avatar} alt={m.name} className={styles.mentorAvatar} loading="lazy" />}
                    <h3>{m.name}</h3>
                    <div className={styles.mentorRole}>{m.role}</div>
                    <div className={styles.mentorExp}>{m.exp}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'testimonials': {
        const ts = siteConfig?.testimonialsSection;
        if (!ts?.items?.length) return null;
        return (
          <section key="testimonials" id="testimonials" className={`${styles.section} ${styles.sectionMuted}`}>
            <div className={styles.container}>
              <div className={styles.sectionHeader}>
                <h2>{ts.heading}</h2>
                <p>{ts.subheading}</p>
              </div>
              <div className={styles.grid3}>
                {ts.items.map((t, idx) => (
                  <div key={idx} className={styles.testimonialCard}>
                    <p className={styles.testimonialQuote}>“{t.quote}”</p>
                    <div className={styles.testimonialAuthor}>
                      <strong>{t.name}</strong>
                      <span>{t.tag}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'faq': {
        const fq = siteConfig?.faqSection;
        if (!fq?.items?.length) return null;
        return (
          <section key="faq" className={styles.section}>
            <div className={styles.container}>
              <div className={styles.sectionHeader}>
                <h2>{fq.heading}</h2>
              </div>
              <div className={styles.faqList}>
                {fq.items.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={idx} className={styles.faqItem}>
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                        className={styles.faqQuestion}
                      >
                        <span>{item.q}</span>
                        <MdKeyboardArrowDown
                          size={22}
                          style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: '0.2s' }}
                        />
                      </button>
                      {isOpen && <div className={styles.faqAnswer}>{item.a}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case 'form': {
        if (!activeForm) return null;
        return (
          <section key="form" id="enroll-form" className={`${styles.section} ${styles.sectionMuted}`}>
            <div className={styles.container}>
              <div className={styles.sectionHeader}>
                <h2>{siteConfig?.formSection?.heading || 'অনলাইন ফর্ম পূরণ করুন'}</h2>
                <p>{siteConfig?.formSection?.subheading}</p>
                <button
                  type="button"
                  onClick={() => {
                    setLookupResult(null);
                    setClassModalOpen(true);
                  }}
                  style={{
                    marginTop: '14px',
                    background: '#0f172a',
                    color: '#38bdf8',
                    border: '1px solid #38bdf8',
                    padding: '9px 18px',
                    borderRadius: '999px',
                    fontWeight: 700,
                    fontSize: '13.5px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  🎥 ইতিমধ্যে এনরোল করেছেন? Zoom / Meet ক্লাস লিংক চেক করুন
                </button>
              </div>
              <DynamicOnlineForm
                tenantId={tenant?.tenantId}
                formSchema={activeForm}
                preselectedItem={selectedOffering}
                offerings={siteConfig?.offeringsSection?.items || []}
                accentColor={siteConfig?.theme?.primaryColor || '#2563eb'}
                paymentNote={siteConfig?.formSection?.paymentNote}
                isDemo={Boolean(demoPreset) || !isFirebaseConfigured()}
              />
            </div>
          </section>
        );
      }

      case 'cta': {
        const cta = siteConfig?.ctaSection;
        if (!cta?.title) return null;
        return (
          <section key="cta" className={styles.ctaBanner}>
            <h2>{cta.title}</h2>
            <p>{cta.subtitle}</p>
            <a href={resolveLink(cta.btnLink || '#enroll-form')} className={styles.ctaBtnWhite}>
              {cta.btnText || 'শুরু করুন'}
            </a>
          </section>
        );
      }

      default:
        return null;
    }
  };

  const footer = siteConfig?.footer || {};
  const sectionsOrder = siteConfig?.sectionsOrder || [
    'hero',
    'features',
    'offerings',
    'about',
    'mentors',
    'testimonials',
    'faq',
    'form',
    'cta'
  ];

  return (
    <div className={styles.siteWrapper} style={themeVars}>
      {demoPreset && (
        <div style={{ background: '#0f172a', color: '#38bdf8', textAlign: 'center', padding: '6px 12px', fontSize: '12.5px', fontWeight: 700, borderBottom: '1px solid rgba(56,189,248,0.2)' }}>
          ✨ প্রিসেট লাইভ প্রিভিউ মোড ({demoPreset.toUpperCase()}) — <Link to="/" style={{ color: '#fff', textDecoration: 'underline' }}>প্ল্যাটফর্ম হোমে ফিরুন</Link>
        </div>
      )}

      {vis.announcement !== false && header.announcementBar && (
        <div className={styles.announcementBar}>{header.announcementBar}</div>
      )}

      <div className={styles.topUtilityBar}>
        <div className={styles.topUtilityGroup}>
          {header.topPhone && (
            <span className={styles.topUtilityItem}>
              <MdPhone size={15} /> {header.topPhone}
            </span>
          )}
          {header.topEmail && (
            <span className={styles.topUtilityItem}>
              <MdEmail size={15} /> {header.topEmail}
            </span>
          )}
        </div>
        <div className={styles.topUtilityGroup}>
          {footer.social?.facebook && (
            <a href={footer.social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
              <FaFacebookF />
            </a>
          )}
          {footer.social?.youtube && (
            <a href={footer.social.youtube} target="_blank" rel="noreferrer" aria-label="YouTube">
              <FaYoutube />
            </a>
          )}
          {footer.social?.whatsapp && (
            <a href={footer.social.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp">
              <FaWhatsapp />
            </a>
          )}
        </div>
      </div>

      <header className={styles.navbar}>
        <Link to={basePath || '/'} className={styles.brandLink}>
          {header.logoUrl ? (
            <img src={header.logoUrl} alt={header.brandNameBn} className={styles.brandLogo} />
          ) : (
            <div className={styles.brandFallbackIcon}>
              {(header.brandNameEn || header.brandNameBn || 'W').charAt(0).toUpperCase()}
            </div>
          )}
          <div className={styles.brandTextWrap}>
            <h1>{header.brandNameBn || header.brandNameEn}</h1>
            {header.tagline && <span>{header.tagline}</span>}
          </div>
        </Link>

        <nav className={styles.navMenu}>
          {(header.navItems || []).map((item, idx) => {
            const target = resolveLink(item.url);
            const isInternalPage = target.startsWith('/') && !target.startsWith('/#');
            return isInternalPage ? (
              <Link key={item.id || idx} to={target} className={styles.navLink}>
                {item.label}
              </Link>
            ) : (
              <a key={item.id || idx} href={target} className={styles.navLink}>
                {item.label}
              </a>
            );
          })}
        </nav>

        {header.ctaText && (
          <a href={resolveLink(header.ctaLink || '#enroll-form')} className={styles.navCtaBtn}>
            {header.ctaText}
          </a>
        )}

        <button
          type="button"
          className={styles.mobileMenuBtn}
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-label="Toggle Menu"
        >
          {mobileMenuOpen ? <MdClose size={24} /> : <MdMenu size={24} />}
        </button>
      </header>

      <div className={`${styles.mobileDrawer} ${mobileMenuOpen ? styles.open : ''}`}>
        {(header.navItems || []).map((item, idx) => {
          const target = resolveLink(item.url);
          const isInternalPage = target.startsWith('/') && !target.startsWith('/#');
          return isInternalPage ? (
            <Link
              key={item.id || idx}
              to={target}
              className={styles.navLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </Link>
          ) : (
            <a
              key={item.id || idx}
              href={target}
              className={styles.navLink}
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </a>
          );
        })}
        {header.ctaText && (
          <a
            href={resolveLink(header.ctaLink || '#enroll-form')}
            className={styles.btnPrimary}
            style={{ justifyContent: 'center' }}
            onClick={() => setMobileMenuOpen(false)}
          >
            {header.ctaText}
          </a>
        )}
      </div>

      {/* Main Content: Either Custom Page (/p/:slug) OR Full Landing Page */}
      <main>
        {activePageSlug ? (
          pageNotFound ? (
            <div className={styles.customPageContainer}>
              <div className={styles.customPageCard} style={{ textAlign: 'center' }}>
                <h2 style={{ fontSize: '26px', marginBottom: '10px' }}>৪০৪ — পেজটি পাওয়া যায়নি</h2>
                <p style={{ color: '#64748b', marginBottom: '20px' }}>
                  আপনি যে পেজটি খুঁজছেন তা সরানো হয়েছে অথবা অপ্রকাশিত রয়েছে।
                </p>
                <Link to={basePath || '/'} className={styles.btnPrimary}>
                  <MdArrowBack /> হোম পেজে ফিরে যান
                </Link>
              </div>
            </div>
          ) : customPage ? (
            <div className={styles.customPageContainer}>
              <article className={styles.customPageCard}>
                <Link
                  to={basePath || '/'}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--t-primary)', fontWeight: 700, marginBottom: '16px', textDecoration: 'none', fontSize: '14px' }}
                >
                  <MdArrowBack /> হোম পেজে ফিরুন
                </Link>
                <h1 style={{ fontSize: 'clamp(24px, 3.5vw, 34px)', fontWeight: 800, marginBottom: '16px' }}>
                  {customPage.title}
                </h1>
                {customPage.featuredImage && (
                  <img src={customPage.featuredImage} alt={customPage.title} className={styles.customPageFeatured} />
                )}
                <div
                  className={styles.customPageBody}
                  dangerouslySetInnerHTML={{ __html: customPage.content || '' }}
                />

                {customPage.embeddedFormId && (
                  <div style={{ marginTop: '36px', paddingTop: '28px', borderTop: '1px solid #e2e8f0' }}>
                    <DynamicOnlineForm
                      tenantId={tenant?.tenantId}
                      formSchema={formsList.find((f) => f.id === customPage.embeddedFormId) || activeForm}
                      accentColor={siteConfig?.theme?.primaryColor || '#2563eb'}
                      isDemo={Boolean(demoPreset) || !isFirebaseConfigured()}
                    />
                  </div>
                )}
              </article>
            </div>
          ) : null
        ) : (
          sectionsOrder.map((key) => renderSection(key))
        )}
      </main>

      <footer className={styles.footer}>
        {(() => {
          const colCount = [2, 3, 4].includes(Number(footer.columnCount)) ? Number(footer.columnCount) : 3;
          const colClass =
            colCount === 2
              ? styles.footerGridCols2
              : colCount === 4
              ? styles.footerGridCols4
              : styles.footerGridCols3;

          const defaultCols = [
            {
              id: 'col-about',
              title: header.brandNameBn || header.brandNameEn || 'প্রতিষ্ঠান',
              type: 'about',
              content: footer.aboutText || ''
            },
            {
              id: 'col-links',
              title: 'প্রয়োজনীয় লিংক',
              type: 'links',
              links: footer.quickLinks || []
            },
            {
              id: 'col-contact',
              title: 'যোগাযোগ',
              type: 'contact',
              content: ''
            }
          ];

          const rawCols = Array.isArray(footer.columns) && footer.columns.length > 0 ? footer.columns : defaultCols;
          const visibleCols = rawCols.slice(0, colCount);

          const renderFooterLink = (lnk, i) => {
            const target = resolveLink(lnk.url);
            if (!lnk.url || lnk.url.startsWith('http')) {
              return (
                <a href={lnk.url || '#'} target="_blank" rel="noreferrer">
                  {lnk.label}
                </a>
              );
            }
            if (lnk.url.startsWith('#')) {
              return <a href={lnk.url}>{lnk.label}</a>;
            }
            return <Link to={target}>{lnk.label}</Link>;
          };

          return (
            <div className={`${styles.footerGrid} ${colClass}`}>
              {visibleCols.map((col, idx) => (
                <div key={col.id || idx}>
                  <h4>{col.title}</h4>

                  {(col.type === 'about' || col.type === 'text') && (
                    <>
                      <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.7 }}>
                        {col.content || (col.type === 'about' ? footer.aboutText : '')}
                      </p>
                      {col.type === 'about' && (
                        <div className={styles.footerSocialRow}>
                          {footer.social?.facebook && (
                            <a href={footer.social.facebook} target="_blank" rel="noreferrer" className={styles.footerSocialIcon} aria-label="Facebook">
                              <FaFacebookF size={14} />
                            </a>
                          )}
                          {footer.social?.youtube && (
                            <a href={footer.social.youtube} target="_blank" rel="noreferrer" className={styles.footerSocialIcon} aria-label="YouTube">
                              <FaYoutube size={15} />
                            </a>
                          )}
                          {footer.social?.whatsapp && (
                            <a href={footer.social.whatsapp} target="_blank" rel="noreferrer" className={styles.footerSocialIcon} aria-label="WhatsApp">
                              <FaWhatsapp size={15} />
                            </a>
                          )}
                          {footer.social?.website && (
                            <a href={footer.social.website} target="_blank" rel="noreferrer" className={styles.footerSocialIcon} aria-label="Website">
                              <FaGlobe size={14} />
                            </a>
                          )}
                        </div>
                      )}
                    </>
                  )}

                  {col.type === 'links' && (
                    <ul>
                      {(col.links || []).map((ql, i) => (
                        <li key={i}>{renderFooterLink(ql, i)}</li>
                      ))}
                    </ul>
                  )}

                  {col.type === 'contact' && (
                    <ul>
                      {footer.address && (
                        <li style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                          <MdLocationOn size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                          <span>{footer.address}</span>
                        </li>
                      )}
                      {footer.phone && (
                        <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <MdPhone size={16} />
                          <span>{footer.phone}</span>
                        </li>
                      )}
                      {footer.email && (
                        <li style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <MdEmail size={16} />
                          <span>{footer.email}</span>
                        </li>
                      )}
                      {col.content && <li style={{ color: '#94a3b8', fontSize: '13.5px', marginTop: '4px' }}>{col.content}</li>}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          );
        })()}
        <div className={styles.footerBottom}>
          <span>{footer.copyright}</span>
          <span>
            {(() => {
              const useGlobal =
                platformSettings?.enforceFooterCredit !== false || !footer.bottomRightText;
              const creditText = useGlobal
                ? platformSettings?.footerCreditText || 'Powered by MahinSaaS'
                : footer.bottomRightText;
              const creditUrl = useGlobal ? platformSettings?.footerCreditUrl : '';
              return creditUrl ? (
                <a
                  href={creditUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 700 }}
                >
                  {creditText}
                </a>
              ) : (
                creditText
              );
            })()}
          </span>
        </div>
      </footer>

      {/* Floating WhatsApp Chat Button (Controlled from Client Settings) */}
      {(() => {
        const summary = siteConfig?.integrationsSummary || {};
        if (summary.whatsappFloatingEnabled === false) return null;
        const rawWa = summary.whatsappNumber || footer.social?.whatsapp || header.topPhone || '';
        const digits = String(rawWa).replace(/[^0-9]/g, '');
        if (!digits) return null;
        const waPhone = digits.startsWith('88') ? digits : `88${digits}`;
        const msg = encodeURIComponent(summary.whatsappMessage || 'আসসালামু আলাইকুম, বিস্তারিত জানতে চাই।');
        return (
          <a
            href={`https://wa.me/${waPhone}?text=${msg}`}
            target="_blank"
            rel="noreferrer"
            aria-label="WhatsApp Chat"
            style={{
              position: 'fixed',
              bottom: '22px',
              right: '22px',
              zIndex: 120,
              width: '54px',
              height: '54px',
              borderRadius: '50%',
              background: '#25d366',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 25px rgba(37, 211, 102, 0.45)',
              textDecoration: 'none'
            }}
          >
            <FaWhatsapp size={28} />
          </a>
        );
      })()}

      {/* Enrolled Student Zoom / Google Meet Class Link Lookup Modal */}
      {classModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 250,
            padding: '16px'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              padding: '28px',
              maxWidth: '480px',
              width: '100%',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.35)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ fontSize: '18.5px', fontWeight: 800, color: '#0f172a' }}>
                🎥 লাইভ ক্লাস ও এনরোলমেন্ট চেক
              </h3>
              <button
                type="button"
                onClick={() => setClassModalOpen(false)}
                style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', fontWeight: 700 }}
              >
                ✕
              </button>
            </div>
            <p style={{ fontSize: '13.5px', color: '#64748b', marginBottom: '16px' }}>
              ফর্ম সাবমিটের পর প্রাপ্ত ট্র্যাকিং আইডি (যেমন: <code>APP-123456</code>) ও মোবাইল নম্বর দিয়ে Zoom / Google Meet লিংক দেখুন।
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setLookupBusy(true);
                setLookupResult(null);
                const tCode = lookupTrackingId.trim().toUpperCase();
                const cleanPhone = lookupPhone.replace(/[^0-9]/g, '').slice(-10);
                try {
                  let found = null;
                  if (demoPreset || !isFirebaseConfigured()) {
                    const localSubs = JSON.parse(localStorage.getItem(`demo_submissions_${tenant?.tenantId || 'demo'}`) || '[]');
                    found = localSubs.find((s) => (s.trackingId || '').toUpperCase() === tCode);
                  } else {
                    const qSub = query(
                      collection(db, 'tenants', tenant?.tenantId, 'submissions'),
                      where('trackingId', '==', tCode),
                      limit(1)
                    );
                    const snap = await getDocs(qSub);
                    if (!snap.empty) found = snap.docs[0].data();
                  }

                  if (!found) {
                    setLookupResult({ error: 'এই ট্র্যাকিং আইডিতে কোনো আবেদন পাওয়া যায়নি।' });
                  } else {
                    const allPhoneStr = Object.values(found.data || {}).join(' ').replace(/[^0-9]/g, '');
                    if (cleanPhone && !allPhoneStr.includes(cleanPhone)) {
                      setLookupResult({ error: 'মোবাইল নম্বরটি ট্র্যাকিং আইডির সাথে মিলছে না।' });
                    } else {
                      // Resolve live course link from current siteConfig offerings as fallback/fresh copy
                      const offerings = siteConfig?.offeringsSection?.items || [];
                      const selectedVal = Object.values(found.data || {}).find((v) =>
                        offerings.some((o) => o.title === v || String(v).includes(o.title))
                      );
                      const liveCourse = offerings.find((o) => o.title === selectedVal) || found.courseMeta || {};
                      setLookupResult({ submission: found, course: liveCourse });
                    }
                  }
                } catch (err) {
                  setLookupResult({ error: err.message });
                } finally {
                  setLookupBusy(false);
                }
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <input
                required
                placeholder="ট্র্যাকিং আইডি (যেমন: APP-458921)"
                value={lookupTrackingId}
                onChange={(e) => setLookupTrackingId(e.target.value)}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '14px' }}
              />
              <input
                required
                placeholder="আপনার মোবাইল নম্বর (017XXXXXXXX)"
                value={lookupPhone}
                onChange={(e) => setLookupPhone(e.target.value)}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1.5px solid #cbd5e1', fontSize: '14px' }}
              />
              <button
                type="submit"
                disabled={lookupBusy}
                style={{ background: 'var(--t-primary)', color: '#fff', border: 'none', padding: '11px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}
              >
                {lookupBusy ? 'খোঁজা হচ্ছে...' : 'স্ট্যাটাস ও ক্লাস লিংক দেখুন'}
              </button>
            </form>

            {lookupResult?.error && (
              <div style={{ marginTop: '14px', padding: '10px 12px', borderRadius: '10px', background: '#fee2e2', color: '#b91c1c', fontSize: '13.5px', fontWeight: 700 }}>
                {lookupResult.error}
              </div>
            )}

            {lookupResult?.submission && (
              <div style={{ marginTop: '16px', padding: '16px', borderRadius: '14px', background: '#f8fafc', border: '1px solid #cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <strong>{lookupResult.course?.title || lookupResult.submission.formTitle}</strong>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 700,
                      background: lookupResult.submission.status === 'Approved' ? '#dcfce7' : '#fef3c7',
                      color: lookupResult.submission.status === 'Approved' ? '#15803d' : '#b45309'
                    }}
                  >
                    {lookupResult.submission.status || 'Pending'}
                  </span>
                </div>

                {lookupResult.submission.status === 'Approved' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {lookupResult.course?.liveSchedule && (
                      <div style={{ fontSize: '13.5px', color: '#334155' }}>
                        🗓️ সময়সূচি: <strong>{lookupResult.course.liveSchedule}</strong>
                      </div>
                    )}
                    {lookupResult.course?.meetingPasscode && (
                      <div style={{ fontSize: '13.5px', color: '#334155' }}>
                        🔑 পাসকোড / আইডি: <strong>{lookupResult.course.meetingPasscode}</strong>
                      </div>
                    )}
                    {lookupResult.course?.meetingLink ? (
                      <a
                        href={lookupResult.course.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'block',
                          textAlign: 'center',
                          background: '#059669',
                          color: '#fff',
                          padding: '11px',
                          borderRadius: '10px',
                          textDecoration: 'none',
                          fontWeight: 800,
                          marginTop: '4px'
                        }}
                      >
                        🎥 লাইভ ক্লাসে জয়েন করুন (Zoom / Meet) ↗
                      </a>
                    ) : (
                      <div style={{ fontSize: '13px', color: '#475569' }}>
                        ক্লাস লিংক শীঘ্রই অ্যাডমিন আপডেট করবেন অথবা হোয়াটসঅ্যাপ গ্রুপে দেওয়া হবে।
                      </div>
                    )}
                    {lookupResult.course?.communityLink && (
                      <a
                        href={lookupResult.course.communityLink}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: 'block',
                          textAlign: 'center',
                          background: '#25d366',
                          color: '#fff',
                          padding: '10px',
                          borderRadius: '10px',
                          textDecoration: 'none',
                          fontWeight: 700
                        }}
                      >
                        💬 স্টুডেন্ট কমিউনিটি / WhatsApp গ্রুপে জয়েন করুন
                      </a>
                    )}
                  </div>
                ) : (
                  <p style={{ fontSize: '13.5px', color: '#92400e', marginTop: '6px' }}>
                    ⏳ আপনার আবেদনটি যাচাই করা হচ্ছে। অ্যাডমিন <strong>Approved</strong> করার সাথে সাথেই এখানে Zoom / Google Meet লিংক আনলক হয়ে যাবে।
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TenantWebsite;
