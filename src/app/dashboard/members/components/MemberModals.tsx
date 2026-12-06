'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  X, UserPlus, Sparkles, ShieldCheck, Heart, Phone, Mail, MapPin,
  Award, CreditCard, Send, Upload, Printer, Edit3, Users, CheckCircle2,
} from 'lucide-react';
import { apiFetch, insertRecord, updateRecord } from '@/lib/client-api';
import { fmtKES, fmtDate } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';

export interface MemberFormData {
  id?: number;
  worship_tradition?: string;
  member_number: string;
  first_name: string;
  last_name: string;
  gender: string;
  date_of_birth: string;
  marital_status: string;
  phone: string;
  alt_phone: string;
  email: string;
  national_id: string;
  residence: string;
  occupation: string;
  family_id: string;
  cell_group_id: string;
  primary_ministry_id: string;
  membership_status: string;
  membership_type: string;
  salvation_date: string;
  baptism_status: string;
  baptism_date: string;
  spiritual_gifts: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  joined_date: string;
  notes: string;
}

export const EMPTY_MEMBER: MemberFormData = {
  member_number: '',
  first_name: '',
  last_name: '',
  gender: 'Male',
  date_of_birth: '',
  marital_status: 'Single',
  phone: '',
  alt_phone: '',
  email: '',
  national_id: '',
  residence: '',
  occupation: '',
  family_id: '',
  cell_group_id: '',
  primary_ministry_id: '',
  membership_status: 'Active',
  membership_type: 'Full Member',
  salvation_date: '',
  baptism_status: 'Not Baptized',
  baptism_date: '',
  spiritual_gifts: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
  joined_date: new Date().toISOString().slice(0, 10),
  notes: '',
};

