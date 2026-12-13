import React from 'react';

const PageLoader = ({ text = 'লোড হচ্ছে...' }) => (
  <div
    style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f8fafc',
      color: '#475569',
      gap: '12px'
    }}
  >
    <div
      style={{
        width: '40px',
        height: '40px',
        border: '3px solid #e2e8f0',
        borderTopColor: '#2563eb',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite'
      }}
    />
    <span style={{ fontSize: '14px', fontWeight: 600 }}>{text}</span>
  </div>
);

export default PageLoader;
