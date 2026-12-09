'use client';

import React from 'react';
import { Banknote, Coins, RotateCcw, Sparkles, Minus, Plus } from 'lucide-react';
import {
  KES_DENOMINATIONS,
  computeCashUnits,
  type CashUnitMap,
} from '@/lib/cash-denominations';
import { fmtKES } from '@/lib/church-utils';

export function CashUnitCounterGrid({
  units,
  onChange,
  onReset,
}: {
  units: CashUnitMap;
  onChange: (key: string, nextCount: number) => void;
  onReset: () => void;
}) {
  const notes = KES_DENOMINATIONS.filter((d) => d.kind === 'note');
  const coins = KES_DENOMINATIONS.filter((d) => d.kind === 'coin');
  const summary = computeCashUnits(units);

  const step = (key: string, delta: number) => {
    const current = Math.max(0, Math.floor(Number(units[key] || 0)));
    onChange(key, Math.max(0, current + delta));
  };

  return (
    <div className="rounded-2xl border-2 border-emerald-200/90 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/60 p-4 shadow-sm space-y-3.5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-sm">
            <Banknote className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-900 tracking-tight flex items-center gap-1.5">
              KES Currency Units &amp; Note Counter
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase">
                Auto-Tallies Amount
              </span>
            </h4>
            <p className="text-[10px] text-slate-500 font-medium">
              Enter units for 1000, 500, 200, 100 &amp; 50 Shs notes + coins — total updates live
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-bold text-slate-600 inline-flex items-center gap-1"
        >
          <RotateCcw className="w-3 h-3" /> Clear Units
        </button>
      </div>

      {/* Banknotes Grid (1000, 500, 200, 100, 50 Shs + Live Banknote Summary Card) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {notes.map((d) => {
          const count = Math.max(0, Math.floor(Number(units[d.key] || 0)));
          const subtotal = count * d.value;
          return (
            <div
              key={d.key}
              className={`rounded-2xl border p-3 transition shadow-sm ${
                count > 0
                  ? 'border-emerald-400 bg-white ring-2 ring-emerald-500/15'
                  : 'border-slate-200/90 bg-white/95'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  style={{ background: d.hexGradient }}
                  className="px-2.5 py-0.5 rounded-lg text-white font-mono text-[11px] font-black shadow-sm"
                >
                  {d.short}
                </span>
                <span className="text-[11px] font-mono font-black text-emerald-700">
                  {subtotal > 0 ? fmtKES(subtotal) : 'KES 0'}
                </span>
              </div>

              {/* Unit Stepper */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => step(d.key, -1)}
                  aria-label={`Decrease ${d.label}`}
                  className="w-7 h-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-rose-200 text-slate-700 flex items-center justify-center shrink-0"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <div className="relative flex-1 min-w-0">
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={count === 0 ? '' : count}
                    placeholder="0"
                    onChange={(e) =>
                      onChange(
                        d.key,
                        Math.max(0, Math.floor(Number(e.target.value || 0)))
                      )
                    }
                    className="w-full h-8 px-2 text-center rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 text-xs font-mono font-black text-slate-900 outline-none"
                  />
                  <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-400 pointer-events-none">
                    pcs
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => step(d.key, 1)}
                  aria-label={`Increase ${d.label}`}
                  className="w-7 h-8 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Quick Bundle Add Buttons */}
              <div className="flex items-center justify-between gap-1 mt-2">
                <span className="text-[9px] text-slate-400 font-semibold">Quick add:</span>
                <div className="flex gap-1">
                  {[1, 5, 10].map((inc) => (
                    <button
                      key={inc}
                      type="button"
                      onClick={() => step(d.key, inc)}
                      className="px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-emerald-100 text-[9px] font-black text-slate-700 hover:text-emerald-800 transition"
                    >
                      +{inc}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}

        {/* Symmetrical 6th Grid Card: Total Counted Basket Summary */}
        <div
          style={{ background: 'linear-gradient(135deg, #0f172a 0%, #064e3b 100%)' }}
          className="rounded-2xl p-3 text-white flex flex-col justify-between shadow-sm"
        >
          <div>
            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-300 block">
              Total Basket Tally
            </span>
            <p className="text-lg font-mono font-black text-amber-300 mt-1">
              {fmtKES(summary.totalAmount)}
            </p>
          </div>
          <div className="text-[10px] text-slate-200 pt-2 border-t border-white/15 flex items-center justify-between">
            <span>{summary.noteCount} notes · {summary.coinCount} coins</span>
            <span className="font-mono font-black text-white">{summary.totalUnits} pcs</span>
          </div>
        </div>
      </div>

      {/* Coins Strip (40, 20, 10, 5, 1) */}
      <div className="pt-1">
        <div className="flex items-center gap-1.5 mb-2 text-[10px] font-black uppercase text-slate-500">
          <Coins className="w-3.5 h-3.5 text-amber-600" />
          <span>Coins Counter (40, 20, 10, 5, 1 KES)</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {coins.map((c) => {
            const count = Math.max(0, Math.floor(Number(units[c.key] || 0)));
            return (
              <div
                key={c.key}
                className={`rounded-xl border p-2 transition ${
                  count > 0 ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200 bg-white/85'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-black mb-1">
                  <span className="text-slate-700 font-mono">{c.short}/=</span>
                  <span className="font-mono text-amber-700">
                    {count > 0 ? fmtKES(count * c.value) : '0'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => step(c.key, -1)}
                    className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 text-slate-600 flex items-center justify-center text-xs"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={count === 0 ? '' : count}
                    placeholder="0"
                    onChange={(e) =>
                      onChange(
                        c.key,
                        Math.max(0, Math.floor(Number(e.target.value || 0)))
                      )
                    }
                    className="w-full h-6 px-1 text-center rounded-md border border-slate-200 bg-white text-[11px] font-mono font-black outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => step(c.key, 1)}
                    className="w-6 h-6 rounded-md border border-amber-200 bg-amber-50 text-amber-800 flex items-center justify-center text-xs"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Cash Tally Bar */}
      <div className="rounded-xl bg-slate-900 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <span className="text-slate-300">
            Counted: <strong className="text-white font-mono">{summary.noteCount}</strong> notes +{' '}
            <strong className="text-white font-mono">{summary.coinCount}</strong> coins (
            <strong className="text-amber-300">{summary.totalUnits}</strong> units)
          </span>
        </div>
        <div className="font-mono font-black text-sm text-emerald-400">
          {fmtKES(summary.totalAmount)}
        </div>
      </div>
    </div>
  );
}
