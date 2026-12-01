'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users, UserPlus, DollarSign, CalendarCheck, Target, Heart,
  TrendingUp, ArrowRight, Sparkles, BookOpen, Calendar,
} from 'lucide-react';
import { apiFetch } from '@/lib/client-api';
import { fmtKES, fmtDate } from '@/lib/church-utils';

export default function ChurchDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/church/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-12 text-center text-slate-400">Loading Sanctuary Command Center...</div>;
  }

  const k = data?.kpis || {};
  const trend: { label: string; giving: number; expenses: number }[] = data?.monthlyTrend || [];
  const maxTrend = Math.max(...trend.map((t) => Math.max(t.giving, t.expenses)), 1);

  return (
    <div className="space-y-6">
      {/* Sanctuary Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-900 via-violet-800 to-indigo-700 text-white p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-amber-400/15 blur-2xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300 mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Executive Pastoral &amp; Stewardship Overview
            </div>
            <h1 className="text-2xl sm:text-3xl font-black">
              {data?.church?.church_name || 'Alpha Grace Sanctuary'}
            </h1>
            <p className="text-indigo-100 text-sm mt-1">
              {data?.church?.motto || 'Rooted in Christ, Serving Humanity'} · Senior Pastor:{' '}
              <span className="font-semibold text-white">{data?.church?.senior_pastor || 'Rev. Dr. Samuel Kamau'}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/giving"
              className="px-4 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs hover:bg-amber-300 transition"
            >
              + Record Tithe / Offering
            </Link>
            <Link
              href="/dashboard/attendance"
              className="px-4 py-2.5 rounded-xl bg-white/15 border border-white/20 text-white font-bold text-xs hover:bg-white/25 transition"
            >
              + Log Service Attendance
            </Link>
          </div>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Total Congregation</span>
            <Users className="w-5 h-5 text-indigo-600" />
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{k.totalMembers ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">
            {k.activeMembers ?? 0} active · {k.baptizedMembers ?? 0} baptized
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Monthly Giving</span>
            <DollarSign className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-black text-emerald-600 mt-2">{fmtKES(k.monthlyGiving)}</div>
          <div className="text-xs text-slate-500 mt-1">
            All-time: {fmtKES(k.totalGivingAll)} · Exp: {fmtKES(k.monthlyExpenses)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Latest Service</span>
            <CalendarCheck className="w-5 h-5 text-violet-600" />
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{k.latestAttendance ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1 truncate">
            {k.latestServiceName} · {k.latestSalvations ?? 0} salvations
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-500">Visitors &amp; Care</span>
            <UserPlus className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-black text-amber-600 mt-2">{k.pendingVisitors ?? 0}</div>
          <div className="text-xs text-slate-500 mt-1">
            Need follow-up · {k.activePrayers ?? 0} active prayer requests
          </div>
        </div>
      </div>

      {/* Charts + Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 6-Month Giving vs Expenses */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" /> 6-Month Stewardship vs Expenses
              </h2>
              <p className="text-xs text-slate-500">Tithes, offerings &amp; building fund compared with operating spend</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Giving
              </span>
              <span className="flex items-center gap-1 text-rose-500">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" /> Expenses
              </span>
            </div>
          </div>
          <div className="grid grid-cols-6 gap-3 h-48 items-end pt-4">
            {trend.map((m) => (
              <div key={m.label} className="flex flex-col items-center h-full justify-end gap-1.5">
                <div className="w-full flex items-end justify-center gap-1 h-36">
                  <div
                    className="w-5 rounded-t-lg bg-gradient-to-t from-emerald-600 to-teal-400 transition-all"
                    style={{ height: `${Math.max(6, (m.giving / maxTrend) * 100)}%` }}
                    title={`Giving: ${fmtKES(m.giving)}`}
                  />
                  <div
                    className="w-5 rounded-t-lg bg-gradient-to-t from-rose-500 to-orange-400 transition-all"
                    style={{ height: `${Math.max(4, (m.expenses / maxTrend) * 100)}%` }}
                    title={`Expenses: ${fmtKES(m.expenses)}`}
                  />
                </div>
                <span className="text-xs font-semibold text-slate-500">{m.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pledge & Ministry Pulse */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <h2 className="font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-violet-600" /> Pledges &amp; Ministry Pulse
          </h2>
          <div className="p-4 rounded-2xl bg-violet-50 border border-violet-100">
            <div className="flex justify-between text-xs font-bold text-violet-900">
              <span>Building &amp; Campaign Pledges</span>
              <span>{k.pledgeCompletionPct ?? 0}%</span>
            </div>
            <div className="w-full h-2.5 bg-violet-200 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full"
                style={{ width: `${Math.min(100, k.pledgeCompletionPct ?? 0)}%` }}
              />
            </div>
            <div className="text-xs text-violet-700 mt-2">
              {fmtKES(k.totalPledgePaid)} collected of {fmtKES(k.totalPledged)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xl font-black text-indigo-600">{k.ministriesCount ?? 0}</div>
              <div className="text-[11px] font-semibold text-slate-500">Active Ministries</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-xl font-black text-teal-600">{k.cellGroupsCount ?? 0}</div>
              <div className="text-[11px] font-semibold text-slate-500">Cell Groups</div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-xs text-amber-900 flex justify-between items-center">
            <span>Welfare / Benevolence Disbursed</span>
            <span className="font-bold">{fmtKES(k.totalWelfareDisbursed)}</span>
          </div>
        </div>
      </div>

      {/* Recent Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Giving */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 text-sm">Recent Tithes &amp; Offerings</h3>
            <Link href="/dashboard/giving" className="text-xs text-indigo-600 font-semibold flex items-center gap-1">
              View <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentGiving || []).slice(0, 5).map((g: any) => (
              <div key={g.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50">
                <div>
                  <div className="font-bold text-slate-800">{g.donor_name}</div>
                  <div className="text-slate-400">{g.giving_type} · {g.payment_method} · {fmtDate(g.giving_date)}</div>
                </div>
                <div className="font-bold text-emerald-600">{fmtKES(g.amount)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Prayer Requests */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-rose-500" /> Prayer Requests
            </h3>
            <Link href="/dashboard/pastoral-care" className="text-xs text-indigo-600 font-semibold flex items-center gap-1">
              Manage <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentPrayers || []).slice(0, 5).map((p: any) => (
              <div key={p.id} className="p-2.5 rounded-xl bg-slate-50 text-xs flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-800">{p.requester_name}</div>
                  <div className="text-slate-500">{p.category}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-semibold text-[11px]">
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-amber-600" /> Upcoming Events
            </h3>
            <Link href="/dashboard/events" className="text-xs text-indigo-600 font-semibold flex items-center gap-1">
              Calendar <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {(data?.upcomingEvents || []).slice(0, 5).map((ev: any) => (
              <div key={ev.id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                <div className="font-bold text-slate-800">{ev.title}</div>
                <div className="text-slate-500 mt-0.5">{ev.location} · {fmtDate(ev.start_datetime)}</div>
              </div>
            ))}
            {(data?.upcomingEvents || []).length === 0 && (
              <div className="text-xs text-slate-400 py-4 text-center flex flex-col items-center gap-1">
                <BookOpen className="w-5 h-5 text-slate-300" />
                No upcoming events scheduled yet.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
