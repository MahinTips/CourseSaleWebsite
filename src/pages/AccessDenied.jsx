import React from 'react';
import { useNavigate } from 'react-router-dom';

const AccessDenied = () => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #090d16 0%, #1e293b 100%)',
        padding: '20px'
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '24px',
          padding: '44px 32px',
          maxWidth: '460px',
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
          borderTop: '6px solid #ef4444'
        }}
      >
        <div
          style={{
            width: '78px',
            height: '78px',
            borderRadius: '50%',
            background: '#fee2e2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
            fontSize: '36px'
          }}
        >
          🚫
        </div>

        <span
          style={{
            display: 'inline-block',
            padding: '4px 14px',
            background: '#fee2e2',
            color: '#b91c1c',
            borderRadius: '999px',
            fontSize: '12.5px',
            fontWeight: 800,
            letterSpacing: '0.6px',
            marginBottom: '14px'
          }}
        >
          403 ACCESS DENIED
        </span>

        <h1 style={{ fontSize: '23px', fontWeight: 800, color: '#0f172a', marginBottom: '10px' }}>
          অননুমোদিত প্রবেশাধিকার!
        </h1>

        <p style={{ color: '#dc2626', fontSize: '16px', fontWeight: 700, marginBottom: '12px' }}>
          আপনি এই লিংক দিয়ে লগইন করার জন্য অনুমোদিত নন।
        </p>

        <p style={{ color: '#64748b', fontSize: '14px', lineHeight: 1.65, marginBottom: '26px' }}>
          নিরাপত্তাজনিত কারণে সাধারণ লগইন ইউআরএল বন্ধ রাখা হয়েছে। শুধুমাত্র নির্ধারিত অফিশিয়াল পোর্টাল লিংক
          ব্যবহার করে প্রবেশ করুন।
        </p>

        <button
          type="button"
          onClick={() => navigate('/')}
          style={{
            width: '100%',
            padding: '13px 20px',
            background: 'linear-gradient(135deg, #2563eb, #1d4ed8)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '12px',
            fontSize: '15px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 6px 16px rgba(37, 99, 235, 0.28)'
          }}
        >
          হোম পেজে ফিরে যান
        </button>

        <div
          style={{
            marginTop: '24px',
            paddingTop: '16px',
            borderTop: '1px solid #f1f5f9',
            fontSize: '12px',
            color: '#94a3b8'
          }}
        >
          🔒 Enterprise Multi-Tenant Route Protection
        </div>
      </div>
    </div>
  );
};

export default AccessDenied;
