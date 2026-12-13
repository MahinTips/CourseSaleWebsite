import React, { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { uploadImageSmart } from '../utils/imageUploadHelper';
import { sendGatewaySms } from '../utils/gatewayHelper';
import { toast } from 'react-hot-toast';
import { MdCheckCircle, MdCloudUpload, MdPrint, MdSend } from 'react-icons/md';

const DynamicOnlineForm = ({
  tenantId,
  formSchema,
  preselectedItem = '',
  offerings = [],
  accentColor = '#2563eb',
  paymentNote = '',
  isDemo = false
}) => {
  const [values, setValues] = useState({});
  const [uploadingField, setUploadingField] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedReceipt, setSubmittedReceipt] = useState(null);

  useEffect(() => {
    if (!preselectedItem || !formSchema?.fields) return;
    const selectField = formSchema.fields.find((f) => f.type === 'select');
    if (selectField) {
      setValues((prev) => ({ ...prev, [selectField.id]: preselectedItem }));
    }
  }, [preselectedItem, formSchema]);

  if (!formSchema || !Array.isArray(formSchema.fields)) {
    return null;
  }

  const handleChange = (fieldId, val) => {
    setValues((prev) => ({ ...prev, [fieldId]: val }));
  };

  const handleImageUpload = async (fieldId, file) => {
    if (!file) return;
    setUploadingField(fieldId);
    try {
      const res = await uploadImageSmart(file, { tenantId: tenantId || 'demo', folder: 'form_uploads', maxWidth: 900 });
      handleChange(fieldId, res.url);
      toast.success('ছবি আপলোড সম্পন্ন হয়েছে!');
    } catch (err) {
      toast.error(err.message || 'ছবি আপলোড ব্যর্থ হয়েছে');
    } finally {
      setUploadingField('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    for (const f of formSchema.fields) {
      if (f.required && !String(values[f.id] || '').trim()) {
        toast.error(`অনুগ্রহ করে "${f.label}" পূরণ করুন।`);
        return;
      }
    }

    setSubmitting(true);
    const trackingId = `APP-${Date.now().toString().slice(-6)}`;

    // Match selected course/batch to attach live Zoom/Meet schedule & link metadata
    const selectedCourseTitle = Object.values(values).find((v) =>
      offerings.some((o) => o.title === v || String(v).includes(o.title))
    );
    const matchedCourse = offerings.find(
      (o) => o.title === selectedCourseTitle || String(selectedCourseTitle || '').includes(o.title)
    );

    const payload = {
      trackingId,
      formId: formSchema.id || 'default',
      formTitle: formSchema.title || 'Online Form',
      data: values,
      courseMeta: matchedCourse
        ? {
            id: matchedCourse.id || '',
            title: matchedCourse.title || '',
            deliveryMode: matchedCourse.deliveryMode || '',
            liveSchedule: matchedCourse.liveSchedule || '',
            meetingLink: matchedCourse.meetingLink || '',
            meetingPasscode: matchedCourse.meetingPasscode || '',
            communityLink: matchedCourse.communityLink || ''
          }
        : null,
      status: 'Pending',
      submittedAt: new Date().toISOString()
    };

    try {
      if (!isDemo && tenantId && isFirebaseConfigured()) {
        await addDoc(collection(db, 'tenants', tenantId, 'submissions'), {
          ...payload,
          createdAt: serverTimestamp()
        });

        // Non-blocking Auto-SMS Confirmation via Cloudflare Worker if enabled in Settings
        try {
          const intSnap = await getDoc(doc(db, 'tenants', tenantId, 'settings', 'integrations'));
          if (intSnap.exists()) {
            const intData = intSnap.data();
            const smsCfg = intData?.sms || {};
            if (smsCfg.enabled && smsCfg.autoSendOnFormSubmit && smsCfg.apiKey && intData?.workerGatewayUrl) {
              const phoneVal =
                values.phone ||
                values.guardianPhone ||
                values.mobile ||
                Object.entries(values).find(([k]) => k.toLowerCase().includes('phone'))?.[1];
              const nameVal =
                values.fullName || values.studentName || values.name || 'শিক্ষার্থী';
              if (phoneVal) {
                const msg = (smsCfg.formConfirmTemplate || 'ধন্যবাদ {name}! আপনার আবেদন ({trackingId}) জমা হয়েছে।')
                  .replace('{name}', nameVal)
                  .replace('{trackingId}', trackingId);
                sendGatewaySms({
                  workerUrl: intData.workerGatewayUrl,
                  provider: smsCfg.provider,
                  apiKey: smsCfg.apiKey,
                  senderId: smsCfg.senderId,
                  smsApiUrl: smsCfg.apiUrl,
                  to: phoneVal,
                  message: msg
                }).catch(() => {});
              }
            }
          }
        } catch {
          // Ignore SMS failure so form submission remains successful
        }
      } else {
        // Store locally in demo mode so users can test immediately
        const key = `demo_submissions_${tenantId || 'demo'}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        localStorage.setItem(key, JSON.stringify([payload, ...existing]));
      }

      setSubmittedReceipt(payload);
      setValues({});
      toast.success('আবেদন সফলভাবে জমা হয়েছে!');
    } catch (err) {
      console.error('Form submit error:', err);
      toast.error('ফর্ম জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedReceipt) {
    return (
      <div
        style={{
          background: '#ffffff',
          borderRadius: '18px',
          padding: '32px 24px',
          border: `2px solid ${accentColor}`,
          boxShadow: '0 20px 40px rgba(15,23,42,0.08)',
          textAlign: 'center',
          maxWidth: '640px',
          margin: '0 auto'
        }}
      >
        <MdCheckCircle size={56} color="#10b981" style={{ margin: '0 auto 12px' }} />
        <h3 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', marginBottom: '8px' }}>
          আবেদন সফলভাবে সম্পন্ন হয়েছে!
        </h3>
        <p style={{ color: '#475569', fontSize: '15px', marginBottom: '18px' }}>
          {formSchema.successMessage || 'আপনার তথ্য আমাদের কাছে পৌঁছেছে।'}
        </p>

        <div
          style={{
            background: '#f8fafc',
            border: '1px dashed #cbd5e1',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '20px',
            textAlign: 'left'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '14px' }}>
            <span style={{ color: '#64748b' }}>ট্র্যাকিং আইডি:</span>
            <strong style={{ color: accentColor }}>{submittedReceipt.trackingId}</strong>
          </div>
          {submittedReceipt.courseMeta?.liveSchedule && (
            <div style={{ background: '#eff6ff', color: '#1e40af', padding: '8px 10px', borderRadius: '8px', fontSize: '12.5px', fontWeight: 700, marginBottom: '10px' }}>
              🎥 {submittedReceipt.courseMeta.deliveryMode || 'Live Class'} ({submittedReceipt.courseMeta.liveSchedule}) — অ্যাপ্রুভ হওয়ার পর এই ট্র্যাকিং আইডি দিয়ে Zoom/Meet ক্লাস লিংক আনলক করতে পারবেন।
            </div>
          )}
          {Object.entries(submittedReceipt.data).map(([k, v]) => {
            if (!v || String(v).startsWith('http')) return null;
            const label = formSchema.fields.find((f) => f.id === k)?.label || k;
            return (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '13.5px', padding: '4px 0', borderTop: '1px solid #e2e8f0' }}>
                <span style={{ color: '#64748b' }}>{label}:</span>
                <strong style={{ color: '#0f172a', textAlign: 'right' }}>{String(v)}</strong>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              padding: '10px 18px',
              borderRadius: '10px',
              border: '1px solid #cbd5e1',
              background: '#fff',
              color: '#0f172a',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <MdPrint size={18} /> প্রিন্ট স্লিপ
          </button>
          <button
            type="button"
            onClick={() => setSubmittedReceipt(null)}
            style={{
              padding: '10px 20px',
              borderRadius: '10px',
              border: 'none',
              background: accentColor,
              color: '#fff',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            নতুন ফর্ম পূরণ করুন
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        background: '#ffffff',
        borderRadius: '20px',
        padding: '28px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 20px 50px rgba(15, 23, 42, 0.08)',
        maxWidth: '720px',
        margin: '0 auto'
      }}
    >
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '21px', fontWeight: 800, color: '#0f172a', marginBottom: '6px' }}>
          {formSchema.title}
        </h3>
        {paymentNote && (
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              color: '#1e40af',
              padding: '10px 14px',
              borderRadius: '10px',
              fontSize: '13.5px',
              fontWeight: 600,
              marginTop: '8px'
            }}
          >
            💡 {paymentNote}
          </div>
        )}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '16px'
        }}
      >
        {formSchema.fields.map((field) => {
          const isWide = field.type === 'textarea' || field.type === 'image';
          return (
            <div key={field.id} style={{ gridColumn: isWide ? '1 / -1' : 'auto' }}>
              <label
                style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#1e293b',
                  marginBottom: '6px'
                }}
              >
                {field.label} {field.required && <span style={{ color: '#ef4444' }}>*</span>}
              </label>

              {field.type === 'select' ? (() => {
                const isCourseField = field.id === 'courseName' || field.id === 'batch' || /কোর্স|ব্যাচ|course|batch/i.test(field.label || '');
                const dynamicOptions = isCourseField && offerings.length > 0
                  ? [...new Set([...offerings.map((o) => o.title).filter(Boolean), ...(field.options || [])])]
                  : (field.options || []);
                return (
                <select
                  value={values[field.id] || ''}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  required={field.required}
                  style={inputStyle}
                >
                  <option value="">-- নির্বাচন করুন --</option>
                  {dynamicOptions.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                  {preselectedItem && !dynamicOptions.includes(preselectedItem) && (
                    <option value={preselectedItem}>{preselectedItem}</option>
                  )}
                </select>
                );
              })() : field.type === 'textarea' ? (
                <textarea
                  rows={3}
                  value={values[field.id] || ''}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  required={field.required}
                  placeholder={field.placeholder || ''}
                  style={{ ...inputStyle, resize: 'vertical' }}
                />
              ) : field.type === 'image' ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '10px 16px',
                      borderRadius: '10px',
                      background: '#f1f5f9',
                      border: '1px dashed #94a3b8',
                      cursor: 'pointer',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      color: '#334155'
                    }}
                  >
                    <MdCloudUpload size={18} />
                    {uploadingField === field.id ? 'আপলোড হচ্ছে...' : 'ছবি সিলেক্ট করুন'}
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => handleImageUpload(field.id, e.target.files?.[0])}
                    />
                  </label>
                  {values[field.id] && (
                    <img
                      src={values[field.id]}
                      alt="Uploaded"
                      style={{ width: '52px', height: '52px', borderRadius: '10px', objectFit: 'cover', border: '1px solid #cbd5e1' }}
                    />
                  )}
                </div>
              ) : (
                <input
                  type={field.type || 'text'}
                  value={values[field.id] || ''}
                  onChange={(e) => handleChange(field.id, e.target.value)}
                  required={field.required}
                  placeholder={field.placeholder || ''}
                  style={inputStyle}
                />
              )}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={submitting || Boolean(uploadingField)}
        style={{
          marginTop: '22px',
          width: '100%',
          padding: '14px 24px',
          borderRadius: '12px',
          border: 'none',
          background: accentColor,
          color: '#ffffff',
          fontSize: '16px',
          fontWeight: 700,
          cursor: submitting ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          boxShadow: '0 8px 20px rgba(37, 99, 235, 0.25)'
        }}
      >
        <MdSend size={18} />
        {submitting ? 'সাবমিট হচ্ছে...' : formSchema.submitBtnText || 'সাবমিট করুন'}
      </button>
    </form>
  );
};

const inputStyle = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: '10px',
  border: '1.5px solid #cbd5e1',
  background: '#f8fafc',
  color: '#0f172a',
  fontSize: '14.5px',
  outline: 'none'
};

export default DynamicOnlineForm;
