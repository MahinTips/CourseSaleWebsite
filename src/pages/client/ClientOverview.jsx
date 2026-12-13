import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { doc, getDoc, collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { PRESET_META } from '../../data/presets';
import { MdArticle, MdAssignment, MdWeb, MdLanguage, MdOpenInNew } from 'react-icons/md';

const ClientOverview = () => {
  const { userProfile } = useAuth();
  const tenantId = userProfile?.tenantId || 'demo-course';
  const [stats, setStats] = useState({ pagesCount: 0, formsCount: 1, submissionsCount: 0, customDomain: '' });
  const [recentSubmissions, setRecentSubmissions] = useState([]);

  useEffect(() => {
    async function load() {
      if (!isFirebaseConfigured()) {
        const localSubs = JSON.parse(localStorage.getItem(`demo_submissions_${tenantId}`) || '[]');
        setStats({ pagesCount: 3, formsCount: 1, submissionsCount: localSubs.length, customDomain: '' });
        setRecentSubmissions(localSubs.slice(0, 5));
        return;
      }

      try {
        const [tSnap, idxSnap, formsSnap, subsSnap] = await Promise.all([
          getDoc(doc(db, 'tenants', tenantId)),
          getDoc(doc(db, 'tenants', tenantId, 'settings', 'page_index')),
          getDocs(collection(db, 'tenants', tenantId, 'forms')),
          getDocs(query(collection(db, 'tenants', tenantId, 'submissions'), orderBy('submittedAt', 'desc'), limit(5)))
        ]);

        const pagesArr = idxSnap.exists() ? idxSnap.data().items || [] : [];
        const allSubsCountSnap = await getDocs(collection(db, 'tenants', tenantId, 'submissions'));

        setStats({
          pagesCount: pagesArr.length,
          formsCount: formsSnap.size,
          submissionsCount: allSubsCountSnap.size,
          customDomain: tSnap.exists() ? tSnap.data().customDomain || '' : ''
        });
        setRecentSubmissions(subsSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      } catch (err) {
        console.warn('Overview load error:', err);
      }
    }
    load();
  }, [tenantId]);

  const presetInfo = PRESET_META[userProfile?.preset || 'course'] || PRESET_META.course;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Welcome Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          color: '#ffffff',
          borderRadius: '18px',
          padding: '26px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              padding: '4px 12px',
              borderRadius: '999px',
              background: 'rgba(56, 189, 248, 0.16)',
              color: '#38bdf8',
              fontSize: '12.5px',
              fontWeight: 700,
              marginBottom: '8px'
            }}
          >
            {presetInfo.badge}
          </span>
          <h2 style={{ fontSize: '23px', fontWeight: 800, marginBottom: '6px' }}>
            স্বাগতম, {userProfile?.brandNameBn || tenantId}
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '14px' }}>
            এখান থেকে আপনার ওয়েবসাইটের সকল কন্টেন্ট, ১০০+ পেজ, SEO, ব্রাউজার টাইটেল, Favicon ও অনলাইন ফর্ম নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <a
          href={`/t/${tenantId}`}
          target="_blank"
          rel="noreferrer"
          style={{
            background: '#2563eb',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '12px',
            textDecoration: 'none',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <MdOpenInNew size={18} /> লাইভ ওয়েবসাইট ওপেন করুন
        </a>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <StatCard icon={<MdArticle size={24} color="#2563eb" />} label="কাস্টম পেজ (১০০+ স্কেল)" value={`${stats.pagesCount} টি`} link="/dashboard/pages" linkLabel="পেজ ম্যানেজ" />
        <StatCard icon={<MdAssignment size={24} color="#059669" />} label="অনলাইন ফর্ম সাবমিশন" value={`${stats.submissionsCount} টি`} link="/dashboard/forms" linkLabel="আবেদন দেখুন" />
        <StatCard icon={<MdWeb size={24} color="#7c3aed" />} label="অ্যাক্টিভ প্রিসেট" value={presetInfo.labelBn} link="/dashboard/cms" linkLabel="ডিজাইন এডিট" />
        <StatCard icon={<MdLanguage size={24} color="#0284c7" />} label="কাস্টম ডোমেইন" value={stats.customDomain || 'যুক্ত করা হয়নি'} link="/dashboard/seo-domain" linkLabel="SEO ও ডোমেইন" />
      </div>

      {/* Recent Submissions */}
      <div style={{ background: '#ffffff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#0f172a' }}>সাম্প্রতিক অনলাইন ফর্ম আবেদন</h3>
          <Link to="/dashboard/forms" style={{ color: '#2563eb', fontWeight: 700, fontSize: '13.5px', textDecoration: 'none' }}>
            সব দেখুন →
          </Link>
        </div>

        {recentSubmissions.length === 0 ? (
          <p style={{ color: '#64748b', fontSize: '14px' }}>এখনো কোনো অনলাইন ফর্ম জমা পড়েনি।</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={thStyle}>ট্র্যাকিং আইডি</th>
                  <th style={thStyle}>ফর্ম</th>
                  <th style={thStyle}>বিবরণ</th>
                  <th style={thStyle}>স্ট্যাটাস</th>
                </tr>
              </thead>
              <tbody>
                {recentSubmissions.map((s, i) => (
                  <tr key={s.id || i} style={{ borderTop: '1px solid #e2e8f0' }}>
                    <td style={tdStyle}><strong>{s.trackingId}</strong></td>
                    <td style={tdStyle}>{s.formTitle}</td>
                    <td style={tdStyle}>{Object.values(s.data || {}).slice(0, 2).join(' • ')}</td>
                    <td style={tdStyle}>
                      <span style={{ padding: '3px 10px', borderRadius: '999px', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, fontSize: '12px' }}>
                        {s.status || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value, link, linkLabel }) => (
  <div style={{ background: '#ffffff', borderRadius: '16px', padding: '20px', border: '1px solid #e2e8f0' }}>
    <div style={{ marginBottom: '10px' }}>{icon}</div>
    <div style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>{label}</div>
    <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', margin: '4px 0 12px' }}>{value}</div>
    <Link to={link} style={{ fontSize: '13px', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}>
      {linkLabel} →
    </Link>
  </div>
);

const thStyle = { padding: '10px 12px', color: '#475569', fontWeight: 700 };
const tdStyle = { padding: '10px 12px', color: '#0f172a' };

export default ClientOverview;
