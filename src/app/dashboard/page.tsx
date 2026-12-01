'use client';

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  Users, UserPlus, DollarSign, CalendarCheck, Target, Heart,
  TrendingUp, ArrowUpRight, Sparkles, Calendar, RefreshCw,
  Download, Printer, Smartphone, HeartHandshake, Home, ShieldCheck,
  Search, Flame, Award, Layers, Wallet, Activity, ArrowRight,
} from 'lucide-react';
import { apiFetch, exportCsv } from '@/lib/client-api';
import { fmtKES, fmtDate } from '@/lib/church-utils';
import {
  StewardshipLinearChart,
  AttendanceLinearChart,
  PremiumDonutChart,
} from '@/components/UltraCharts';

type DashboardView = 'all' | 'finance' | 'growth' | 'pastoral';
type GridTab = 'giving' | 'services' | 'visitors' | 'pledges' | 'prayers' | 'ministries';

export default function UltraChurchDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [view, setView] = useState<DashboardView>('all');
  const [gridTab, setGridTab] = useState<GridTab>('giving');
  const [gridSearch, setGridSearch] = useState('');

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await apiFetch('/api/church/dashboard');
      setData(res);
      if (isRefresh) toast.success('Dashboard metrics refreshed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const k = data?.kpis || {};

  const activeGridRows = useMemo(() => {
    if (!data) return [];
    let list: any[] = [];
    if (gridTab === 'giving') list = data.recentGiving || [];
    else if (gridTab === 'services') list = data.recentServices || [];
    else if (gridTab === 'visitors') list = data.recentVisitors || [];
    else if (gridTab === 'pledges') list = data.pledges || [];
    else if (gridTab === 'prayers') list = data.recentPrayers || [];
    else if (gridTab === 'ministries') list = data.ministries || [];

    const q = gridSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [data, gridTab, gridSearch]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 rounded-3xl bg-indigo-100" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200" />)}
        </div>
      </div>
    );
  }

  const givingGrowth =
    k.prevMonthGiving > 0
      ? Math.round(((k.monthlyGiving - k.prevMonthGiving) / k.prevMonthGiving) * 100)
      : 100;
  const attGrowth =
    k.prevAttendance > 0
      ? Math.round(((k.latestAttendance - k.prevAttendance) / k.prevAttendance) * 100)
      : 0;
  const visitorConvRate =
    k.totalVisitors > 0 ? Math.round((k.integratedVisitors / k.totalVisitors) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* ═══ 1. ULTRA SANCTUARY COMMAND HERO ═══ */}
      <div className="rounded-3xl bg-gradient-to-br from-indigo-950 via-violet-900 to-indigo-800 text-white p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -bottom-24 w-72 h-72 rounded-full bg-teal-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold uppercase tracking-widest text-amber-300">
              <Sparkles className="w-3.5 h-3.5" /> Super Sanctuary Analytics &amp; Command Center
            </div>
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
              {data?.church?.church_name || 'Alpha Grace Sanctuary'}
            </h1>
            <p className="text-indigo-100/90 text-xs sm:text-sm max-w-2xl">
              {data?.church?.motto || 'Rooted in Christ, Serving Humanity'} · Senior Pastor:{' '}
              <span className="font-bold text-white">{data?.church?.senior_pastor || 'Rev. Dr. Samuel Kamau'}</span> ·{' '}
              Paybill <span className="font-mono font-bold text-amber-300">{data?.church?.mpesa_paybill || '522522'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              onClick={() => load(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh Live
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold transition"
            >
              <Printer className="w-3.5 h-3.5" /> Print Report
            </button>
            <Link
              href="/dashboard/giving"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-lg"
            >
              <Smartphone className="w-3.5 h-3.5" /> Record Tithe / M-Pesa
            </Link>
          </div>
        </div>

        {/* Quick Control Action Strip + Perspective Switcher */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/15 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
          <div className="flex flex-wrap gap-2">
            {[
              ['all', 'All Command'],
              ['finance', 'Finance & Stewardship'],
              ['growth', 'Congregation & Growth'],
              ['pastoral', 'Pastoral & Operations'],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setView(id as DashboardView)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                  view === id
                    ? 'bg-white text-indigo-950 shadow-md'
                    : 'bg-white/10 text-indigo-100 hover:bg-white/20'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {[
              ['/dashboard/members', '+ Member'],
              ['/dashboard/visitors', '+ First-Timer'],
              ['/dashboard/attendance', '+ Service Count'],
              ['/dashboard/pledges', '+ Pledge'],
              ['/dashboard/pastoral-care', '+ Prayer'],
              ['/dashboard/communication', 'Bulk SMS'],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 font-semibold text-white transition"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* ═══ 2. 8 PREMIUM KPI METRIC CARDS ═══ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/dashboard/members" className="group bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Total Congregation</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-110 transition">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{k.totalMembers ?? 0}</div>
          <div className="flex items-center justify-between text-xs mt-2">
            <span className="text-slate-500">{k.activeMembers ?? 0} active · {k.newConverts ?? 0} converts</span>
            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">{k.baptizedPct ?? 0}% baptized</span>
          </div>
        </Link>

        <Link href="/dashboard/giving" className="group bg-white border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Monthly Stewardship</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-2">{fmtKES(k.monthlyGiving)}</div>
          <div className="flex items-center justify-between text-xs mt-2">
            <span className="text-slate-500">All-time: {fmtKES(k.totalGivingAll)}</span>
            <span className={`px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-0.5 ${
              givingGrowth >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}>
              <ArrowUpRight className="w-3 h-3" /> {givingGrowth >= 0 ? `+${givingGrowth}%` : `${givingGrowth}%`}
            </span>
          </div>
        </Link>

        <Link href="/dashboard/attendance" className="group bg-white border border-slate-200/90 hover:border-violet-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Latest Service Attendance</span>
            <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center group-hover:scale-110 transition">
              <CalendarCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{k.latestAttendance ?? 0}</div>
          <div className="flex items-center justify-between text-xs mt-2">
            <span className="text-slate-500 truncate max-w-[160px]">{k.latestServiceName}</span>
            <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 font-bold">
              {attGrowth >= 0 ? `+${attGrowth}%` : `${attGrowth}%`} vs prev
            </span>
          </div>
        </Link>

        <Link href="/dashboard/pledges" className="group bg-white border border-slate-200/90 hover:border-amber-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Building &amp; Pledges</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition">
              <Target className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-amber-600 mt-2">{k.pledgeCompletionPct ?? 0}%</div>
          <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-500 to-orange-500" style={{ width: `${Math.min(100, k.pledgeCompletionPct ?? 0)}%` }} />
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5">{fmtKES(k.totalPledgePaid)} of {fmtKES(k.totalPledged)}</div>
        </Link>

        <Link href="/dashboard/visitors" className="group bg-white border border-slate-200/90 hover:border-teal-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">First-Timers &amp; Salvations</span>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-teal-700 mt-2">{k.totalVisitors ?? 0}</div>
          <div className="flex items-center justify-between text-xs mt-2">
            <span className="text-slate-500">{k.pendingVisitors ?? 0} pending call</span>
            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-bold">{k.totalSalvations ?? 0} salvations</span>
          </div>
        </Link>

        <Link href="/dashboard/finance" className="group bg-white border border-slate-200/90 hover:border-rose-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Net Church Surplus</span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">{fmtKES(k.netSurplus)}</div>
          <div className="text-xs text-slate-500 mt-2">
            Expenses: {fmtKES(k.totalExpensesAll)} · Welfare: {fmtKES(k.totalWelfareDisbursed)}
          </div>
        </Link>

        <Link href="/dashboard/pastoral-care" className="group bg-white border border-slate-200/90 hover:border-pink-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Prayer Altar &amp; Care</span>
            <div className="w-10 h-10 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center">
              <Heart className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-pink-600 mt-2">{k.activePrayers ?? 0}</div>
          <div className="text-xs text-slate-500 mt-2">
            Active requests · {k.answeredPrayers ?? 0} answered testimonies
          </div>
        </Link>

        <Link href="/dashboard/ministries" className="group bg-white border border-slate-200/90 hover:border-cyan-300 rounded-2xl p-5 shadow-sm hover:shadow-md transition">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Ministries, Cells &amp; Assets</span>
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {k.ministriesCount ?? 0} <span className="text-base font-bold text-slate-400">/ {k.cellGroupsCount ?? 0} cells</span>
          </div>
          <div className="text-xs text-slate-500 mt-2">
            Assets Value: {fmtKES(k.totalAssetsValue)}
          </div>
        </Link>
      </div>

      {/* ═══ 3. LINEAR CHARTS & DONUT ANALYTICS ═══ */}
      {(view === 'all' || view === 'finance') && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-600" /> 12-Month Stewardship vs Expenses (Linear Curve)
                </h2>
                <p className="text-xs text-slate-500">Hover any month point to inspect Giving, Expenses &amp; Net Surplus</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-emerald-600">
                  <span className="w-3 h-1 rounded-full bg-emerald-500" /> Giving
                </span>
                <span className="flex items-center gap-1.5 text-rose-500">
                  <span className="w-3 h-1 rounded-full bg-rose-500" /> Expenses
                </span>
              </div>
            </div>
            <StewardshipLinearChart data={data?.monthlyTrend || []} />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2 mb-4">
                <Layers className="w-4 h-4 text-indigo-600" /> Giving Allocation Mix
              </h2>
              <PremiumDonutChart
                segments={(data?.givingBreakdown || []).map((g: any) => ({ label: g.type, value: g.total }))}
                centerLabel="Total"
                centerValue={fmtKES(k.totalGivingAll)}
              />
            </div>
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                Payment Channels
              </div>
              <div className="flex flex-wrap gap-2">
                {(data?.paymentMethods || []).map((pm: any) => (
                  <span key={pm.method} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
                    {pm.method}: <span className="text-emerald-600">{fmtKES(pm.total)}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ 4. ATTENDANCE LINEAR CHART + CONVERSION FUNNEL + DEMOGRAPHICS ═══ */}
      {(view === 'all' || view === 'growth' || view === 'pastoral') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" /> Service Attendance &amp; Visitors Linear Trend
                </h2>
                <p className="text-xs text-slate-500">Multi-service attendance momentum across recent gatherings</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="text-indigo-600">● Total Attendance</span>
                <span className="text-amber-600">● First-Timers</span>
              </div>
            </div>
            <AttendanceLinearChart data={data?.serviceSeries || []} />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-500" /> Visitor Conversion Funnel
                </h2>
                <span className="text-xs font-bold text-teal-600">{visitorConvRate}% Integrated</span>
              </div>
              <div className="space-y-2.5">
                {(data?.visitorFunnel || []).map((f: any) => {
                  const maxF = Math.max(...(data?.visitorFunnel || []).map((x: any) => x.count), 1);
                  const w = Math.round((f.count / maxF) * 100);
                  return (
                    <div key={f.stage}>
                      <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                        <span>{f.stage}</span>
                        <span className="font-bold text-slate-900">{f.count}</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-teal-500" style={{ width: `${Math.max(4, w)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
                <div className="text-[11px] font-bold text-indigo-700">Gender Balance</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {k.maleMembers ?? 0}M / {k.femaleMembers ?? 0}F
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                <div className="text-[11px] font-bold text-emerald-700">Water Baptized</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {k.baptizedMembers ?? 0} ({k.baptizedPct ?? 0}%)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ 5. ULTRA MULTI-TAB DATAGRID COMMAND CENTER ═══ */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-600" /> Live Sanctuary DataGrid Explorer
            </h2>
            <p className="text-xs text-slate-500">Filter, inspect, and export real-time records across all _Church tables</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={gridSearch}
                onChange={(e) => setGridSearch(e.target.value)}
                placeholder="Filter grid rows..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <button
              onClick={() => exportCsv(`alphachurch-${gridTab}.csv`, activeGridRows)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {/* Grid Tabs */}
        <div className="px-5 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap gap-2 no-print">
          {[
            ['giving', 'Tithes & Receipts', '/dashboard/giving'],
            ['services', 'Service Attendance', '/dashboard/attendance'],
            ['visitors', 'First-Timers Pipeline', '/dashboard/visitors'],
            ['pledges', 'Building Pledges', '/dashboard/pledges'],
            ['prayers', 'Prayer Altar', '/dashboard/pastoral-care'],
            ['ministries', 'Ministries & Budget', '/dashboard/ministries'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setGridTab(id as GridTab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                gridTab === id
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Grid Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-200">
              {gridTab === 'giving' && (
                <tr>
                  <th className="px-5 py-3">Receipt #</th>
                  <th className="px-5 py-3">Donor / Member</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              )}
              {gridTab === 'services' && (
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Preacher</th>
                  <th className="px-5 py-3">Men / Women / Youth / Kids</th>
                  <th className="px-5 py-3">Visitors</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              )}
              {gridTab === 'visitors' && (
                <tr>
                  <th className="px-5 py-3">Visitor Name</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Visit Date</th>
                  <th className="px-5 py-3">Stage</th>
                </tr>
              )}
              {gridTab === 'pledges' && (
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Campaign</th>
                  <th className="px-5 py-3">Pledger</th>
                  <th className="px-5 py-3">Paid / Pledged</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              )}
              {gridTab === 'prayers' && (
                <tr>
                  <th className="px-5 py-3">Requester</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Request</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              )}
              {gridTab === 'ministries' && (
                <tr>
                  <th className="px-5 py-3">Code</th>
                  <th className="px-5 py-3">Ministry</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Leader</th>
                  <th className="px-5 py-3">Budget</th>
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeGridRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No matching records in this view.
                  </td>
                </tr>
              ) : (
                activeGridRows.map((r: any) => {
                  if (gridTab === 'giving') {
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-mono text-xs text-slate-500">{r.receipt_number}</td>
                        <td className="px-5 py-3 font-bold text-slate-900">{r.donor_name}</td>
                        <td className="px-5 py-3"><span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">{r.giving_type}</span></td>
                        <td className="px-5 py-3 text-slate-600">{r.payment_method}</td>
                        <td className="px-5 py-3 text-slate-500">{fmtDate(r.giving_date)}</td>
                        <td className="px-5 py-3 text-right font-black text-emerald-600">{fmtKES(r.amount)}</td>
                      </tr>
                    );
                  }
                  if (gridTab === 'services') {
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 text-slate-500">{fmtDate(r.service_date)}</td>
                        <td className="px-5 py-3 font-bold text-slate-900">{r.service_name}</td>
                        <td className="px-5 py-3 text-slate-600">{r.preacher || '—'}</td>
                        <td className="px-5 py-3 text-slate-600">{r.men_count} / {r.women_count} / {r.youth_count} / {r.children_count}</td>
                        <td className="px-5 py-3 text-amber-600 font-bold">{r.visitors_count}</td>
                        <td className="px-5 py-3 text-right font-black text-indigo-700">{r.total_attendance}</td>
                      </tr>
                    );
                  }
                  if (gridTab === 'visitors') {
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-bold text-slate-900">{r.full_name}</td>
                        <td className="px-5 py-3 text-slate-600">{r.phone}</td>
                        <td className="px-5 py-3 text-slate-600">{r.service_attended}</td>
                        <td className="px-5 py-3 text-slate-500">{fmtDate(r.visit_date)}</td>
                        <td className="px-5 py-3"><span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">{r.follow_up_status}</span></td>
                      </tr>
                    );
                  }
                  if (gridTab === 'pledges') {
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-mono text-xs">{r.pledge_code}</td>
                        <td className="px-5 py-3 text-slate-700">{r.campaign_name}</td>
                        <td className="px-5 py-3 font-bold text-slate-900">{r.pledger_name}</td>
                        <td className="px-5 py-3 font-bold text-emerald-600">{fmtKES(r.paid_amount)} / {fmtKES(r.pledged_amount)}</td>
                        <td className="px-5 py-3"><span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold">{r.status}</span></td>
                      </tr>
                    );
                  }
                  if (gridTab === 'prayers') {
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3 font-bold text-slate-900">{r.requester_name}</td>
                        <td className="px-5 py-3 text-indigo-700 font-semibold">{r.category}</td>
                        <td className="px-5 py-3 text-slate-600 max-w-md truncate">{r.request_text}</td>
                        <td className="px-5 py-3"><span className="px-2.5 py-0.5 rounded-full bg-pink-100 text-pink-700 text-xs font-bold">{r.status}</span></td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3 font-mono text-xs">{r.ministry_code}</td>
                      <td className="px-5 py-3 font-bold text-slate-900">{r.ministry_name}</td>
                      <td className="px-5 py-3 text-slate-600">{r.category}</td>
                      <td className="px-5 py-3 text-slate-600">{r.leader_name || '—'}</td>
                      <td className="px-5 py-3 font-bold text-emerald-600">{fmtKES(r.budget_allocation)}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Strip */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
          <span>Showing {activeGridRows.length} records in {gridTab}</span>
          <div className="flex items-center gap-4">
            <Link href="/dashboard/events" className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline">
              <Calendar className="w-3.5 h-3.5" /> Upcoming Events ({k.upcomingEventsCount ?? 0})
            </Link>
            <Link href="/dashboard/cell-groups" className="inline-flex items-center gap-1 font-bold text-teal-600 hover:underline">
              <Home className="w-3.5 h-3.5" /> Cell Groups ({k.cellGroupsCount ?? 0})
            </Link>
            <Link href="/dashboard/users" className="inline-flex items-center gap-1 font-bold text-slate-700 hover:underline">
              <ShieldCheck className="w-3.5 h-3.5" /> Security &amp; Audit <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
