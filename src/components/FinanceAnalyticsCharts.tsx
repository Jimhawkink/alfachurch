'use client';

import React, { useState } from 'react';
import { BarChart3, PieChart, ShieldCheck, TrendingUp, Smartphone, Percent } from 'lucide-react';
import { fmtKES } from '@/lib/church-utils';

export interface CashflowMonthPoint {
  key: string;
  label: string;
  inflow: number;
  outflow: number;
  net: number;
}

export function MonthlyCashflowAnalyticsChart({ data }: { data: CashflowMonthPoint[] }) {
  const [monthsCount, setMonthsCount] = useState<6 | 12>(6);
  const slice = data.slice(-monthsCount);
  const maxVal = Math.max(...slice.flatMap((d) => [d.inflow, d.outflow]), 10000) * 1.15;

  const avgInflow = slice.length ? Math.round(slice.reduce((s, d) => s + d.inflow, 0) / slice.length) : 0;
  const avgOutflow = slice.length ? Math.round(slice.reduce((s, d) => s + d.outflow, 0) / slice.length) : 0;
  const periodNet = slice.reduce((s, d) => s + d.net, 0);

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[22px] border border-white/95 p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <BarChart3 size={16} />
          </div>
          <div>
            <h3 className="text-xs font-black text-slate-800 tracking-tight">Treasury Cashflow &amp; Net Margin Analytics</h3>
            <p className="text-[10px] text-slate-400 font-medium">Real Inflows (Tithes + Offerings + Pledges) vs Actual Outflows (Vouchers + Welfare + Payroll)</p>
          </div>
        </div>
        <div className="flex items-center bg-[#f0f5fc] p-0.5 rounded-full border border-[#e2ecf8]">
          {([6, 12] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setMonthsCount(n)}
              className={`px-3 py-1 rounded-full text-[10px] font-black transition ${
                monthsCount === n ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-blue-600'
              }`}
            >
              {n} Months
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
          <span className="text-[9px] font-black uppercase text-emerald-700 block">Avg Monthly Inflow</span>
          <strong className="font-mono text-emerald-800">{fmtKES(avgInflow)}</strong>
        </div>
        <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100">
          <span className="text-[9px] font-black uppercase text-rose-700 block">Avg Monthly Outflow</span>
          <strong className="font-mono text-rose-800">{fmtKES(avgOutflow)}</strong>
        </div>
        <div className={`p-2.5 rounded-xl border ${periodNet >= 0 ? 'bg-blue-50/70 border-blue-100' : 'bg-amber-50 border-amber-200'}`}>
          <span className="text-[9px] font-black uppercase text-slate-500 block">{monthsCount}M Net Cashflow</span>
          <strong className={`font-mono ${periodNet >= 0 ? 'text-blue-700' : 'text-rose-700'}`}>{fmtKES(periodNet)}</strong>
        </div>
      </div>

      {/* Grouped Bar Chart with Net Delta Badges */}
      <div className="h-[220px] flex items-end gap-2 sm:gap-3 pt-4 border-b border-slate-100 pb-2">
        {slice.map((m) => {
          const inPct = Math.max(4, Math.round((m.inflow / maxVal) * 100));
          const outPct = Math.max(3, Math.round((m.outflow / maxVal) * 100));
          return (
            <div key={m.key} className="flex-1 flex flex-col items-center h-full justify-end gap-1.5 group">
              <div className="w-full flex items-end justify-center gap-1 h-[170px] relative">
                <div
                  className="w-3 sm:w-4 rounded-t-md bg-gradient-to-t from-blue-600 to-emerald-400 transition-all group-hover:opacity-90"
                  style={{ height: `${inPct}%` }}
                  title={`${m.label} Inflow: ${fmtKES(m.inflow)}`}
                />
                <div
                  className="w-3 sm:w-4 rounded-t-md bg-gradient-to-t from-rose-500 to-amber-400 transition-all group-hover:opacity-90"
                  style={{ height: `${outPct}%` }}
                  title={`${m.label} Outflow: ${fmtKES(m.outflow)}`}
                />
              </div>
              <span className="text-[10px] font-bold text-slate-600">{m.label}</span>
              <span className={`text-[8.5px] font-mono font-black ${m.net >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {m.net >= 0 ? '+' : ''}{Math.round(m.net / 1000)}K
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" /> Total Inflows</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Disbursed Outflows</span>
        </div>
        <span>Live Computed Monthly Ledger</span>
      </div>
    </div>
  );
}

const RAIL_COLORS = ['#10b981', '#2563eb', '#f59e0b', '#7c3aed', '#06b6d4', '#ec4899'];

export function PaymentChannelLiquidityDonut({
  channels,
  totalInflow,
}: {
  channels: { method: string; amount: number; count: number }[];
  totalInflow: number;
}) {
  const sum = channels.reduce((s, c) => s + c.amount, 0) || 1;
  const r = 46;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="bg-white/90 backdrop-blur-xl rounded-[22px] border border-white/95 p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-col justify-between space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <PieChart size={16} />
        </div>
        <div>
          <h3 className="text-xs font-black text-slate-800 tracking-tight">Payment Rail &amp; Till Mix</h3>
          <p className="text-[10px] text-slate-400 font-medium">M-Pesa Paybill/Till vs Bank EFT vs Cash vs Cheque</p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" stroke="#f1f5f9" strokeWidth="14" />
            {channels.slice(0, 6).map((ch, idx) => {
              const dash = (ch.amount / sum) * circ;
              const el = (
                <circle
                  key={ch.method}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={RAIL_COLORS[idx % RAIL_COLORS.length]}
                  strokeWidth="14"
                  strokeDasharray={`${dash} ${circ - dash}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += dash;
              return el;
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
            <span className="text-[9px] font-bold uppercase text-slate-400">Volume</span>
            <span className="text-[10px] font-black text-slate-800 font-mono">{fmtKES(totalInflow)}</span>
          </div>
        </div>

        <div className="flex-1 space-y-2">
          {channels.length === 0 ? (
            <p className="text-xs text-slate-400">No inflows recorded yet.</p>
          ) : (
            channels.slice(0, 5).map((ch, idx) => {
              const pct = Math.round((ch.amount / sum) * 100);
              return (
                <div key={ch.method} className="space-y-0.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1.5 font-bold text-slate-700 truncate">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: RAIL_COLORS[idx % RAIL_COLORS.length] }} />
                      {ch.method}
                    </span>
                    <span className="font-mono font-black text-slate-900">{pct}%</span>
                  </div>
                  <div className="flex justify-between text-[9px] text-slate-400 pl-4">
                    <span>{ch.count} txns</span>
                    <span className="font-mono font-semibold">{fmtKES(ch.amount)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
        <span className="font-bold text-emerald-600">Digital &amp; Cash Reconciled</span>
        <span>All Payment Channels</span>
      </div>
    </div>
  );
}

export function TreasuryHealthRatiosStrip({
  totalInflow,
  actualOutflow,
  pendingCommitments,
  mpesaVolume,
  pledgePaid,
  pledgeTarget,
}: {
  totalInflow: number;
  actualOutflow: number;
  pendingCommitments: number;
  mpesaVolume: number;
  pledgePaid: number;
  pledgeTarget: number;
}) {
  const surplusMargin = totalInflow > 0 ? Math.round(((totalInflow - actualOutflow) / totalInflow) * 100) : 0;
  const mpesaShare = totalInflow > 0 ? Math.round((mpesaVolume / totalInflow) * 100) : 0;
  const pledgeYield = pledgeTarget > 0 ? Math.round((pledgePaid / pledgeTarget) * 100) : 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
      {[
        {
          icon: TrendingUp,
          label: 'Net Reserve Margin',
          value: `${surplusMargin}%`,
          sub: `${fmtKES(totalInflow - actualOutflow)} retained`,
          tone: surplusMargin >= 15 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50 border-amber-200',
        },
        {
          icon: Smartphone,
          label: 'M-Pesa Paybill/Till Share',
          value: `${mpesaShare}%`,
          sub: `${fmtKES(mpesaVolume)} digital`,
          tone: 'text-blue-700 bg-blue-50 border-blue-200',
        },
        {
          icon: ShieldCheck,
          label: 'Pending Voucher Exposure',
          value: fmtKES(pendingCommitments),
          sub: 'Awaiting Board / Payment',
          tone: 'text-amber-700 bg-amber-50 border-amber-200',
        },
        {
          icon: Percent,
          label: 'Pledge Recovery Yield',
          value: `${pledgeYield}%`,
          sub: `${fmtKES(pledgePaid)} of ${fmtKES(pledgeTarget)}`,
          tone: 'text-purple-700 bg-purple-50 border-purple-200',
        },
      ].map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.label} className="bg-white/90 rounded-[20px] border border-white/95 p-4 shadow-[0_4px_20px_rgba(20,50,120,0.05)] flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{c.label}</p>
              <p className="text-lg font-black text-slate-900 font-mono mt-1 truncate">{c.value}</p>
              <p className="text-[10px] text-slate-500 font-medium mt-0.5 truncate">{c.sub}</p>
            </div>
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${c.tone}`}>
              <Icon size={16} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
