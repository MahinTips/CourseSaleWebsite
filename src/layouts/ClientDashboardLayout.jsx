import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './DashboardLayout.module.css';
import {
  MdDashboard,
  MdWeb,
  MdArticle,
  MdAssignment,
  MdLanguage,
  MdCloudUpload,
  MdLogout,
  MdOpenInNew,
  MdMenu,
  MdClose,
  MdArrowBack,
  MdSettings
} from 'react-icons/md';

const ClientDashboardLayout = () => {
  const { userProfile, logout, exitImpersonation } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const tenantId = userProfile?.tenantId || 'demo-course';

  const navItems = [
    { path: '/dashboard', label: 'ওভারভিউ', icon: <MdDashboard size={19} />, end: true },
    { path: '/dashboard/cms', label: 'ওয়েবসাইট ও ল্যান্ডিং CMS', icon: <MdWeb size={19} /> },
    { path: '/dashboard/pages', label: '১০০+ পেজ ও পেজ SEO', icon: <MdArticle size={19} /> },
    { path: '/dashboard/forms', label: 'অনলাইন ফর্ম ও আবেদন', icon: <MdAssignment size={19} /> },
    { path: '/dashboard/seo-domain', label: 'SEO, Favicon ও ডোমেইন', icon: <MdLanguage size={19} /> },
    { path: '/dashboard/settings', label: 'Settings (API, ব্যাকআপ ও ব্র্যান্ড)', icon: <MdSettings size={19} /> }
  ];

  const activeTitle =
    navItems.find((n) => (n.end ? location.pathname === n.path : location.pathname.startsWith(n.path)))
      ?.label || 'ক্লায়েন্ট এডমিন প্যানেল';

  const handleLogout = async () => {
    await logout();
    navigate('/weberp');
  };

  const handleExitImpersonation = async () => {
    await exitImpersonation();
    navigate('/super-admin');
  };

  return (
    <div className={styles.layout}>
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.brandWrap}>
            <div className={styles.brandBadge}>
              {(userProfile?.brandNameEn || tenantId || 'W').charAt(0).toUpperCase()}
            </div>
            <div>
              <div className={styles.brandName}>{userProfile?.brandNameBn || tenantId}</div>
              <div className={styles.brandSub}>ID: {tenantId}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className={styles.mobileToggle}
            style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff' }}
          >
            <MdClose size={20} />
          </button>
        </div>

        <nav className={styles.navList}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
          <a
            href={`/t/${tenantId}`}
            target="_blank"
            rel="noreferrer"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'rgba(56, 189, 248, 0.14)',
              color: '#38bdf8',
              padding: '10px',
              borderRadius: '10px',
              textDecoration: 'none',
              fontSize: '13.5px',
              fontWeight: 700,
              marginBottom: '8px'
            }}
          >
            <MdOpenInNew size={17} /> লাইভ ওয়েবসাইট দেখুন
          </a>
          <button
            type="button"
            onClick={handleLogout}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              background: 'rgba(239, 68, 68, 0.14)',
              color: '#f87171',
              border: 'none',
              padding: '10px',
              borderRadius: '10px',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            <MdLogout size={17} /> লগআউট
          </button>
        </div>
      </aside>

      <div className={styles.main}>
        {userProfile?.isImpersonating && (
          <div className={styles.impersonateBanner}>
            <span>⚡ সুপার এডমিন ইম্পার্সোনেশন মোড: আপনি বর্তমানে "{tenantId}" ক্লায়েন্টের প্যানেল দেখছেন</span>
            <button
              type="button"
              onClick={handleExitImpersonation}
              style={{
                background: '#ffffff',
                color: '#4f46e5',
                border: 'none',
                padding: '6px 14px',
                borderRadius: '8px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <MdArrowBack size={16} /> সুপার এডমিনে ফিরুন
            </button>
          </div>
        )}

        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className={styles.mobileToggle}
              aria-label="Open menu"
            >
              <MdMenu size={22} />
            </button>
            <h1 className={styles.pageTitle}>{activeTitle}</h1>
          </div>

          <div className={styles.topbarRight}>
            <span
              style={{
                fontSize: '12.5px',
                fontWeight: 700,
                padding: '5px 12px',
                borderRadius: '999px',
                background: userProfile?.databaseType === 'Dedicated' ? '#ecfdf5' : '#eff6ff',
                color: userProfile?.databaseType === 'Dedicated' ? '#047857' : '#1d4ed8'
              }}
            >
              {userProfile?.databaseType === 'Dedicated' ? '🟢 Dedicated Firebase' : '🔵 Shared Firebase'}
            </span>
            <a
              href={`/t/${tenantId}`}
              target="_blank"
              rel="noreferrer"
              style={{
                background: '#0f172a',
                color: '#fff',
                padding: '8px 14px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <MdOpenInNew size={16} /> সাইট ভিজিট
            </a>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default ClientDashboardLayout;