export function MemberFormModal({
  open,
  onClose,
  initialData,
  nextMemberNumber,
  families,
  cellGroups,
  ministries,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialData: MemberFormData | null;
  nextMemberNumber: string;
  families: any[];
  cellGroups: any[];
  ministries: any[];
  onSaved: () => Promise<void>;
}) {
  const { scopedTradition } = useChurchTradition();
  const [tab, setTab] = useState<0 | 1 | 2>(0);
  const [form, setForm] = useState<MemberFormData>({ ...EMPTY_MEMBER });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab(0);
    if (initialData) {
      setForm({
        ...EMPTY_MEMBER,
        ...initialData,
        worship_tradition: initialData.worship_tradition || scopedTradition,
        family_id: initialData.family_id ? String(initialData.family_id) : '',
        cell_group_id: initialData.cell_group_id ? String(initialData.cell_group_id) : '',
        primary_ministry_id: initialData.primary_ministry_id ? String(initialData.primary_ministry_id) : '',
      });
    } else {
      setForm({ ...EMPTY_MEMBER, member_number: nextMemberNumber, worship_tradition: scopedTradition });
    }
  }, [open, initialData, nextMemberNumber, scopedTradition]);

  if (!open) return null;

  const isEdit = Boolean(form.id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name.trim() || !form.last_name.trim()) {
      toast.error('First name and Last name are required');
      setTab(0);
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        member_number: form.member_number.trim() || nextMemberNumber,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        gender: form.gender || 'Male',
        date_of_birth: form.date_of_birth || null,
        marital_status: form.marital_status || 'Single',
        phone: form.phone.trim() || null,
        alt_phone: form.alt_phone.trim() || null,
        email: form.email.trim() || null,
        national_id: form.national_id.trim() || null,
        residence: form.residence.trim() || null,
        occupation: form.occupation.trim() || null,
        family_id: form.family_id ? Number(form.family_id) : null,
        cell_group_id: form.cell_group_id ? Number(form.cell_group_id) : null,
        primary_ministry_id: form.primary_ministry_id ? Number(form.primary_ministry_id) : null,
        membership_status: form.membership_status || 'Active',
        membership_type: form.membership_type || 'Full Member',
        salvation_date: form.salvation_date || null,
        baptism_status: form.baptism_status || 'Not Baptized',
        baptism_date: form.baptism_date || null,
        spiritual_gifts: form.spiritual_gifts.trim() || null,
        emergency_contact_name: form.emergency_contact_name.trim() || null,
        emergency_contact_phone: form.emergency_contact_phone.trim() || null,
        joined_date: form.joined_date || new Date().toISOString().slice(0, 10),
        notes: form.notes.trim() || null,
        worship_tradition: form.worship_tradition || scopedTradition,
      };
      if (isEdit && form.id) {
        await updateRecord('members_church', form.id, payload);
        toast.success(`${payload.first_name} ${payload.last_name} updated!`);
      } else {
        await insertRecord('members_church', payload);
        toast.success(`${payload.first_name} ${payload.last_name} added to Sanctuary!`);
      }
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to save member');
    } finally {
      setSaving(false);
    }
  };

  const set = (k: keyof MemberFormData, v: string) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white/80 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Aurora Gradient Header */}
        <div
          className="px-6 py-5 text-white flex items-center justify-between relative overflow-hidden"
          style={{ background: 'linear-gradient(120deg, #071b45 0%, #1d4ed8 55%, #059669 100%)' }}
        >
          <div className="flex items-center gap-3.5 relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shadow-lg">
              <UserPlus className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-tight">
                {isEdit ? `Edit Member: ${form.first_name} ${form.last_name}` : 'Register New Sanctuary Member'}
              </h2>
              <p className="text-[11px] text-emerald-100 font-medium">
                {isEdit ? `Member No: ${form.member_number}` : `Auto Member No: ${form.member_number || nextMemberNumber}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="px-6 py-3 bg-[#f5f8fd] border-b border-slate-200/80 flex gap-2 overflow-x-auto">
          {[
            ['1. Personal & Contact', 0],
            ['2. Church, Cell & Ministry', 1],
            ['3. Spiritual Milestones & Kin', 2],
          ].map(([label, idx]) => (
            <button
              key={label}
              type="button"
              onClick={() => setTab(idx as 0 | 1 | 2)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap ${
                tab === idx
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-blue-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {tab === 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Member Number</label>
                <input
                  value={form.member_number}
                  onChange={(e) => set('member_number', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-bold focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Gender *</label>
                <select
                  value={form.gender}
                  onChange={(e) => set('gender', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">First Name *</label>
                <input
                  required
                  value={form.first_name}
                  onChange={(e) => set('first_name', e.target.value)}
                  placeholder="e.g. Samuel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Last Name *</label>
                <input
                  required
                  value={form.last_name}
                  onChange={(e) => set('last_name', e.target.value)}
                  placeholder="e.g. Mwangi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Phone Number</label>
                <input
                  value={form.phone}
                  onChange={(e) => set('phone', e.target.value)}
                  placeholder="+254712345678"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set('email', e.target.value)}
                  placeholder="member@church.org"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Date of Birth</label>
                <input
                  type="date"
                  value={form.date_of_birth}
                  onChange={(e) => set('date_of_birth', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Marital Status</label>
                <select
                  value={form.marital_status}
                  onChange={(e) => set('marital_status', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {['Single', 'Married', 'Widowed', 'Divorced'].map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Residence / Estate</label>
                <input
                  value={form.residence}
                  onChange={(e) => set('residence', e.target.value)}
                  placeholder="Kilimani, Nairobi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Occupation / Profession</label>
                <input
                  value={form.occupation}
                  onChange={(e) => set('occupation', e.target.value)}
                  placeholder="Teacher, Engineer, Business..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          )}

          {tab === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Congregation Tradition</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'sabbath', label: '🕯️ Sabbath Church (Saturday)', cls: 'border-emerald-500 bg-emerald-50 text-emerald-900' },
                    { id: 'sunday', label: '⛪ Sunday Church (Sunday)', cls: 'border-blue-500 bg-blue-50 text-blue-900' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => set('worship_tradition', opt.id)}
                      className={`py-2 px-3 rounded-xl border text-xs font-black transition ${
                        (form.worship_tradition || scopedTradition) === opt.id ? opt.cls : 'border-slate-200 bg-slate-50 text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Membership Status</label>
                <select
                  value={form.membership_status}
                  onChange={(e) => set('membership_status', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {['Active', 'New Convert', 'Associate', 'Visitor', 'Transferred', 'Inactive'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Membership Role / Type</label>
                <select
                  value={form.membership_type}
                  onChange={(e) => set('membership_type', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {['Full Member', 'Youth', 'Junior Church', 'Clergy', 'Elder', 'Deacon'].map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Home Cell Group</label>
                <select
                  value={form.cell_group_id}
                  onChange={(e) => set('cell_group_id', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">-- Unassigned --</option>
                  {cellGroups.map((c) => (
                    <option key={c.id} value={c.id}>{c.cell_name} ({c.zone})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Primary Ministry / Department</label>
                <select
                  value={form.primary_ministry_id}
                  onChange={(e) => set('primary_ministry_id', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">-- Unassigned --</option>
                  {ministries.map((m) => (
                    <option key={m.id} value={m.id}>{m.ministry_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Household / Family Unit</label>
                <select
                  value={form.family_id}
                  onChange={(e) => set('family_id', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="">-- No Family Linked --</option>
                  {families.map((f) => (
                    <option key={f.id} value={f.id}>{f.family_name} ({f.family_code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Joined Sanctuary Date</label>
                <input
                  type="date"
                  value={form.joined_date}
                  onChange={(e) => set('joined_date', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          )}

          {tab === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Baptism Status</label>
                <select
                  value={form.baptism_status}
                  onChange={(e) => set('baptism_status', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {['Baptized (Immersion)', 'Baptized (Infant)', 'Scheduled', 'Not Baptized'].map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Baptism Date</label>
                <input
                  type="date"
                  value={form.baptism_date}
                  onChange={(e) => set('baptism_date', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Salvation / Born-Again Date</label>
                <input
                  type="date"
                  value={form.salvation_date}
                  onChange={(e) => set('salvation_date', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Spiritual Gifts &amp; Talents</label>
                <input
                  value={form.spiritual_gifts}
                  onChange={(e) => set('spiritual_gifts', e.target.value)}
                  placeholder="Worship, Intercession, Hospitality..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Emergency / Next of Kin Name</label>
                <input
                  value={form.emergency_contact_name}
                  onChange={(e) => set('emergency_contact_name', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Emergency Phone</label>
                <input
                  value={form.emergency_contact_phone}
                  onChange={(e) => set('emergency_contact_phone', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Pastoral Notes</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  placeholder="Discipleship class, visitation notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div className="flex gap-2">
              {tab > 0 && (
                <button
                  type="button"
                  onClick={() => setTab((t) => (t - 1) as 0 | 1 | 2)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  ← Previous
                </button>
              )}
              {tab < 2 && (
                <button
                  type="button"
                  onClick={() => setTab((t) => (t + 1) as 0 | 1 | 2)}
                  className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100"
                >
                  Next Section →
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-xl text-white text-xs font-black shadow-lg hover:opacity-95 disabled:opacity-60"
                style={{ background: 'linear-gradient(95deg, #1d4ed8 0%, #059669 100%)' }}
              >
                {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Member'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MemberProfileModal({
  member,
  onClose,
  onEdit,
  onOpenIdCard,
  cellName,
  ministryName,
  familyName,
}: {
  member: any | null;
  onClose: () => void;
  onEdit: (m: any) => void;
  onOpenIdCard: (m: any) => void;
  cellName: string;
  ministryName: string;
  familyName: string;
}) {
  const [giving, setGiving] = useState<any[]>([]);
  const [pledges, setPledges] = useState<any[]>([]);

  useEffect(() => {
    if (!member) return;
    Promise.all([
      apiFetch<{ data: any[] }>('/api/church/crud?table=tithes_offerings_church&limit=300'),
      apiFetch<{ data: any[] }>('/api/church/crud?table=pledges_church&limit=150'),
    ])
      .then(([gRes, pRes]) => {
        setGiving((gRes.data || []).filter((g: any) => g.member_id === member.id));
        setPledges((pRes.data || []).filter((p: any) => p.member_id === member.id));
      })
      .catch(() => {});
  }, [member]);

  if (!member) return null;
  const totalGiven = giving.reduce((s, g) => s + Number(g.amount || 0), 0);

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white shadow-2xl w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div
          className="p-6 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, #071b45 0%, #2563eb 60%, #10b981 100%)' }}
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-2xl font-black">
              {member.first_name?.[0]}{member.last_name?.[0]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black">{member.first_name} {member.last_name}</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400/25 border border-emerald-300/40 text-[10px] font-black uppercase">
                  {member.membership_status}
                </span>
              </div>
              <p className="text-xs text-blue-100 mt-0.5 font-mono">
                {member.member_number} · {member.membership_type} · Joined {fmtDate(member.joined_date)}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-100">
              <div className="text-[10px] font-bold text-blue-600 uppercase">Cell Group</div>
              <div className="text-xs font-black text-slate-900 mt-0.5 truncate">{cellName || 'Unassigned'}</div>
            </div>
            <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-100">
              <div className="text-[10px] font-bold text-purple-600 uppercase">Ministry</div>
              <div className="text-xs font-black text-slate-900 mt-0.5 truncate">{ministryName || 'Unassigned'}</div>
            </div>
            <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100">
              <div className="text-[10px] font-bold text-emerald-600 uppercase">Total Giving</div>
              <div className="text-xs font-black text-emerald-700 mt-0.5">{fmtKES(totalGiven)}</div>
            </div>
            <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-100">
              <div className="text-[10px] font-bold text-amber-600 uppercase">Baptism</div>
              <div className="text-xs font-black text-slate-900 mt-0.5 truncate">{member.baptism_status}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
              <div className="font-black text-slate-800 flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-blue-600" /> Contact Details</div>
              <p className="text-slate-600">Phone: <span className="font-bold text-slate-900">{member.phone || '—'}</span></p>
              <p className="text-slate-600">Email: <span className="font-bold text-slate-900">{member.email || '—'}</span></p>
              <p className="text-slate-600">Residence: <span className="font-bold text-slate-900">{member.residence || '—'}</span></p>
              <p className="text-slate-600">Family: <span className="font-bold text-slate-900">{familyName || '—'}</span></p>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
              <div className="font-black text-slate-800 flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-rose-500" /> Spiritual Profile</div>
              <p className="text-slate-600">Gifts: <span className="font-bold text-slate-900">{member.spiritual_gifts || '—'}</span></p>
              <p className="text-slate-600">Baptism Date: <span className="font-bold text-slate-900">{fmtDate(member.baptism_date)}</span></p>
              <p className="text-slate-600">Emergency Kin: <span className="font-bold text-slate-900">{member.emergency_contact_name || '—'}</span></p>
              <p className="text-slate-600">Pledges Active: <span className="font-bold text-slate-900">{pledges.length}</span></p>
            </div>
          </div>

          <div>
            <div className="text-xs font-black text-slate-800 mb-2">Recent Tithes &amp; Offerings ({giving.length})</div>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {giving.length === 0 ? (
                <p className="text-xs text-slate-400">No linked giving records for this member yet.</p>
              ) : (
                giving.slice(0, 6).map((g) => (
                  <div key={g.id} className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 text-xs">
                    <span className="font-semibold text-slate-700">{g.giving_type} · {g.receipt_number} · {fmtDate(g.giving_date)}</span>
                    <span className="font-black text-emerald-600">{fmtKES(g.amount)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex flex-wrap justify-end gap-2">
          <button
            onClick={() => { onClose(); onOpenIdCard(member); }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold hover:bg-emerald-100"
          >
            <CreditCard className="w-3.5 h-3.5" /> Digital Member ID
          </button>
          <button
            onClick={() => { onClose(); onEdit(member); }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
          >
            <Edit3 className="w-3.5 h-3.5" /> Edit Member
          </button>
        </div>
      </div>
    </div>
  );
}

export function MemberIdCardModal({
  member,
  cellName,
  ministryName,
  onClose,
}: {
  member: any | null;
  cellName: string;
  ministryName: string;
  onClose: () => void;
}) {
  if (!member) return null;

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-slate-800 flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-600" /> Sanctuary Digital Membership Card
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>

        {/* Printable ID Card */}
        <div
          className="rounded-2xl p-5 text-white shadow-xl relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg, #041d29 0%, #071b45 45%, #059669 100%)' }}
        >
          <div className="flex items-center justify-between border-b border-white/15 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 border border-amber-300/60 flex items-center justify-center text-amber-300 font-black">✝</div>
              <div>
                <div className="text-xs font-black tracking-wide">ALPHA GRACE SANCTUARY</div>
                <div className="text-[9px] text-emerald-300 uppercase tracking-widest font-bold">Official Member Card</div>
              </div>
            </div>
            <ShieldCheck className="w-5 h-5 text-amber-300" />
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 border-2 border-amber-300/70 flex items-center justify-center text-2xl font-black">
              {member.first_name?.[0]}{member.last_name?.[0]}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-lg font-black truncate">{member.first_name} {member.last_name}</div>
              <div className="text-xs font-mono text-amber-300 font-bold">{member.member_number}</div>
              <div className="text-[11px] text-blue-100 mt-0.5">{member.membership_type} · {member.membership_status}</div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-white/15 grid grid-cols-2 gap-2 text-[10px]">
            <div>
              <span className="text-slate-300 block">MINISTRY</span>
              <span className="font-bold text-white truncate block">{ministryName || 'General Congregation'}</span>
            </div>
            <div>
              <span className="text-slate-300 block">CELL GROUP</span>
              <span className="font-bold text-white truncate block">{cellName || 'Main Sanctuary'}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600">Close</button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
          >
            <Printer className="w-3.5 h-3.5" /> Print Card
          </button>
        </div>
      </div>
    </div>
  );
}

export function MemberBulkSmsModal({
  open,
  onClose,
  recipients,
}: {
  open: boolean;
  onClose: () => void;
  recipients: any[];
}) {
  const { meta } = useChurchTradition();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  if (!open) return null;
  const phones = recipients.map((r) => r.phone).filter(Boolean);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phones.length) {
      toast.error('Selected members have no phone numbers');
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch('/api/church/sms', {
        method: 'POST',
        body: JSON.stringify({
          phones,
          message,
          recipient_group: `Members Directory (${phones.length})`,
          channel: 'SMS',
        }),
      });
      toast.success(`Broadcast sent to ${res.count} members (${res.status})`);
      setMessage('');
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] p-6 max-w-lg w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Send className="w-4 h-4 text-blue-600" /> SMS Broadcast to {phones.length} Members
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleSend} className="space-y-3">
          <textarea
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={meta.smsPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={sending} className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">
              {sending ? 'Sending...' : `Send SMS (${phones.length})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MemberCsvImportModal({
  open,
  onClose,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void>;
}) {
  const [csvText, setCsvText] = useState('first_name,last_name,gender,phone,residence,membership_type\nGrace,Mutiso,Female,0712345678,Westlands,Full Member');
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      toast.error('Paste header row + at least one member row');
      return;
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    setImporting(true);
    let count = 0;
    try {
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map((v) => v.trim());
        const row: Record<string, any> = {};
        headers.forEach((h, idx) => { row[h] = vals[idx] || ''; });
        if (!row.first_name || !row.last_name) continue;
        await insertRecord('members_church', {
          member_number: row.member_number || `AGC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          first_name: row.first_name,
          last_name: row.last_name,
          gender: row.gender === 'Female' ? 'Female' : 'Male',
          phone: row.phone || null,
          residence: row.residence || null,
          membership_type: row.membership_type || 'Full Member',
          membership_status: 'Active',
          baptism_status: 'Not Baptized',
        });
        count++;
      }
      toast.success(`Imported ${count} members!`);
      await onImported();
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] p-6 max-w-xl w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Upload className="w-4 h-4 text-emerald-600" /> Bulk CSV Member Import
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>
        <form onSubmit={handleImport} className="space-y-3">
          <p className="text-xs text-slate-500">Paste CSV rows (columns: first_name, last_name, gender, phone, residence, membership_type):</p>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={importing} className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700">
              {importing ? 'Importing...' : 'Import Members'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
