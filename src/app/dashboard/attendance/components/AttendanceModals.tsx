'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  CalendarCheck, Fingerprint, UserCheck, Baby, Cpu, CheckCircle2, Sparkles, Sun, ShieldCheck,
} from 'lucide-react';
import { apiFetch, insertRecord, updateRecord } from '@/lib/client-api';
import { generateChurchCode } from '@/lib/church-utils';
import { TRADITION_META, ScopedTradition } from '@/lib/tradition';
import {
  getPreviousOrCurrentSabbathDate,
  getNextSabbathDate,
  getNextSundayDate,
  getFridayVespersForSabbath,
  getWeekdayMeta,
  formatIsoDate,
} from '@/lib/sabbath-calendar';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import { UltraModalShell } from '@/components/UltraModalShell';

const SERVICE_QUICK_PRESETS: Record<ScopedTradition, { name: string; type: string; time: string }[]> = {
  sabbath: [
    { name: 'Sabbath School Lesson Study', type: 'Sabbath School', time: '08:30' },
    { name: 'Sabbath Divine Service', type: 'Divine Service', time: '11:00' },
    { name: 'Adventist Youth (AY) Afternoon', type: 'AY / Youth Program', time: '14:30' },
    { name: 'Friday Sunset Vespers', type: 'Friday Vespers', time: '18:00' },
    { name: 'Wednesday Midweek Prayer', type: 'Midweek Prayer', time: '18:00' },
  ],
  sunday: [
    { name: 'Sunday Early Morning Service', type: 'First Service', time: '07:30' },
    { name: 'Sunday Combined Celebration', type: 'Sunday Service', time: '10:00' },
    { name: 'Ignite Youth Celebration', type: 'Youth', time: '14:00' },
    { name: 'Midweek Glory Hour', type: 'Midweek', time: '18:00' },
    { name: 'Friday Kesha Night Vigil', type: 'Kesha/Vigil', time: '22:00' },
  ],
};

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
  const { scopedTradition } = useChurchTradition();
  const [form, setForm] = useState({
    worship_tradition: scopedTradition as ScopedTradition,
    service_name: TRADITION_META[scopedTradition].defaultServiceName,
    service_type: TRADITION_META[scopedTradition].defaultServiceType,
    service_date: new Date().toISOString().slice(0, 10),
    start_time: scopedTradition === 'sabbath' ? '11:00' : '09:00',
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
      const t: ScopedTradition = initialData.worship_tradition === 'sunday' ? 'sunday' : 'sabbath';
      setForm({
        worship_tradition: t,
        service_name: initialData.service_name || TRADITION_META[t].defaultServiceName,
        service_type: initialData.service_type || TRADITION_META[t].defaultServiceType,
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
      const activeMeta = TRADITION_META[scopedTradition];
      const defaultDate = scopedTradition === 'sabbath' ? getPreviousOrCurrentSabbathDate() : getNextSundayDate();
      setForm({
        worship_tradition: scopedTradition,
        service_name: activeMeta.defaultServiceName,
        service_type: activeMeta.defaultServiceType,
        service_date: defaultDate,
        start_time: scopedTradition === 'sabbath' ? '11:00' : '09:00',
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
  }, [open, initialData, scopedTradition]);

  const liveTotal =
    Number(form.men_count || 0) +
    Number(form.women_count || 0) +
    Number(form.youth_count || 0) +
    Number(form.children_count || 0) +
    Number(form.visitors_count || 0);

  const activeMeta = TRADITION_META[form.worship_tradition];
  const presets = SERVICE_QUICK_PRESETS[form.worship_tradition];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        worship_tradition: form.worship_tradition,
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
        toast.success(`${payload.service_name} logged (${liveTotal} total attendance)`);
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
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      gradient={activeMeta.gradient}
      icon={<CalendarCheck className="w-5 h-5 text-amber-300" />}
      title={initialData ? 'Edit Worship Service Headcount' : `Log ${activeMeta.label} Service & Headcount`}
      subtitle={`${activeMeta.worshipDay} · Demographic Tally & Biometric Session Anchor`}
      badge={<span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-black text-amber-200">{liveTotal} Attendees</span>}
      footer={
        <>
          <span className="text-xs text-slate-500">Total Tally: <strong className="text-emerald-700 font-black">{liveTotal}</strong> · Decisions/Baptism Calls: <strong className="text-blue-700">{form.salvations_count}</strong></span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
            <button type="submit" form="service-ultra-form" disabled={saving} className="px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5" style={{ background: activeMeta.gradient }}>
              <CheckCircle2 className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Service Record'}
            </button>
          </div>
        </>
      }
    >
      <form id="service-ultra-form" onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
        {/* Tradition Toggle */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Worship Tradition Scope</span>
            <div className="flex gap-1.5">
              {([
                { id: 'sabbath', label: 'Sabbath Church', icon: Sparkles, active: 'bg-emerald-600 text-white' },
                { id: 'sunday', label: 'Sunday Church', icon: Sun, active: 'bg-blue-600 text-white' },
              ] as const).map((opt) => {
                const Icon = opt.icon;
                const isAct = form.worship_tradition === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const nextMeta = TRADITION_META[opt.id];
                      setForm((prev) => ({
                        ...prev,
                        worship_tradition: opt.id,
                        service_name: initialData ? prev.service_name : nextMeta.defaultServiceName,
                        service_type: nextMeta.defaultServiceType,
                        service_date: initialData
                          ? prev.service_date
                          : opt.id === 'sabbath'
                            ? getPreviousOrCurrentSabbathDate()
                            : getNextSundayDate(),
                      }));
                    }}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-black inline-flex items-center gap-1.5 transition ${
                      isAct ? `${opt.active} shadow` : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" /> {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, service_name: p.name, service_type: p.type, start_time: p.time }))}
                className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-[10px] font-bold text-slate-700"
              >
                + {p.type} ({p.time})
              </button>
            ))}
          </div>
        </div>

        {/* Service Details */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Service Name *</label>
              <input required value={form.service_name} onChange={(e) => setForm({ ...form, service_name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[10px] font-black text-slate-500 uppercase">Date &amp; Time *</label>
                {(() => {
                  const wm = getWeekdayMeta(form.service_date);
                  return (
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                      wm.isSabbath
                        ? 'bg-emerald-100 text-emerald-800'
                        : wm.isSunday
                          ? 'bg-blue-100 text-blue-800'
                          : wm.isFriday
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                    }`}>
                      {wm.isSabbath ? '✓ Exact Sabbath (Sat)' : wm.isSunday ? 'Sunday' : wm.label}
                    </span>
                  );
                })()}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input type="date" required value={form.service_date} onChange={(e) => setForm({ ...form, service_date: e.target.value })} className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-bold" />
                <input value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full px-2 py-2 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-mono font-bold text-center" />
              </div>
            </div>
            <div className="sm:col-span-3 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-400">Snap Date:</span>
              {[
                { lbl: `Current/Recent Sabbath (${getPreviousOrCurrentSabbathDate()})`, val: getPreviousOrCurrentSabbathDate() },
                { lbl: `Next Sabbath (${getNextSabbathDate()})`, val: getNextSabbathDate() },
                { lbl: `Fri Vespers (${getFridayVespersForSabbath(getNextSabbathDate())})`, val: getFridayVespersForSabbath(getNextSabbathDate()) },
                { lbl: `Sunday (${getNextSundayDate()})`, val: getNextSundayDate() },
                { lbl: 'Today', val: formatIsoDate(new Date()) },
              ].map((d) => (
                <button
                  key={d.lbl}
                  type="button"
                  onClick={() => setForm({ ...form, service_date: d.val })}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                    form.service_date === d.val
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50'
                  }`}
                >
                  {d.lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Service Classification</label>
            <div className="flex flex-wrap gap-1.5">
              {activeMeta.serviceTypes.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setForm({ ...form, service_type: st })}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                    form.service_type === st ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Preacher / Speaker</label>
              <input value={form.preacher} onChange={(e) => setForm({ ...form, preacher: e.target.value })} placeholder="Senior Pastor / Elder" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Sermon / Lesson Title</label>
              <input value={form.sermon_title} onChange={(e) => setForm({ ...form, sermon_title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </div>
          </div>
        </div>

        {/* Demographic Tally Strip */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5 p-4 rounded-2xl bg-[#f5f8fd] border border-blue-100">
          {[
            ['men_count', 'Men'],
            ['women_count', 'Women'],
            ['youth_count', 'Youth'],
            ['children_count', 'Children'],
            ['visitors_count', 'Visitors'],
            ['salvations_count', 'Decisions'],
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

        <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Liturgy notes, special announcements, baptism appeals..." className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs" />
      </form>
    </UltraModalShell>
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
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-lg"
      gradient="linear-gradient(120deg, #041d29 0%, #4f46e5 55%, #10b981 100%)"
      icon={<Fingerprint className="w-6 h-6 text-emerald-300" />}
      title="Enroll Member Biometric"
      subtitle="Windows Hello, Fingerprint, Face ID, or ZKTeco Scanner PIN"
    >
      <form onSubmit={handleEnroll} className="p-6 space-y-4 bg-white">
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Select Congregation Member *</label>
          <select required value={memberId} onChange={(e) => setMemberId(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-semibold">
            <option value="">Choose member...</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.first_name} {m.last_name} ({m.member_number})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Biometric Mode</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'WebAuthn Passkey', label: 'Passkey / Windows Hello' },
              { id: 'Fingerprint', label: 'ZKTeco Fingerprint' },
              { id: 'Face ID', label: 'Wall Face Terminal' },
              { id: 'USB ZK9500', label: 'USB Desk Scanner' },
            ].map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setBioType(mode.id)}
                className={`p-2 rounded-xl border text-[11px] font-bold text-left transition ${
                  bioType === mode.id ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Scanner User PIN / ID</label>
          <input value={deviceUserId} onChange={(e) => setDeviceUserId(e.target.value)} placeholder="Auto (uses Member Number if blank)" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
          <button type="submit" disabled={busy} className="px-6 py-2.5 rounded-xl text-white text-xs font-black" style={{ background: 'linear-gradient(95deg, #2563eb 0%, #059669 100%)' }}>
            {busy ? 'Enrolling...' : 'Scan & Enroll Biometric'}
          </button>
        </div>
      </form>
    </UltraModalShell>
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
        marked_by: 'Deacon / Usher Desk',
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
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
      gradient="linear-gradient(120deg, #071b45, #2563eb)"
      icon={<UserCheck className="w-5 h-5 text-amber-300" />}
      title="Member Service Check-In"
      subtitle="Mark member present on selected worship service"
    >
      <form onSubmit={submit} className="p-6 space-y-3 bg-white">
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
    </UltraModalShell>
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
  const { scopedTradition, meta } = useChurchTradition();
  const [form, setForm] = useState({
    child_name: '',
    age_class: TRADITION_META[scopedTradition].childrenAgeClasses[2] || 'Primary (6-9)',
    parent_name: '',
    parent_phone: '',
    security_tag_code: '',
    allergies_notes: '',
    worship_tradition: scopedTradition,
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      const m = TRADITION_META[scopedTradition];
      setForm({
        child_name: '',
        age_class: m.childrenAgeClasses[Math.min(2, m.childrenAgeClasses.length - 1)],
        parent_name: '',
        parent_phone: '',
        security_tag_code: `KIDS-${Math.floor(100 + Math.random() * 900)}`,
        allergies_notes: '',
        worship_tradition: scopedTradition,
      });
    }
  }, [open, scopedTradition]);

  const ageClasses = TRADITION_META[form.worship_tradition].childrenAgeClasses;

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
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-lg"
      gradient="linear-gradient(120deg, #b45309 0%, #f59e0b 65%, #059669 100%)"
      icon={<Baby className="w-5 h-5 text-white" />}
      title={`${meta.childrenProgramLabel} Check-In`}
      subtitle="Safety Security Tag & Parent Contact Guardian Lock"
      badge={<span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-mono font-black">{form.security_tag_code}</span>}
    >
      <form onSubmit={submit} className="p-6 space-y-3.5 bg-white">
        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'sabbath' as const, label: '🕯️ Sabbath School' },
            { id: 'sunday' as const, label: '⛪ Sunday School' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setForm({ ...form, worship_tradition: opt.id, age_class: TRADITION_META[opt.id].childrenAgeClasses[0] })}
              className={`py-2 rounded-xl border text-xs font-black ${form.worship_tradition === opt.id ? 'border-amber-500 bg-amber-50 text-amber-900' : 'border-slate-200 bg-slate-50 text-slate-600'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <input required value={form.child_name} onChange={(e) => setForm({ ...form, child_name: e.target.value })} placeholder="Child Full Name *" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" />

        <div>
          <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Division / Age Class</label>
          <div className="flex flex-wrap gap-1.5">
            {ageClasses.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setForm({ ...form, age_class: c })}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                  form.age_class === c ? 'bg-amber-600 text-white border-amber-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <input required value={form.parent_name} onChange={(e) => setForm({ ...form, parent_name: e.target.value })} placeholder="Parent / Guardian Name *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          <input required value={form.parent_phone} onChange={(e) => setForm({ ...form, parent_phone: e.target.value })} placeholder="Parent Phone *" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <input value={form.security_tag_code} onChange={(e) => setForm({ ...form, security_tag_code: e.target.value })} placeholder="Security Tag Code" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono font-bold" />
          <input value={form.allergies_notes} onChange={(e) => setForm({ ...form, allergies_notes: e.target.value })} placeholder="Allergies / Care Notes" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
          <button type="submit" disabled={busy} className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black inline-flex items-center gap-1">
            <ShieldCheck className="w-4 h-4" /> {busy ? 'Checking In...' : 'Issue Tag & Check In'}
          </button>
        </div>
      </form>
    </UltraModalShell>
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
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-md"
      gradient="linear-gradient(120deg, #071b45, #4f46e5)"
      icon={<Cpu className="w-5 h-5 text-amber-300" />}
      title="Register Biometric Device"
      subtitle="Hardware Push Bridge for ZKTeco / Hikvision"
    >
      <form onSubmit={submit} className="p-6 space-y-3 bg-white">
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
    </UltraModalShell>
  );
}
