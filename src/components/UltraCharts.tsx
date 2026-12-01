'use client';

import React, { useState } from 'react';
import { fmtKES } from '@/lib/church-utils';

export interface MonthlyPoint {
  label: string;
  giving: number;
  expenses: number;
  net: number;
  attendance: number;
}

export function StewardshipLinearChart({ data }: { data: MonthlyPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 680;
  const h = 230;
  const padL = 56;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const maxVal = Math.max(...data.flatMap((d) => [d.giving, d.expenses]), 10000);
  const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;

  const toPt = (idx: number, val: number) => {
    const x = padL + idx * stepX;
    const y = padT + plotH - (val / maxVal) * plotH;
    return { x, y };
  };

  const givingPts = data.map((d, i) => toPt(i, d.giving));
  const expPts = data.map((d, i) => toPt(i, d.expenses));

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const givingPath = buildPath(givingPts);
  const expPath = buildPath(expPts);
  const areaPath = givingPts.length
    ? `${givingPath} L${givingPts[givingPts.length - 1].x.toFixed(1)},${padT + plotH} L${givingPts[0].x.toFixed(1)},${padT + plotH} Z`
    : '';

  const gridLevels = [0, 0.25, 0.5, 0.75, 1];
  const active = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative">
      {active && (
        <div className="mb-2 flex flex-wrap items-center gap-4 px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold">
          <span className="text-amber-300 font-bold">{active.label}</span>
          <span className="text-emerald-300">Giving: {fmtKES(active.giving)}</span>
          <span className="text-rose-300">Expenses: {fmtKES(active.expenses)}</span>
          <span className="text-indigo-200">Net: {fmtKES(active.net)}</span>
        </div>
      )}
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-56 overflow-visible">
        <defs>
          <linearGradient id="givingAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines */}
        {gridLevels.map((lvl) => {
          const y = padT + plotH - lvl * plotH;
          const labelVal = Math.round(maxVal * lvl);
          return (
            <g key={lvl}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                {labelVal >= 1000 ? `${Math.round(labelVal / 1000)}k` : labelVal}
              </text>
            </g>
          );
        })}

        {/* Area & Curves */}
        {areaPath && <path d={areaPath} fill="url(#givingAreaGrad)" />}
        {givingPath && <path d={givingPath} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
        {expPath && <path d={expPath} fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="6 4" strokeLinecap="round" strokeLinejoin="round" />}

        {/* Data Points & X Labels */}
        {data.map((d, i) => {
          const gp = givingPts[i];
          const ep = expPts[i];
          const isHover = hoverIdx === i;
          return (
            <g
              key={d.label + i}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              {isHover && <line x1={gp.x} y1={padT} x2={gp.x} y2={padT + plotH} stroke="#cbd5e1" strokeWidth="1.5" />}
              <circle cx={gp.x} cy={gp.y} r={isHover ? 6 : 3.5} fill="#10b981" stroke="#fff" strokeWidth="2" />
              <circle cx={ep.x} cy={ep.y} r={isHover ? 5.5 : 3} fill="#f43f5e" stroke="#fff" strokeWidth="1.5" />
              <text x={gp.x} y={h - 6} textAnchor="middle" fontSize="10" fill={isHover ? '#4f46e5' : '#64748b'} fontWeight={isHover ? '800' : '600'}>
                {d.label}
              </text>
              <rect x={gp.x - stepX / 2} y={padT} width={stepX} height={plotH + 20} fill="transparent" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export interface ServicePoint {
  date: string;
  name: string;
  total: number;
  visitors: number;
  salvations: number;
}

export function AttendanceLinearChart({ data }: { data: ServicePoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 520;
  const h = 210;
  const padL = 42;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  if (!data.length) {
    return <div className="h-48 flex items-center justify-center text-xs text-slate-400">Log services to view attendance linear chart.</div>;
  }

  const maxVal = Math.max(...data.map((d) => d.total), 50);
  const stepX = data.length > 1 ? plotW / (data.length - 1) : plotW;

  const toPt = (idx: number, val: number) => ({
    x: padL + (data.length === 1 ? plotW / 2 : idx * stepX),
    y: padT + plotH - (val / maxVal) * plotH,
  });

  const totPts = data.map((d, i) => toPt(i, d.total));
  const visPts = data.map((d, i) => toPt(i, d.visitors * 5)); // scaled visibility overlay or raw
  const rawVisPts = data.map((d, i) => toPt(i, d.visitors));

  const path = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const totPath = path(totPts);
  const area = `${totPath} L${totPts[totPts.length - 1].x.toFixed(1)},${padT + plotH} L${totPts[0].x.toFixed(1)},${padT + plotH} Z`;
  const active = hoverIdx !== null ? data[hoverIdx] : null;
  void visPts;

  return (
    <div>
      {active && (
        <div className="mb-2 flex flex-wrap gap-3 px-3 py-1.5 rounded-xl bg-indigo-950 text-white text-xs font-semibold">
          <span className="text-amber-300">{active.name} ({active.date})</span>
          <span>Total: {active.total}</span>
          <span className="text-teal-300">Visitors: {active.visitors}</span>
          <span className="text-pink-300">Salvations: {active.salvations}</span>
        </div>
      )}
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-48 overflow-visible">
        <defs>
          <linearGradient id="attArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((lvl) => {
          const y = padT + plotH - lvl * plotH;
          return (
            <g key={lvl}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="600">
                {Math.round(maxVal * lvl)}
              </text>
            </g>
          );
        })}
        <path d={area} fill="url(#attArea)" />
        <path d={totPath} fill="none" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d={path(rawVisPts)} fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {data.map((d, i) => {
          const tp = totPts[i];
          const vp = rawVisPts[i];
          const hover = hoverIdx === i;
          return (
            <g key={d.date + i} onMouseEnter={() => setHoverIdx(i)} onMouseLeave={() => setHoverIdx(null)} className="cursor-pointer">
              <circle cx={tp.x} cy={tp.y} r={hover ? 6 : 3.5} fill="#4f46e5" stroke="#fff" strokeWidth="2" />
              <circle cx={vp.x} cy={vp.y} r={hover ? 5 : 2.8} fill="#f59e0b" stroke="#fff" strokeWidth="1.5" />
              <text x={tp.x} y={h - 6} textAnchor="middle" fontSize="9.5" fill="#64748b" fontWeight="600">
                {d.date}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const DONUT_COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6', '#ef4444'];

export function PremiumDonutChart({
  segments,
  centerLabel,
  centerValue,
}: {
  segments: { label: string; value: number }[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = 56;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-36 h-36 flex-shrink-0">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle cx="70" cy="70" r={r} fill="none" stroke="#f1f5f9" strokeWidth="18" />
          {segments.map((seg, i) => {
            const pct = seg.value / total;
            const dash = pct * c;
            const el = (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={r}
                fill="none"
                stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                strokeWidth="18"
                strokeDasharray={`${dash} ${c - dash}`}
                strokeDashoffset={-offset}
              />
            );
            offset += dash;
            return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="text-[10px] font-bold uppercase text-slate-400">{centerLabel}</span>
          <span className="text-xs font-black text-slate-900 leading-tight mt-0.5">{centerValue}</span>
        </div>
      </div>
      <div className="flex-1 w-full space-y-2">
        {segments.slice(0, 6).map((seg, i) => {
          const pct = Math.round((seg.value / total) * 100);
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-semibold text-slate-700 truncate">
                <span
                  className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }}
                />
                {seg.label}
              </span>
              <span className="font-bold text-slate-900 whitespace-nowrap">
                {fmtKES(seg.value)} <span className="text-slate-400 font-medium">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
