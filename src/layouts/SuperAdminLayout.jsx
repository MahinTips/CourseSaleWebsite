import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './DashboardLayout.module.css';
import {
  MdSpaceDashboard,
  MdOutlineBusiness,
  MdPersonAdd,
  MdCloudSync,
  MdLanguage,
  MdBackup,
  MdOutlineSettings,
  MdLogout,
  MdMenu,
  MdClose,
  MdSecurity
} from 'react-icons/md';

const SuperAdminLayout = () => {
  const { userProfile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { path: '/super-admin', label: 'Overview', icon: <MdSpaceDashboard size={19} />, end: true },
    { path: '/super-admin/tenants', label: 'Client Tenants', icon: <MdOutlineBusiness size={19} /> },
    { path: '/super-admin/onboard', label: 'Onboard New Client', icon: <MdPersonAdd size={19} /> },
    { path: '/super-admin/hybrid-cloud', label: 'Hybrid Firebase DB', icon: <MdCloudSync size={19} /> },
    { path: '/super-admin/domains', label: 'Cloudflare Domains', icon: <MdLanguage size={19} /> },
    { path: '/super-admin/backups', label: 'Cloudinary Backups', icon: <MdBackup size={19} /> },
    { path: '/super-admin/settings', label: 'Global Settings', icon: <MdOutlineSettings size={19} /> }
  ];

  const activeTitle =
    navItems.find((n) => (n.end ? location.pathname === n.path : location.pathname.startsWith(n.path)))
      ?.label || 'Super Admin Control';

  const handleLogout = async () => {
    await logout();
    navigate('/mahinerp');
  };

  return (
    <div className={styles.layout}>
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.brandWrap}>
            <div className={styles.brandBadge} style={{ background: 'linear-gradient(135deg, #4f46e5, #7c3aed)' }}>
              <MdSecurity size={20} />
            </div>
            <div>
              <div className={styles.brandName}>
                Mahin<span style={{ color: '#818cf8' }}>SaaS</span>
              </div>
              <div className={styles.brandSub}>Multi-Tenant Engine</div>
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
              className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className={styles.sidebarFooter}>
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
            <MdLogout size={17} /> সুপার এডমিন লগআউট
          </button>
        </div>
      </aside>

      <div className={styles.main}>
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
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#4f46e5', background: '#ede9fe', padding: '6px 14px', borderRadius: '999px' }}>
              ⚡ {userProfile?.email || 'Super Admin'}
            </span>
          </div>
        </header>

        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
