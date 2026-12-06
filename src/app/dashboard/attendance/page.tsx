'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  CalendarCheck, Fingerprint, UserCheck, Baby, Users, Plus, Search,
  Download, Printer, RefreshCw, Edit3, Trash2, Cpu, ShieldCheck,
  ChevronLeft, ChevronRight, Sparkles, Radio, CheckCircle2, Copy,
} from 'lucide-react';
import { apiFetch, fetchTable, insertRecord, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { fmtDate } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import {
  getPreviousOrCurrentSabbathDate,
  getNextSabbathDate,
  getWeekdayMeta,
} from '@/lib/sabbath-calendar';
import {
  ServiceFormModal,
  BiometricEnrollModal,
  QuickMemberCheckInModal,
  SundaySchoolModal,
  DeviceRegisterModal,
} from './components/AttendanceModals';

type AttTab = 'kiosk' | 'services' | 'register' | 'biometric' | 'kids';

export default function UltraAttendancePage() {
  const { tradition, meta, switchVersion } = useChurchTradition();
  const [services, setServices] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [bioLogs, setBioLogs] = useState<any[]>([]);
  const [kids, setKids] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<AttTab>('kiosk');

  // Kiosk State
  const [activeServiceId, setActiveServiceId] = useState<string>('');
  const [kioskQuery, setKioskQuery] = useState('');
  const [lastFlash, setLastFlash] = useState<{ name: string; method: string; number: string; time: string } | null>(null);
  const [scanning, setScanning] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Table Filters & Pagination
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [sabbathTargetMode, setSabbathTargetMode] = useState<'recent' | 'upcoming'>('recent');
  const [initializingSabbath, setInitializingSabbath] = useState(false);

  // Modals
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<any | null>(null);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [kidsModalOpen, setKidsModalOpen] = useState(false);
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);

  const playChime = useCallback(() => {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.setValueAtTime(880, ctx.currentTime);
      o.frequency.setValueAtTime(1320, ctx.currentTime + 0.09);
      g.gain.setValueAtTime(0.22, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      o.start(ctx.currentTime);
      o.stop(ctx.currentTime + 0.35);
    } catch {}
  }, []);

  const safeFetch = async (table: string, limit = 500) => {
    try {
      return await fetchTable(table, limit);
    } catch {
      return [];
    }
  };

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [sv, at, mem, enr, dev, logs, kd] = await Promise.all([
        safeFetch('services_church', 200),
        safeFetch('attendance_church', 500),
        safeFetch('members_church', 1000),
        safeFetch('biometric_enrollments_church', 500),
        safeFetch('biometric_devices_church', 100),
        safeFetch('biometric_logs_church', 200),
        safeFetch('sunday_school_church', 300),
      ]);
      setServices(sv);
      setAttendance(at);
      setMembers(mem);
      setEnrollments(enr);
      setDevices(dev);
      setBioLogs(logs);
      setKids(kd);
      if (sv[0]) setActiveServiceId((prev) => (sv.some((x: any) => String(x.id) === prev) ? prev : String(sv[0].id)));
      else setActiveServiceId('');
      if (isRefresh) toast.success(`${meta.label} attendance & biometrics synced`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [meta.label, tradition, switchVersion]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Auto-poll live biometric logs every 5s when on Biometric Kiosk tab
  useEffect(() => {
    if (activeTab !== 'kiosk') return;
    const id = setInterval(() => {
      safeFetch('biometric_logs_church', 50).then((logs) => {
        if (logs.length) setBioLogs(logs);
      });
    }, 5000);
    return () => clearInterval(id);
  }, [activeTab]);

  const memberMap = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members]);
  const serviceMap = useMemo(() => Object.fromEntries(services.map((s) => [s.id, s])), [services]);

  const toBase64Url = (buf: ArrayBuffer) => {
    const bytes = new Uint8Array(buf);
    let str = '';
    bytes.forEach((b) => { str += String.fromCharCode(b); });
    return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  // Real WebAuthn Passkey Scan (Windows Hello / Fingerprint / Face ID)
  const triggerWebAuthnScan = async () => {
    setScanning(true);
    try {
      if (!window.PublicKeyCredential || !navigator.credentials?.get) {
        toast.error('WebAuthn biometric sensor unavailable in this browser. Use Quick Member Biometric Check-In below or connect ZKTeco Push.');
        return;
      }
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const allowCredentials = enrollments
        .filter((e) => e.credential_id && !String(e.credential_id).startsWith('BIO-'))
        .map((e) => {
          const pad = e.credential_id.replace(/-/g, '+').replace(/_/g, '/');
          const raw = atob(pad);
          const arr = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
          return { id: arr.buffer, type: 'public-key' as const };
        });

      const cred = (await navigator.credentials.get({
        publicKey: {
          challenge,
          allowCredentials: allowCredentials.length ? allowCredentials : undefined,
          userVerification: 'preferred',
          timeout: 45000,
        },
      })) as PublicKeyCredential | null;

      if (!cred?.rawId) {
        toast.error('No biometric passkey selected');
        return;
      }

      const credId = toBase64Url(cred.rawId);
      const res = await apiFetch('/api/church/biometric/push', {
        method: 'POST',
        body: JSON.stringify({
          credential_id: credId,
          service_id: activeServiceId ? Number(activeServiceId) : undefined,
          verify_method: 'WebAuthn Passkey',
        }),
      });
      playChime();
      setLastFlash({
        name: res.member.full_name,
        method: 'WebAuthn Fingerprint / Face ID',
        number: res.member.member_number || 'Member',
        time: new Date().toLocaleTimeString('en-KE'),
      });
      toast.success(`Verified: ${res.member.full_name}`);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Biometric verification cancelled or not enrolled');
    } finally {
      setScanning(false);
    }
  };

  // 1-Tap Kiosk Biometric / Member No. Verification
  const recordKioskMemberScan = async (member: any, method = 'Fingerprint Kiosk') => {
    setScanning(true);
    try {
      const res = await apiFetch('/api/church/biometric/push', {
        method: 'POST',
        body: JSON.stringify({
          member_id: member.id,
          service_id: activeServiceId ? Number(activeServiceId) : undefined,
          verify_method: method,
        }),
      });
      playChime();
      setLastFlash({
        name: res.member.full_name,
        method,
        number: member.member_number || 'Member',
        time: new Date().toLocaleTimeString('en-KE'),
      });
      toast.success(`Attendance recorded for ${res.member.full_name}`);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setScanning(false);
    }
  };

  const kioskMatches = useMemo(() => {
    const q = kioskQuery.trim().toLowerCase();
    const list = q
      ? members.filter((m) =>
          `${m.first_name} ${m.last_name} ${m.member_number} ${m.phone || ''}`.toLowerCase().includes(q)
        )
      : members;
    return list.slice(0, 8);
  }, [members, kioskQuery]);

  // Filtered DataGrids
  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (filterType && s.service_type !== filterType) return false;
      if (!q) return true;
      return `${s.service_name} ${s.preacher || ''} ${s.sermon_title || ''}`.toLowerCase().includes(q);
    });
  }, [services, search, filterType]);

  const filteredRegister = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attendance.filter((a) => {
      const m = memberMap[a.member_id];
      const s = serviceMap[a.service_id];
      if (!q) return true;
      return `${m?.first_name || ''} ${m?.last_name || ''} ${m?.member_number || ''} ${s?.service_name || ''} ${a.check_in_method || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [attendance, memberMap, serviceMap, search]);

  const activeList = activeTab === 'services' ? filteredServices : activeTab === 'register' ? filteredRegister : activeTab === 'kids' ? kids : bioLogs;
  const totalPages = Math.max(1, Math.ceil(activeList.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = activeList.slice((safePage - 1) * perPage, safePage * perPage);

  const latestService = services[0];
  const totalSalvations = services.reduce((s, x) => s + Number(x.salvations_count || 0), 0);
  const biometricCheckIns = attendance.filter((a) => a.check_in_method === 'Biometric').length;
  const biometricPct = attendance.length ? Math.round((biometricCheckIns / attendance.length) * 100) : 0;
  const checkedInKids = kids.filter((k) => k.checked_in).length;

  const targetSabbathIso = sabbathTargetMode === 'upcoming' ? getNextSabbathDate() : getPreviousOrCurrentSabbathDate();

  const SABBATH_SESSIONS = [
    { name: 'Sabbath School Lesson Study', type: 'Sabbath School', time: '08:30', label: '08:30 AM · Sabbath School' },
    { name: 'Sabbath Divine Service', type: 'Divine Service', time: '11:00', label: '11:00 AM · Divine Service' },
    { name: 'Adventist Youth (AY) Afternoon', type: 'AY / Youth Program', time: '14:30', label: '02:30 PM · AY / Study' },
  ];

  const activateOrCreateSabbathSession = async (spec: { name: string; type: string; time: string }) => {
    const existing = services.find(
      (s) => s.service_date === targetSabbathIso && (s.service_type === spec.type || s.service_name === spec.name)
    );
    if (existing) {
      setActiveServiceId(String(existing.id));
      setActiveTab('kiosk');
      toast.success(`Kiosk locked to ${existing.service_name} (${targetSabbathIso})`);
      return;
    }
    setInitializingSabbath(true);
    try {
      const created = await insertRecord('services_church', {
        worship_tradition: 'sabbath',
        service_name: spec.name,
        service_type: spec.type,
        service_date: targetSabbathIso,
        start_time: spec.time,
        men_count: 0,
        women_count: 0,
        youth_count: 0,
        children_count: 0,
        visitors_count: 0,
        salvations_count: 0,
      });
      toast.success(`Started ${spec.name} for Sabbath ${targetSabbathIso}`);
      await loadAll();
      if (created?.id) setActiveServiceId(String(created.id));
      setActiveTab('kiosk');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setInitializingSabbath(false);
    }
  };

  const initializeAllSabbathSessions = async () => {
    setInitializingSabbath(true);
    try {
      let createdCount = 0;
      for (const spec of SABBATH_SESSIONS) {
        const exists = services.some(
          (s) => s.service_date === targetSabbathIso && (s.service_type === spec.type || s.service_name === spec.name)
        );
        if (!exists) {
          await insertRecord('services_church', {
            worship_tradition: 'sabbath',
            service_name: spec.name,
            service_type: spec.type,
            service_date: targetSabbathIso,
            start_time: spec.time,
            men_count: 0,
            women_count: 0,
            youth_count: 0,
            children_count: 0,
            visitors_count: 0,
            salvations_count: 0,
          });
          createdCount++;
        }
      }
      toast.success(
        createdCount > 0
          ? `Prepared ${createdCount} Sabbath sessions for ${targetSabbathIso}`
          : `All 3 Sabbath sessions already active for ${targetSabbathIso}`
      );
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setInitializingSabbath(false);
    }
  };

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
              <CalendarCheck size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{latestService?.total_attendance ?? 0}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Latest Service</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#d1fae5]/85 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
            {services.length} Services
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
              <UserCheck size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{attendance.length}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Member Check-Ins</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#f3e8ff] text-[#7c3aed] border border-[#e9d5ff] text-[9px] font-black px-2 py-0.5 rounded-full">
            {biometricPct}% Biometric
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
              <Fingerprint size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 leading-none">{enrollments.length}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Biometric Enrolled</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#d1fae5]/85 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
            {devices.length} Devices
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
              <p className="text-[24px] font-black text-slate-800 leading-none">{totalSalvations}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Altar Salvations</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#fef3c7] text-[#b45309] border border-[#fde68a] text-[9px] font-black px-2 py-0.5 rounded-full">
            {checkedInKids} Kids Safe
          </span>
          <svg viewBox="0 0 200 60" className="absolute right-0 bottom-0 w-[55%] h-12 pointer-events-none" preserveAspectRatio="none">
            <path d="M0,52 Q28,50 56,44 T100,30 T140,40 T172,16 T200,22 L200,60 L0,60 Z" fill="#f59e0b" fillOpacity="0.16" />
            <path d="M0,52 Q28,50 56,44 T100,30 T140,40 T172,16 T200,22" fill="none" stroke="#d97706" strokeWidth="2.4" />
          </svg>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          2. QUICK ACTIONS (8 SOLID 3D SQUIRCLES)
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] px-5 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] no-print">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            { label: 'Log Service', onClick: () => { setEditingService(null); setServiceModalOpen(true); }, icon: Plus, color: '#1d4ed8', bg: 'linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)', border: '#93c5fd' },
            { label: 'Biometric Scan', onClick: () => { setActiveTab('kiosk'); triggerWebAuthnScan(); }, icon: Fingerprint, color: '#059669', bg: 'linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)', border: '#6ee7b7' },
            { label: 'Enroll Member', onClick: () => setEnrollModalOpen(true), icon: ShieldCheck, color: '#7c3aed', bg: 'linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%)', border: '#c4b5fd' },
            { label: 'Manual Check-In', onClick: () => setCheckInModalOpen(true), icon: UserCheck, color: '#0284c7', bg: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)', border: '#7dd3fc' },
            { label: 'Kids Security', onClick: () => setKidsModalOpen(true), icon: Baby, color: '#d97706', bg: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)', border: '#fcd34d' },
            { label: 'Add Scanner', onClick: () => setDeviceModalOpen(true), icon: Cpu, color: '#4f46e5', bg: 'linear-gradient(180deg, #eef2ff 0%, #e0e7ff 100%)', border: '#a5b4fc' },
            { label: 'Export CSV', onClick: () => exportCsv(`church-attendance-${activeTab}.csv`, activeList), icon: Download, color: '#0891b2', bg: 'linear-gradient(180deg, #ecfeff 0%, #cffafe 100%)', border: '#67e8f9' },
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
          🕯️ EXACT SABBATH SERVICE & BIOMETRIC SESSION CONTROL
      ══════════════════════════════════════════════════ */}
      {tradition !== 'sunday' && (
        <div className="bg-white/90 backdrop-blur-xl border border-emerald-200/80 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(5,150,105,0.07)] space-y-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h2 className="text-xs font-black text-slate-900 tracking-tight">
                  Exact Sabbath Service &amp; Attendance Sessions ({fmtDate(targetSabbathIso)} · Saturday)
                </h2>
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Lock biometric scanner or mark headcounts specifically for Sabbath School, Divine Service, or AY Study
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSabbathTargetMode('recent')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
                  sabbathTargetMode === 'recent' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                Current/Last Sabbath ({getPreviousOrCurrentSabbathDate()})
              </button>
              <button
                type="button"
                onClick={() => setSabbathTargetMode('upcoming')}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border ${
                  sabbathTargetMode === 'upcoming' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                Next Sabbath ({getNextSabbathDate()})
              </button>
              <button
                type="button"
                disabled={initializingSabbath}
                onClick={initializeAllSabbathSessions}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black transition disabled:opacity-50"
              >
                {initializingSabbath ? 'Preparing...' : '+ Start All 3 Sabbath Sessions'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {SABBATH_SESSIONS.map((spec) => {
              const matched = services.find(
                (s) => s.service_date === targetSabbathIso && (s.service_type === spec.type || s.service_name === spec.name)
              );
              const isSelected = matched && String(matched.id) === activeServiceId;
              const checkInCount = matched ? attendance.filter((a) => String(a.service_id) === String(matched.id)).length : 0;
              return (
                <button
                  key={spec.type}
                  type="button"
                  disabled={initializingSabbath}
                  onClick={() => activateOrCreateSabbathSession(spec)}
                  className={`p-3 rounded-2xl border text-left transition flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'border-emerald-500 bg-gradient-to-r from-emerald-50 to-teal-50 ring-1 ring-emerald-400/50 shadow-sm'
                      : matched
                        ? 'border-slate-200 bg-[#f8fbff] hover:border-emerald-300'
                        : 'border-dashed border-slate-300 bg-slate-50/70 hover:bg-emerald-50/50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 truncate">{spec.label}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {matched
                        ? `Headcount: ${matched.total_attendance || 0} · Scans: ${checkInCount}`
                        : 'Not started yet — click to create & lock Kiosk'}
                    </p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black shrink-0 ${
                    isSelected ? 'bg-emerald-600 text-white' : matched ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>
                    {isSelected ? 'KIOSK ACTIVE' : matched ? 'Select' : '+ Start'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          3. PILL TABS
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex items-center gap-1.5 overflow-x-auto no-print">
        {[
          { key: 'kiosk', label: 'Biometric Live Kiosk', emoji: '🧬' },
          { key: 'services', label: `Services & Headcount (${services.length})`, emoji: '📊' },
          { key: 'register', label: `Member Check-Ins (${attendance.length})`, emoji: '✅' },
          { key: 'biometric', label: `Devices & Enrollments (${enrollments.length})`, emoji: '🔐' },
          { key: 'kids', label: `${meta.childrenProgramLabel} (${kids.length})`, emoji: '🧸' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => { setActiveTab(t.key as AttTab); setPage(1); }}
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
          TAB 1: BIOMETRIC LIVE KIOSK
      ══════════════════════════════════════════════════ */}
      {activeTab === 'kiosk' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left 7 cols: Biometric Scanner Pad & Member Instant Scan */}
          <div className="lg:col-span-7 bg-white/95 rounded-[22px] border border-white p-6 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
                  <h2 className="text-base font-black text-slate-900">Biometric Attendance Terminal</h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Fingerprint, Face ID, Windows Hello &amp; ZKTeco scans automatically mark member Present
                </p>
              </div>
              <select
                value={activeServiceId}
                onChange={(e) => setActiveServiceId(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-[#f5f8fd] text-xs font-bold text-slate-800"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>{s.service_name} ({s.service_date})</option>
                ))}
              </select>
            </div>

            {/* Verified Flash Banner */}
            {lastFlash && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-8 h-8 text-amber-200 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-100">Attendance Verified &amp; Recorded</div>
                    <div className="text-lg font-black">{lastFlash.name} ({lastFlash.number})</div>
                    <div className="text-[11px] text-emerald-100">{lastFlash.method} · {lastFlash.time}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Big Interactive Fingerprint Sensor Button */}
            <button
              type="button"
              onClick={triggerWebAuthnScan}
              disabled={scanning}
              className="w-full py-6 px-6 rounded-2xl text-white flex flex-col items-center justify-center gap-2 shadow-xl hover:opacity-95 active:scale-[0.99] transition"
              style={{ background: 'linear-gradient(135deg, #071b45 0%, #2563eb 55%, #10b981 100%)' }}
            >
              <div className="w-16 h-16 rounded-full bg-white/15 border-2 border-emerald-300/70 flex items-center justify-center">
                <Fingerprint className={`w-9 h-9 text-emerald-300 ${scanning ? 'animate-pulse' : ''}`} />
              </div>
              <span className="text-base font-black">
                {scanning ? 'Verifying Biometric Sensor...' : 'Tap Here to Scan Fingerprint / Windows Hello / Face ID'}
              </span>
              <span className="text-xs text-blue-100">
                Or click Enroll Member above to register a member&apos;s device passkey
              </span>
            </button>

            {/* Quick Member Search + 1-Tap Check-In */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-700">1-Tap Kiosk Member Check-In (Member # / Name)</span>
                <div className="relative w-60">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={kioskQuery}
                    onChange={(e) => setKioskQuery(e.target.value)}
                    placeholder="Type name or AGC-..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-xs font-semibold focus:bg-white outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {kioskMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => recordKioskMemberScan(m, 'Biometric Kiosk')}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#f8faff] hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 transition text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center flex-shrink-0">
                        {m.first_name?.[0]}{m.last_name?.[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{m.first_name} {m.last_name}</p>
                        <p className="text-[10px] font-mono text-slate-400">{m.member_number}</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black flex-shrink-0">
                      ✓ Check In
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 cols: Live Biometric Punch Feed */}
          <div className="lg:col-span-5 bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" /> Live Biometric Scan Feed
                </h3>
                <span className="text-[10px] font-bold text-slate-400">Auto-polls 5s</span>
              </div>
              <div className="space-y-2 max-h-[420px] overflow-y-auto">
                {bioLogs.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No biometric scans logged yet. Tap Scan or Check-In on the left to test!
                  </div>
                ) : (
                  bioLogs.slice(0, 20).map((l) => (
                    <div key={l.id} className="flex items-center justify-between p-3 rounded-xl bg-[#f8faff] border border-slate-100">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <Fingerprint size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">{l.matched_name}</p>
                          <p className="text-[10px] text-slate-400">{l.verify_method} · {l.device_user_id || 'Kiosk'}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black">Present</span>
                        <p className="text-[10px] font-mono text-slate-400 mt-0.5">{new Date(l.punch_time).toLocaleTimeString('en-KE')}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Hardware Push URL: <code className="text-blue-600 font-bold">/api/church/biometric/push</code></span>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 2: SERVICES & HEADCOUNT DATAGRID
      ══════════════════════════════════════════════════ */}
      {activeTab === 'services' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search service, preacher..." className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
              </div>
              <select value={filterType} onChange={(e) => { setFilterType(e.target.value); setPage(1); }} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
                <option value="">All {meta.shortLabel} Service Types</option>
                {meta.serviceTypes.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white">
                {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} rows</option>)}
              </select>
              <button onClick={() => window.print()} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1"><Printer size={13} /> Print</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Date &amp; Service</th>
                  <th className="px-4 py-3">Preacher &amp; Sermon</th>
                  <th className="px-4 py-3 text-center">Men</th>
                  <th className="px-4 py-3 text-center">Women</th>
                  <th className="px-4 py-3 text-center">Youth</th>
                  <th className="px-4 py-3 text-center">Kids</th>
                  <th className="px-4 py-3 text-center">Visitors</th>
                  <th className="px-4 py-3 text-center">Total</th>
                  <th className="px-4 py-3 text-center">Salvations</th>
                  <th className="px-4 py-3 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={10} className="py-12 text-center text-slate-400">Loading services...</td></tr>
                ) : paginatedRows.map((s) => {
                  const wm = getWeekdayMeta(s.service_date);
                  return (
                  <tr key={s.id} className="hover:bg-blue-50/40">
                    <td className="px-4 py-3">
                      <p className="font-extrabold text-slate-900">{s.service_name}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="text-[10px] text-slate-400">{fmtDate(s.service_date)} · {s.service_type}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-[9px] font-black ${
                          wm.isSabbath
                            ? 'bg-emerald-100 text-emerald-800'
                            : wm.isSunday
                              ? 'bg-blue-100 text-blue-700'
                              : wm.isFriday
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                        }`}>
                          {wm.isSabbath ? 'Saturday · Sabbath' : wm.label}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800">{s.preacher || '—'}</p>
                      <p className="text-[10px] text-indigo-600">{s.sermon_title || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-center font-bold">{s.men_count}</td>
                    <td className="px-4 py-3 text-center font-bold">{s.women_count}</td>
                    <td className="px-4 py-3 text-center font-bold">{s.youth_count}</td>
                    <td className="px-4 py-3 text-center font-bold">{s.children_count}</td>
                    <td className="px-4 py-3 text-center font-bold text-amber-600">{s.visitors_count}</td>
                    <td className="px-4 py-3 text-center"><span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 font-black">{s.total_attendance}</span></td>
                    <td className="px-4 py-3 text-center"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black">{s.salvations_count}</span></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                      <button onClick={() => { setEditingService(s); setServiceModalOpen(true); }} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 size={14} /></button>
                      <button onClick={async () => { if (confirm('Delete service?')) { await deleteRecord('services_church', s.id); loadAll(); } }} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 bg-[#f8faff] border-t border-slate-100 flex items-center justify-between text-xs no-print">
            <span className="text-slate-500 font-semibold">Page {safePage} of {totalPages} ({filteredServices.length} services)</span>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronLeft size={13} /></button>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronRight size={13} /></button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 3: INDIVIDUAL MEMBER CHECK-IN REGISTER
      ══════════════════════════════════════════════════ */}
      {activeTab === 'register' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search checked-in member or method..." className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64" />
            <button onClick={() => setCheckInModalOpen(true)} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">+ Quick Check-In</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedRows.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">No individual check-ins yet. Scan on Biometric Kiosk or click + Quick Check-In!</td></tr>
                ) : paginatedRows.map((a) => {
                  const m = memberMap[a.member_id];
                  const s = serviceMap[a.service_id];
                  return (
                    <tr key={a.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-3 font-extrabold text-slate-900">
                        {m ? `${m.first_name} ${m.last_name} (${m.member_number})` : `Member #${a.member_id}`}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{s?.service_name || `Service #${a.service_id}`}</td>
                      <td className="px-4 py-3 text-slate-500">{fmtDate(a.attendance_date)}</td>
                      <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">{a.check_in_method}</span></td>
                      <td className="px-4 py-3">
                        <button
                          onClick={async () => {
                            const next = a.status === 'Present' ? 'Online' : 'Present';
                            await updateRecord('attendance_church', a.id, { status: next });
                            loadAll();
                          }}
                          className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-black text-[10px]"
                        >
                          {a.status}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={async () => { await deleteRecord('attendance_church', a.id); loadAll(); }} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 4: BIOMETRIC DEVICES & ENROLLMENTS
      ══════════════════════════════════════════════════ */}
      {activeTab === 'biometric' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><Cpu className="w-4 h-4 text-blue-600" /> Registered Biometric Scanners</h3>
              <button onClick={() => setDeviceModalOpen(true)} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">+ Add Device</button>
            </div>
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] text-slate-700">
              Hardware Push Endpoint: <code className="font-mono font-bold text-blue-700">POST /api/church/biometric/push</code> with header <code className="font-mono font-bold">X-API-Key</code>
            </div>
            <div className="space-y-2.5">
              {devices.length === 0 ? (
                <p className="text-xs text-slate-400">Run 003_church_biometric_schema.sql in Supabase to enable biometric devices.</p>
              ) : devices.map((d) => (
                <div key={d.id} className="p-3.5 rounded-2xl bg-[#f8faff] border border-slate-200/80 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-black text-slate-900">{d.device_name}</p>
                    <p className="text-[11px] text-slate-500">{d.device_model} · {d.location}</p>
                    <p className="text-[10px] font-mono text-indigo-600 mt-0.5">Key: {d.api_key}</p>
                  </div>
                  <button
                    onClick={() => { navigator.clipboard?.writeText(d.api_key); toast.success('API Key copied'); }}
                    className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-blue-600"
                    title="Copy X-API-Key"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><Users className="w-4 h-4 text-emerald-600" /> Enrolled Members ({enrollments.length})</h3>
              <button onClick={() => setEnrollModalOpen(true)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Enroll Fingerprint</button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {enrollments.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No members enrolled yet. Click + Enroll Fingerprint above.</p>
              ) : enrollments.map((e) => (
                <div key={e.id} className="p-3 rounded-xl bg-[#f8faff] border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-slate-900">{e.member_name} <span className="font-mono text-blue-600">({e.member_number})</span></p>
                    <p className="text-[10px] text-slate-500">{e.biometric_type} · PIN/ID: {e.device_user_id}</p>
                  </div>
                  <button
                    onClick={() => recordKioskMemberScan({ id: e.member_id, member_number: e.member_number }, e.biometric_type)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold hover:bg-emerald-100"
                  >
                    Test Scan
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 5: SABBATH / SUNDAY CHILDREN SAFETY
      ══════════════════════════════════════════════════ */}
      {activeTab === 'kids' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">{meta.childrenProgramLabel} Tags</h3>
            <button onClick={() => setKidsModalOpen(true)} className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold">+ Check In Child</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Tag Code</th>
                  <th className="px-4 py-3">Child Name</th>
                  <th className="px-4 py-3">Age Class</th>
                  <th className="px-4 py-3">Parent &amp; Phone</th>
                  <th className="px-4 py-3">Allergies</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kids.length === 0 ? (
                  <tr><td colSpan={6} className="py-10 text-center text-slate-400">No children checked in yet.</td></tr>
                ) : kids.map((kd) => (
                  <tr key={kd.id} className="hover:bg-amber-50/30">
                    <td className="px-4 py-3 font-mono font-bold text-amber-700">{kd.security_tag_code}</td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{kd.child_name}</td>
                    <td className="px-4 py-3">{kd.age_class}</td>
                    <td className="px-4 py-3">{kd.parent_name} · {kd.parent_phone}</td>
                    <td className="px-4 py-3 text-rose-600 font-semibold">{kd.allergies_notes || 'None'}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={async () => {
                          await updateRecord('sunday_school_church', kd.id, { checked_in: !kd.checked_in });
                          loadAll();
                        }}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          kd.checked_in ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {kd.checked_in ? 'Checked In' : 'Checked Out'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modals */}
      <ServiceFormModal open={serviceModalOpen} onClose={() => setServiceModalOpen(false)} initialData={editingService} onSaved={() => loadAll()} />
      <BiometricEnrollModal open={enrollModalOpen} onClose={() => setEnrollModalOpen(false)} members={members} onEnrolled={() => loadAll()} />
      <QuickMemberCheckInModal open={checkInModalOpen} onClose={() => setCheckInModalOpen(false)} members={members} services={services} onCheckedIn={() => loadAll()} />
      <SundaySchoolModal open={kidsModalOpen} onClose={() => setKidsModalOpen(false)} onSaved={() => loadAll()} />
      <DeviceRegisterModal open={deviceModalOpen} onClose={() => setDeviceModalOpen(false)} onSaved={() => loadAll()} />
    </div>
  );
}
