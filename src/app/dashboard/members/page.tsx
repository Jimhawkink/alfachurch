'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Users, UserPlus, Droplets, Home, Sparkles, Search, Download, Printer,
  RefreshCw, Edit3, Trash2, Eye, CreditCard, Mail, Upload, LayoutGrid,
  List, ChevronLeft, ChevronRight, CheckCircle2, HeartHandshake, X,
} from 'lucide-react';
import { fetchTable, insertRecord, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { fmtDate, generateChurchCode } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import {
  MemberFormModal,
  MemberProfileModal,
  MemberIdCardModal,
  MemberBulkSmsModal,
  MemberCsvImportModal,
  MemberFormData,
} from './components/MemberModals';

type MainTab = 'members' | 'families' | 'breakdown';

export default function UltraMembersPage() {
  const { tradition, meta, switchVersion } = useChurchTradition();
  const [members, setMembers] = useState<any[]>([]);
  const [families, setFamilies] = useState<any[]>([]);
  const [cellGroups, setCellGroups] = useState<any[]>([]);
  const [ministries, setMinistries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [activeTab, setActiveTab] = useState<MainTab>('members');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterBaptism, setFilterBaptism] = useState('');
  const [filterGender, setFilterGender] = useState('');
  const [filterCell, setFilterCell] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Modals
  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberFormData | null>(null);
  const [profileMember, setProfileMember] = useState<any | null>(null);
  const [idCardMember, setIdCardMember] = useState<any | null>(null);
  const [smsOpen, setSmsOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Family Modal
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [editingFamily, setEditingFamily] = useState<any | null>(null);
  const [famForm, setFamForm] = useState({ family_code: '', family_name: '', head_of_family: '', phone: '', email: '', residence: '', wedding_anniversary: '' });

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [m, f, c, min] = await Promise.all([
        fetchTable('members_church', 1000),
        fetchTable('families_church', 500),
        fetchTable('cell_groups_church', 200),
        fetchTable('ministries_church', 200),
      ]);
      setMembers(m);
      setFamilies(f);
      setCellGroups(c);
      setMinistries(min);
      if (isRefresh) toast.success(`${meta.label} directory synced`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load members');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [meta.label, tradition, switchVersion]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const cellMap = useMemo(() => Object.fromEntries(cellGroups.map((c) => [c.id, c.cell_name])), [cellGroups]);
  const ministryMap = useMemo(() => Object.fromEntries(ministries.map((m) => [m.id, m.ministry_name])), [ministries]);
  const familyMap = useMemo(() => Object.fromEntries(families.map((f) => [f.id, f.family_name])), [families]);

  const nextMemberNumber = useMemo(() => {
    const year = new Date().getFullYear();
    let max = 0;
    members.forEach((m) => {
      const match = String(m.member_number || '').match(/(\d+)$/);
      if (match) max = Math.max(max, parseInt(match[1], 10));
    });
    return `AGC-${year}-${String(max + 1).padStart(3, '0')}`;
  }, [members]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (filterStatus && m.membership_status !== filterStatus) return false;
      if (filterType && m.membership_type !== filterType) return false;
      if (filterBaptism && m.baptism_status !== filterBaptism) return false;
      if (filterGender && m.gender !== filterGender) return false;
      if (filterCell && String(m.cell_group_id || '') !== filterCell) return false;
      if (!q) return true;
      return `${m.member_number} ${m.first_name} ${m.last_name} ${m.phone || ''} ${m.email || ''} ${m.residence || ''} ${m.spiritual_gifts || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [members, search, filterStatus, filterType, filterBaptism, filterGender, filterCell]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (paginated.length > 0 && paginated.every((m) => selectedIds.has(m.id))) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginated.map((m) => m.id)));
    }
  };

  const selectedMembers = useMemo(
    () => (selectedIds.size > 0 ? members.filter((m) => selectedIds.has(m.id)) : filtered),
    [selectedIds, members, filtered]
  );

  const handleBulkUpdate = async (updates: Record<string, any>, label: string) => {
    if (selectedIds.size === 0) return;
    try {
      for (const id of Array.from(selectedIds)) {
        await updateRecord('members_church', id, updates);
      }
      toast.success(`Updated ${selectedIds.size} members (${label})`);
      setSelectedIds(new Set());
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleDeleteMember = async (m: any) => {
    if (!confirm(`Delete ${m.first_name} ${m.last_name} (${m.member_number})? This is logged in the audit trail.`)) return;
    try {
      await deleteRecord('members_church', m.id);
      toast.success('Member removed');
      setMembers((prev) => prev.filter((x) => x.id !== m.id));
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const openFamilyCreate = () => {
    setEditingFamily(null);
    setFamForm({ family_code: generateChurchCode('FAM'), family_name: '', head_of_family: '', phone: '', email: '', residence: '', wedding_anniversary: '' });
    setFamilyModalOpen(true);
  };

  const saveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingFamily) {
        await updateRecord('families_church', editingFamily.id, famForm);
        toast.success('Family unit updated');
      } else {
        await insertRecord('families_church', { ...famForm, family_code: famForm.family_code || generateChurchCode('FAM') });
        toast.success('Family unit created');
      }
      setFamilyModalOpen(false);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // KPI metrics
  const activeCount = members.filter((m) => m.membership_status === 'Active').length;
  const baptizedCount = members.filter((m) => String(m.baptism_status || '').startsWith('Baptized')).length;
  const baptizedPct = members.length ? Math.round((baptizedCount / members.length) * 100) : 0;
  const activePct = members.length ? Math.round((activeCount / members.length) * 100) : 0;
  const newConvertCount = members.filter((m) => m.membership_status === 'New Convert' || m.membership_type === 'Youth').length;

  return (
    <div className="space-y-4">
      {/* ══════════════════════════════════════════════════
          1. 4 ULTRA-PREMIUM 3D-ORB WAVE HERO CARDS
      ══════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div
          className="group relative border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06)] hover:-translate-y-0.5 transition-all overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 55%, #f0f7ff 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 82%, #1e40af 100%)',
                boxShadow: '0 12px 28px -4px rgba(37,99,235,0.6), inset 0 2px 4px rgba(255,255,255,0.7)',
              }}
            >
              <Users size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{members.length}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Total Congregation</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#d1fae5]/85 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
            ▲ {activePct}% Active
          </span>
          <svg viewBox="0 0 200 60" className="absolute right-0 bottom-0 w-[55%] h-12 pointer-events-none" preserveAspectRatio="none">
            <path d="M0,52 Q25,50 48,44 T92,30 T132,42 T168,16 T200,22 L200,60 L0,60 Z" fill="#3b82f6" fillOpacity="0.14" />
            <path d="M0,52 Q25,50 48,44 T92,30 T132,42 T168,16 T200,22" fill="none" stroke="#2563eb" strokeWidth="2.4" />
          </svg>
        </div>

        <div
          className="group relative border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06)] hover:-translate-y-0.5 transition-all overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 55%, #faf5ff 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #a855f7 42%, #7c3aed 82%, #581c87 100%)',
                boxShadow: '0 12px 28px -4px rgba(124,58,237,0.6), inset 0 2px 4px rgba(255,255,255,0.7)',
              }}
            >
              <Droplets size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{baptizedCount}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Water Baptized</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#f3e8ff] text-[#7c3aed] border border-[#e9d5ff] text-[9px] font-black px-2 py-0.5 rounded-full">
            {baptizedPct}% Rate
          </span>
          <svg viewBox="0 0 200 60" className="absolute right-0 bottom-0 w-[55%] h-12 pointer-events-none" preserveAspectRatio="none">
            <path d="M0,52 Q30,48 58,40 T102,26 T142,38 T174,14 T200,20 L200,60 L0,60 Z" fill="#8b5cf6" fillOpacity="0.14" />
            <path d="M0,52 Q30,48 58,40 T102,26 T142,38 T174,14 T200,20" fill="none" stroke="#7c3aed" strokeWidth="2.4" />
          </svg>
        </div>

        <div
          className="group relative border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06)] hover:-translate-y-0.5 transition-all overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 55%, #f0fdf4 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #86efac 0%, #22c55e 42%, #059669 82%, #064e3b 100%)',
                boxShadow: '0 12px 28px -4px rgba(16,185,129,0.6), inset 0 2px 4px rgba(255,255,255,0.7)',
              }}
            >
              <Home size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{families.length}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Family Units</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#d1fae5]/85 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
            {cellGroups.length} Cells
          </span>
          <svg viewBox="0 0 200 60" className="absolute right-0 bottom-0 w-[55%] h-12 pointer-events-none" preserveAspectRatio="none">
            <path d="M0,50 Q25,48 52,42 T98,28 T138,40 T170,12 T200,18 L200,60 L0,60 Z" fill="#10b981" fillOpacity="0.14" />
            <path d="M0,50 Q25,48 52,42 T98,28 T138,40 T170,12 T200,18" fill="none" stroke="#059669" strokeWidth="2.4" />
          </svg>
        </div>

        <div
          className="group relative border border-amber-200/75 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(245,158,11,0.09)] hover:-translate-y-0.5 transition-all overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #fffcf5 0%, #fff9ec 45%, #fef3c7 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #fde047 0%, #f59e0b 42%, #d97706 82%, #78350f 100%)',
                boxShadow: '0 12px 28px -4px rgba(245,158,11,0.6), inset 0 2px 4px rgba(255,255,255,0.7)',
              }}
            >
              <Sparkles size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{newConvertCount}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">New Converts &amp; Youth</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#fef3c7] text-[#b45309] border border-[#fde68a] text-[9px] font-black px-2 py-0.5 rounded-full">
            {ministries.length} Ministries
          </span>
          <svg viewBox="0 0 200 60" className="absolute right-0 bottom-0 w-[55%] h-12 pointer-events-none" preserveAspectRatio="none">
            <path d="M0,52 Q28,50 56,44 T100,30 T140,40 T172,16 T200,22 L200,60 L0,60 Z" fill="#f59e0b" fillOpacity="0.16" />
            <path d="M0,52 Q28,50 56,44 T100,30 T140,40 T172,16 T200,22" fill="none" stroke="#d97706" strokeWidth="2.4" />
          </svg>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          2. QUICK ADD & MODULE SQUIRCLES (8 BUTTONS)
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] px-5 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] no-print">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            { label: 'Add Member', onClick: () => { setEditingMember(null); setMemberModalOpen(true); }, icon: UserPlus, color: '#1d4ed8', bg: 'linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)', border: '#93c5fd' },
            { label: 'Add Family', onClick: openFamilyCreate, icon: Home, color: '#059669', bg: 'linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)', border: '#6ee7b7' },
            { label: viewMode === 'table' ? 'Card View' : 'Table View', onClick: () => setViewMode((v) => (v === 'table' ? 'cards' : 'table')), icon: viewMode === 'table' ? LayoutGrid : List, color: '#7c3aed', bg: 'linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%)', border: '#c4b5fd' },
            { label: 'Bulk SMS', onClick: () => setSmsOpen(true), icon: Mail, color: '#0284c7', bg: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)', border: '#7dd3fc' },
            { label: 'Import CSV', onClick: () => setImportOpen(true), icon: Upload, color: '#d97706', bg: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)', border: '#fcd34d' },
            { label: 'Export CSV', onClick: () => exportCsv(`church-members-${new Date().toISOString().slice(0, 10)}.csv`, selectedMembers), icon: Download, color: '#0891b2', bg: 'linear-gradient(180deg, #ecfeff 0%, #cffafe 100%)', border: '#67e8f9' },
            { label: 'Print Roster', onClick: () => window.print(), icon: Printer, color: '#475569', bg: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)', border: '#cbd5e1' },
            { label: 'Sync Live', onClick: () => loadAll(true), icon: RefreshCw, color: '#16a34a', bg: 'linear-gradient(180deg, #f0fdf4 0%, #dcfce7 100%)', border: '#86efac' },
          ].map((btn, i) => {
            const Icon = btn.icon;
            return (
              <button
                key={i}
                type="button"
                onClick={btn.onClick}
                className="group flex flex-col items-center justify-center p-2.5 rounded-[16px] transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-95"
                style={{ background: btn.bg, border: `1px solid ${btn.border}` }}
              >
                <Icon size={20} style={{ color: btn.color }} className={`mb-1 ${btn.label === 'Sync Live' && refreshing ? 'animate-spin' : ''}`} />
                <span className="text-[10px] font-black text-slate-700 whitespace-nowrap">{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          3. PILL TABS
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex items-center gap-1.5 overflow-x-auto no-print">
        {[
          { key: 'members', label: `Congregation Members (${members.length})`, emoji: '👥' },
          { key: 'families', label: `Family Units (${families.length})`, emoji: '🏡' },
          { key: 'breakdown', label: 'Cell & Ministry Distribution', emoji: '📊' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as MainTab)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black transition-all flex-shrink-0 ${
              activeTab === t.key
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.4)]'
                : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50/60'
            }`}
          >
            <span>{t.emoji}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════
          4. CONGREGATION MEMBERS TAB
      ══════════════════════════════════════════════════ */}
      {activeTab === 'members' && (
        <div className="space-y-3.5">
          {/* Multi-Filter Bar */}
          <div className="bg-white/90 backdrop-blur-xl border border-white rounded-[22px] p-4 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3 no-print">
            <div className="grid grid-cols-1 md:grid-cols-6 gap-2.5">
              <div className="md:col-span-2 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                  placeholder="Search name, member #, phone, gifts..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-[#f8faff] text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                <option value="">All Status</option>
                {['Active', 'New Convert', 'Associate', 'Visitor', 'Transferred', 'Inactive'].map((s) => <option key={s}>{s}</option>)}
              </select>
              <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                <option value="">All Roles</option>
                {['Full Member', 'Elder', 'Deacon', 'Clergy', 'Youth', 'Junior Church'].map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={filterBaptism} onChange={(e) => { setFilterBaptism(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                <option value="">All Baptism</option>
                {['Baptized (Immersion)', 'Baptized (Infant)', 'Scheduled', 'Not Baptized'].map((b) => <option key={b}>{b}</option>)}
              </select>
              <select value={filterGender} onChange={(e) => { setFilterGender(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                <option value="">All Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <select value={filterCell} onChange={(e) => { setFilterCell(e.target.value); setPage(1); }} className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold">
                  <option value="">All Cell Groups</option>
                  {cellGroups.map((c) => <option key={c.id} value={c.id}>{c.cell_name}</option>)}
                </select>
                {(search || filterStatus || filterType || filterBaptism || filterGender || filterCell) && (
                  <button
                    onClick={() => { setSearch(''); setFilterStatus(''); setFilterType(''); setFilterBaptism(''); setFilterGender(''); setFilterCell(''); }}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 font-bold text-xs hover:bg-rose-100"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500">Rows:</span>
                <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold">
                  {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Bulk Action Bar */}
          {selectedIds.size > 0 && (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl px-5 py-3 shadow-lg flex flex-wrap items-center justify-between gap-3 no-print">
              <span className="text-xs font-black">{selectedIds.size} members selected</span>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleBulkUpdate({ membership_status: 'Active' }, 'Active')} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold">
                  ✓ Mark Active
                </button>
                <button onClick={() => handleBulkUpdate({ baptism_status: 'Baptized (Immersion)' }, 'Baptized')} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold">
                  💧 Mark Baptized
                </button>
                <button onClick={() => setSmsOpen(true)} className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold">
                  ✉ SMS Selected
                </button>
                <button onClick={() => exportCsv('selected-members.csv', selectedMembers)} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold">
                  ⬇ Export CSV
                </button>
                <button onClick={() => setSelectedIds(new Set())} className="px-3 py-1.5 rounded-xl bg-rose-500/80 text-xs font-bold">
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Table View */}
          {viewMode === 'table' ? (
            <div className="bg-white/95 backdrop-blur-xl border border-white rounded-[22px] shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f5f8fd] border-b border-slate-200/80 text-[10px] font-black uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5 no-print">
                        <input
                          type="checkbox"
                          checked={paginated.length > 0 && paginated.every((m) => selectedIds.has(m.id))}
                          onChange={toggleSelectAll}
                          className="rounded border-slate-300"
                        />
                      </th>
                      <th className="px-4 py-3.5">Member</th>
                      <th className="px-4 py-3.5">Contact &amp; Residence</th>
                      <th className="px-4 py-3.5">Cell &amp; Ministry</th>
                      <th className="px-4 py-3.5">Role &amp; Baptism</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5 text-right no-print">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr><td colSpan={7} className="py-12 text-center text-slate-400">Loading Sanctuary Members...</td></tr>
                    ) : paginated.length === 0 ? (
                      <tr><td colSpan={7} className="py-12 text-center text-slate-400">No members match your filters.</td></tr>
                    ) : (
                      paginated.map((m) => (
                        <tr key={m.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="px-4 py-3 no-print">
                            <input type="checkbox" checked={selectedIds.has(m.id)} onChange={() => toggleSelect(m.id)} className="rounded border-slate-300" />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div
                                className="w-9 h-9 rounded-full text-white flex items-center justify-center text-xs font-black flex-shrink-0 shadow-sm"
                                style={{
                                  background: m.gender === 'Female'
                                    ? 'linear-gradient(135deg, #ec4899, #be185d)'
                                    : 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
                                }}
                              >
                                {m.first_name?.[0]}{m.last_name?.[0]}
                              </div>
                              <div>
                                <button
                                  onClick={() => setProfileMember(m)}
                                  className="font-extrabold text-slate-900 hover:text-blue-600 text-left text-[13px]"
                                >
                                  {m.first_name} {m.last_name}
                                </button>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="font-mono text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{m.member_number}</span>
                                  <span className="text-[10px] text-slate-400">{m.gender}</span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-800">{m.phone || '—'}</div>
                            <div className="text-[11px] text-slate-400">{m.residence || m.email || '—'}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-800">{cellMap[m.cell_group_id] || 'No Cell'}</div>
                            <div className="text-[11px] text-indigo-600 font-semibold">{ministryMap[m.primary_ministry_id] || 'Congregation'}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                              {m.membership_type}
                            </span>
                            <div className="text-[10px] text-slate-500 mt-1">{m.baptism_status}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black ${
                                m.membership_status === 'Active'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : m.membership_status === 'New Convert'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {m.membership_status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                            <button onClick={() => setProfileMember(m)} title="360° Member Profile" className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Eye size={15} /></button>
                            <button onClick={() => setIdCardMember(m)} title="Digital ID Card" className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"><CreditCard size={15} /></button>
                            <button onClick={() => { setEditingMember(m); setMemberModalOpen(true); }} title="Edit Member" className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50"><Edit3 size={15} /></button>
                            <button onClick={() => handleDeleteMember(m)} title="Delete" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Bar */}
              <div className="px-5 py-3 bg-[#f8faff] border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
                <span className="text-slate-500 font-semibold">
                  Showing {filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filtered.length)} of {filtered.length} members
                </span>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => setPage(1)} disabled={safePage === 1} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40">First</button>
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronLeft size={13} /></button>
                  <span className="px-3 py-1 rounded-lg bg-blue-600 text-white font-black">{safePage} / {totalPages}</span>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronRight size={13} /></button>
                  <button onClick={() => setPage(totalPages)} disabled={safePage === totalPages} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-bold disabled:opacity-40">Last</button>
                </div>
              </div>
            </div>
          ) : (
            /* Card Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {paginated.map((m) => (
                <div key={m.id} className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] hover:shadow-lg transition-all space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-2xl text-white flex items-center justify-center font-black text-sm shadow-sm"
                        style={{ background: m.gender === 'Female' ? 'linear-gradient(135deg, #ec4899, #be185d)' : 'linear-gradient(135deg, #3b82f6, #1d4ed8)' }}
                      >
                        {m.first_name?.[0]}{m.last_name?.[0]}
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900">{m.first_name} {m.last_name}</h3>
                        <p className="text-[11px] font-mono text-blue-600 font-bold">{m.member_number}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">{m.membership_status}</span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p>📞 {m.phone || '—'} · 📍 {m.residence || '—'}</p>
                    <p>🏡 {cellMap[m.cell_group_id] || 'No Cell'} · 🤝 {ministryMap[m.primary_ministry_id] || 'General'}</p>
                    <p>💧 {m.baptism_status}</p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                    <button onClick={() => setProfileMember(m)} className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">Profile</button>
                    <button onClick={() => setIdCardMember(m)} className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">ID Card</button>
                    <button onClick={() => { setEditingMember(m); setMemberModalOpen(true); }} className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Edit</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          5. FAMILY UNITS TAB
      ══════════════════════════════════════════════════ */}
      {activeTab === 'families' && (
        <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-black text-slate-900">Church Family Units</h2>
              <p className="text-xs text-slate-500">Households linked across the congregation</p>
            </div>
            <button onClick={openFamilyCreate} className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">+ Add Family Unit</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {families.map((f) => {
              const count = members.filter((m) => m.family_id === f.id).length;
              return (
                <div key={f.id} className="p-4 rounded-2xl bg-[#f8faff] border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{f.family_code}</span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{count} linked</span>
                  </div>
                  <h3 className="text-sm font-black text-slate-900">{f.family_name}</h3>
                  <p className="text-xs text-slate-600">Head: <span className="font-bold">{f.head_of_family}</span></p>
                  <p className="text-xs text-slate-500">📞 {f.phone || '—'} · 📍 {f.residence || '—'}</p>
                  {f.wedding_anniversary && <p className="text-[11px] text-indigo-600 font-semibold">💍 Anniversary: {fmtDate(f.wedding_anniversary)}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          6. CELL & MINISTRY BREAKDOWN TAB
      ══════════════════════════════════════════════════ */}
      {activeTab === 'breakdown' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><Home className="w-4 h-4 text-blue-600" /> Members by Cell Group</h3>
            {cellGroups.map((c) => {
              const cnt = members.filter((m) => m.cell_group_id === c.id).length;
              const pct = members.length ? Math.round((cnt / members.length) * 100) : 0;
              return (
                <div key={c.id}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{c.cell_name} ({c.zone})</span>
                    <span className="font-black text-blue-600">{cnt} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-emerald-600" /> Members by Primary Ministry</h3>
            {ministries.map((min) => {
              const cnt = members.filter((m) => m.primary_ministry_id === min.id).length;
              const pct = members.length ? Math.round((cnt / members.length) * 100) : 0;
              return (
                <div key={min.id}>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>{min.ministry_name}</span>
                    <span className="font-black text-emerald-600">{cnt} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.max(4, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════ */}
      <MemberFormModal
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        initialData={editingMember}
        nextMemberNumber={nextMemberNumber}
        families={families}
        cellGroups={cellGroups}
        ministries={ministries}
        onSaved={() => loadAll()}
      />

      <MemberProfileModal
        member={profileMember}
        onClose={() => setProfileMember(null)}
        onEdit={(m) => { setEditingMember(m); setMemberModalOpen(true); }}
        onOpenIdCard={(m) => setIdCardMember(m)}
        cellName={profileMember ? cellMap[profileMember.cell_group_id] || '' : ''}
        ministryName={profileMember ? ministryMap[profileMember.primary_ministry_id] || '' : ''}
        familyName={profileMember ? familyMap[profileMember.family_id] || '' : ''}
      />

      <MemberIdCardModal
        member={idCardMember}
        cellName={idCardMember ? cellMap[idCardMember.cell_group_id] || '' : ''}
        ministryName={idCardMember ? ministryMap[idCardMember.primary_ministry_id] || '' : ''}
        onClose={() => setIdCardMember(null)}
      />

      <MemberBulkSmsModal
        open={smsOpen}
        onClose={() => setSmsOpen(false)}
        recipients={selectedMembers}
      />

      <MemberCsvImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => loadAll()}
      />

      {familyModalOpen && (
        <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-[24px] p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Register Family Unit
              </h3>
              <button onClick={() => setFamilyModalOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveFamily} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={famForm.family_code} onChange={(e) => setFamForm({ ...famForm, family_code: e.target.value })} placeholder="Family Code" className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
              <input required value={famForm.family_name} onChange={(e) => setFamForm({ ...famForm, family_name: e.target.value })} placeholder="Family Name *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input required value={famForm.head_of_family} onChange={(e) => setFamForm({ ...famForm, head_of_family: e.target.value })} placeholder="Head of Family *" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input value={famForm.phone} onChange={(e) => setFamForm({ ...famForm, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input value={famForm.residence} onChange={(e) => setFamForm({ ...famForm, residence: e.target.value })} placeholder="Residence" className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <input type="date" value={famForm.wedding_anniversary} onChange={(e) => setFamForm({ ...famForm, wedding_anniversary: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 text-xs" />
              <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFamilyModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">Save Family</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
