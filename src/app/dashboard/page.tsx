'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Users, UserPlus, Wallet, AlertTriangle, CreditCard, CheckCircle2,
  FileText, Mail, BarChart3, UsersRound, HeartHandshake, BookOpen,
  Settings, Zap, ArrowRight, ChevronLeft, ChevronRight, Activity,
  Calendar, DollarSign, Search, Sparkles, Sun, Layers, ShieldCheck, Info, X,
} from 'lucide-react';
import { apiFetch } from '@/lib/client-api';
import { fmtKES } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import { TRADITION_META } from '@/lib/tradition';
import {
  UltraMiddleChurchSection,
  GivingVsExpensesBarChart,
  GivingDonutWidget,
} from '@/components/UltraCharts';

type TabKey = 'overview' | 'finance' | 'congregation' | 'pastoral' | 'ministries' | 'portals';

const fmtShort = (n: number) =>
  n >= 1_000_000 ? `KES ${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `KES ${(n / 1000).toFixed(0)}K` : `KES ${n || 0}`;

function SH({ title, sub, href, linkLabel }: { title: string; sub?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="flex items-center justify-between mb-2.5">
      <div>
        <p className="text-xs font-black text-slate-800 tracking-tight">{title}</p>
        {sub && <p className="text-[10px] text-slate-400 mt-0.5 font-medium">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700">
          <span>{linkLabel || 'View All'}</span>
          <ChevronRight size={11} />
        </Link>
      )}
    </div>
  );
}

function StatCard({
  icon, label, value, sub, color, bg, trend, trendLabel, href,
}: {
  icon: string; label: string; value: string; sub: string;
  color: string; bg: string; trend?: 'up' | 'down'; trendLabel?: string; href?: string;
}) {
  const inner = (
    <div className="bg-white/85 backdrop-blur-xl rounded-[20px] p-3.5 border border-white/95 shadow-[0_4px_20px_rgba(20,50,120,0.05),0_1px_3px_rgba(0,0,0,0.02)] hover:shadow-[0_8px_28px_rgba(20,50,120,0.1)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="w-8 h-8 rounded-xl flex items-center justify-center text-base" style={{ background: bg }}>{icon}</div>
        {trend && (
          <span
            className={`flex items-center gap-0.5 text-[9px] font-black px-2 py-0.5 rounded-full ${
              trend === 'up'
                ? 'bg-[#d1fae5] text-[#059669] border border-[#a7f3d0]'
                : 'bg-[#fee2e2] text-[#dc2626] border border-[#fecaca]'
            }`}
          >
            <span className="text-[7px]">{trend === 'up' ? '▲' : '▼'}</span> {trendLabel}
          </span>
        )}
      </div>
      <div>
        <p className="text-xl font-black tracking-tight leading-none mb-1" style={{ color }}>{value}</p>
        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">{sub}</p>
      </div>
    </div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

export default function ChurchDashboardPage() {
  const { tradition, setTradition, meta, switchVersion } = useChurchTradition();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [guideOpen, setGuideOpen] = useState(false);
  const [paySearch, setPaySearch] = useState('');
  const [payPage, setPayPage] = useState(1);
  const [visitorSearch, setVisitorSearch] = useState('');
  const [visitorPage, setVisitorPage] = useState(1);

  const load = useCallback(async () => {
    try {
      const res = await apiFetch(`/api/church/dashboard?tradition=${encodeURIComponent(tradition)}`);
      setData(res);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, [tradition, switchVersion]);

  useEffect(() => {
    load();
  }, [load]);

  const k = data?.kpis || {};
  const recentGiving: any[] = useMemo(() => data?.recentGiving || [], [data]);
  const recentVisitors: any[] = useMemo(() => data?.recentVisitors || [], [data]);

  const filteredGiving = useMemo(() => {
    const q = paySearch.trim().toLowerCase();
    return q
      ? recentGiving.filter((g) => `${g.donor_name} ${g.giving_type} ${g.receipt_number}`.toLowerCase().includes(q))
      : recentGiving;
  }, [recentGiving, paySearch]);
  const totalPayPages = Math.max(1, Math.ceil(filteredGiving.length / 5));
  const paginatedGiving = filteredGiving.slice((payPage - 1) * 5, payPage * 5);

  const filteredVisitors = useMemo(() => {
    const q = visitorSearch.trim().toLowerCase();
    return q
      ? recentVisitors.filter((v) => `${v.full_name} ${v.phone} ${v.follow_up_status}`.toLowerCase().includes(q))
      : recentVisitors;
  }, [recentVisitors, visitorSearch]);
  const totalVisitorPages = Math.max(1, Math.ceil(filteredVisitors.length / 5));
  const paginatedVisitors = filteredVisitors.slice((visitorPage - 1) * 5, visitorPage * 5);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-[22px] bg-white/80" />)}
        </div>
        <div className="h-28 rounded-[22px] bg-white/80" />
      </div>
    );
  }

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(0, daysInMonth - now.getDate());
  const monthPct = Math.round((now.getDate() / daysInMonth) * 100);

  const visitorIntegratedPct = k.totalVisitors > 0 ? Math.round((k.integratedVisitors / k.totalVisitors) * 100) : 80;
  const attPct = k.totalMembers > 0 ? Math.min(100, Math.round((k.latestAttendance / Math.max(k.totalMembers, 1)) * 100)) : 92;
  const healthScore = Math.min(100, Math.round(attPct * 0.35 + (k.pledgeCompletionPct || 75) * 0.35 + (k.baptizedPct || 80) * 0.3));
  const healthColor = healthScore >= 75 ? '#10b981' : healthScore >= 50 ? '#f59e0b' : '#ef4444';
  const healthLabel = healthScore >= 75 ? 'Excellent' : healthScore >= 50 ? 'Good' : 'Needs Attention';
  const operatingRatio = k.totalGivingAll > 0 ? Math.round((k.totalExpensesAll / k.totalGivingAll) * 100) : 0;

  const sabbathComp = data?.comparison?.sabbath || {};
  const sundayComp = data?.comparison?.sunday || {};

  return (
    <div className="space-y-4">
      {/* ══════════════════════════════════════════════════
          🕯️ / ⛪ EXECUTIVE SABBATH & SUNDAY SANCTUARY SWITCHER
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/90 backdrop-blur-xl border border-white rounded-[24px] p-4 shadow-[0_6px_28px_rgba(15,40,90,0.07)] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md"
              style={{ background: meta.gradient }}
            >
              {tradition === 'sabbath' ? <Sparkles className="w-5 h-5 text-amber-300" /> : tradition === 'sunday' ? <Sun className="w-5 h-5 text-amber-300" /> : <Layers className="w-5 h-5 text-amber-300" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight">
                  {data?.church?.church_name || 'Alpha Grace Sanctuary'} · {meta.label}
                </h1>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                  data?.schemaSeparated
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {data?.schemaSeparated ? '✓ Isolated DB Partition' : 'Smart Separation Mode'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5">{meta.scheduleSummary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-[#f1f6fd] p-1 rounded-2xl border border-slate-200/80 flex items-center gap-1">
              {([
                { id: 'sabbath', label: '🕯️ Sabbath Church' },
                { id: 'sunday', label: '⛪ Sunday Church' },
                { id: 'all', label: '🌐 Combined' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTradition(opt.id);
                    toast.success(`Loaded ${TRADITION_META[opt.id].label}`);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-[11px] font-black transition-all whitespace-nowrap ${
                    tradition === opt.id
                      ? TRADITION_META[opt.id].pillActiveClass
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5"
            >
              <Info size={13} className="text-blue-600" />
              <span>How Separated</span>
            </button>
          </div>
        </div>

        {/* Live Side-by-Side Sabbath vs Sunday Comparison Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setTradition('sabbath')}
            className={`text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
              tradition === 'sabbath'
                ? 'border-emerald-400 bg-gradient-to-r from-emerald-50/90 to-teal-50/70 shadow-sm ring-1 ring-emerald-400/40'
                : 'border-slate-200/80 bg-[#f8faff] hover:bg-emerald-50/40'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-black text-slate-900">Sabbath Church (Saturday)</span>
                {tradition === 'sabbath' && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[9px] font-black">ACTIVE</span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                Latest: {sabbathComp.latestServiceName || 'Sabbath Divine Service'} ({sabbathComp.servicesCount ?? 0} services)
              </p>
            </div>
            <div className="flex items-center gap-3 text-right shrink-0">
              <div>
                <p className="text-xs font-black text-slate-900">{sabbathComp.membersCount ?? 0}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase">Members</p>
              </div>
              <div>
                <p className="text-xs font-black text-emerald-700 font-mono">{fmtShort(sabbathComp.totalGiving || 0)}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase">Giving</p>
              </div>
              <div>
                <p className="text-xs font-black text-indigo-700">{sabbathComp.latestAttendance ?? 0}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase">Att.</p>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTradition('sunday')}
            className={`text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
              tradition === 'sunday'
                ? 'border-blue-400 bg-gradient-to-r from-blue-50/90 to-indigo-50/70 shadow-sm ring-1 ring-blue-400/40'
                : 'border-slate-200/80 bg-[#f8faff] hover:bg-blue-50/40'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span className="text-xs font-black text-slate-900">Sunday Church (Lord&apos;s Day)</span>
                {tradition === 'sunday' && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[9px] font-black">ACTIVE</span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 mt-0.5 truncate">
                Latest: {sundayComp.latestServiceName || 'Sunday Celebration'} ({sundayComp.servicesCount ?? 0} services)
              </p>
            </div>
            <div className="flex items-center gap-3 text-right shrink-0">
              <div>
                <p className="text-xs font-black text-slate-900">{sundayComp.membersCount ?? 0}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase">Members</p>
              </div>
              <div>
                <p className="text-xs font-black text-blue-700 font-mono">{fmtShort(sundayComp.totalGiving || 0)}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase">Giving</p>
              </div>
              <div>
                <p className="text-xs font-black text-indigo-700">{sundayComp.latestAttendance ?? 0}</p>
                <p className="text-[9px] text-slate-400 font-bold uppercase">Att.</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Separation Architecture Guide Modal */}
      {guideOpen && (
        <div className="fixed inset-0 z-[130] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setGuideOpen(false)}>
          <div className="bg-white rounded-[26px] border border-white max-w-xl w-full shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 text-white flex items-center justify-between" style={{ background: meta.gradient }}>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="text-sm font-black">Sabbath &amp; Sunday Clean Separation Architecture</h3>
                  <p className="text-[11px] text-blue-100">Isolated records, custom liturgy schedules &amp; zero data mixing</p>
                </div>
              </div>
              <button type="button" onClick={() => setGuideOpen(false)} className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-600">
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                <p className="font-black text-emerald-900">1. Tradition Partitioning Across Every Module</p>
                <p className="mt-1">Every Member, Service Headcount, Biometric Check-In, Tithe/Offering, Pledge, Expense, Visitor, Ministry, Roster, Sermon &amp; Event is stamped with <code className="font-mono font-bold">worship_tradition</code> (<code className="font-mono">sabbath</code> or <code className="font-mono">sunday</code>). Switching at the top scopes ALL pages &amp; exports cleanly.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                <p className="font-black text-blue-900">2. Tailored Service &amp; Department Terminology</p>
                <p className="mt-1">Sabbath mode uses <strong>Sabbath School, Divine Service, AY Program, Friday Vespers</strong> and Sabbath Child classes (Cradle Roll–Earliteen). Sunday mode uses <strong>First/Second Service, Kesha/Vigil, Sunday School</strong>.</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                <p className="font-black text-amber-900">3. Supabase SQL Status: {data?.schemaSeparated ? 'Partition Active' : 'Run Migration 004 Recommended'}</p>
                <p className="mt-1">Execute <code className="font-mono font-bold">supabase/migrations/004_sabbath_sunday_churches.sql</code> in Supabase SQL Editor to lock hard database isolation and add separate Sabbath/Sunday branches (existing data safely defaults to <code className="font-mono">sabbath</code>).</p>
              </div>
              <div className="flex justify-end pt-2">
                <button type="button" onClick={() => setGuideOpen(false)} className="px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-black">Got It</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          ✨ ULTRA-PREMIUM 4-STAT HERO CARDS (EXACT APSIMS STYLE)
      ══════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Total Members */}
        <Link
          href="/dashboard/members"
          className="group relative border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_rgba(37,99,235,0.16)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 55%, #f0f7ff 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #3b82f6 42%, #1d4ed8 82%, #1e40af 100%)',
                boxShadow: '0 12px 28px -4px rgba(37,99,235,0.65), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
              }}
            >
              <Users size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 tracking-tight leading-none">{k.totalMembers ?? 0}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Total Members</p>
            </div>
          </div>
          <div className="absolute top-3.5 right-3.5 z-10">
            <span className="flex items-center gap-0.5 bg-[#d1fae5]/80 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
              ▲ {k.baptizedPct ?? 0}% Baptized
            </span>
          </div>
          <div className="absolute right-0 bottom-0 w-[55%] h-13 pointer-events-none opacity-90">
            <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chBlueStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="chBlueArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d="M0,52 Q25,50 48,44 T92,30 T132,42 T168,16 T200,22 L200,60 L0,60 Z" fill="url(#chBlueArea)" />
              <path d="M0,52 Q25,50 48,44 T92,30 T132,42 T168,16 T200,22" fill="none" stroke="url(#chBlueStroke)" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
        </Link>

        {/* Card 2: Service Attendance */}
        <Link
          href="/dashboard/attendance"
          className="group relative border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_rgba(124,58,237,0.16)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 55%, #faf5ff 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #a855f7 42%, #7c3aed 82%, #581c87 100%)',
                boxShadow: '0 12px 28px -4px rgba(124,58,237,0.65), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
              }}
            >
              <UserPlus size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 tracking-tight leading-none">{k.latestAttendance ?? 0}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Last Service</p>
            </div>
          </div>
          <div className="absolute top-3.5 right-3.5 z-10">
            <span className="flex items-center gap-0.5 bg-[#d1fae5]/80 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
              ▲ {k.totalSalvations ?? 0} Salvations
            </span>
          </div>
          <div className="absolute right-0 bottom-0 w-[55%] h-13 pointer-events-none opacity-90">
            <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chPurpStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0" />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="chPurpArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d="M0,52 Q30,48 58,40 T102,26 T142,38 T174,14 T200,20 L200,60 L0,60 Z" fill="url(#chPurpArea)" />
              <path d="M0,52 Q30,48 58,40 T102,26 T142,38 T174,14 T200,20" fill="none" stroke="url(#chPurpStroke)" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
        </Link>

        {/* Card 3: Monthly Tithes & Offerings */}
        <Link
          href="/dashboard/giving"
          className="group relative border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_rgba(16,185,129,0.16)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #ffffff 0%, #ffffff 55%, #f0fdf4 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #86efac 0%, #22c55e 42%, #059669 82%, #064e3b 100%)',
                boxShadow: '0 12px 28px -4px rgba(16,185,129,0.65), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
              }}
            >
              <Wallet size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[19px] lg:text-[21px] font-black text-slate-800 tracking-tight leading-none">
                {fmtKES(k.totalGivingAll)}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Tithes &amp; Offerings</p>
            </div>
          </div>
          <div className="absolute top-3.5 right-3.5 z-10">
            <span className="flex items-center gap-0.5 bg-[#d1fae5]/80 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
              ▲ {k.pledgeCompletionPct ?? 0}% Pledged
            </span>
          </div>
          <div className="absolute right-0 bottom-0 w-[55%] h-13 pointer-events-none opacity-90">
            <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chGreenStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="chGreenArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d="M0,50 Q25,48 52,42 T98,28 T138,40 T170,12 T200,18 L200,60 L0,60 Z" fill="url(#chGreenArea)" />
              <path d="M0,50 Q25,48 52,42 T98,28 T138,40 T170,12 T200,18" fill="none" stroke="url(#chGreenStroke)" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
        </Link>

        {/* Card 4: Follow-Ups & Prayers */}
        <Link
          href="/dashboard/pastoral-care"
          className="group relative border border-amber-200/75 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(245,158,11,0.09),0_1px_3px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_36px_rgba(245,158,11,0.2)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex items-center justify-between min-h-[92px]"
          style={{ background: 'linear-gradient(180deg, #fffcf5 0%, #fff9ec 45%, #fef3c7 100%)' }}
        >
          <div className="flex items-center gap-4 relative z-10">
            <div
              className="w-[52px] h-[52px] rounded-full flex items-center justify-center text-white flex-shrink-0 transition-transform duration-200 group-hover:scale-105"
              style={{
                background: 'radial-gradient(circle at 32% 28%, #fde047 0%, #f59e0b 42%, #d97706 82%, #78350f 100%)',
                boxShadow: '0 12px 28px -4px rgba(245,158,11,0.65), inset 0 2px 4px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.22)',
              }}
            >
              <AlertTriangle size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[24px] font-black text-slate-800 tracking-tight leading-none">
                {(k.pendingVisitors ?? 0) + (k.activePrayers ?? 0)}
              </p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Follow-Ups &amp; Prayers</p>
            </div>
          </div>
          <div className="absolute top-3.5 right-3.5 z-10">
            <span className="flex items-center gap-0.5 bg-[#fef3c7] text-[#b45309] border border-[#fde68a] text-[9px] font-black px-2 py-0.5 rounded-full">
              {k.pendingVisitors ?? 0} Visitors
            </span>
          </div>
          <div className="absolute right-0 bottom-0 w-[55%] h-13 pointer-events-none opacity-90">
            <svg viewBox="0 0 200 60" className="w-full h-full" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chAmberStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0" />
                  <stop offset="100%" stopColor="#d97706" stopOpacity="1" />
                </linearGradient>
                <linearGradient id="chAmberArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d="M0,52 Q28,50 56,44 T100,30 T140,40 T172,16 T200,22 L200,60 L0,60 Z" fill="url(#chAmberArea)" />
              <path d="M0,52 Q28,50 56,44 T100,30 T140,40 T172,16 T200,22" fill="none" stroke="url(#chAmberStroke)" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </div>
        </Link>
      </div>

      {/* ══════════════════════════════════════════════════
          ⚡ QUICK ACTIONS (10 Solid 3D Squircles)
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] rounded-[22px] px-5 py-3.5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-blue-600" />
            <h2 className="text-xs font-black text-slate-800 tracking-tight">Quick Actions</h2>
          </div>
          <Link href="/dashboard/settings" className="text-[11px] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
            <span>All Modules</span> <ArrowRight size={12} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2.5">
          {[
            { label: 'Record Tithe', href: '/dashboard/giving', icon: CreditCard, color: '#1d63ed', bg: 'linear-gradient(180deg, #f0f7ff 0%, #e2efff 100%)', border: '#bfdbfe' },
            { label: 'Add Member', href: '/dashboard/members', icon: UserPlus, color: '#2563eb', bg: 'linear-gradient(180deg, #f2f5ff 0%, #e5ebff 100%)', border: '#c7d2fe' },
            { label: 'Attendance', href: '/dashboard/attendance', icon: CheckCircle2, color: '#10b981', bg: 'linear-gradient(180deg, #f0fdf6 0%, #dcfce7 100%)', border: '#86efac' },
            { label: 'First-Timers', href: '/dashboard/visitors', icon: UsersRound, color: '#f59e0b', bg: 'linear-gradient(180deg, #fff7ed 0%, #ffedd5 100%)', border: '#fed7aa' },
            { label: 'Bulk SMS', href: '/dashboard/communication', icon: Mail, color: '#2563eb', bg: 'linear-gradient(180deg, #f0f7ff 0%, #e0f0fe 100%)', border: '#bae6fd' },
            { label: 'Pledges', href: '/dashboard/pledges', icon: BarChart3, color: '#0891b2', bg: 'linear-gradient(180deg, #f0fdfa 0%, #ccfbf1 100%)', border: '#99f6e4' },
            { label: 'Expenses', href: '/dashboard/finance', icon: Wallet, color: '#ea580c', bg: 'linear-gradient(180deg, #fff7ed 0%, #fed7aa 100%)', border: '#fdba74' },
            { label: 'Ministries', href: '/dashboard/ministries', icon: HeartHandshake, color: '#2563eb', bg: 'linear-gradient(180deg, #f0f7ff 0%, #dbeafe 100%)', border: '#93c5fd' },
            { label: 'Sermons', href: '/dashboard/sermons', icon: BookOpen, color: '#059669', bg: 'linear-gradient(180deg, #f0fdf4 0%, #bbf7d0 100%)', border: '#86efac' },
            { label: 'Settings', href: '/dashboard/settings', icon: Settings, color: '#7c3aed', bg: 'linear-gradient(180deg, #faf5ff 0%, #ede9fe 100%)', border: '#ddd6fe' },
          ].map((btn, i) => {
            const Icon = btn.icon;
            return (
              <Link
                key={i}
                href={btn.href}
                className="group/btn flex flex-col items-center justify-center p-3 rounded-[16px] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md text-center"
                style={{
                  background: btn.bg,
                  border: `1px solid ${btn.border}`,
                  boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.9)',
                }}
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-1 group-hover/btn:scale-105 transition-transform" style={{ color: btn.color }}>
                  <Icon size={22} />
                </div>
                <span className="text-[10px] font-black text-slate-700 leading-tight whitespace-nowrap group-hover/btn:text-blue-600">
                  {btn.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          3 COMPACT HEALTH, CYCLE & LIVE REALTIME CARDS
      ══════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[20px] px-4 py-3 shadow-[0_4px_20px_rgba(20,50,120,0.05)] flex items-center gap-3.5 min-h-[76px]">
          <div className="relative w-11 h-11 flex-shrink-0">
            <svg viewBox="0 0 36 36" className="w-11 h-11 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" stroke="#eef2f6" strokeWidth="3" />
              <circle cx="18" cy="18" r="15" fill="none" stroke={healthColor} strokeWidth="3" strokeDasharray={`${healthScore} 100`} strokeLinecap="round" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-[11px] font-black" style={{ color: healthColor }}>{healthScore}%</span>
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <p className="text-xs font-black text-slate-800 tracking-tight">Sanctuary Health</p>
              <span
                className="text-[9px] font-black px-2 py-0.5 rounded-full"
                style={{
                  background: healthScore >= 75 ? '#d1fae5' : '#fef3c7',
                  color: healthScore >= 75 ? '#065f46' : '#92400e',
                }}
              >
                {healthLabel}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5 truncate">Attendance · Pledges · Discipleship</p>
          </div>
        </div>

        <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[20px] px-4 py-3 shadow-[0_4px_20px_rgba(20,50,120,0.05)] flex flex-col justify-center min-h-[76px]">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-blue-600" />
              <p className="text-xs font-black text-slate-800 tracking-tight">
                {now.toLocaleDateString('en-KE', { month: 'long', year: 'numeric' })}
              </p>
            </div>
            <span className="text-[10px] font-bold text-blue-600 bg-blue-50/80 px-2 py-0.5 rounded-full border border-blue-100">
              {daysRemaining} days left
            </span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${monthPct}%`, background: 'linear-gradient(90deg, #3b82f6 0%, #6366f1 100%)' }} />
          </div>
          <div className="flex items-center justify-between mt-1 text-[9px] text-slate-400 font-semibold">
            <span>Monthly stewardship cycle</span>
            <span>{monthPct}%</span>
          </div>
        </div>

        <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[20px] px-4 py-3 shadow-[0_4px_20px_rgba(20,50,120,0.05)] flex flex-col justify-center min-h-[76px] overflow-hidden">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
            </span>
            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-wider">Live _Church Feed</p>
          </div>
          <p className="text-[11px] text-slate-700 font-medium truncate">
            {recentGiving[0]
              ? `Latest: ${recentGiving[0].donor_name} gave ${fmtKES(recentGiving[0].amount)} (${recentGiving[0].giving_type})`
              : 'All _Church systems synced & operating normally'}
          </p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          PILL TAB NAVIGATION (EXACT APSIMS STYLE)
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex items-center gap-1.5 overflow-x-auto">
        {[
          { key: 'overview', label: 'Overview', emoji: '⛪' },
          { key: 'finance', label: 'Tithes & Finance', emoji: '💰' },
          { key: 'congregation', label: 'Congregation', emoji: '👥' },
          { key: 'pastoral', label: 'Pastoral & Care', emoji: '🙏' },
          { key: 'ministries', label: 'Ministries & Cells', emoji: '🤝' },
          { key: 'portals', label: 'Portal & Audit', emoji: '🔑' },
        ].map((t) => {
          const isAct = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as TabKey)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black transition-all flex-shrink-0 ${
                isAct
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.4)] scale-[1.02]'
                  : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50/60 font-bold'
              }`}
            >
              <span className="text-sm">{t.emoji}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ══════════════════════════════════════════════════
          TAB CONTENT
      ══════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* 4 Sizable StatCards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard icon="⛪" label="Active Members" value={String(k.activeMembers ?? 0)} sub={`${k.maleMembers ?? 0} men · ${k.femaleMembers ?? 0} women`} color="#2563eb" bg="#eff6ff" trend="up" trendLabel={`${k.baptizedPct ?? 0}% baptized`} href="/dashboard/members" />
            <StatCard icon="💰" label="Monthly Giving" value={fmtShort(k.monthlyGiving)} sub={`All-time ${fmtShort(k.totalGivingAll)}`} color="#059669" bg="#ecfdf5" trend="up" trendLabel={`${k.pledgeCompletionPct ?? 0}% pledges`} href="/dashboard/giving" />
            <StatCard icon="✅" label={tradition === 'sabbath' ? 'Last Sabbath' : tradition === 'sunday' ? 'Last Sunday' : 'Last Service'} value={String(k.latestAttendance ?? 0)} sub={k.latestServiceName || meta.defaultServiceName} color="#0891b2" bg="#e0f2fe" trend="up" trendLabel={`${k.latestSalvations ?? 0} saved`} href="/dashboard/attendance" />
            <StatCard icon="📊" label="Net Position" value={fmtShort(Math.abs(k.netSurplus || 0))} sub={`Exp ${fmtShort(k.totalExpensesAll)}`} color={(k.netSurplus || 0) >= 0 ? '#7c3aed' : '#dc2626'} bg="#f5f3ff" trend={(k.netSurplus || 0) >= 0 ? 'up' : 'down'} trendLabel={(k.netSurplus || 0) >= 0 ? 'Surplus' : 'Deficit'} href="/dashboard/finance" />
          </div>

          {/* Ultra Middle Section: Spline Area + 4 Circular Meters */}
          <UltraMiddleChurchSection
            totalCollected={k.totalGivingAll || 0}
            totalOutstanding={Math.max(0, (k.totalPledged || 0) - (k.totalPledgePaid || 0))}
            totalExpected={k.totalPledged || 0}
            collectionRate={k.pledgeCompletionPct || 0}
            attendancePct={attPct}
            baptizedPct={k.baptizedPct || 0}
            pledgeRate={k.pledgeCompletionPct || 0}
            followUpPct={visitorIntegratedPct}
            monthlyData={data?.monthlyTrend || []}
          />

          {/* 3 Side-by-Side Activity Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            {/* Recent Activity */}
            <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <Activity size={15} className="text-blue-600" />
                    <h3 className="text-xs font-black text-slate-800">Recent Stewardship</h3>
                  </div>
                  <Link href="/dashboard/giving" className="text-[11px] font-bold text-blue-600 flex items-center gap-0.5">
                    View All <ChevronRight size={12} />
                  </Link>
                </div>
                <div className="space-y-3">
                  {recentGiving.slice(0, 5).map((g: any) => (
                    <div key={g.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                        <span className="text-[11px] font-semibold text-slate-700 truncate">
                          {g.donor_name} · {g.giving_type}
                        </span>
                      </div>
                      <span className="text-[10px] font-black text-emerald-700 whitespace-nowrap font-mono">{fmtKES(g.amount)}</span>
                    </div>
                  ))}
                  {recentGiving.length === 0 && <p className="text-xs text-slate-400 py-4 text-center">No recent giving</p>}
                </div>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                <span className="text-emerald-600 font-bold">● Live Ledger</span>
                <span>M-Pesa &amp; Cash Synced</span>
              </div>
            </div>

            {/* Upcoming Events */}
            <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <Calendar size={15} className="text-blue-600" />
                    <h3 className="text-xs font-black text-slate-800">Upcoming Church Events</h3>
                  </div>
                  <Link href="/dashboard/events" className="text-[11px] font-bold text-blue-600 flex items-center gap-0.5">
                    Calendar <ChevronRight size={12} />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {(data?.upcomingEvents || []).slice(0, 4).map((ev: any) => {
                    const dt = new Date(ev.start_datetime);
                    return (
                      <div key={ev.id} className="flex items-center gap-3 p-2 rounded-xl bg-slate-50/80">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex flex-col items-center justify-center flex-shrink-0">
                          <span className="text-[9px] font-bold uppercase">{dt.toLocaleDateString('en-KE', { month: 'short' })}</span>
                          <span className="text-xs font-black leading-none">{dt.getDate()}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 truncate">{ev.title}</p>
                          <p className="text-[10px] text-slate-400 truncate">{ev.location}</p>
                        </div>
                      </div>
                    );
                  })}
                  {(data?.upcomingEvents || []).length === 0 && <p className="text-xs text-slate-400 py-4 text-center">No upcoming events</p>}
                </div>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 text-[10px] text-slate-400">Published to Member App</div>
            </div>

            {/* Active Ministries & Prayer */}
            <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <HeartHandshake size={15} className="text-blue-600" />
                    <h3 className="text-xs font-black text-slate-800">Ministries &amp; Departments</h3>
                  </div>
                  <Link href="/dashboard/ministries" className="text-[11px] font-bold text-blue-600 flex items-center gap-0.5">
                    Manage <ChevronRight size={12} />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {(data?.ministries || []).slice(0, 5).map((m: any, idx: number) => (
                    <div key={m.id} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-black text-[10px] flex items-center justify-center flex-shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-800 truncate">{m.ministry_name}</p>
                          <p className="text-[9px] text-slate-400 truncate">{m.leader_name || m.category}</p>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{m.category}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-3 mt-3 border-t border-slate-100 flex justify-between text-[10px] text-slate-400">
                <span>{k.ministriesCount ?? 0} Ministries</span>
                <span>{k.cellGroupsCount ?? 0} Cell Groups</span>
              </div>
            </div>
          </div>

          {/* 4 Executive Intelligence Ratios Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Operating Ratio', value: `${operatingRatio}%`, icon: '⚖️', color: operatingRatio <= 85 ? '#059669' : '#dc2626', bg: '#ecfdf5', sub: 'Expenses vs Giving', badge: operatingRatio <= 85 ? 'Optimal' : 'Watch' },
              { label: 'Baptism Coverage', value: `${k.baptizedPct ?? 0}%`, icon: '💧', color: '#2563eb', bg: '#eff6ff', sub: `${k.baptizedMembers ?? 0} Baptized`, badge: 'Sacraments' },
              { label: 'Pledge Fulfillment', value: `${k.pledgeCompletionPct ?? 0}%`, icon: '🏛️', color: '#7c3aed', bg: '#f5f3ff', sub: `${fmtShort(k.totalPledgePaid)} collected`, badge: 'Building' },
              { label: 'Prayer Altar', value: `${k.activePrayers ?? 0} Active`, icon: '🙏', color: '#d97706', bg: '#fef3c7', sub: `${k.answeredPrayers ?? 0} answered`, badge: 'Pastoral' },
            ].map((item, idx) => (
              <div key={idx} className="bg-white/85 backdrop-blur-xl rounded-[20px] p-3.5 border border-white/95 shadow-[0_4px_20px_rgba(20,50,120,0.05)] flex flex-col justify-between">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm" style={{ background: item.bg }}>{item.icon}</div>
                  <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{item.badge}</span>
                </div>
                <div>
                  <p className="text-lg font-black tracking-tight" style={{ color: item.color }}>{item.value}</p>
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mt-0.5">{item.label}</p>
                  <p className="text-[10px] text-slate-500 font-medium truncate mt-0.5">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Intelligent Sanctuary Advisory & Action Engine */}
          <div className="bg-white/85 backdrop-blur-xl rounded-[22px] border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <Sparkles size={14} />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-800 tracking-tight">Intelligent Sanctuary Recommendations ({meta.label})</h3>
                  <p className="text-[10px] text-slate-400 font-medium">Real-time pastoral, attendance &amp; stewardship triggers computed from live database telemetry</p>
                </div>
              </div>
              <Link href="/dashboard/events" className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1">
                <span>Open {meta.shortLabel} Calendar</span> <ChevronRight size={12} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              <Link href="/dashboard/visitors" className="p-3 rounded-2xl bg-[#f5f8fd] hover:bg-blue-50/70 border border-blue-100 flex items-center justify-between gap-2 transition">
                <div className="min-w-0">
                  <span className="text-[9px] font-black uppercase text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">Shepherding Priority</span>
                  <p className="text-xs font-black text-slate-800 mt-1 truncate">
                    {(k.pendingVisitors ?? 0) > 0
                      ? `${k.pendingVisitors} First-Timers Awaiting Follow-Up`
                      : 'All Visitors Shepherded'}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">Assign elders/deacons &amp; send SMS</p>
                </div>
                <ArrowRight size={14} className="text-blue-600 shrink-0" />
              </Link>

              <Link href="/dashboard/pastoral-care" className="p-3 rounded-2xl bg-[#f5f8fd] hover:bg-emerald-50/70 border border-emerald-100 flex items-center justify-between gap-2 transition">
                <div className="min-w-0">
                  <span className="text-[9px] font-black uppercase text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">Discipleship &amp; Baptism</span>
                  <p className="text-xs font-black text-slate-800 mt-1 truncate">
                    {Math.max(0, (k.totalMembers ?? 0) - (k.baptizedMembers ?? 0))} Candidates Unbaptized
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {tradition === 'sunday' ? 'Schedule Water Baptism Service' : 'Prepare Baptismal Sabbath Pool'}
                  </p>
                </div>
                <ArrowRight size={14} className="text-emerald-600 shrink-0" />
              </Link>

              <Link href="/dashboard/finance" className="p-3 rounded-2xl bg-[#f5f8fd] hover:bg-purple-50/70 border border-purple-100 flex items-center justify-between gap-2 transition">
                <div className="min-w-0">
                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${operatingRatio <= 85 ? 'text-emerald-700 bg-emerald-100' : 'text-rose-700 bg-rose-100'}`}>
                    {operatingRatio <= 85 ? 'Healthy Stewardship' : 'High Spend Advisory'}
                  </span>
                  <p className="text-xs font-black text-slate-800 mt-1 truncate">
                    Operating Spend at {operatingRatio}% of Giving
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">Review vouchers, P&amp;L &amp; payroll</p>
                </div>
                <ArrowRight size={14} className="text-purple-600 shrink-0" />
              </Link>
            </div>
          </div>

          {/* 12-Month Giving vs Expenses + Giving Breakdown Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <div className="lg:col-span-2 bg-white/85 backdrop-blur-xl rounded-[22px] border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06)] p-4">
              <SH title="📊 Tithes & Offerings vs Expenses — 12 Months" sub="Monthly stewardship inflow vs approved expenses" href="/dashboard/giving" linkLabel="Full Ledger" />
              <div className="flex items-center gap-4 mb-1 text-[10px]">
                <span className="flex items-center gap-1.5 font-bold text-slate-600"><span className="w-2.5 h-2.5 rounded bg-blue-500 inline-block" />Giving</span>
                <span className="flex items-center gap-1.5 font-bold text-slate-600"><span className="w-2.5 h-2.5 rounded bg-rose-400 inline-block" />Expenses</span>
              </div>
              <GivingVsExpensesBarChart data={data?.monthlyTrend || []} />
            </div>

            <div className="bg-white/85 backdrop-blur-xl rounded-[22px] border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06)] p-4 flex flex-col justify-between">
              <SH title="💎 Giving Breakdown" sub="By category & channel" href="/dashboard/giving" />
              <GivingDonutWidget
                segments={(data?.givingBreakdown || []).map((g: any) => ({ label: g.type, value: g.total }))}
                totalLabel={fmtShort(k.totalGivingAll)}
              />
              <div className="grid grid-cols-3 gap-1.5 text-center pt-2 mt-2 border-t border-slate-100">
                <div className="rounded-xl py-1.5 bg-emerald-50">
                  <p className="text-xs font-black text-emerald-700">{k.ministriesCount ?? 0}</p>
                  <p className="text-[9px] font-bold text-slate-500">Ministries</p>
                </div>
                <div className="rounded-xl py-1.5 bg-blue-50">
                  <p className="text-xs font-black text-blue-700">{k.cellGroupsCount ?? 0}</p>
                  <p className="text-[9px] font-bold text-slate-500">Cells</p>
                </div>
                <div className="rounded-xl py-1.5 bg-amber-50">
                  <p className="text-xs font-black text-amber-700">{fmtShort(k.totalWelfareDisbursed)}</p>
                  <p className="text-[9px] font-bold text-slate-500">Welfare</p>
                </div>
              </div>
            </div>
          </div>

          {/* Side-by-Side Paginated DataGrids (EXACT APSIMS STYLE) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* Panel 1: Recent Tithes & Offerings */}
            <div className="bg-white/85 backdrop-blur-xl rounded-[22px] border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06)] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <DollarSign size={14} />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-slate-800">Recent Tithes &amp; Offerings</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Page {payPage} of {totalPayPages} · {filteredGiving.length} total</p>
                    </div>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 text-slate-400" size={11} />
                    <input
                      value={paySearch}
                      onChange={(e) => { setPaySearch(e.target.value); setPayPage(1); }}
                      placeholder="Search donor..."
                      className="pl-7 pr-2.5 py-1 text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-full focus:bg-white focus:border-blue-500 outline-none w-28 sm:w-36"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        <th className="pb-2">Donor</th>
                        <th className="pb-2 text-center">Date &amp; Method</th>
                        <th className="pb-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedGiving.map((g: any) => (
                        <tr key={g.id} className="hover:bg-blue-50/40">
                          <td className="py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0">
                                {(g.donor_name || 'A')[0]}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-800 leading-tight">{g.donor_name}</p>
                                <span className="text-[9px] text-slate-400">{g.giving_type} · {g.receipt_number}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 text-center">
                            <span className="text-[10px] font-medium text-slate-500 block">{g.giving_date}</span>
                            <span className="inline-block text-[8px] font-black px-1.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              {g.payment_method}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-mono text-xs font-black text-emerald-700 whitespace-nowrap">
                            {fmtKES(g.amount)}
                          </td>
                        </tr>
                      ))}
                      {paginatedGiving.length === 0 && (
                        <tr><td colSpan={3} className="py-8 text-center text-xs text-slate-400">No giving records found</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-400 font-medium">5 rows per page</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPayPage((p) => Math.max(1, p - 1))} disabled={payPage === 1} className="p-1 rounded-md border border-slate-200 disabled:opacity-40"><ChevronLeft size={11} /></button>
                  <span className="text-[10px] font-bold text-slate-700 px-1">{payPage} / {totalPayPages}</span>
                  <button onClick={() => setPayPage((p) => Math.min(totalPayPages, p + 1))} disabled={payPage === totalPayPages} className="p-1 rounded-md border border-slate-200 disabled:opacity-40"><ChevronRight size={11} /></button>
                </div>
              </div>
            </div>

            {/* Panel 2: First-Timers & Follow-Up */}
            <div className="bg-white/85 backdrop-blur-xl rounded-[22px] border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06)] p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Users size={14} />
                    </div>
                    <div>
                      <h3 className="text-xs font-black text-slate-800">First-Timers &amp; Follow-Up</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Page {visitorPage} of {totalVisitorPages} · {filteredVisitors.length} total</p>
                    </div>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2 text-slate-400" size={11} />
                    <input
                      value={visitorSearch}
                      onChange={(e) => { setVisitorSearch(e.target.value); setVisitorPage(1); }}
                      placeholder="Search visitor..."
                      className="pl-7 pr-2.5 py-1 text-[11px] font-semibold bg-slate-50 border border-slate-200 rounded-full focus:bg-white focus:border-blue-500 outline-none w-28 sm:w-36"
                    />
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        <th className="pb-2">Visitor</th>
                        <th className="pb-2 text-center">Service</th>
                        <th className="pb-2 text-right">Stage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paginatedVisitors.map((v: any) => (
                        <tr key={v.id} className="hover:bg-blue-50/40">
                          <td className="py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-black flex-shrink-0">
                                {(v.full_name || 'V')[0]}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-800 leading-tight">{v.full_name}</p>
                                <span className="text-[9px] text-slate-400">{v.phone}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 text-center">
                            <span className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full">{v.service_attended}</span>
                          </td>
                          <td className="py-2.5 text-right">
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {v.follow_up_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {paginatedVisitors.length === 0 && (
                        <tr><td colSpan={3} className="py-8 text-center text-xs text-slate-400">No first-timer records yet</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="pt-2.5 mt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-400 font-medium">5 rows per page</span>
                <div className="flex items-center gap-1">
                  <button onClick={() => setVisitorPage((p) => Math.max(1, p - 1))} disabled={visitorPage === 1} className="p-1 rounded-md border border-slate-200 disabled:opacity-40"><ChevronLeft size={11} /></button>
                  <span className="text-[10px] font-bold text-slate-700 px-1">{visitorPage} / {totalVisitorPages}</span>
                  <button onClick={() => setVisitorPage((p) => Math.min(totalVisitorPages, p + 1))} disabled={visitorPage === totalVisitorPages} className="p-1 rounded-md border border-slate-200 disabled:opacity-40"><ChevronRight size={11} /></button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tabs for Deep-Dive Views */}
      {activeTab !== 'overview' && (
        <div className="bg-white/90 backdrop-blur-xl rounded-[22px] border border-white/95 shadow-[0_4px_24px_rgba(20,50,120,0.06)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-800 capitalize">{activeTab} Intelligence</h2>
            <Link
              href={
                activeTab === 'finance' ? '/dashboard/giving' :
                activeTab === 'congregation' ? '/dashboard/members' :
                activeTab === 'pastoral' ? '/dashboard/pastoral-care' :
                activeTab === 'ministries' ? '/dashboard/ministries' : '/dashboard/users'
              }
              className="px-3.5 py-1.5 rounded-full bg-blue-600 text-white text-xs font-bold"
            >
              Open Full Module →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard icon="👥" label="Members" value={String(k.totalMembers ?? 0)} sub={`${k.baptizedMembers ?? 0} baptized`} color="#2563eb" bg="#eff6ff" href="/dashboard/members" />
            <StatCard icon="💰" label="Giving" value={fmtShort(k.totalGivingAll)} sub={`${fmtShort(k.monthlyGiving)} this month`} color="#059669" bg="#ecfdf5" href="/dashboard/giving" />
            <StatCard icon="🙏" label="Prayers" value={String(k.activePrayers ?? 0)} sub={`${k.answeredPrayers ?? 0} answered`} color="#d97706" bg="#fef3c7" href="/dashboard/pastoral-care" />
            <StatCard icon="🏛️" label="Pledges" value={`${k.pledgeCompletionPct ?? 0}%`} sub={fmtShort(k.totalPledgePaid)} color="#7c3aed" bg="#f5f3ff" href="/dashboard/pledges" />
          </div>
        </div>
      )}
    </div>
  );
}
