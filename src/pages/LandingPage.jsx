import React from 'react';
import { Link } from 'react-router-dom';
import {
  MdRocketLaunch,
  MdLanguage,
  MdSecurity,
  MdCloudDone,
  MdArticle,
  MdAssignment,
  MdArrowForward,
  MdSpeed,
  MdDevices,
  MdLogin
} from 'react-icons/md';

const LandingPage = () => {
  return (
    <div style={{ minHeight: '100vh', background: '#070b14', color: '#f8fafc' }}>
      {/* Navbar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(7, 11, 20, 0.9)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          padding: '14px 6%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 800, fontSize: '20px' }}>
          <span
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #2563eb, #0ea5e9)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <MdRocketLaunch size={20} color="#fff" />
          </span>
          <span>
            WebCMS <span style={{ color: '#38bdf8' }}>SaaS</span>
          </span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'center', gap: '18px', flexWrap: 'wrap' }}>
          <a href="#presets" style={{ color: '#cbd5e1', textDecoration: 'none', fontSize: '14.5px', fontWeight: 600 }}>
            প্রিসেট ডেমো
          </a>
          <a href="#features" style={{ color: '#cbd5e1', textDecoration: 'none', fontSize: '14.5px', fontWeight: 600 }}>
            ফিচারসমূহ
          </a>
          <Link
            to="/weberp"
            style={{
              background: 'linear-gradient(135deg, #2563eb, #0ea5e9)',
              color: '#fff',
              padding: '9px 18px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '14px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <MdLogin size={17} /> ক্লায়েন্ট এডমিন লগইন
          </Link>
        </nav>
      </header>

      {/* Hero */}
      <section style={{ padding: '72px 6% 64px', textAlign: 'center', maxWidth: '1120px', margin: '0 auto' }}>
        <span
          style={{
            display: 'inline-block',
            padding: '6px 16px',
            borderRadius: '999px',
            background: 'rgba(56, 189, 248, 0.12)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            color: '#38bdf8',
            fontSize: '13px',
            fontWeight: 700,
            marginBottom: '20px'
          }}
        >
          ⚡ Firebase Spark + GitHub + Cloudflare + Cloudinary আর্কিটেকচার
        </span>

        <h1 style={{ fontSize: 'clamp(30px, 5vw, 54px)', fontWeight: 800, lineHeight: 1.18, marginBottom: '20px' }}>
          মাল্টি-টেন্যান্ট ওয়েবসাইট ও ল্যান্ডিং পেজ{' '}
          <span style={{ color: '#38bdf8' }}>সুপার এসইও ও অনলাইন ফর্মসহ</span>
        </h1>

        <p style={{ fontSize: '17px', color: '#94a3b8', maxWidth: '760px', margin: '0 auto 34px', lineHeight: 1.7 }}>
          অনলাইন কোর্স সেল (Zoom / Google Meet লাইভ ও রেকর্ডেড) এবং কোচিং সেন্টারের জন্য সম্পূর্ণ ডাইনামিক ওয়েবসাইট।
          প্রতিটি ক্লায়েন্ট পাচ্ছেন নিজস্ব Cloudflare কাস্টম ডোমেইন, ১০০+ কাস্টম পেজ, প্রতি পেজে আলাদা SEO, ব্রাউজার
          টাইটেল ও Favicon, এবং শেয়ারড বা ডেডিকেটেড ফায়ারবেস সুবিধা!
        </p>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <a
            href="#presets"
            style={{
              background: 'linear-gradient(135deg, #2563eb, #0284c7)',
              color: '#fff',
              padding: '14px 28px',
              borderRadius: '12px',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '15.5px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            ২টি প্রিসেট ডেমো দেখুন <MdArrowForward />
          </a>
          <Link
            to="/weberp"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#f8fafc',
              padding: '14px 26px',
              borderRadius: '12px',
              textDecoration: 'none',
              fontWeight: 700,
              fontSize: '15.5px'
            }}
          >
            ক্লায়েন্ট প্যানেলে প্রবেশ
          </Link>
        </div>
      </section>

      {/* 2 Industry Presets */}
      <section id="presets" style={{ padding: '48px 6% 72px', maxWidth: '1040px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h2 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, marginBottom: '8px' }}>
            বিল্ট-ইন ২টি স্পেশালাইজড প্রিসেট
          </h2>
          <p style={{ color: '#94a3b8' }}>Zoom/Google Meet কোর্স সেল ও কোচিং সেন্টারের জন্য ১ ক্লিকে সম্পূর্ণ রেডি ওয়েবসাইট ও অনলাইন এনরোলমেন্ট সিস্টেম</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
          {[
            {
              key: 'course',
              icon: '🎓',
              title: 'অনলাইন কোর্স সেল (Zoom / Meet)',
              color: '#2563eb',
              desc: 'Zoom ও Google Meet লাইভ কোর্স কার্ড, মেনটর পরিচিতি, সিলেবাস পেজ, স্টুডেন্ট রিভিউ ও সহজ এনরোলমেন্ট-লিংক সিস্টেম।',
              link: '/demo/course'
            },
            {
              key: 'coaching',
              icon: '🚀',
              title: 'কোচিং সেন্টার ও এডমিশন',
              color: '#0f766e',
              desc: 'HSC/SSC/এডমিশন অফলাইন ও Zoom/Meet হাইব্রিড ব্যাচ, সাপ্তাহিক মডেল টেস্ট, টিচার প্যানেল ও অনলাইন ভর্তি ফর্ম।',
              link: '/demo/coaching'
            }
          ].map((item) => (
            <div
              key={item.key}
              style={{
                background: '#0f172a',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '20px',
                padding: '28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between'
              }}
            >
              <div>
                <div
                  style={{
                    width: '54px',
                    height: '54px',
                    borderRadius: '14px',
                    background: `${item.color}22`,
                    border: `1px solid ${item.color}66`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '28px',
                    marginBottom: '16px'
                  }}
                >
                  {item.icon}
                </div>
                <h3 style={{ fontSize: '20px', fontWeight: 800, marginBottom: '10px' }}>{item.title}</h3>
                <p style={{ color: '#94a3b8', fontSize: '14.5px', lineHeight: 1.65, marginBottom: '22px' }}>
                  {item.desc}
                </p>
              </div>
              <Link
                to={item.link}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  background: item.color,
                  color: '#fff',
                  padding: '12px 18px',
                  borderRadius: '12px',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '14.5px'
                }}
              >
                লাইভ প্রিসেট দেখুন <MdArrowForward />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" style={{ padding: '48px 6% 80px', background: '#0b1120', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '42px' }}>
            <h2 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 800, marginBottom: '8px' }}>
              ক্লাউড ও এন্টারপ্রাইজ ফিচারসমূহ
            </h2>
            <p style={{ color: '#94a3b8' }}>বিনা খরচে বা ন্যূনতম খরচে সর্বোচ্চ পারফরম্যান্স ও নিরাপত্তা</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
            {[
              {
                icon: <MdLanguage size={26} color="#38bdf8" />,
                title: 'Cloudflare কাস্টম ডোমেইন',
                desc: 'প্রতিটি ক্লায়েন্ট নিজের ডোমেইন (CNAME/DNS) যুক্ত করতে পারবেন, অটো ব্র্যান্ডিং ও SSL সহ।'
              },
              {
                icon: <MdCloudDone size={26} color="#34d399" />,
                title: 'Shared বা Dedicated Firebase',
                desc: 'সুপার এডমিন প্যানেল থেকে ক্লায়েন্টকে শেয়ারড ফায়ারবেস অথবা আলাদা ডেডিকেটেড ফায়ারবেস প্রজেক্টে দিন।'
              },
              {
                icon: <MdArticle size={26} color="#a78bfa" />,
                title: '১০০+ পেজ & Per-Page SEO',
                desc: '১০০+ কাস্টম পেজ তৈরি করুন। প্রতিটি পেজে আলাদা Meta Tag, Browser Title এবং Favicon সেট করার সুবিধা।'
              },
              {
                icon: <MdAssignment size={26} color="#fbbf24" />,
                title: 'অনলাইন ফর্ম বিল্ডার ও লিডস',
                desc: 'কাস্টম ফিল্ডসহ ভর্তি/এনরোলমেন্ট ফর্ম তৈরি করুন, রিসিট প্রিন্ট ও Excel এক্সপোর্ট সুবিধা।'
              },
              {
                icon: <MdSpeed size={26} color="#f472b6" />,
                title: 'Cloudinary ইমেজ ও ডাটা ব্যাকআপ',
                desc: 'অটো WebP ইমেজ কম্প্রেশন আপলোড এবং ১-ক্লিকে পুরো ওয়েবসাইটের JSON ব্যাকআপ Cloudinary-তে।'
              },
              {
                icon: <MdDevices size={26} color="#60a5fa" />,
                title: 'Mobile-First ও Super SEO',
                desc: 'Schema.org JSON-LD, OpenGraph, Canonical ও Google Analytics রেডি — সব ডিভাইসে ১০০% রেসপন্সিভ।'
              },
              {
                icon: <MdSecurity size={26} color="#f87171" />,
                title: 'সিকিউর এডমিন পোর্টাল লক',
                desc: 'নির্ধারিত লিংক ছাড়া অন্য যেকোনো লগইন ইউআরএল-এ সরাসরি Access Denied (403) সুরক্ষা।'
              }
            ].map((f, i) => (
              <div
                key={i}
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '16px',
                  padding: '24px'
                }}
              >
                <div style={{ marginBottom: '12px' }}>{f.icon}</div>
                <h3 style={{ fontSize: '17px', fontWeight: 800, marginBottom: '8px' }}>{f.title}</h3>
                <p style={{ fontSize: '14px', color: '#94a3b8', lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer style={{ textAlign: 'center', padding: '26px 6%', borderTop: '1px solid rgba(255,255,255,0.08)', color: '#64748b', fontSize: '13.5px' }}>
        © {new Date().getFullYear()} Multi-Tenant WebCMS SaaS Platform • Built with Firebase Spark, GitHub, Cloudflare & Cloudinary
      </footer>
    </div>
  );
};

export default LandingPage;
