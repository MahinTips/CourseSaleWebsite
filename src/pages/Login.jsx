import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isCustomDomain, resolveCustomDomain } from '../utils/domainResolver';
import { isFirebaseConfigured } from '../firebase/config';
import { toast } from 'react-hot-toast';
import {
  MdAdminPanelSettings,
  MdLock,
  MdEmail,
  MdBusiness,
  MdVisibility,
  MdVisibilityOff,
  MdArrowBack,
  MdSecurity
} from 'react-icons/md';

const Login = ({ portalType = 'client_admin' }) => {
  const isSuperPortal = portalType === 'super_admin';
  const navigate = useNavigate();
  const { loginSuperAdmin, signupSuperAdmin, loginClientAdmin } = useAuth();

  const [tenantId, setTenantId] = useState(() => localStorage.getItem('lastTenantId') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customBrand, setCustomBrand] = useState(null);

  useEffect(() => {
    document.title = isSuperPortal ? 'MahinERP — Super Admin Control' : 'WebERP — Client Admin Login';
    if (!isSuperPortal) {
      const dom = isCustomDomain();
      if (dom) {
        resolveCustomDomain().then((t) => {
          if (t?.tenantId) {
            setCustomBrand(t);
            setTenantId(t.tenantId);
          }
        });
      }
    }
  }, [isSuperPortal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSuperPortal) {
        if (isSignup) {
          await signupSuperAdmin(email, password);
          toast.success('সুপার এডমিন অ্যাকাউন্ট তৈরি ও লগইন সম্পন্ন!');
        } else {
          await loginSuperAdmin(email, password);
          toast.success('সুপার এডমিন প্যানেলে স্বাগতম!');
        }
        navigate('/super-admin');
      } else {
        await loginClientAdmin(tenantId, email, password);
        toast.success('ক্লায়েন্ট অ্যাডমিন প্যানেলে স্বাগতম!');
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'লগইন ব্যর্থ হয়েছে। তথ্য যাচাই করে আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: isSuperPortal
          ? 'radial-gradient(circle at top, #1e1b4b 0%, #090d16 70%)'
          : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
        padding: '20px'
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '450px',
          background: '#ffffff',
          borderRadius: '22px',
          padding: '36px 30px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.4)'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              width: '62px',
              height: '62px',
              borderRadius: '16px',
              background: isSuperPortal
                ? 'linear-gradient(135deg, #4f46e5, #7c3aed)'
                : 'linear-gradient(135deg, #2563eb, #0ea5e9)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px'
            }}
          >
            {isSuperPortal ? <MdSecurity size={32} /> : <MdAdminPanelSettings size={32} />}
          </div>

          <span
            style={{
              display: 'inline-block',
              padding: '3px 12px',
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 700,
              background: isSuperPortal ? '#ede9fe' : '#eff6ff',
              color: isSuperPortal ? '#5b21b6' : '#1d4ed8',
              marginBottom: '8px'
            }}
          >
            {isSuperPortal ? 'SUPER ADMIN (/mahinerp)' : 'CLIENT ADMIN (/weberp)'}
          </span>

          <h2 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a' }}>
            {isSuperPortal
              ? 'সুপার এডমিন পোর্টাল'
              : customBrand?.brandNameBn || 'ক্লায়েন্ট ওয়েবসাইট এডমিন'}
          </h2>
          <p style={{ fontSize: '13.5px', color: '#64748b', marginTop: '4px' }}>
            {isSuperPortal
              ? 'মাল্টি-টেন্যান্ট সিস্টেম ও ক্লায়েন্ট ম্যানেজমেন্ট'
              : 'আপনার ওয়েবসাইট, পেজ, SEO ও অনলাইন ফর্ম কন্ট্রোল করুন'}
          </p>
        </div>

        {!isFirebaseConfigured() && (
          <div
            style={{
              background: '#fef3c7',
              border: '1px solid #fcd34d',
              color: '#92400e',
              padding: '10px 12px',
              borderRadius: '10px',
              fontSize: '12.5px',
              marginBottom: '16px'
            }}
          >
            <strong>Demo Mode:</strong> Firebase `.env.local` এখনো সেট করা নেই।
            {isSuperPortal
              ? ' ডেমো লগইন: mahin.webservice@gmail.com / 123456'
              : ' ডেমো লগইনের জন্য যেকোনো টেন্যান্ট আইডি (যেমন: demo-course) ও ইমেইল দিন।'}
          </div>
        )}

        {error && (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#b91c1c',
              padding: '11px 14px',
              borderRadius: '10px',
              fontSize: '13.5px',
              fontWeight: 600,
              marginBottom: '16px'
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!isSuperPortal && !customBrand?.tenantId && (
            <div>
              <label style={lblStyle}>টেন্যান্ট / ক্লায়েন্ট আইডি (Slug)</label>
              <div style={inputWrap}>
                <MdBusiness color="#64748b" size={18} />
                <input
                  type="text"
                  value={tenantId}
                  onChange={(e) => setTenantId(e.target.value)}
                  placeholder="যেমন: bright-academy"
                  required
                  style={inpStyle}
                />
              </div>
            </div>
          )}

          <div>
            <label style={lblStyle}>ইমেইল অ্যাড্রেস</label>
            <div style={inputWrap}>
              <MdEmail color="#64748b" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isSuperPortal ? 'superadmin@domain.com' : 'admin@client.com'}
                required
                style={inpStyle}
              />
            </div>
          </div>

          <div>
            <label style={lblStyle}>পাসওয়ার্ড</label>
            <div style={inputWrap}>
              <MdLock color="#64748b" size={18} />
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={inpStyle}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}
              >
                {showPass ? <MdVisibilityOff size={18} /> : <MdVisibility size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              marginTop: '6px',
              padding: '13px',
              borderRadius: '12px',
              border: 'none',
              background: isSuperPortal
                ? 'linear-gradient(135deg, #4f46e5, #7c3aed)'
                : 'linear-gradient(135deg, #2563eb, #0284c7)',
              color: '#ffffff',
              fontSize: '15.5px',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading
              ? 'যাচাই হচ্ছে...'
              : isSuperPortal && isSignup
              ? 'সুপার এডমিন অ্যাকাউন্ট তৈরি করুন'
              : 'সুরক্ষিত লগইন করুন'}
          </button>
        </form>

        {isSuperPortal && isFirebaseConfigured() && (
          <div style={{ textAlign: 'center', marginTop: '14px' }}>
            <button
              type="button"
              onClick={() => setIsSignup((v) => !v)}
              style={{
                background: 'none',
                border: 'none',
                color: '#4f46e5',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              {isSignup ? 'ইতিমধ্যে অ্যাকাউন্ট আছে? লগইন করুন' : 'প্রথমবার সেটআপ? সুপার এডমিন রেজিস্টার করুন'}
            </button>
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #f1f5f9' }}>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: '#64748b',
              fontSize: '13.5px',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            <MdArrowBack size={16} /> মূল ওয়েবসাইটে ফিরে যান
          </Link>
        </div>
      </div>
    </div>
  );
};

const lblStyle = {
  display: 'block',
  fontSize: '13.5px',
  fontWeight: 700,
  color: '#1e293b',
  marginBottom: '6px'
};

const inputWrap = {
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
  padding: '0 12px',
  borderRadius: '10px',
  border: '1.5px solid #cbd5e1',
  background: '#f8fafc'
};

const inpStyle = {
  width: '100%',
  padding: '11px 0',
  border: 'none',
  background: 'transparent',
  outline: 'none',
  fontSize: '14.5px',
  color: '#0f172a'
};

export default Login;
