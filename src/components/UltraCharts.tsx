'use client';

import React, { useState } from 'react';
import { BarChart3, TrendingUp, Users, CheckCircle2, Heart, Shield, ChevronDown } from 'lucide-react';
import { fmtKES } from '@/lib/church-utils';

export interface MonthlyPoint {
  label: string;
  giving: number;
  expenses: number;
  net: number;
  attendance: number;
}

export function UltraMiddleChurchSection({
  totalCollected,
  totalOutstanding,
  totalExpected,
  collectionRate,
  attendancePct,
  baptizedPct,
  pledgeRate,
  followUpPct,
  monthlyData,
}: {
  totalCollected: number;
  totalOutstanding: number;
  totalExpected: number;
  collectionRate: number;
  attendancePct: number;
  baptizedPct: number;
  pledgeRate: number;
  followUpPct: number;
  monthlyData: MonthlyPoint[];
}) {
  const [period, setPeriod] = useState<'6m' | '12m'>('6m');
  const slice = period === '6m' ? monthlyData.slice(-6) : monthlyData;
  const months = slice.length > 0 ? slice.map((m) => m.label) : ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const points = slice.length > 0 ? slice.map((m) => m.giving) : [0, 0, 0, 0, 0, totalCollected];

  const maxVal = Math.max(...points, totalCollected, 1000) * 1.25;
  const svgW = 460;
  const svgH = 180;
  const padL = 42;
  const padR = 18;
  const padT = 32;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const coords = points.map((val, idx) => ({
    x: padL + (idx / Math.max(1, points.length - 1)) * plotW,
    y: padT + (1 - Math.min(1, Math.max(0, val / maxVal))) * plotH,
    val,
  }));

  let spline = coords.length ? `M ${coords[0].x} ${coords[0].y}` : '';
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i === 0 ? 0 : i - 1];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    spline += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  const area = coords.length
    ? `${spline} L ${coords[coords.length - 1].x} ${svgH - padB} L ${coords[0].x} ${svgH - padB} Z`
    : '';
  const activePt = coords[coords.length - 1];

  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const strokeDash = (Math.min(100, Math.max(0, collectionRate)) / 100) * circ;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
      {/* Left 7 cols: Stewardship Analytics & Spline */}
      <div className="lg:col-span-7 bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <BarChart3 size={15} />
            </div>
            <h2 className="text-xs font-black text-slate-800 tracking-tight">
              Stewardship Analytics &amp; Giving Intelligence
            </h2>
          </div>

          <div className="flex items-center bg-[#f0f5fc] p-0.5 rounded-full border border-[#e2ecf8]">
            {[
              { key: '6m', label: '6 Months' },
              { key: '12m', label: '12 Months' },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setPeriod(t.key as any)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all ${
                  period === t.key ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-blue-600'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-5 flex flex-col items-center justify-center py-1">
            <div className="relative w-36 h-36 flex items-center justify-center">
              <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
                <defs>
                  <linearGradient id="churchDonutRing" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" />
                    <stop offset="45%" stopColor="#8b5cf6" />
                    <stop offset="85%" stopColor="#06b6d4" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
                <circle cx="60" cy="60" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="11" />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="url(#churchDonutRing)"
                  strokeWidth="11"
                  strokeDasharray={`${strokeDash} ${circ}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-[26px] font-black text-slate-800 leading-none">{collectionRate}%</span>
                <span className="text-[10px] font-bold text-slate-400 mt-1">Pledge<br />Fulfilled</span>
              </div>
            </div>

            <div className="w-full space-y-1.5 mt-3 pt-3 border-t border-slate-100 text-xs font-semibold">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" /> Total Giving
                </span>
                <span className="font-black text-slate-800 text-[11px] font-mono">{fmtKES(totalCollected)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block" /> Pending Pledges
                </span>
                <span className="font-black text-slate-800 text-[11px] font-mono">{fmtKES(totalOutstanding)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> Pledge Goal
                </span>
                <span className="font-black text-slate-800 text-[11px] font-mono">{fmtKES(totalExpected)}</span>
              </div>
            </div>
          </div>

          <div className="sm:col-span-7 flex flex-col justify-center">
            <div className="relative w-full h-[190px]">
              <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="churchSplineArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
                    <stop offset="65%" stopColor="#60a5fa" stopOpacity="0.08" />
                    <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="churchSplineStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#60a5fa" />
                    <stop offset="50%" stopColor="#3b82f6" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
                {[0, 0.33, 0.66, 1].map((lvl, idx) => {
                  const y = padT + (1 - lvl) * plotH;
                  const val = Math.round(maxVal * lvl);
                  return (
                    <g key={idx}>
                      <line x1={padL} y1={y} x2={svgW - padR} y2={y} stroke="#f1f5f9" strokeDasharray={idx === 0 ? 'none' : '3 3'} />
                      <text x={padL - 8} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-bold font-mono">
                        {val >= 1000 ? `${Math.round(val / 1000)}K` : val}
                      </text>
                    </g>
                  );
                })}
                {area && <path d={area} fill="url(#churchSplineArea)" />}
                {spline && <path d={spline} fill="none" stroke="url(#churchSplineStroke)" strokeWidth="3.2" strokeLinecap="round" />}
                {coords.map((c, i) => {
                  const isLast = i === coords.length - 1;
                  return (
                    <g key={i}>
                      <circle cx={c.x} cy={c.y} r={isLast ? 5.5 : 3.8} fill={isLast ? '#2563eb' : '#3b82f6'} stroke="#fff" strokeWidth={2} />
                      <text x={c.x} y={svgH - 8} textAnchor="middle" className="fill-slate-500 text-[9.5px] font-semibold">
                        {months[i]}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {activePt && (
                <div
                  className="absolute pointer-events-none transform -translate-x-1/2 -translate-y-full"
                  style={{ left: `${(activePt.x / svgW) * 100}%`, top: `${(activePt.y / svgH) * 100 - 8}%` }}
                >
                  <div className="bg-[#0f172a] text-white px-3 py-1.5 rounded-xl shadow-[0_8px_20px_rgba(15,23,42,0.35)] text-center relative border border-slate-700/60 whitespace-nowrap">
                    <p className="text-[11px] font-black leading-tight font-mono">{fmtKES(activePt.val)}</p>
                    <p className="text-[8px] font-bold text-slate-300 uppercase tracking-wider">This Month</p>
                    <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 bg-[#0f172a] rotate-45 border-r border-b border-slate-700/60" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right 5 cols: Sanctuary Performance Overview (4 Circular Meters) */}
      <div className="lg:col-span-5 bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06),0_1px_3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp size={15} />
            </div>
            <h2 className="text-xs font-black text-slate-800 tracking-tight">Sanctuary Performance Overview</h2>
          </div>
          <div className="flex items-center gap-1 bg-[#f0f5fc] px-3 py-1 rounded-full border border-[#e2ecf8] text-[10px] font-bold text-slate-700">
            <span>This Month</span>
            <ChevronDown size={11} className="text-slate-400" />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-2">
          {[
            { label: 'Attendance', pct: attendancePct, color: '#3b82f6', gradId: 'chM1', s: '#60a5fa', e: '#2563eb', icon: Users },
            { label: 'Baptized', pct: baptizedPct, color: '#10b981', gradId: 'chM2', s: '#34d399', e: '#059669', icon: CheckCircle2 },
            { label: 'Pledges', pct: pledgeRate, color: '#8b5cf6', gradId: 'chM3', s: '#a78bfa', e: '#7c3aed', icon: Heart },
            { label: 'Follow-Up', pct: followUpPct, color: '#f59e0b', gradId: 'chM4', s: '#fbbf24', e: '#d97706', icon: Shield },
          ].map((m, i) => {
            const Icon = m.icon;
            const mr = 32;
            const mc = 2 * Math.PI * mr;
            const md = (Math.min(100, Math.max(0, m.pct)) / 100) * mc;
            return (
              <div key={i} className="flex flex-col items-center text-center">
                <div className="relative w-20 h-20 flex items-center justify-center mb-2">
                  <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                    <defs>
                      <linearGradient id={m.gradId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={m.s} />
                        <stop offset="100%" stopColor={m.e} />
                      </linearGradient>
                    </defs>
                    <circle cx="40" cy="40" r={mr} fill="none" stroke="#f1f5f9" strokeWidth="6" />
                    <circle cx="40" cy="40" r={mr} fill="none" stroke={`url(#${m.gradId})`} strokeWidth="6" strokeDasharray={`${md} ${mc}`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-sm font-black text-slate-800">{m.pct}%</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  <Icon size={11} style={{ color: m.color }} />
                  <span>{m.label}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
          <span className="flex items-center gap-1 text-emerald-600 font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Kingdom Growth On Track
          </span>
          <span className="font-semibold text-slate-500">Target: 85%+</span>
        </div>
      </div>
    </div>
  );
}

export function GivingVsExpensesBarChart({ data }: { data: MonthlyPoint[] }) {
  const maxVal = Math.max(...data.flatMap((d) => [d.giving, d.expenses]), 10000);
  return (
    <div className="h-[210px] flex items-end gap-2 pt-4">
      {data.map((m, idx) => (
        <div key={m.label + idx} className="flex-1 flex flex-col items-center h-full justify-end gap-1.5 group">
          <div className="w-full flex items-end justify-center gap-1 h-[170px]">
            <div
              className="w-2.5 sm:w-3.5 rounded-t bg-blue-500 group-hover:bg-blue-600 transition-all"
              style={{ height: `${Math.max(4, (m.giving / maxVal) * 100)}%` }}
              title={`${m.label} Giving: ${fmtKES(m.giving)}`}
            />
            <div
              className="w-2.5 sm:w-3.5 rounded-t bg-rose-400 group-hover:bg-rose-500 transition-all"
              style={{ height: `${Math.max(3, (m.expenses / maxVal) * 100)}%` }}
              title={`${m.label} Expenses: ${fmtKES(m.expenses)}`}
            />
          </div>
          <span className="text-[10px] font-semibold text-slate-500">{m.label}</span>
        </div>
      ))}
    </div>
  );
}

const DONUT_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

export function GivingDonutWidget({
  segments,
  totalLabel,
}: {
  segments: { label: string; value: number }[];
  totalLabel: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 46;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-28 h-28 flex-shrink-0">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
          {segments.slice(0, 5).map((seg, i) => {
            const dash = (seg.value / total) * c;
            const node = (
              <circle
                key={seg.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="14"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return node;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-1">
          <span className="text-[9px] font-bold text-slate-400 uppercase">Total</span>
          <span className="text-[10px] font-black text-slate-800">{totalLabel}</span>
        </div>
      </div>
      <div className="flex-1 space-y-1.5">
        {segments.slice(0, 4).map((seg, i) => (
          <div key={seg.label} className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-600 font-semibold truncate">
              <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }} />
              {seg.label}
            </span>
            <span className="font-bold text-slate-800">{Math.round((seg.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
