import React, { useState, useEffect } from 'react';
import { collection, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import { getPresetTemplate } from '../../data/presets';
import { toast } from 'react-hot-toast';
import * as XLSX from 'xlsx';
import { MdAdd, MdDelete, MdDownload, MdSave, MdAssignment, MdListAlt, MdCheckCircle } from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';

const ClientFormsManager = () => {
  const { userProfile } = useAuth();
  const tenantId = userProfile?.tenantId || 'demo-course';

  const [tab, setTab] = useState('submissions'); // submissions | builder
  const [submissions, setSubmissions] = useState([]);
  const [forms, setForms] = useState([]);
  const [selectedForm, setSelectedForm] = useState(null);
  const [offerings, setOfferings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, [tenantId]);

  async function loadData() {
    const tpl = getPresetTemplate(userProfile?.preset || 'course');
    if (!isFirebaseConfigured()) {
      const subs = JSON.parse(localStorage.getItem(`demo_submissions_${tenantId}`) || '[]');
      const localForms = JSON.parse(localStorage.getItem(`demo_forms_${tenantId}`) || 'null') || tpl.forms;
      const localSite = JSON.parse(localStorage.getItem(`demo_site_${tenantId}`) || 'null') || tpl.site;
      setSubmissions(subs);
      setForms(localForms);
      setOfferings(localSite?.offeringsSection?.items || []);
      setSelectedForm(localForms[0] || null);
      return;
    }

    try {
      const [subSnap, formsSnap, siteSnap] = await Promise.all([
        getDocs(query(collection(db, 'tenants', tenantId, 'submissions'), orderBy('submittedAt', 'desc'))),
        getDocs(collection(db, 'tenants', tenantId, 'forms')),
        getDoc(doc(db, 'tenants', tenantId, 'settings', 'site'))
      ]);
      setSubmissions(subSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
      const fList = formsSnap.empty ? tpl.forms : formsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setForms(fList);
      setOfferings(siteSnap.exists() ? siteSnap.data()?.offeringsSection?.items || [] : []);
      setSelectedForm(fList[0] || null);
    } catch (err) {
      console.error('Forms load error:', err);
    }
  }

  const updateSubmissionStatus = async (subId, nextStatus) => {
    try {
      if (!isFirebaseConfigured()) {
        const updated = submissions.map((s) => (s.trackingId === subId || s.id === subId ? { ...s, status: nextStatus } : s));
        setSubmissions(updated);
        localStorage.setItem(`demo_submissions_${tenantId}`, JSON.stringify(updated));
        toast.success('স্ট্যাটাস আপডেট হয়েছে!');
        return;
      }
      await updateDoc(doc(db, 'tenants', tenantId, 'submissions', subId), { status: nextStatus });
      setSubmissions((prev) => prev.map((s) => (s.id === subId ? { ...s, status: nextStatus } : s)));
      toast.success('স্ট্যাটাস আপডেট হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteSubmission = async (subId) => {
    if (!window.confirm('এই আবেদনটি মুছে ফেলতে চান?')) return;
    try {
      if (isFirebaseConfigured()) {
        await deleteDoc(doc(db, 'tenants', tenantId, 'submissions', subId));
      }
      const next = submissions.filter((s) => (s.id || s.trackingId) !== subId);
      setSubmissions(next);
      if (!isFirebaseConfigured()) {
        localStorage.setItem(`demo_submissions_${tenantId}`, JSON.stringify(next));
      }
      toast.success('আবেদন মুছে ফেলা হয়েছে।');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const exportExcel = () => {
    if (!submissions.length) {
      toast.error('এক্সপোর্ট করার মতো কোনো ডাটা নেই।');
      return;
    }
    const rows = submissions.map((s) => ({
      TrackingID: s.trackingId,
      Form: s.formTitle,
      Status: s.status || 'Pending',
      SubmittedAt: s.submittedAt,
      ...(s.data || {})
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Submissions');
    XLSX.writeFile(wb, `${tenantId}_form_submissions.xlsx`);
  };

  const saveFormSchema = async () => {
    if (!selectedForm) return;
    setSaving(true);
    try {
      const formId = selectedForm.id || `form-${Date.now()}`;
      const payload = { ...selectedForm, id: formId, updatedAt: new Date().toISOString() };
      const nextList = forms.some((f) => f.id === formId)
        ? forms.map((f) => (f.id === formId ? payload : f))
        : [...forms, payload];

      if (!isFirebaseConfigured()) {
        localStorage.setItem(`demo_forms_${tenantId}`, JSON.stringify(nextList));
        setForms(nextList);
        toast.success('ডেমো ফর্ম সেভ হয়েছে!');
        return;
      }

      await setDoc(doc(db, 'tenants', tenantId, 'forms', formId), payload);
      setForms(nextList);
      toast.success('✅ অনলাইন ফর্ম সেভ হয়েছে!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredSubs =
    statusFilter === 'All'
      ? submissions
      : submissions.filter((s) => (s.status || 'Pending') === statusFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ background: '#fff', padding: '14px 18px', borderRadius: '14px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setTab('submissions')}
            style={tabBtn(tab === 'submissions')}
          >
            <MdListAlt size={18} /> প্রাপ্ত আবেদন ({submissions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('builder')}
            style={tabBtn(tab === 'builder')}
          >
            <MdAssignment size={18} /> ফর্ম বিল্ডার ({forms.length})
          </button>
        </div>

        {tab === 'submissions' && (
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '9px', border: '1px solid #cbd5e1', fontWeight: 700 }}
            >
              <option value="All">সকল স্ট্যাটাস</option>
              <option value="Pending">Pending</option>
              <option value="Contacted">Contacted</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
            <button
              type="button"
              onClick={exportExcel}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#059669', color: '#fff', border: 'none', padding: '9px 16px', borderRadius: '9px', fontWeight: 700, cursor: 'pointer' }}
            >
              <MdDownload size={18} /> Excel ডাউনলোড
            </button>
          </div>
        )}
      </div>

      {tab === 'submissions' ? (
        <div style={{ background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0', overflowX: 'auto' }}>
          {filteredSubs.length === 0 ? (
            <p style={{ padding: '26px', color: '#64748b' }}>এখনো কোনো ফর্ম সাবমিশন পাওয়া যায়নি।</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
              <thead>
                <tr style={{ background: '#f8fafc', textAlign: 'left' }}>
                  <th style={th}>ট্র্যাকিং আইডি</th>
                  <th style={th}>ফর্মের নাম</th>
                  <th style={th}>আবেদনকারীর তথ্য</th>
                  <th style={th}>স্ট্যাটাস</th>
                  <th style={th}>অ্যাকশন</th>
                </tr>
              </thead>
              <tbody>
                {filteredSubs.map((s) => {
                  const sid = s.id || s.trackingId;
                  return (
                    <tr key={sid} style={{ borderTop: '1px solid #e2e8f0' }}>
                      <td style={td}>
                        <strong>{s.trackingId}</strong>
                        <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                          {s.submittedAt ? new Date(s.submittedAt).toLocaleString('bn-BD') : ''}
                        </div>
                      </td>
                      <td style={td}>{s.formTitle}</td>
                      <td style={td}>
                        {Object.entries(s.data || {}).map(([k, v]) =>
                          v ? (
                            <div key={k} style={{ marginBottom: '2px' }}>
                              <span style={{ color: '#64748b' }}>{k}:</span>{' '}
                              {String(v).startsWith('http') ? (
                                <a href={v} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 700 }}>
                                  ছবি দেখুন
                                </a>
                              ) : (
                                <strong>{String(v)}</strong>
                              )}
                            </div>
                          ) : null
                        )}
                      </td>
                      <td style={td}>
                        <select
                          value={s.status || 'Pending'}
                          onChange={(e) => updateSubmissionStatus(sid, e.target.value)}
                          style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                        >
                          <option value="Pending">Pending</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Approved">Approved</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                      </td>
                      <td style={td}>
                        {(() => {
                          const phoneVal =
                            s.data?.phone ||
                            s.data?.guardianPhone ||
                            s.data?.mobile ||
                            Object.entries(s.data || {}).find(([k]) => k.toLowerCase().includes('phone'))?.[1] ||
                            '';
                          const cleanDigits = String(phoneVal).replace(/[^0-9]/g, '');
                          const waPhone = cleanDigits.startsWith('88') ? cleanDigits : cleanDigits ? `88${cleanDigits}` : '';
                          const selectedTitle = Object.values(s.data || {}).find((v) =>
                            offerings.some((o) => o.title === v || String(v).includes(o.title))
                          );
                          const course = offerings.find((o) => o.title === selectedTitle) || s.courseMeta || {};
                          const studentName = s.data?.fullName || s.data?.studentName || 'শিক্ষার্থী';
                          const waMessage = encodeURIComponent(
                            `অভিনন্দন ${studentName}! 🎉\nআপনার এনরোলমেন্ট (${s.trackingId}) Approved হয়েছে।\nকোর্স: ${course.title || s.formTitle}\n${course.liveSchedule ? `সময়সূচি: ${course.liveSchedule}\n` : ''}${course.meetingLink ? `ক্লাস লিংক (Zoom/Meet): ${course.meetingLink}\n` : ''}${course.meetingPasscode ? `পাসকোড: ${course.meetingPasscode}\n` : ''}${course.communityLink ? `গ্রুপ লিংক: ${course.communityLink}` : ''}`
                          );

                          return (
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              {s.status !== 'Approved' && (
                                <button
                                  type="button"
                                  onClick={() => updateSubmissionStatus(sid, 'Approved')}
                                  title="Approve ও ক্লাস লিংক আনলক করুন"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', background: '#dcfce7', color: '#15803d', border: 'none', fontWeight: 700, fontSize: '12px', cursor: 'pointer' }}
                                >
                                  <MdCheckCircle size={15} /> Approve
                                </button>
                              )}
                              {waPhone && (
                                <a
                                  href={`https://wa.me/${waPhone}?text=${waMessage}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="WhatsApp-এ Zoom/Meet ক্লাস লিংক পাঠান"
                                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', background: '#25d366', color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: '12px' }}
                                >
                                  <FaWhatsapp size={14} /> ক্লাস লিংক
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => deleteSubmission(sid)}
                                style={{ padding: '6px 10px', borderRadius: '8px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer' }}
                              >
                                <MdDelete size={16} />
                              </button>
                            </div>
                          );
                        })()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div style={{ background: '#fff', borderRadius: '16px', padding: '22px', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {forms.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedForm(f)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '9px',
                    border: '1px solid #cbd5e1',
                    background: selectedForm?.id === f.id ? '#0f172a' : '#f8fafc',
                    color: selectedForm?.id === f.id ? '#fff' : '#0f172a',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {f.title}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  setSelectedForm({
                    id: `form-${Date.now()}`,
                    title: 'নতুন অনলাইন ফর্ম',
                    submitBtnText: 'আবেদন জমা দিন',
                    successMessage: 'ধন্যবাদ! আপনার আবেদন জমা হয়েছে।',
                    fields: [
                      { id: 'name', label: 'পূর্ণ নাম', type: 'text', required: true, placeholder: 'আপনার নাম' },
                      { id: 'phone', label: 'মোবাইল নম্বর', type: 'tel', required: true, placeholder: '017XXXXXXXX' }
                    ]
                  })
                }
                style={{ padding: '7px 14px', borderRadius: '9px', border: '1px dashed #2563eb', background: '#eff6ff', color: '#1d4ed8', fontWeight: 700, cursor: 'pointer' }}
              >
                + নতুন ফর্ম তৈরি
              </button>
            </div>

            <button
              type="button"
              onClick={saveFormSchema}
              disabled={saving}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#059669', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer' }}
            >
              <MdSave size={18} /> {saving ? 'সেভ হচ্ছে...' : 'ফর্ম সেভ করুন'}
            </button>
          </div>

          {selectedForm && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                <div>
                  <label style={lbl}>ফর্মের শিরোনাম</label>
                  <input style={inp} value={selectedForm.title} onChange={(e) => setSelectedForm({ ...selectedForm, title: e.target.value })} />
                </div>
                <div>
                  <label style={lbl}>সাবমিট বাটন টেক্সট</label>
                  <input style={inp} value={selectedForm.submitBtnText} onChange={(e) => setSelectedForm({ ...selectedForm, submitBtnText: e.target.value })} />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={lbl}>সাবমিট হওয়ার পর ধন্যবাদ মেসেজ</label>
                  <input style={inp} value={selectedForm.successMessage} onChange={(e) => setSelectedForm({ ...selectedForm, successMessage: e.target.value })} />
                </div>
              </div>

              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <h4 style={{ fontWeight: 800 }}>ফর্মের ফিল্ডসমূহ</h4>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedForm({
                        ...selectedForm,
                        fields: [
                          ...(selectedForm.fields || []),
                          { id: `field_${Date.now()}`, label: 'নতুন ফিল্ড', type: 'text', required: false, placeholder: '' }
                        ]
                      })
                    }
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', background: '#2563eb', color: '#fff', border: 'none', padding: '7px 13px', borderRadius: '8px', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
                  >
                    <MdAdd /> ফিল্ড যোগ করুন
                  </button>
                </div>

                {(selectedForm.fields || []).map((fld, idx) => (
                  <div key={fld.id || idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr auto auto', gap: '8px', alignItems: 'center', marginBottom: '8px', background: '#f8fafc', padding: '10px', borderRadius: '10px' }}>
                    <input
                      style={inp}
                      placeholder="ফিল্ড লেবেল"
                      value={fld.label}
                      onChange={(e) => {
                        const arr = [...selectedForm.fields];
                        arr[idx] = { ...arr[idx], label: e.target.value };
                        setSelectedForm({ ...selectedForm, fields: arr });
                      }}
                    />
                    <select
                      style={inp}
                      value={fld.type}
                      onChange={(e) => {
                        const arr = [...selectedForm.fields];
                        arr[idx] = { ...arr[idx], type: e.target.value };
                        setSelectedForm({ ...selectedForm, fields: arr });
                      }}
                    >
                      <option value="text">Text</option>
                      <option value="tel">Phone</option>
                      <option value="email">Email</option>
                      <option value="date">Date</option>
                      <option value="select">Dropdown Select</option>
                      <option value="textarea">Textarea</option>
                      <option value="image">Photo Upload (Cloudinary)</option>
                    </select>
                    {fld.type === 'select' ? (
                      <input
                        style={inp}
                        placeholder="কমা দিয়ে অপশন (A, B, C)"
                        value={(fld.options || []).join(', ')}
                        onChange={(e) => {
                          const arr = [...selectedForm.fields];
                          arr[idx] = { ...arr[idx], options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) };
                          setSelectedForm({ ...selectedForm, fields: arr });
                        }}
                      />
                    ) : (
                      <input
                        style={inp}
                        placeholder="Placeholder"
                        value={fld.placeholder || ''}
                        onChange={(e) => {
                          const arr = [...selectedForm.fields];
                          arr[idx] = { ...arr[idx], placeholder: e.target.value };
                          setSelectedForm({ ...selectedForm, fields: arr });
                        }}
                      />
                    )}
                    <label style={{ fontSize: '12.5px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(fld.required)}
                        onChange={(e) => {
                          const arr = [...selectedForm.fields];
                          arr[idx] = { ...arr[idx], required: e.target.checked };
                          setSelectedForm({ ...selectedForm, fields: arr });
                        }}
                      />
                      Required
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const arr = selectedForm.fields.filter((_, i) => i !== idx);
                        setSelectedForm({ ...selectedForm, fields: arr });
                      }}
                      style={{ background: '#fee2e2', color: '#dc2626', border: 'none', padding: '8px', borderRadius: '8px', cursor: 'pointer' }}
                    >
                      <MdDelete size={17} />
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

const tabBtn = (active) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '9px 15px',
  borderRadius: '10px',
  border: 'none',
  background: active ? '#2563eb' : '#f1f5f9',
  color: active ? '#fff' : '#334155',
  fontWeight: 700,
  cursor: 'pointer'
});
const th = { padding: '11px 14px', color: '#475569', fontWeight: 700 };
const td = { padding: '11px 14px', verticalAlign: 'top' };
const lbl = { display: 'block', fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '5px' };
const inp = { width: '100%', padding: '9px 11px', borderRadius: '8px', border: '1.5px solid #cbd5e1', fontSize: '13.5px' };

export default ClientFormsManager;
