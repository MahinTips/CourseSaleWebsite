import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            background: '#0f172a',
            color: '#f8fafc'
          }}
        >
          <div
            style={{
              maxWidth: '460px',
              background: '#1e293b',
              padding: '32px',
              borderRadius: '16px',
              textAlign: 'center',
              border: '1px solid rgba(255,255,255,0.1)'
            }}
          >
            <h2 style={{ marginBottom: '10px', color: '#f87171' }}>কিছু একটি সমস্যা হয়েছে</h2>
            <p style={{ fontSize: '14px', color: '#cbd5e1', marginBottom: '20px' }}>
              {this.state.error?.message || 'অপ্রত্যাশিত এরর। অনুগ্রহ করে পেজটি রিফ্রেশ করুন।'}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 22px',
                borderRadius: '10px',
                border: 'none',
                background: '#2563eb',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              পেজ রিফ্রেশ করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
