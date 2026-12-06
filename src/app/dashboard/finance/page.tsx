'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Wallet, Receipt, HeartHandshake, Users, Play, BarChart3, Download,
  Printer, RefreshCw, Search, Edit3, Trash2, FileText, ChevronLeft,
  ChevronRight, TrendingUp, DollarSign, CheckCircle2,
} from 'lucide-react';
import { fetchTable, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { fmtKES, fmtDate, calculateKenyaPayroll } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import {
  ExpenseVoucherModal,
  WelfareCaseModal,
  StaffDirectoryModal,
  RunPayrollModal,
  PayslipModal,
  VoucherPrintModal,
} from './components/FinanceModals';

type FinTab = 'pl' | 'expenses' | 'welfare' | 'staff' | 'payroll';

const fmtShort = (n: number) =>
  n >= 1_000_000 ? `KES ${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `KES ${(n / 1000).toFixed(0)}K` : `KES ${n || 0}`;

export default function UltraFinancePage() {
  const { tradition, meta, switchVersion } = useChurchTradition();
  const [giving, setGiving] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [welfare, setWelfare] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<FinTab>('pl');

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Modals
  const [expenseModal, setExpenseModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [welfareModal, setWelfareModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [staffModal, setStaffModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [runPayrollOpen, setRunPayrollOpen] = useState(false);
  const [payslipRow, setPayslipRow] = useState<any | null>(null);
  const [voucherRow, setVoucherRow] = useState<any | null>(null);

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
      const [g, ex, wl, st, pr] = await Promise.all([
        safeFetch('tithes_offerings_church', 500),
        safeFetch('expenses_church', 500),
        safeFetch('welfare_benevolence_church', 300),
        safeFetch('staff_church', 200),
        safeFetch('payroll_church', 300),
      ]);
      setGiving(g);
      setExpenses(ex);
      setWelfare(wl);
      setStaff(st);
      setPayroll(pr);
      if (isRefresh) toast.success(`${meta.label} ledger synced`);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [meta.label, tradition, switchVersion]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Totals
  const totalGiving = useMemo(() => giving.reduce((s, r) => s + Number(r.amount || 0), 0), [giving]);
  const totalExpenses = useMemo(() => expenses.reduce((s, r) => s + Number(r.amount || 0), 0), [expenses]);
  const totalWelfare = useMemo(
    () => welfare.filter((w) => w.status === 'Disbursed').reduce((s, w) => s + Number(w.amount_disbursed || 0), 0),
    [welfare]
  );
  const totalPayrollNet = useMemo(() => payroll.reduce((s, p) => s + Number(p.net_pay || 0), 0), [payroll]);
  const totalPayrollGross = useMemo(() => payroll.reduce((s, p) => s + Number(p.gross_pay || 0), 0), [payroll]);
  const estimatedMonthlyGross = useMemo(
    () => staff.reduce((s, st) => s + Number(st.basic_salary || 0) + Number(st.housing_allowance || 0) + Number(st.transport_allowance || 0), 0),
    [staff]
  );
  const netPosition = totalGiving - (totalExpenses + totalWelfare + totalPayrollGross);

  // Unified Cashbook
  const cashbook = useMemo(() => {
    const rows = [
      ...giving.map((g) => ({
        id: `g-${g.id}`,
        date: g.giving_date,
        ref: g.receipt_number,
        party: g.donor_name,
        category: g.giving_type,
        method: g.payment_method,
        inflow: Number(g.amount || 0),
        outflow: 0,
      })),
      ...expenses.map((e) => ({
        id: `e-${e.id}`,
        date: e.expense_date,
        ref: e.voucher_number,
        party: e.payee || e.description,
        category: e.category,
        method: e.payment_method,
        inflow: 0,
        outflow: Number(e.amount || 0),
      })),
      ...welfare
        .filter((w) => w.status === 'Disbursed')
        .map((w) => ({
          id: `w-${w.id}`,
          date: w.disbursement_date || String(w.created_at || '').slice(0, 10),
          ref: w.case_number,
          party: w.beneficiary_name,
          category: `Welfare: ${w.support_type}`,
          method: 'Disbursed',
          inflow: 0,
          outflow: Number(w.amount_disbursed || 0),
        })),
    ];
    return rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [giving, expenses, welfare]);

  // Category Breakdown for Expenses
  const expenseCategories = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      const c = e.category || 'Other';
      map[c] = (map[c] || 0) + Number(e.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  // Filtered DataGrids
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list =
      activeTab === 'pl' ? cashbook :
      activeTab === 'expenses' ? expenses :
      activeTab === 'welfare' ? welfare :
      activeTab === 'staff' ? staff : payroll;

    return list.filter((r) => {
      if (activeTab === 'expenses' && filterCat && r.category !== filterCat) return false;
      if ((activeTab === 'expenses' || activeTab === 'welfare') && filterStatus && r.status !== filterStatus) return false;
      if (!q) return true;
      return Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q));
    });
  }, [activeTab, cashbook, expenses, welfare, staff, payroll, search, filterCat, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredRows.slice((safePage - 1) * perPage, safePage * perPage);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const bulkExpenseStatus = async (status: string) => {
    if (!selectedIds.size) return;
    try {
      for (const id of Array.from(selectedIds)) {
        await updateRecord('expenses_church', id, { status });
      }
      toast.success(`Marked ${selectedIds.size} vouchers as ${status}`);
      setSelectedIds(new Set());
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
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
              <DollarSign size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[20px] font-black text-slate-800 leading-none">{fmtShort(totalGiving)}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Total Giving Inflow</p>
            </div>
          </div>
          <span className={`absolute top-3.5 right-3.5 z-10 text-[9px] font-black px-2 py-0.5 rounded-full border ${
            netPosition >= 0 ? 'bg-[#d1fae5]/85 text-[#059669] border-[#a7f3d0]' : 'bg-rose-100 text-rose-700 border-rose-200'
          }`}>
            {netPosition >= 0 ? `Surplus ${fmtShort(netPosition)}` : `Deficit ${fmtShort(Math.abs(netPosition))}`}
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
              <Receipt size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[20px] font-black text-slate-800 leading-none">{fmtShort(totalExpenses)}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Operating Expenses</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#f3e8ff] text-[#7c3aed] border border-[#e9d5ff] text-[9px] font-black px-2 py-0.5 rounded-full">
            {expenses.length} Vouchers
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
              <HeartHandshake size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[20px] font-black text-slate-800 leading-none">{fmtShort(totalWelfare)}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Welfare Disbursed</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#d1fae5]/85 text-[#059669] border border-[#a7f3d0] text-[9px] font-black px-2 py-0.5 rounded-full">
            {welfare.length} Cases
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
              <Wallet size={23} strokeWidth={2.4} />
            </div>
            <div>
              <p className="text-[20px] font-black text-slate-800 leading-none">{fmtShort(totalPayrollNet || estimatedMonthlyGross)}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-1">Staff Payroll</p>
            </div>
          </div>
          <span className="absolute top-3.5 right-3.5 z-10 bg-[#fef3c7] text-[#b45309] border border-[#fde68a] text-[9px] font-black px-2 py-0.5 rounded-full">
            {staff.length} Staff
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
            { label: '+ Expense', onClick: () => setExpenseModal({ open: true, row: null }), icon: Receipt, color: '#7c3aed', bg: 'linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%)', border: '#c4b5fd' },
            { label: '+ Welfare Case', onClick: () => setWelfareModal({ open: true, row: null }), icon: HeartHandshake, color: '#059669', bg: 'linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)', border: '#6ee7b7' },
            { label: '+ Clergy / Staff', onClick: () => setStaffModal({ open: true, row: null }), icon: Users, color: '#1d4ed8', bg: 'linear-gradient(180deg, #eff6ff 0%, #dbeafe 100%)', border: '#93c5fd' },
            { label: 'Run Payroll', onClick: () => setRunPayrollOpen(true), icon: Play, color: '#ea580c', bg: 'linear-gradient(180deg, #fff7ed 0%, #ffedd5 100%)', border: '#fdba74' },
            { label: 'P&L Statement', onClick: () => { setActiveTab('pl'); setPage(1); }, icon: BarChart3, color: '#0284c7', bg: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)', border: '#7dd3fc' },
            { label: 'Export CSV', onClick: () => exportCsv(`church-finance-${activeTab}.csv`, filteredRows), icon: Download, color: '#0891b2', bg: 'linear-gradient(180deg, #ecfeff 0%, #cffafe 100%)', border: '#67e8f9' },
            { label: 'Print Ledger', onClick: () => window.print(), icon: Printer, color: '#475569', bg: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)', border: '#cbd5e1' },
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
          { key: 'pl', label: 'P&L Statement & Cashbook', emoji: '📈' },
          { key: 'expenses', label: `Operating Expenses (${expenses.length})`, emoji: '🧾' },
          { key: 'welfare', label: `Benevolence & Welfare (${welfare.length})`, emoji: '🤝' },
          { key: 'staff', label: `Clergy & Staff (${staff.length})`, emoji: '👨‍💼' },
          { key: 'payroll', label: `Payroll & Payslips (${payroll.length})`, emoji: '💳' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => { setActiveTab(t.key as FinTab); setPage(1); setSelectedIds(new Set()); setFilterCat(''); setFilterStatus(''); }}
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
          TAB 1: P&L STATEMENT & UNIFIED CASHBOOK
      ══════════════════════════════════════════════════ */}
      {activeTab === 'pl' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Income & Expenditure Summary */}
            <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-600" /> Church Income &amp; Expenditure (P&amp;L)</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                  <span className="font-bold text-emerald-900">Total Tithes, Offerings &amp; Seeds</span>
                  <strong className="text-emerald-700 font-mono">+ {fmtKES(totalGiving)}</strong>
                </div>
                <div className="flex justify-between p-3 rounded-xl bg-rose-50/70 border border-rose-100">
                  <span className="font-semibold text-rose-900">Operating Expense Vouchers</span>
                  <strong className="text-rose-700 font-mono">- {fmtKES(totalExpenses)}</strong>
                </div>
                <div className="flex justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                  <span className="font-semibold text-amber-900">Benevolence &amp; Compassion Disbursed</span>
                  <strong className="text-amber-700 font-mono">- {fmtKES(totalWelfare)}</strong>
                </div>
                <div className="flex justify-between p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
                  <span className="font-semibold text-indigo-900">Gross Staff &amp; Clergy Payroll</span>
                  <strong className="text-indigo-700 font-mono">- {fmtKES(totalPayrollGross)}</strong>
                </div>
                <div className={`flex justify-between p-3.5 rounded-xl font-black text-sm ${
                  netPosition >= 0 ? 'bg-blue-600 text-white' : 'bg-rose-600 text-white'
                }`}>
                  <span>NET CHURCH POSITION</span>
                  <span className="font-mono">{fmtKES(netPosition)}</span>
                </div>
              </div>
            </div>

            {/* Expense Category Allocation */}
            <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-purple-600" /> Expense Category Breakdown</h3>
              {expenseCategories.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">No expenses logged yet. Click + Expense above to add a voucher.</p>
              ) : (
                <div className="space-y-2.5">
                  {expenseCategories.slice(0, 6).map(([cat, amt]) => {
                    const pct = totalExpenses ? Math.round((amt / totalExpenses) * 100) : 0;
                    return (
                      <div key={cat}>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span>{cat}</span>
                          <span className="font-black text-slate-800">{fmtKES(amt)} ({pct}%)</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-600" style={{ width: `${Math.max(4, pct)}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Unified Cashbook Table */}
          <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <span className="text-xs font-black text-slate-900">Unified Sanctuary Cashbook ({filteredRows.length} entries)</span>
              <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search cashbook..." className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-56" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Ref #</th>
                    <th className="px-4 py-3">Party / Description</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Inflow (+)</th>
                    <th className="px-4 py-3 text-right">Outflow (-)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.map((c: any) => (
                    <tr key={c.id} className="hover:bg-blue-50/35">
                      <td className="px-4 py-2.5 text-slate-500">{fmtDate(c.date)}</td>
                      <td className="px-4 py-2.5 font-mono text-[11px]">{c.ref}</td>
                      <td className="px-4 py-2.5 font-bold text-slate-900">{c.party}</td>
                      <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">{c.category}</span></td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-emerald-600">{c.inflow > 0 ? fmtKES(c.inflow) : '—'}</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-rose-600">{c.outflow > 0 ? fmtKES(c.outflow) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 2: OPERATING EXPENSES DATAGRID
      ══════════════════════════════════════════════════ */}
      {activeTab === 'expenses' && (
        <div className="space-y-3">
          {selectedIds.size > 0 && (
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-2 no-print">
              <span className="text-xs font-black">{selectedIds.size} vouchers selected</span>
              <div className="flex gap-2">
                <button onClick={() => bulkExpenseStatus('Approved')} className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold">✓ Approve Selected</button>
                <button onClick={() => bulkExpenseStatus('Paid')} className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold">💳 Mark Paid</button>
                <button onClick={() => setSelectedIds(new Set())} className="px-3 py-1.5 rounded-xl bg-rose-500/80 text-xs font-bold">Clear</button>
              </div>
            </div>
          )}

          <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search voucher, payee..." className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
                </div>
                <select value={filterCat} onChange={(e) => { setFilterCat(e.target.value); setPage(1); }} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
                  <option value="">All Categories</option>
                  {['Utilities', 'Ministry Support', 'Maintenance', 'Missions', 'Sound/Media', 'Stationery', 'Transport', 'Hospitality'].map((c) => <option key={c}>{c}</option>)}
                </select>
                <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }} className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
                  <option value="">All Status</option>
                  {['Pending', 'Approved', 'Paid'].map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <button onClick={() => setExpenseModal({ open: true, row: null })} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">+ Add Expense Voucher</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 no-print"><input type="checkbox" onChange={(e) => setSelectedIds(e.target.checked ? new Set(paginated.map((r: any) => r.id)) : new Set())} /></th>
                    <th className="px-4 py-3">Voucher &amp; Date</th>
                    <th className="px-4 py-3">Category &amp; Description</th>
                    <th className="px-4 py-3">Payee &amp; Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-400">Loading vouchers...</td></tr>
                  ) : paginated.length === 0 ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-400">No expense vouchers found.</td></tr>
                  ) : paginated.map((e: any) => (
                    <tr key={e.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-3 no-print"><input type="checkbox" checked={selectedIds.has(e.id)} onChange={() => toggleSelect(e.id)} /></td>
                      <td className="px-4 py-3">
                        <span className="font-mono font-bold text-blue-600 block">{e.voucher_number}</span>
                        <span className="text-[10px] text-slate-400">{fmtDate(e.expense_date)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px]">{e.category}</span>
                        <p className="font-bold text-slate-900 mt-0.5">{e.description}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-800">{e.payee || '—'}</p>
                        <p className="text-[10px] text-slate-400">{e.payment_method}</p>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={async () => {
                            const next = e.status === 'Pending' ? 'Approved' : e.status === 'Approved' ? 'Paid' : 'Pending';
                            await updateRecord('expenses_church', e.id, { status: next });
                            loadAll();
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                            e.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : e.status === 'Approved' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {e.status}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-rose-600">{fmtKES(e.amount)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                        <button onClick={() => setVoucherRow(e)} title="Print Voucher" className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"><Printer size={14} /></button>
                        <button onClick={() => setExpenseModal({ open: true, row: e })} title="Edit" className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 size={14} /></button>
                        <button onClick={async () => { if (confirm('Delete voucher?')) { await deleteRecord('expenses_church', e.id); loadAll(); } }} title="Delete" className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 3: BENEVOLENCE & WELFARE
      ══════════════════════════════════════════════════ */}
      {activeTab === 'welfare' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search beneficiary or case #..." className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64" />
            <button onClick={() => setWelfareModal({ open: true, row: null })} className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Add Welfare Case</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Case #</th>
                  <th className="px-4 py-3">Beneficiary</th>
                  <th className="px-4 py-3">Support Type</th>
                  <th className="px-4 py-3">Requested</th>
                  <th className="px-4 py-3">Disbursed</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-400">No welfare cases recorded yet.</td></tr>
                ) : paginated.map((w: any) => (
                  <tr key={w.id} className="hover:bg-emerald-50/30">
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">{w.case_number}</td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{w.beneficiary_name} <span className="block text-[10px] font-normal text-slate-400">{w.beneficiary_phone}</span></td>
                    <td className="px-4 py-3">{w.support_type}</td>
                    <td className="px-4 py-3 font-mono">{fmtKES(w.amount_requested)}</td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-600">{fmtKES(w.amount_disbursed)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={async () => {
                          const next = w.status === 'Pending' ? 'Approved' : w.status === 'Approved' ? 'Disbursed' : 'Pending';
                          await updateRecord('welfare_benevolence_church', w.id, { status: next });
                          loadAll();
                        }}
                        className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px]"
                      >
                        {w.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right no-print">
                      <button onClick={() => setWelfareModal({ open: true, row: w })} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 size={14} /></button>
                      <button onClick={async () => { if (confirm('Delete case?')) { await deleteRecord('welfare_benevolence_church', w.id); loadAll(); } }} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 4: CLERGY & CHURCH STAFF
      ══════════════════════════════════════════════════ */}
      {activeTab === 'staff' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search clergy or staff..." className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64" />
            <div className="flex gap-2">
              <button onClick={() => setRunPayrollOpen(true)} className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold">▶ Run Monthly Payroll</button>
              <button onClick={() => setStaffModal({ open: true, row: null })} className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold">+ Add Staff</button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name &amp; Title</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Bank / M-Pesa</th>
                  <th className="px-4 py-3 text-right">Gross Pay</th>
                  <th className="px-4 py-3 text-right">Est. Net Pay</th>
                  <th className="px-4 py-3 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-400">No clergy/staff registered yet. Click + Add Staff above!</td></tr>
                ) : paginated.map((st: any) => {
                  const gross = Number(st.basic_salary || 0) + Number(st.housing_allowance || 0) + Number(st.transport_allowance || 0);
                  const calc = calculateKenyaPayroll(gross);
                  return (
                    <tr key={st.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-3 font-mono font-bold text-blue-600">{st.staff_code}</td>
                      <td className="px-4 py-3">
                        <p className="font-extrabold text-slate-900">{st.full_name}</p>
                        <p className="text-[10px] text-slate-500">{st.role_title}</p>
                      </td>
                      <td className="px-4 py-3">{st.department}</td>
                      <td className="px-4 py-3 text-[11px]">{st.bank_name ? `${st.bank_name} · ${st.bank_account}` : st.mpesa_phone || st.phone || '—'}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold">{fmtKES(gross)}</td>
                      <td className="px-4 py-3 text-right font-mono font-black text-emerald-600">{fmtKES(calc.net_pay)}</td>
                      <td className="px-4 py-3 text-right no-print">
                        <button onClick={() => setStaffModal({ open: true, row: st })} className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"><Edit3 size={14} /></button>
                        <button onClick={async () => { if (confirm('Remove staff?')) { await deleteRecord('staff_church', st.id); loadAll(); } }} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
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
          TAB 5: PAYROLL & PAYSLIPS
      ══════════════════════════════════════════════════ */}
      {activeTab === 'payroll' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search month (2026-12) or staff..." className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64" />
            <button onClick={() => setRunPayrollOpen(true)} className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <Play size={13} /> Run Monthly Payroll
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3">Staff Name</th>
                  <th className="px-4 py-3 text-right">Gross</th>
                  <th className="px-4 py-3 text-right">PAYE</th>
                  <th className="px-4 py-3 text-right">SHIF</th>
                  <th className="px-4 py-3 text-right">NSSF</th>
                  <th className="px-4 py-3 text-right">Net Pay</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right no-print">Payslip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginated.length === 0 ? (
                  <tr><td colSpan={9} className="py-10 text-center text-slate-400">No payroll runs yet. Add staff and click Run Monthly Payroll!</td></tr>
                ) : paginated.map((pr: any) => (
                  <tr key={pr.id} className="hover:bg-blue-50/40">
                    <td className="px-4 py-3 font-mono font-bold">{pr.pay_month}</td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{pr.staff_name}</td>
                    <td className="px-4 py-3 text-right font-mono">{fmtKES(pr.gross_pay)}</td>
                    <td className="px-4 py-3 text-right font-mono text-rose-600">{fmtKES(pr.paye_tax)}</td>
                    <td className="px-4 py-3 text-right font-mono text-amber-600">{fmtKES(pr.nhif_shif)}</td>
                    <td className="px-4 py-3 text-right font-mono text-indigo-600">{fmtKES(pr.nssf)}</td>
                    <td className="px-4 py-3 text-right font-mono font-black text-emerald-600">{fmtKES(pr.net_pay)}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={async () => {
                          const next = pr.payment_status === 'Paid' ? 'Approved' : 'Paid';
                          await updateRecord('payroll_church', pr.id, { payment_status: next });
                          loadAll();
                        }}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                          pr.payment_status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        <CheckCircle2 size={11} /> {pr.payment_status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right no-print">
                      <button onClick={() => setPayslipRow(pr)} className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-[11px] inline-flex items-center gap-1 hover:bg-indigo-100">
                        <FileText size={12} /> Payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Shared Pagination Footer */}
      <div className="bg-white/85 rounded-2xl px-5 py-3 border border-white flex flex-wrap items-center justify-between gap-2 text-xs no-print shadow-sm">
        <span className="text-slate-500 font-semibold">
          Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filteredRows.length)} of {filteredRows.length} records
        </span>
        <div className="flex items-center gap-2">
          <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold">
            {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} rows</option>)}
          </select>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronLeft size={13} /></button>
          <span className="px-3 py-1 rounded-lg bg-blue-600 text-white font-black">{safePage} / {totalPages}</span>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronRight size={13} /></button>
        </div>
      </div>

      {/* Modals */}
      <ExpenseVoucherModal
        open={expenseModal.open}
        onClose={() => setExpenseModal({ open: false, row: null })}
        initialData={expenseModal.row}
        onSaved={() => loadAll()}
        existingExpenses={expenses}
        staffList={staff}
        netSurplus={netPosition}
        onSaveAndPrint={(savedRow) => setVoucherRow(savedRow)}
      />
      <WelfareCaseModal
        open={welfareModal.open}
        onClose={() => setWelfareModal({ open: false, row: null })}
        initialData={welfareModal.row}
        onSaved={() => loadAll()}
        staffList={staff}
      />
      <StaffDirectoryModal open={staffModal.open} onClose={() => setStaffModal({ open: false, row: null })} initialData={staffModal.row} onSaved={() => loadAll()} />
      <RunPayrollModal
        open={runPayrollOpen}
        onClose={() => setRunPayrollOpen(false)}
        staffCount={staff.length}
        estimatedGross={estimatedMonthlyGross}
        staffList={staff}
        existingPayroll={payroll}
        onProcessed={async () => { await loadAll(); setActiveTab('payroll'); }}
      />
      <PayslipModal row={payslipRow} onClose={() => setPayslipRow(null)} />
      <VoucherPrintModal row={voucherRow} onClose={() => setVoucherRow(null)} />
    </div>
  );
}
