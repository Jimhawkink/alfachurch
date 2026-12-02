'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  X, CalendarCheck, Fingerprint, UserCheck, Baby, Cpu, CheckCircle2,
} from 'lucide-react';
import { apiFetch, insertRecord, updateRecord } from '@/lib/client-api';
import { generateChurchCode } from '@/lib/church-utils';

export function ServiceFormModal({
  open,
  onClose,
  initialData,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialData: any | null;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    service_name: 'Sunday Combined Celebration',
    service_type: 'Sunday Service',
    service_date: new Date().toISOString().slice(0, 10),
    start_time: '09:00',
    preacher: '',
    sermon_title: '',
    scripture_text: '',
    men_count: '0',
    women_count: '0',
    youth_count: '0',
    children_count: '0',
    visitors_count: '0',
    salvations_count: '0',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        service_name: initialData.service_name || 'Sunday Combined Celebration',
        service_type: initialData.service_type || 'Sunday Service',
        service_date: initialData.service_date || new Date().toISOString().slice(0, 10),
        start_time: initialData.start_time || '09:00',
        preacher: initialData.preacher || '',
        sermon_title: initialData.sermon_title || '',
        scripture_text: initialData.scripture_text || '',
        men_count: String(initialData.men_count ?? 0),
        women_count: String(initialData.women_count ?? 0),
        youth_count: String(initialData.youth_count ?? 0),
        children_count: String(initialData.children_count ?? 0),
        visitors_count: String(initialData.visitors_count ?? 0),
        salvations_count: String(initialData.salvations_count ?? 0),
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        service_name: 'Sunday Combined Celebration',
        service_type: 'Sunday Service',
        service_date: new Date().toISOString().slice(0, 10),
        start_time: '09:00',
        preacher: '',
        sermon_title: '',
        scripture_text: '',
        men_count: '0',
        women_count: '0',
        youth_count: '0',
        children_count: '0',
        visitors_count: '0',
        salvations_count: '0',
        notes: '',
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const liveTotal =
    Number(form.men_count || 0) +
    Number(form.women_count || 0) +
    Number(form.youth_count || 0) +
    Number(form.children_count || 0) +
    Number(form.visitors_count || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        service_name: form.service_name.trim(),
        service_type: form.service_type,
        service_date: form.service_date,
        start_time: form.start_time,
        preacher: form.preacher.trim() || null,
        sermon_title: form.sermon_title.trim() || null,
        scripture_text: form.scripture_text.trim() || null,
        men_count: Number(form.men_count || 0),
        women_count: Number(form.women_count || 0),
        youth_count: Number(form.youth_count || 0),
        children_count: Number(form.children_count || 0),
        visitors_count: Number(form.visitors_count || 0),
        salvations_count: Number(form.salvations_count || 0),
        notes: form.notes.trim() || null,
      };
      if (initialData?.id) {
        await updateRecord('services_church', initialData.id, payload);
        toast.success('Service attendance updated');
      } else {
        await insertRecord('services_church', payload);
        toast.success(`Service logged (${liveTotal} total attendance)`);
      }
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white/80 shadow-2xl w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(120deg, #071b45 0%, #2563eb 55%, #059669 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-black">{initialData ? 'Edit Service Headcount' : 'Log Service Attendance & Salvations'}</h2>
              <p className="text-[11px] text-emerald-100">Live Computed Total: <strong className="text-amber-300">{liveTotal} attendees</strong></p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Service Name *</label>
            <input required value={form.service_name} onChange={(e) => setForm({ ...form, service_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Service Type</label>
            <select value={form.service_type} onChange={(e) => setForm({ ...form, service_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              {['Sunday Service', 'Midweek', 'Youth', 'Kesha/Vigil', 'Revival', 'Special'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Service Date *</label>
            <input type="date" required value={form.service_date} onChange={(e) => setForm({ ...form, service_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Start Time</label>
            <input value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Preacher</label>
            <input value={form.preacher} onChange={(e) => setForm({ ...form, preacher: e.target.value })} placeholder="Rev. Dr. Samuel Kamau" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Sermon Title</label>
            <input value={form.sermon_title} onChange={(e) => setForm({ ...form, sermon_title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2 grid grid-cols-3 sm:grid-cols-6 gap-2.5 p-3.5 rounded-2xl bg-[#f5f8fd] border border-blue-100">
            {[
              ['men_count', 'Men'],
              ['women_count', 'Women'],
              ['youth_count', 'Youth'],
              ['children_count', 'Children'],
              ['visitors_count', 'Visitors'],
              ['salvations_count', 'Salvations'],
            ].map(([k, lbl]) => (
              <div key={k}>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">{lbl}</label>
                <input
                  type="number"
                  min={0}
                  value={(form as any)[k]}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-black text-center"
                />
              </div>
            ))}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-white text-xs font-black" style={{ background: 'linear-gradient(95deg, #1d4ed8 0%, #059669 100%)' }}>
              {saving ? 'Saving...' : 'Save Service Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BiometricEnrollModal({
  open,
  onClose,
  members,
  onEnrolled,
}: {
  open: boolean;
  onClose: () => void;
  members: any[];
  onEnrolled: () => Promise<void>;
}) {
  const [memberId, setMemberId] = useState('');
  const [bioType, setBioType] = useState('WebAuthn Passkey');
  const [deviceUserId, setDeviceUserId] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const toBase64Url = (buf: ArrayBuffer) => {
    const bytes = new Uint8Array(buf);
    let str = '';
    bytes.forEach((b) => { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId) {
      toast.error('Select a member to enroll');
      return;
    }
    const member = members.find((m) => String(m.id) === memberId);
    if (!member) return;

    setBusy(true);
    try {
      let credentialId = `BIO-${member.id}-${Date.now()}`;

      // Real Browser WebAuthn Fingerprint / Windows Hello / Touch ID enrollment if selected & supported
      if (bioType === 'WebAuthn Passkey' && typeof window !== 'undefined' && window.PublicKeyCredential && navigator.credentials?.create) {
        try {
          const challenge = new Uint8Array(32);
          crypto.getRandomValues(challenge);
          const userIdBytes = new TextEncoder().encode(String(member.member_number || member.id));
          const cred = (await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: 'AlphaChurch Sanctuary', id: window.location.hostname },
              user: {
                id: userIdBytes,
                name: member.member_number || `member-${member.id}`,
                displayName: `${member.first_name} ${member.last_name}`,
              },
              pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
              authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'preferred',
                residentKey: 'preferred',
              },
              timeout: 45000,
            },
          })) as PublicKeyCredential | null;
          if (cred?.rawId) {
            credentialId = toBase64Url(cred.rawId);
          }
        } catch {
          // Device without platform biometric authenticator — fallback to deterministic kiosk credential ID
          toast('Device passkey prompt skipped — saving Kiosk Biometric Template ID', { icon: 'ℹ️' });
        }
      }

      await apiFetch('/api/church/biometric/enroll', {
        method: 'POST',
        body: JSON.stringify({
          member_id: Number(memberId),
          biometric_type: bioType,
          credential_id: credentialId,
          device_user_id: deviceUserId.trim() || member.member_number || String(member.id),
        }),
      });
      toast.success(`${member.first_name} ${member.last_name} enrolled for Biometric Attendance!`);
      await onEnrolled();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Biometric enrollment failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white shadow-2xl w-full max-w-lg overflow-hidden">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(120deg, #041d29 0%, #4f46e5 55%, #10b981 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Fingerprint className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-base font-black">Enroll Member Biometric</h2>
              <p className="text-[11px] text-emerald-100">Windows Hello, Fingerprint, Face ID, or ZKTeco Scanner PIN</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={handleEnroll} className="p-6 space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Select Congregation Member *</label>
            <select required value={memberId} onChange={(e) => setMemberId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold">
              <option value="">Choose member...</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.member_number})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Biometric Mode</label>
            <select value={bioType} onChange={(e) => setBioType(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold">
              <option value="WebAuthn Passkey">WebAuthn Passkey (Fingerprint / Face ID / Windows Hello)</option>
              <option value="Fingerprint">ZKTeco / Hardware Fingerprint Scanner</option>
              <option value="Face ID">Wall Face Recognition Terminal</option>
              <option value="USB ZK9500">USB Desk Scanner (ZK9500)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Scanner User PIN / ID (for ZKTeco / Hardware)</label>
            <input value={deviceUserId} onChange={(e) => setDeviceUserId(e.target.value)} placeholder="Auto (uses Member Number if blank)" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={busy} className="px-6 py-2.5 rounded-xl text-white text-xs font-black" style={{ background: 'linear-gradient(95deg, #2563eb 0%, #059669 100%)' }}>
              {busy ? 'Enrolling...' : 'Scan & Enroll Biometric'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function QuickMemberCheckInModal({
  open,
  onClose,
  members,
  services,
  onCheckedIn,
}: {
  open: boolean;
  onClose: () => void;
  members: any[];
  services: any[];
  onCheckedIn: () => Promise<void>;
}) {
  const [memberId, setMemberId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [status, setStatus] = useState('Present');
  const [method, setMethod] = useState('Manual');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && services[0] && !serviceId) setServiceId(String(services[0].id));
  }, [open, services, serviceId]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberId || !serviceId) return;
    setBusy(true);
    try {
      const svc = services.find((s) => String(s.id) === serviceId);
      await insertRecord('attendance_church', {
        service_id: Number(serviceId),
        member_id: Number(memberId),
        attendance_date: svc?.service_date || new Date().toISOString().slice(0, 10),
        status,
        check_in_method: method,
        marked_by: 'Usher Desk',
      });
      toast.success('Member attendance recorded');
      await onCheckedIn();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2"><UserCheck className="w-5 h-5 text-blue-600" /> Member Service Check-In</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <select required value={serviceId} onChange={(e) => setServiceId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="">Select Service...</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.service_name} ({s.service_date})</option>)}
          </select>
          <select required value={memberId} onChange={(e) => setMemberId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white">
            <option value="">Select Member...</option>
            {members.map((m) => <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.member_number})</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              {['Present', 'Online', 'Excused', 'Absent'].map((st) => <option key={st}>{st}</option>)}
            </select>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              {['Manual', 'QR', 'Mobile', 'Biometric'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">Check In</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SundaySchoolModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    child_name: '',
    age_class: 'Ages 6-9 (Explorers)',
    parent_name: '',
    parent_phone: '',
    security_tag_code: '',
    allergies_notes: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        child_name: '',
        age_class: 'Ages 6-9 (Explorers)',
        parent_name: '',
        parent_phone: '',
        security_tag_code: `KIDS-${Math.floor(100 + Math.random() * 900)}`,
        allergies_notes: '',
      });
    }
  }, [open]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await insertRecord('sunday_school_church', {
        ...form,
        checked_in: true,
        last_check_in: new Date().toISOString(),
      });
      toast.success(`Child checked in (Security Tag: ${form.security_tag_code})`);
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2"><Baby className="w-5 h-5 text-amber-600" /> Sunday School Child Check-In</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input required value={form.child_name} onChange={(e) => setForm({ ...form, child_name: e.target.value })} placeholder="Child Full Name *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <select value={form.age_class} onChange={(e) => setForm({ ...form, age_class: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
            {['Nursery (0-3)', 'Beginners (4-5)', 'Ages 6-9 (Explorers)', 'Pre-Teens (10-12)'].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input required value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} placeholder="Parent / Guardian Name *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required value={form.parent_phone} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} placeholder="Parent Phone *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input value={form.security_tag_code} onChange={(e) => setForm({ ...form, security_tag_code: e.target.value })} placeholder="Security Tag Code" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono font-bold" />
          <input value={form.allergies_notes} onChange={(e) => setForm({ ...form, allergies_notes: e.target.value })} placeholder="Allergies / Special Notes" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold">Issue Tag &amp; Check In</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function DeviceRegisterModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    device_name: '',
    device_model: 'ZKTeco F18 / Push Scanner',
    serial_number: '',
    location: 'Main Sanctuary Entrance',
    api_key: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        device_name: '',
        device_model: 'ZKTeco F18 / Push Scanner',
        serial_number: generateChurchCode('DEV'),
        location: 'Main Sanctuary Entrance',
        api_key: `ch_bio_${Math.random().toString(36).slice(2, 14)}`,
      });
    }
  }, [open]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await insertRecord('biometric_devices_church', { ...form, status: 'Active' });
      toast.success('Biometric scanner registered!');
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2"><Cpu className="w-5 h-5 text-indigo-600" /> Register Biometric Device</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <input required value={form.device_name} onChange={(e) => setForm({ ...form, device_name: e.target.value })} placeholder="Device Name (e.g. Gate 1 Scanner) *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input value={form.device_model} onChange={(e) => setForm({ ...form, device_model: e.target.value })} placeholder="Model (ZKTeco F18, ZK9500, Hikvision)" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input value={form.serial_number} onChange={(e) => setForm({ ...form, serial_number: e.target.value })} placeholder="Serial Number" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono" />
          <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Location" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input value={form.api_key} onChange={(e) => setForm({ ...form, api_key: e.target.value })} placeholder="X-API-Key" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono font-bold" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={busy} className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Register</button>
          </div>
        </form>
      </div>
    </div>
  );
}
