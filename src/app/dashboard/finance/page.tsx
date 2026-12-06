'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Wallet, Receipt, HeartHandshake, Users, Play, BarChart3, Download,
  Printer, RefreshCw, Search, Edit3, Trash2, FileText, ChevronLeft,
  ChevronRight, TrendingUp, DollarSign, CheckCircle2, Landmark,
  Smartphone, QrCode, ArrowUpRight, ShieldCheck, Copy, AlertTriangle,
  Plus, PieChart, Layers, Banknote, Clock,
} from 'lucide-react';
import { apiFetch, fetchTable, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { fmtKES, fmtDate, calculateKenyaPayroll } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import { UltraHeroCard } from '@/components/UltraHeroCard';
import {
  MonthlyCashflowAnalyticsChart,
  PaymentChannelLiquidityDonut,
  TreasuryHealthRatiosStrip,
  type CashflowMonthPoint,
} from '@/components/FinanceAnalyticsCharts';
import {
  ExpenseVoucherModal,
  WelfareCaseModal,
  StaffDirectoryModal,
  RunPayrollModal,
  PayslipModal,
  VoucherPrintModal,
  TreasuryAccountModal,
  MpesaPaymentModal,
} from './components/FinanceModals';

type FinTab =
  | 'pl'
  | 'accounts'
  | 'payments'
  | 'analytics'
  | 'expenses'
  | 'welfare'
  | 'staff'
  | 'payroll';

const fmtShort = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `KES ${(n / 1_000_000).toFixed(1)}M`
    : Math.abs(n) >= 1000
    ? `KES ${(n / 1000).toFixed(0)}K`
    : `KES ${n || 0}`;

const ACCOUNT_STYLE_MAP: Record<
  string,
  { grad: string; badge: string; iconBg: string }
> = {
  'M-Pesa Paybill': {
    grad: 'from-emerald-600 via-teal-600 to-cyan-700',
    badge: 'bg-emerald-100 text-emerald-800',
    iconBg: 'bg-emerald-500/20 text-emerald-100',
  },
  'M-Pesa Till': {
    grad: 'from-teal-600 via-emerald-600 to-green-700',
    badge: 'bg-teal-100 text-teal-800',
    iconBg: 'bg-teal-500/20 text-teal-100',
  },
  Bank: {
    grad: 'from-blue-700 via-indigo-700 to-slate-900',
    badge: 'bg-blue-100 text-blue-800',
    iconBg: 'bg-blue-500/20 text-blue-100',
  },
  'Petty Cash': {
    grad: 'from-amber-600 via-orange-600 to-rose-700',
    badge: 'bg-amber-100 text-amber-800',
    iconBg: 'bg-amber-500/20 text-amber-100',
  },
  'Mobile Wallet': {
    grad: 'from-cyan-600 via-sky-600 to-blue-700',
    badge: 'bg-cyan-100 text-cyan-800',
    iconBg: 'bg-cyan-500/20 text-cyan-100',
  },
  Reserve: {
    grad: 'from-purple-700 via-indigo-700 to-blue-900',
    badge: 'bg-purple-100 text-purple-800',
    iconBg: 'bg-purple-500/20 text-purple-100',
  },
};

export default function UltraFinancePage() {
  const { tradition, scopedTradition, meta, switchVersion } = useChurchTradition();

  const [giving, setGiving] = useState<any[]>([]);
  const [pledgePayments, setPledgePayments] = useState<any[]>([]);
  const [pledges, setPledges] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [welfare, setWelfare] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [mpesaTxs, setMpesaTxs] = useState<any[]>([]);
  const [churchDetails, setChurchDetails] = useState<any | null>(null);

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
  const [reconcilingId, setReconcilingId] = useState<number | null>(null);

  // Modals
  const [expenseModal, setExpenseModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [welfareModal, setWelfareModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [staffModal, setStaffModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [accountModal, setAccountModal] = useState<{ open: boolean; row: any | null }>({ open: false, row: null });
  const [mpesaModalOpen, setMpesaModalOpen] = useState(false);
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

  const loadAll = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      try {
        const [g, pp, pl, ex, wl, st, pr, acc, mp, det] = await Promise.all([
          safeFetch('tithes_offerings_church', 500),
          safeFetch('pledge_payments_church', 300),
          safeFetch('pledges_church', 200),
          safeFetch('expenses_church', 500),
          safeFetch('welfare_benevolence_church', 300),
          safeFetch('staff_church', 200),
          safeFetch('payroll_church', 300),
          safeFetch('accounts_church', 100),
          safeFetch('mpesa_transactions_church', 300),
          safeFetch('details_church', 1),
        ]);
        setGiving(g);
        setPledgePayments(pp);
        setPledges(pl);
        setExpenses(ex);
        setWelfare(wl);
        setStaff(st);
        setPayroll(pr);
        setAccounts(acc);
        setMpesaTxs(mp);
        setChurchDetails(det?.[0] || null);
        if (isRefresh) toast.success(`${meta.label} treasury ledger synced`);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [meta.label, tradition, switchVersion]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const switchTab = (next: FinTab) => {
    setActiveTab(next);
    setPage(1);
    setSearch('');
    setFilterCat('');
    setFilterStatus('');
    setSelectedIds(new Set());
  };

  // Synthesize default Paybill / Buy Goods Till / Bank / Petty Cash cards if migration 005 has not seeded yet
  const virtualMode = accounts.length === 0;
  const resolvedAccounts = useMemo(() => {
    if (accounts.length > 0) return accounts;
    const paybillCode = churchDetails?.mpesa_paybill || '522522';
    const refPrefix = churchDetails?.mpesa_account_prefix || 'TITHE / OFFERING';
    const trad = scopedTradition;
    return [
      {
        id: -1,
        __virtual: true,
        account_code: 'ACC-PAYBILL',
        account_name: `${meta.shortLabel} M-Pesa Paybill (${paybillCode})`,
        account_type: 'M-Pesa Paybill',
        provider_name: 'Safaricom M-Pesa / KCB',
        paybill_or_till: paybillCode,
        account_number: paybillCode,
        account_reference_format: refPrefix,
        opening_balance: 0,
        worship_tradition: trad,
        is_active: true,
        notes: 'Primary Lipa Na M-Pesa Paybill for Tithes, Offerings & Building Fund',
      },
      {
        id: -2,
        __virtual: true,
        account_code: 'ACC-TILL',
        account_name: `${meta.shortLabel} Buy Goods Till`,
        account_type: 'M-Pesa Till',
        provider_name: 'Safaricom Lipa Na M-Pesa',
        paybill_or_till: '8844220',
        account_number: '8844220',
        account_reference_format: 'Direct Till Tap',
        opening_balance: 0,
        worship_tradition: trad,
        is_active: true,
        notes: 'Fast pew/usher Buy Goods Till QR channel with zero account-number friction',
      },
      {
        id: -3,
        __virtual: true,
        account_code: 'ACC-BANK',
        account_name: `${meta.shortLabel} Operating Bank`,
        account_type: 'Bank',
        provider_name: 'KCB Bank Kenya',
        paybill_or_till: 'KCB Kilimani',
        account_number: '1280449201',
        account_reference_format: 'EFT / RTGS / Cheque',
        opening_balance: 0,
        worship_tradition: trad,
        is_active: true,
        notes: 'Main commercial bank account for clergy payroll & vendor vouchers',
      },
      {
        id: -4,
        __virtual: true,
        account_code: 'ACC-CASH',
        account_name: 'Sanctuary Petty Cash Safe',
        account_type: 'Petty Cash',
        provider_name: 'Treasurer Vault',
        paybill_or_till: 'Cash Desk',
        account_reference_format: 'Offering Envelope Slip',
        opening_balance: 0,
        worship_tradition: trad,
        is_active: true,
        notes: 'Physical sanctuary envelope cash & petty voucher float',
      },
    ];
  }, [accounts, churchDetails, meta.shortLabel, scopedTradition]);

  // Accurate Accounting Totals (Separating realized Approved/Paid vs Pending voucher requests)
  const totalGiving = useMemo(
    () => giving.reduce((s, r) => s + Number(r.amount || 0), 0),
    [giving]
  );
  const totalPledgeInstallments = useMemo(
    () => pledgePayments.reduce((s, r) => s + Number(r.amount || 0), 0),
    [pledgePayments]
  );
  const totalInflow = totalGiving + totalPledgeInstallments;

  const approvedPaidExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.status !== 'Pending')
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses]
  );
  const pendingExpensesTotal = useMemo(
    () =>
      expenses
        .filter((e) => e.status === 'Pending')
        .reduce((s, e) => s + Number(e.amount || 0), 0),
    [expenses]
  );
  const pendingExpensesCount = useMemo(
    () => expenses.filter((e) => e.status === 'Pending').length,
    [expenses]
  );

  const totalWelfare = useMemo(
    () =>
      welfare
        .filter((w) => w.status === 'Disbursed')
        .reduce((s, w) => s + Number(w.amount_disbursed || 0), 0),
    [welfare]
  );
  const totalPayrollNet = useMemo(
    () => payroll.reduce((s, p) => s + Number(p.net_pay || 0), 0),
    [payroll]
  );
  const totalPayrollGross = useMemo(
    () => payroll.reduce((s, p) => s + Number(p.gross_pay || 0), 0),
    [payroll]
  );
  const totalPayrollStatutory = useMemo(
    () =>
      payroll.reduce(
        (s, p) =>
          s +
          Number(p.paye_tax || 0) +
          Number(p.nhif_shif || 0) +
          Number(p.nssf || 0),
        0
      ),
    [payroll]
  );
  const estimatedMonthlyGross = useMemo(
    () =>
      staff.reduce(
        (s, st) =>
          s +
          Number(st.basic_salary || 0) +
          Number(st.housing_allowance || 0) +
          Number(st.transport_allowance || 0),
        0
      ),
    [staff]
  );

  const totalRealizedOutflow = approvedPaidExpenses + totalWelfare + totalPayrollGross;
  const netPosition = totalInflow - totalRealizedOutflow;

  // M-Pesa & Pledge Metrics
  const postedMpesaCodes = useMemo(() => {
    const s = new Set<string>();
    giving.forEach((g) => {
      if (g.mpesa_code) s.add(String(g.mpesa_code).trim().toUpperCase());
    });
    return s;
  }, [giving]);

  const isMpesaSettled = useCallback(
    (m: any) => {
      const st = String(m.status || '').toLowerCase();
      if (st !== 'completed') return false;
      if (m.posted_to_ledger) return true;
      const code = String(m.mpesa_receipt_number || m.checkout_request_id || '').trim().toUpperCase();
      return Boolean(code && postedMpesaCodes.has(code));
    },
    [postedMpesaCodes]
  );

  const completedMpesa = useMemo(
    () => mpesaTxs.filter((m) => String(m.status || '').toLowerCase() === 'completed'),
    [mpesaTxs]
  );
  const unreconciledMpesa = useMemo(
    () => mpesaTxs.filter((m) => !isMpesaSettled(m)),
    [mpesaTxs, isMpesaSettled]
  );
  const mpesaSettledVolume = useMemo(() => {
    const receiptedMpesa = giving
      .filter((g) => String(g.payment_method || '').toLowerCase().includes('mpesa'))
      .reduce((s, g) => s + Number(g.amount || 0), 0);
    const pledgeMpesa = pledgePayments
      .filter((p) => String(p.payment_method || '').toLowerCase().includes('mpesa'))
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    return receiptedMpesa + pledgeMpesa;
  }, [giving, pledgePayments]);

  const pledgeTargetTotal = useMemo(
    () => pledges.reduce((s, p) => s + Number(p.pledged_amount || 0), 0),
    [pledges]
  );
  const pledgePaidTotal = useMemo(
    () =>
      pledges.reduce((s, p) => s + Number(p.amount_paid || 0), 0) ||
      totalPledgeInstallments,
    [pledges, totalPledgeInstallments]
  );

  // Per-Account / Till / Paybill Live Balance Engine
  const accountSnapshots = useMemo(() => {
    const paybillDefault = resolvedAccounts.find((a) => a.account_type === 'M-Pesa Paybill');
    const tillDefault = resolvedAccounts.find((a) => a.account_type === 'M-Pesa Till');
    const bankDefault = resolvedAccounts.find((a) => a.account_type === 'Bank');
    const cashDefault = resolvedAccounts.find((a) => a.account_type === 'Petty Cash');

    const map = new Map<number, { inflow: number; outflow: number; txCount: number }>();
    resolvedAccounts.forEach((a) => map.set(a.id, { inflow: 0, outflow: 0, txCount: 0 }));

    const matchAccount = (row: any): any | undefined => {
      if (row.account_id) {
        const direct = resolvedAccounts.find((a) => Number(a.id) === Number(row.account_id));
        if (direct) return direct;
      }
      const method = String(row.payment_method || '').toLowerCase();
      const ref = String(row.reference_number || '').toLowerCase();
      if (method.includes('mpesa') || method.includes('m-pesa') || method.includes('stk')) {
        if (
          tillDefault &&
          (ref.includes('till') ||
            ref.includes('buy goods') ||
            (tillDefault.paybill_or_till && ref.includes(String(tillDefault.paybill_or_till).toLowerCase())))
        ) {
          return tillDefault;
        }
        return paybillDefault || tillDefault;
      }
      if (method.includes('bank') || method.includes('eft') || method.includes('cheque') || method.includes('card') || method.includes('pdq')) {
        return bankDefault;
      }
      if (method.includes('cash')) {
        return cashDefault;
      }
      return bankDefault || paybillDefault || resolvedAccounts[0];
    };

    giving.forEach((g) => {
      const target = matchAccount(g);
      if (!target) return;
      const entry = map.get(target.id)!;
      entry.inflow += Number(g.amount || 0);
      entry.txCount += 1;
    });

    pledgePayments.forEach((p) => {
      const target = matchAccount(p);
      if (!target) return;
      const entry = map.get(target.id)!;
      entry.inflow += Number(p.amount || 0);
      entry.txCount += 1;
    });

    expenses
      .filter((e) => e.status !== 'Pending')
      .forEach((e) => {
        const target = matchAccount(e);
        if (!target) return;
        const entry = map.get(target.id)!;
        entry.outflow += Number(e.amount || 0);
        entry.txCount += 1;
      });

    welfare
      .filter((w) => w.status === 'Disbursed')
      .forEach((w) => {
        const target = cashDefault || bankDefault || resolvedAccounts[0];
        if (!target) return;
        const entry = map.get(target.id)!;
        entry.outflow += Number(w.amount_disbursed || 0);
        entry.txCount += 1;
      });

    payroll.forEach((pr) => {
      const target = matchAccount(pr) || bankDefault || resolvedAccounts[0];
      if (!target) return;
      const entry = map.get(target.id)!;
      entry.outflow += Number(pr.gross_pay || 0);
      entry.txCount += 1;
    });

    return resolvedAccounts.map((acc) => {
      const agg = map.get(acc.id) || { inflow: 0, outflow: 0, txCount: 0 };
      const opening = Number(acc.opening_balance || 0);
      const balance = opening + agg.inflow - agg.outflow;
      return {
        ...acc,
        inflow: agg.inflow,
        outflow: agg.outflow,
        txCount: agg.txCount,
        balance,
      };
    });
  }, [resolvedAccounts, giving, pledgePayments, expenses, welfare, payroll]);

  const totalClosingBalances = useMemo(
    () => accountSnapshots.reduce((s, a) => s + Number(a.balance || 0), 0),
    [accountSnapshots]
  );

  // Unified Reconciled Sanctuary Cashbook (includes Giving, Pledge Installments, Approved/Paid Expenses, Disbursed Welfare, and Payroll)
  const cashbook = useMemo(() => {
    const rows = [
      ...giving.map((g) => ({
        id: `g-${g.id}`,
        date: g.giving_date,
        ref: g.receipt_number || g.mpesa_code || `GIV-${g.id}`,
        party: g.donor_name || 'Anonymous Worshipper',
        category: g.giving_type || 'Offering',
        method: g.payment_method || 'M-Pesa',
        inflow: Number(g.amount || 0),
        outflow: 0,
      })),
      ...pledgePayments.map((pp) => ({
        id: `pp-${pp.id}`,
        date: pp.payment_date || String(pp.created_at || '').slice(0, 10),
        ref: pp.receipt_number || `PLG-${pp.id}`,
        party: 'Pledge Fulfillment',
        category: 'Pledge Installment',
        method: pp.payment_method || 'M-Pesa',
        inflow: Number(pp.amount || 0),
        outflow: 0,
      })),
      ...expenses
        .filter((e) => e.status !== 'Pending')
        .map((e) => ({
          id: `e-${e.id}`,
          date: e.expense_date,
          ref: e.voucher_number || `EXP-${e.id}`,
          party: e.payee || e.description,
          category: e.category || 'Operating Expense',
          method: e.payment_method || 'Bank Transfer',
          inflow: 0,
          outflow: Number(e.amount || 0),
        })),
      ...welfare
        .filter((w) => w.status === 'Disbursed')
        .map((w) => ({
          id: `w-${w.id}`,
          date: w.disbursement_date || String(w.created_at || '').slice(0, 10),
          ref: w.case_number || `WEL-${w.id}`,
          party: w.beneficiary_name,
          category: `Welfare: ${w.support_type || 'Benevolence'}`,
          method: 'Disbursed',
          inflow: 0,
          outflow: Number(w.amount_disbursed || 0),
        })),
      ...payroll.map((p) => ({
        id: `pr-${p.id}`,
        date: p.paid_date || (p.pay_month ? `${p.pay_month}-28` : String(p.created_at || '').slice(0, 10)),
        ref: `PAY-${p.pay_month || 'RUN'}-${p.id}`,
        party: p.staff_name || 'Church Staff',
        category: `Payroll Gross (${p.pay_month || 'Monthly'})`,
        method: p.payment_method || 'Bank Transfer',
        inflow: 0,
        outflow: Number(p.gross_pay || 0),
      })),
    ];
    return rows.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [giving, pledgePayments, expenses, welfare, payroll]);

  // Analytics datasets: 6-month / chronological Cashflow & Payment Channel Donut & Giving Categories
  const monthlyCashflow: CashflowMonthPoint[] = useMemo(() => {
    const buckets: Record<string, { inflow: number; outflow: number }> = {};
    const add = (dateStr: any, inflow: number, outflow: number) => {
      const k = String(dateStr || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(k)) return;
      if (!buckets[k]) buckets[k] = { inflow: 0, outflow: 0 };
      buckets[k].inflow += inflow;
      buckets[k].outflow += outflow;
    };

    cashbook.forEach((c) => add(c.date, c.inflow, c.outflow));

    // Seed last 12 calendar months so 6M / 12M analytics chart toggles seamlessly
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!buckets[k]) buckets[k] = { inflow: 0, outflow: 0 };
    }

    const fmtLabel = (ym: string) => {
      const [y, m] = ym.split('-');
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[Math.max(0, Number(m) - 1)]} ${y.slice(2)}`;
    };

    return Object.keys(buckets)
      .sort()
      .slice(-12)
      .map((key) => ({
        key,
        label: fmtLabel(key),
        inflow: buckets[key].inflow,
        outflow: buckets[key].outflow,
        net: buckets[key].inflow - buckets[key].outflow,
      }));
  }, [cashbook]);

  const channelBreakdown = useMemo(() => {
    const map: Record<string, { amount: number; count: number }> = {};
    const bump = (methodRaw: any, amt: number) => {
      const raw = String(methodRaw || 'Cash').trim();
      const label =
        raw.toLowerCase().includes('mpesa') || raw.toLowerCase().includes('stk')
          ? 'M-Pesa'
          : raw.toLowerCase().includes('bank') || raw.toLowerCase().includes('eft')
          ? 'Bank Transfer'
          : raw.toLowerCase().includes('card') || raw.toLowerCase().includes('pdq')
          ? 'Card / PDQ'
          : raw.toLowerCase().includes('cheque')
          ? 'Cheque'
          : raw || 'Cash';
      if (!map[label]) map[label] = { amount: 0, count: 0 };
      map[label].amount += amt;
      map[label].count += 1;
    };
    giving.forEach((g) => bump(g.payment_method, Number(g.amount || 0)));
    pledgePayments.forEach((pp) => bump(pp.payment_method, Number(pp.amount || 0)));
    return Object.entries(map)
      .map(([method, v]) => ({ method, amount: v.amount, count: v.count }))
      .sort((a, b) => b.amount - a.amount);
  }, [giving, pledgePayments]);

  const givingMix = useMemo(() => {
    const map: Record<string, number> = {};
    giving.forEach((g) => {
      const cat = g.giving_type || 'Offering';
      map[cat] = (map[cat] || 0) + Number(g.amount || 0);
    });
    if (totalPledgeInstallments > 0) {
      map['Pledge Fulfillment'] = (map['Pledge Fulfillment'] || 0) + totalPledgeInstallments;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [giving, totalPledgeInstallments]);

  // Realized Category Breakdown for Operating Expenses
  const expenseCategories = useMemo(() => {
    const map: Record<string, number> = {};
    expenses
      .filter((e) => e.status !== 'Pending')
      .forEach((e) => {
        const c = e.category || 'Other';
        map[c] = (map[c] || 0) + Number(e.amount || 0);
      });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  // Filtered DataGrids
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list =
      activeTab === 'pl'
        ? cashbook
        : activeTab === 'payments'
        ? mpesaTxs
        : activeTab === 'expenses'
        ? expenses
        : activeTab === 'welfare'
        ? welfare
        : activeTab === 'staff'
        ? staff
        : payroll;

    return list.filter((r: any) => {
      if (filterCat && activeTab === 'expenses' && r.category !== filterCat) return false;
      if (filterStatus && activeTab === 'expenses' && r.status !== filterStatus) return false;
      if (
        filterStatus &&
        activeTab === 'payments' &&
        String(r.status || '').toLowerCase() !== filterStatus.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return JSON.stringify(r).toLowerCase().includes(q);
    });
  }, [activeTab, cashbook, mpesaTxs, expenses, welfare, staff, payroll, search, filterCat, filterStatus]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filteredRows.slice((safePage - 1) * perPage, safePage * perPage),
    [filteredRows, safePage, perPage]
  );

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const bulkExpenseStatus = async (status: string) => {
    if (selectedIds.size === 0) return;
    try {
      await Promise.all(
        Array.from(selectedIds).map((id) =>
          updateRecord('expenses_church', id, { status })
        )
      );
      toast.success(`Updated ${selectedIds.size} expense vouchers to ${status}`);
      setSelectedIds(new Set());
      loadAll();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const reconcileMpesaTransaction = async (tx: any) => {
    setReconcilingId(tx.id);
    try {
      const res = await apiFetch<{ message: string }>('/api/church/mpesa/reconcile', {
        method: 'POST',
        body: JSON.stringify({
          transaction_id: tx.id,
          mpesa_receipt_number: tx.mpesa_receipt_number || undefined,
          donor_name: tx.donor_name || undefined,
          giving_type: tx.giving_type || 'Offering',
        }),
      });
      toast.success(res.message || 'M-Pesa payment posted to ledger!');
      await loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Reconciliation failed');
    } finally {
      setReconcilingId(null);
    }
  };

  const copyPaybillInstructions = (acc: any) => {
    const short = acc.paybill_or_till || acc.account_number || '522522';
    const text =
      acc.account_type === 'M-Pesa Till'
        ? `${acc.account_name}\nLipa Na M-Pesa -> Buy Goods & Services\nTill Number: ${short}`
        : acc.account_type === 'M-Pesa Paybill'
        ? `${acc.account_name}\nLipa Na M-Pesa -> Pay Bill\nPaybill Business No: ${short}\nAccount Number: ${acc.account_reference_format || 'TITHE'}`
        : `${acc.account_name}\nBank / Vault: ${acc.provider_name || 'Church Bank'}\nAccount #: ${acc.account_number || short}`;
    navigator.clipboard?.writeText(text);
    toast.success(`Copied payment details for ${acc.account_name}`);
  };

  const handleExportCurrent = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (activeTab === 'accounts') {
      exportCsv(`alphachurch_treasury_accounts_${stamp}.csv`, accountSnapshots);
      return;
    }
    if (activeTab === 'analytics') {
      exportCsv(`alphachurch_cashflow_analytics_${stamp}.csv`, monthlyCashflow);
      return;
    }
    if (filteredRows.length === 0) {
      toast.error('No records to export on this tab');
      return;
    }
    exportCsv(`alphachurch_${activeTab}_${stamp}.csv`, filteredRows);
    toast.success(`Exported ${filteredRows.length} rows`);
  };

  const paginateVisible = activeTab !== 'accounts' && activeTab !== 'analytics';

  return (
    <div className="space-y-6 pb-8">
      {/* ══════════════════════════════════════════════════
          1. ULTRA GLASS HEADER CARD
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/90 backdrop-blur-xl rounded-[24px] border border-white/95 p-5 sm:p-6 shadow-[0_6px_28px_rgba(20,50,120,0.06)] flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase tracking-wider">
              {tradition === 'sunday' ? '⛪' : tradition === 'all' ? '🕊️' : '🕯️'} {meta.shortLabel} Treasury &amp; Financial Ledger
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-extrabold">
              Double-Checked Cashbook · Paybill &amp; Buy Goods Tills
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Treasury, Accounts, M-Pesa &amp; Financial Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Reconciled Income &amp; Expenditure Statement · Bank Accounts, Lipa Na M-Pesa Paybills &amp; Tills · Kenya Statutory Payroll
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            Sync Ledger
          </button>
          <button
            onClick={() => setMpesaModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md"
          >
            <Smartphone size={14} /> Collect / Record M-Pesa
          </button>
          <button
            onClick={() => setAccountModal({ open: true, row: null })}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md"
          >
            <Landmark size={14} /> + Account / Till
          </button>
          <button
            onClick={handleExportCurrent}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <Download size={13} /> CSV
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <Printer size={13} /> Print
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          2. 3D ULTRA HERO KPI CARDS + QUICK ACTION SQUIRCLES
      ══════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 no-print">
        <UltraHeroCard
          variant="emerald"
          icon={<TrendingUp size={22} />}
          value={fmtShort(totalInflow)}
          label="Total Treasury Inflows"
          badge={`${giving.length} gifts · ${pledgePayments.length} pledges`}
        />
        <UltraHeroCard
          variant="rose"
          icon={<Receipt size={22} />}
          value={fmtShort(totalRealizedOutflow)}
          label="Realized Disbursed Outflows"
          badge={
            pendingExpensesCount > 0
              ? `+ ${fmtShort(pendingExpensesTotal)} pending approval`
              : `${expenses.length} vouchers · ${payroll.length} payroll`
          }
        />
        <UltraHeroCard
          variant="blue"
          icon={<Wallet size={22} />}
          value={fmtShort(netPosition)}
          label="Net Sanctuary Cashbook"
          badge={netPosition >= 0 ? 'Operating Surplus' : 'Deficit Alert'}
        />
        <UltraHeroCard
          variant="purple"
          icon={<Smartphone size={22} />}
          value={fmtShort(mpesaSettledVolume)}
          label="Verified M-Pesa Paybill & Till"
          badge={
            unreconciledMpesa.length > 0
              ? `${unreconciledMpesa.length} awaiting reconcile`
              : `${completedMpesa.length} STK/C2B settled`
          }
        />
      </div>

      {/* Quick Action Squircles Strip */}
      <div className="bg-white/85 backdrop-blur-xl rounded-[24px] border border-white/95 p-4 shadow-[0_4px_24px_rgba(20,50,120,0.05)] no-print">
        <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2.5">
          {[
            {
              label: 'Paybill / Till STK',
              sub: 'Instant M-Pesa',
              icon: <Smartphone size={18} />,
              tint: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              onClick: () => setMpesaModalOpen(true),
            },
            {
              label: 'New Account / Till',
              sub: 'Bank / Paybill',
              icon: <Landmark size={18} />,
              tint: 'bg-teal-50 text-teal-700 border-teal-200',
              onClick: () => setAccountModal({ open: true, row: null }),
            },
            {
              label: 'Expense Voucher',
              sub: 'Record Spend',
              icon: <Receipt size={18} />,
              tint: 'bg-rose-50 text-rose-700 border-rose-200',
              onClick: () => setExpenseModal({ open: true, row: null }),
            },
            {
              label: 'Run Payroll',
              sub: 'PAYE / SHIF / NSSF',
              icon: <Play size={18} />,
              tint: 'bg-indigo-50 text-indigo-700 border-indigo-200',
              onClick: () => setRunPayrollOpen(true),
            },
            {
              label: 'Welfare Support',
              sub: 'Benevolence Case',
              icon: <HeartHandshake size={18} />,
              tint: 'bg-amber-50 text-amber-700 border-amber-200',
              onClick: () => setWelfareModal({ open: true, row: null }),
            },
            {
              label: 'Clergy & Staff',
              sub: 'Roster Directory',
              icon: <Users size={18} />,
              tint: 'bg-blue-50 text-blue-700 border-blue-200',
              onClick: () => setStaffModal({ open: true, row: null }),
            },
            {
              label: 'Financial Analytics',
              sub: 'Trends & Ratios',
              icon: <BarChart3 size={18} />,
              tint: 'bg-purple-50 text-purple-700 border-purple-200',
              onClick: () => switchTab('analytics'),
            },
            {
              label: 'Reconcile M-Pesa',
              sub: `${unreconciledMpesa.length} Open`,
              icon: <ShieldCheck size={18} />,
              tint: 'bg-cyan-50 text-cyan-700 border-cyan-200',
              onClick: () => switchTab('payments'),
            },
          ].map((q) => (
            <button
              key={q.label}
              onClick={q.onClick}
              className="group p-2.5 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/70 hover:border-blue-200 hover:shadow-md transition text-left flex items-center gap-2.5"
            >
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${q.tint}`}>
                {q.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-black text-slate-900 truncate">{q.label}</p>
                <p className="text-[10px] text-slate-400 truncate">{q.sub}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════
          3. PILL TABS
      ══════════════════════════════════════════════════ */}
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex items-center gap-1.5 overflow-x-auto no-print">
        {[
          { key: 'pl', label: 'P&L Statement & Cashbook', emoji: '📈' },
          { key: 'accounts', label: `Accounts, Tills & Paybill (${accountSnapshots.length})`, emoji: '🏦' },
          { key: 'payments', label: `M-Pesa & Payments (${mpesaTxs.length})`, emoji: '📱' },
          { key: 'analytics', label: 'Financial Analytics', emoji: '📊' },
          { key: 'expenses', label: `Expenses (${expenses.length})`, emoji: '🧾' },
          { key: 'welfare', label: `Welfare (${welfare.length})`, emoji: '🤝' },
          { key: 'staff', label: `Clergy & Staff (${staff.length})`, emoji: '👨‍💼' },
          { key: 'payroll', label: `Payroll (${payroll.length})`, emoji: '💳' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => switchTab(t.key as FinTab)}
            className={`px-3.5 py-2.5 rounded-[18px] text-xs font-extrabold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              activeTab === t.key
                ? 'bg-gradient-to-r from-[#071b45] to-[#1e40af] text-white shadow-md'
                : 'text-slate-600 hover:bg-blue-50/70'
            }`}
          >
            <span>{t.emoji}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════════
          TAB 1: P&L STATEMENT & RECONCILED CASHBOOK
      ══════════════════════════════════════════════════ */}
      {activeTab === 'pl' && (
        <div className="space-y-5">
          {/* Accounting Breakdown Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Double-Checked Income & Expenditure Statement */}
            <div className="lg:col-span-7 bg-white/95 rounded-[22px] border border-white p-5 sm:p-6 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-display text-lg font-black text-slate-900">
                    Reconciled Income &amp; Expenditure Statement
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Cashbook &amp; P&amp;L reconciled across Giving, Pledges, Approved Expenses, Welfare &amp; Payroll
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-black ${
                    netPosition >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {netPosition >= 0 ? 'SURPLUS' : 'DEFICIT'} · {fmtKES(Math.abs(netPosition))}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-semibold text-slate-600">
                    Tithes, Offerings &amp; Sanctuary Giving ({giving.length} receipts)
                  </span>
                  <strong className="font-mono text-emerald-700">{fmtKES(totalGiving)}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-semibold text-slate-600">
                    Building &amp; Capital Pledge Installments ({pledgePayments.length} payments)
                  </span>
                  <strong className="font-mono text-emerald-700">{fmtKES(totalPledgeInstallments)}</strong>
                </div>
                <div className="flex justify-between py-2.5 px-3 rounded-xl bg-emerald-50 font-black text-emerald-900">
                  <span>TOTAL REALIZED INFLOWS</span>
                  <span className="font-mono">{fmtKES(totalInflow)}</span>
                </div>

                <div className="flex justify-between py-2 border-b border-slate-100 pt-3">
                  <span className="font-semibold text-slate-600">
                    Approved &amp; Paid Operating Expenses
                  </span>
                  <strong className="font-mono text-rose-600">- {fmtKES(approvedPaidExpenses)}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-semibold text-slate-600">
                    Benevolence &amp; Welfare Disbursed
                  </span>
                  <strong className="font-mono text-amber-700">- {fmtKES(totalWelfare)}</strong>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-semibold text-slate-600">
                    Clergy &amp; Staff Gross Payroll (Net {fmtKES(totalPayrollNet)} + Statutory {fmtKES(totalPayrollStatutory)})
                  </span>
                  <strong className="font-mono text-indigo-700">- {fmtKES(totalPayrollGross)}</strong>
                </div>
                <div className="flex justify-between py-2.5 px-3 rounded-xl bg-rose-50 font-black text-rose-900">
                  <span>TOTAL REALIZED OUTFLOWS</span>
                  <span className="font-mono">- {fmtKES(totalRealizedOutflow)}</span>
                </div>

                {pendingExpensesCount > 0 && (
                  <div className="flex items-center justify-between py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1.5">
                      <AlertTriangle size={14} /> {pendingExpensesCount} Pending Voucher(s) awaiting Board approval (excluded from P&amp;L)
                    </span>
                    <span className="font-mono">{fmtKES(pendingExpensesTotal)}</span>
                  </div>
                )}

                <div
                  className={`flex justify-between py-3 px-4 rounded-2xl font-black text-sm ${
                    netPosition >= 0
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-md'
                      : 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-md'
                  }`}
                >
                  <span>NET SANCTUARY TREASURY POSITION</span>
                  <span className="font-mono">{fmtKES(netPosition)}</span>
                </div>
              </div>
            </div>

            {/* Expense Category Breakdown + Quick Account Balances */}
            <div className="lg:col-span-5 bg-white/95 rounded-[22px] border border-white p-5 sm:p-6 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-black text-slate-900">
                  Operating Spend by Category
                </h2>
                <button
                  onClick={() => switchTab('analytics')}
                  className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-1"
                >
                  Full Analytics <ArrowUpRight size={12} />
                </button>
              </div>
              {expenseCategories.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No approved or paid expense vouchers yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {expenseCategories.slice(0, 5).map(([cat, amt]) => {
                    const pct = approvedPaidExpenses > 0 ? (amt / approvedPaidExpenses) * 100 : 0;
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-700">{cat}</span>
                          <span className="font-mono text-slate-900">
                            {fmtKES(amt)} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-600"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-slate-400">
                    Paybill, Till &amp; Bank Snapshot
                  </span>
                  <button
                    onClick={() => switchTab('accounts')}
                    className="text-[11px] font-bold text-emerald-700 hover:underline"
                  >
                    Manage Tills &amp; Accounts →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {accountSnapshots.slice(0, 4).map((acc) => (
                    <div
                      key={acc.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <p className="text-[10px] font-bold text-slate-500 truncate">
                        {acc.account_type} · {acc.paybill_or_till || acc.account_number}
                      </p>
                      <p className="text-xs font-black font-mono text-slate-900 mt-0.5">
                        {fmtKES(acc.balance)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Unified Cashbook Table */}
          <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div>
                <h3 className="font-display text-sm font-black text-slate-900">
                  Unified Reconciled Sanctuary Cashbook ({cashbook.length} postings)
                </h3>
                <p className="text-[11px] text-slate-400">
                  Includes Tithes/Offerings, Pledge Installments, Approved Expenses, Disbursed Welfare &amp; Payroll
                </p>
              </div>
              <div className="relative w-64">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search cashbook postings..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Party / Payee</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Rail / Method</th>
                    <th className="px-4 py-3 text-right">Inflow</th>
                    <th className="px-4 py-3 text-right">Outflow</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Loading cashbook...
                      </td>
                    </tr>
                  ) : paginated.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No cashbook postings match your filter.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((row: any) => (
                      <tr key={row.id} className="hover:bg-blue-50/40">
                        <td className="px-4 py-3 font-mono text-slate-500">{fmtDate(row.date)}</td>
                        <td className="px-4 py-3 font-mono font-bold text-blue-700">{row.ref}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">{row.party}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                            {row.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-500">{row.method}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-emerald-600">
                          {row.inflow > 0 ? fmtKES(row.inflow) : '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-rose-600">
                          {row.outflow > 0 ? fmtKES(row.outflow) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 2: TREASURY ACCOUNTS, M-PESA PAYBILLS & BUY GOODS TILLS
      ══════════════════════════════════════════════════ */}
      {activeTab === 'accounts' && (
        <div className="space-y-5">
          {virtualMode && (
            <div className="bg-amber-50/90 border border-amber-200 rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-black">Default Sanctuary Channels Active (Pre-Migration Preview)</p>
                  <p className="text-[11px] text-amber-800">
                    Run <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">supabase/migrations/005_finance_accounts_mpesa.sql</code> in Supabase SQL Editor to persist custom Bank Accounts, Paybills, Buy Goods Tills &amp; opening balances.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAccountModal({ open: true, row: null })}
                className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white font-black text-xs hover:bg-amber-700"
              >
                Configure Custom Account
              </button>
            </div>
          )}

          {/* Accounts Top Summary Strip */}
          <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400">Total Consolidated Liquidity</p>
                <p className="font-display text-2xl font-black text-slate-900 font-mono">{fmtKES(totalClosingBalances)}</p>
              </div>
              <div className="h-8 w-px bg-slate-200 hidden sm:block" />
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400">Active Collection Channels</p>
                <p className="text-sm font-black text-emerald-700">
                  {accountSnapshots.filter((a) => a.account_type.includes('M-Pesa')).length} M-Pesa (Paybill/Till) ·{' '}
                  {accountSnapshots.filter((a) => a.account_type === 'Bank').length} Bank ·{' '}
                  {accountSnapshots.filter((a) => a.account_type === 'Petty Cash').length} Petty Cash
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setMpesaModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5"
              >
                <QrCode size={14} /> Open Paybill / Till Collector
              </button>
              <button
                onClick={() => setAccountModal({ open: true, row: null })}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black inline-flex items-center gap-1.5"
              >
                <Plus size={14} /> Add Account / Till
              </button>
            </div>
          </div>

          {/* Interactive Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-2 gap-5">
            {accountSnapshots.map((acc) => {
              const style = ACCOUNT_STYLE_MAP[acc.account_type] || ACCOUNT_STYLE_MAP.Bank;
              return (
                <div
                  key={acc.id}
                  className="bg-white/95 rounded-[24px] border border-white shadow-[0_6px_28px_rgba(20,50,120,0.07)] overflow-hidden flex flex-col"
                >
                  <div className={`bg-gradient-to-br ${style.grad} p-5 text-white relative overflow-hidden`}>
                    <div className="flex items-start justify-between gap-3 relative z-10">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase tracking-wide">
                            {acc.account_type}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-black/20 text-[10px] font-mono">
                            {acc.account_code}
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-black mt-2">{acc.account_name}</h3>
                        <p className="text-xs text-white/80">
                          {acc.provider_name || 'Safaricom / Treasury'} · Ref:{' '}
                          <span className="font-mono font-bold text-amber-200">
                            {acc.account_reference_format || 'STANDARD'}
                          </span>
                        </p>
                      </div>
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${style.iconBg}`}>
                        {acc.account_type.includes('M-Pesa') ? (
                          <Smartphone size={22} />
                        ) : acc.account_type === 'Petty Cash' ? (
                          <Banknote size={22} />
                        ) : (
                          <Landmark size={22} />
                        )}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/15 flex items-end justify-between relative z-10">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-white/75 block">
                          {acc.account_type === 'M-Pesa Till'
                            ? 'Lipa Na M-Pesa Till Number'
                            : acc.account_type === 'M-Pesa Paybill'
                            ? 'Paybill Business Number'
                            : 'Account / Vault Number'}
                        </span>
                        <span className="text-xl font-black font-mono tracking-wider text-amber-300">
                          {acc.paybill_or_till || acc.account_number || '—'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase tracking-wider text-white/75 block">
                          Live Balance
                        </span>
                        <span className="text-xl font-black font-mono">
                          {fmtKES(acc.balance)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[9px] font-black uppercase text-slate-400 block">Opening</span>
                        <strong className="text-xs font-mono text-slate-700">{fmtKES(acc.opening_balance)}</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                        <span className="text-[9px] font-black uppercase text-emerald-600 block">Inflows</span>
                        <strong className="text-xs font-mono text-emerald-700">+ {fmtKES(acc.inflow)}</strong>
                      </div>
                      <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100">
                        <span className="text-[9px] font-black uppercase text-rose-600 block">Outflows</span>
                        <strong className="text-xs font-mono text-rose-700">- {fmtKES(acc.outflow)}</strong>
                      </div>
                    </div>

                    {acc.notes && (
                      <p className="text-[11px] text-slate-500 leading-relaxed">{acc.notes}</p>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-slate-400">
                        {acc.txCount} routed ledger postings
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => copyPaybillInstructions(acc)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1"
                        >
                          <Copy size={12} /> Copy Details
                        </button>
                        <button
                          onClick={() => setMpesaModalOpen(true)}
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[11px] font-bold text-emerald-700 inline-flex items-center gap-1"
                        >
                          <Smartphone size={12} /> Collect
                        </button>
                        <button
                          onClick={() => setAccountModal({ open: true, row: acc })}
                          className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[11px] font-bold text-blue-700 inline-flex items-center gap-1"
                        >
                          <Edit3 size={12} /> Edit
                        </button>
                        {!acc.__virtual && (
                          <button
                            onClick={async () => {
                              if (confirm(`Delete account "${acc.account_name}"?`)) {
                                await deleteRecord('accounts_church', acc.id);
                                loadAll();
                              }
                            }}
                            className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50"
                            title="Delete Account"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 3: M-PESA PAYBILL, BUY GOODS TILL & PAYMENT RECONCILIATION
      ══════════════════════════════════════════════════ */}
      {activeTab === 'payments' && (
        <div className="space-y-5">
          {/* Reconciliation KPI Banner */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white/95 rounded-[20px] border border-white p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase text-slate-400">M-Pesa Gateway Calls</p>
              <p className="text-xl font-black text-slate-900 mt-1">{mpesaTxs.length}</p>
              <p className="text-[11px] text-slate-500">STK Push · Paybill C2B · Till</p>
            </div>
            <div className="bg-emerald-50/90 rounded-[20px] border border-emerald-200 p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase text-emerald-700">Settled &amp; Receipted</p>
              <p className="text-xl font-black font-mono text-emerald-800 mt-1">{fmtKES(mpesaSettledVolume)}</p>
              <p className="text-[11px] text-emerald-700">{completedMpesa.length} gateway completed</p>
            </div>
            <div className="bg-amber-50/90 rounded-[20px] border border-amber-200 p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase text-amber-700">Awaiting Reconciliation</p>
              <p className="text-xl font-black text-amber-800 mt-1">{unreconciledMpesa.length}</p>
              <p className="text-[11px] text-amber-700">Click Verify &amp; Post to Credit Ledger</p>
            </div>
            <div className="bg-blue-50/90 rounded-[20px] border border-blue-200 p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase text-blue-700">Pledge Installments Logged</p>
              <p className="text-xl font-black font-mono text-blue-800 mt-1">{fmtKES(totalPledgeInstallments)}</p>
              <p className="text-[11px] text-blue-700">{pledgePayments.length} installment receipts</p>
            </div>
          </div>

          <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search phone, donor, receipt, shortcode..."
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64"
                />
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending Callback</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed / Cancelled</option>
                </select>
              </div>
              <button
                onClick={() => setMpesaModalOpen(true)}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black inline-flex items-center gap-1.5"
              >
                <Smartphone size={13} /> + Trigger STK Push / Record Slip
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date &amp; Phone</th>
                    <th className="px-4 py-3">Donor / Reference</th>
                    <th className="px-4 py-3">Channel &amp; Shortcode</th>
                    <th className="px-4 py-3">Safaricom Receipt</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3 text-right no-print">Reconcile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginated.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No M-Pesa Paybill / Till / STK transactions yet. Click Trigger STK Push / Record Slip to start collecting!
                      </td>
                    </tr>
                  ) : (
                    paginated.map((tx: any) => {
                      const statusLower = String(tx.status || 'pending').toLowerCase();
                      const settled = isMpesaSettled(tx);
                      return (
                        <tr key={tx.id} className="hover:bg-emerald-50/30">
                          <td className="px-4 py-3">
                            <p className="font-mono font-bold text-slate-900">{tx.phone}</p>
                            <p className="text-[10px] text-slate-400">
                              {fmtDate(String(tx.created_at || '').slice(0, 10))}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-extrabold text-slate-900">{tx.donor_name || 'Member Worshipper'}</p>
                            <p className="text-[10px] font-mono text-blue-600">
                              {tx.giving_type || 'Offering'} · Ref: {tx.account_reference || 'ALPHA'}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 font-bold text-[10px]">
                              {tx.channel_type || 'STK Push'}
                            </span>
                            {tx.short_code && (
                              <span className="block text-[10px] font-mono text-slate-500 mt-0.5">
                                Code: {tx.short_code}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                            {tx.mpesa_receipt_number || 'Awaiting code'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                                statusLower === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : statusLower === 'failed'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {statusLower === 'completed' ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                              {tx.status || 'pending'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-black text-slate-900">
                            {fmtKES(tx.amount)}
                          </td>
                          <td className="px-4 py-3 text-right no-print">
                            {settled ? (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[10px] font-black inline-flex items-center gap-1">
                                <ShieldCheck size={12} /> In Ledger
                              </span>
                            ) : (
                              <button
                                onClick={() => reconcileMpesaTransaction(tx)}
                                disabled={reconcilingId === tx.id}
                                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[10px] font-black shadow-sm"
                              >
                                {reconcilingId === tx.id ? 'Posting...' : 'Verify & Post to Ledger'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 4: SUPER FINANCIAL ANALYTICS
      ══════════════════════════════════════════════════ */}
      {activeTab === 'analytics' && (
        <div className="space-y-5">
          <TreasuryHealthRatiosStrip
            totalInflow={totalInflow}
            actualOutflow={totalRealizedOutflow}
            pendingCommitments={pendingExpensesTotal}
            mpesaVolume={mpesaSettledVolume}
            pledgePaid={pledgePaidTotal}
            pledgeTarget={pledgeTargetTotal}
          />

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7">
              <MonthlyCashflowAnalyticsChart data={monthlyCashflow} />
            </div>
            <div className="xl:col-span-5">
              <PaymentChannelLiquidityDonut
                channels={channelBreakdown}
                totalInflow={totalInflow}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Stewardship / Giving Fund Allocation */}
            <div className="bg-white/95 rounded-[22px] border border-white p-5 sm:p-6 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-black text-slate-900 flex items-center gap-2">
                  <PieChart size={16} className="text-emerald-600" /> Stewardship &amp; Fund Allocation Mix
                </h3>
                <span className="text-[11px] font-mono font-black text-emerald-700">
                  {fmtKES(totalInflow)}
                </span>
              </div>
              {givingMix.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No stewardship receipts recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {givingMix.map(([fund, amt]) => {
                    const pct = totalInflow > 0 ? (amt / totalInflow) * 100 : 0;
                    return (
                      <div key={fund} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-slate-700">{fund}</span>
                          <span className="font-mono text-slate-900">
                            {fmtKES(amt)} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Realized Expenditure vs Statutory Obligation Analytics */}
            <div className="bg-white/95 rounded-[22px] border border-white p-5 sm:p-6 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-black text-slate-900 flex items-center gap-2">
                  <Layers size={16} className="text-blue-600" /> Treasury Outflow &amp; Obligation Mix
                </h3>
                <span className="text-[11px] font-mono font-black text-rose-700">
                  {fmtKES(totalRealizedOutflow)}
                </span>
              </div>
              <div className="space-y-3">
                {[
                  {
                    label: 'Operating Expense Vouchers (Approved / Paid)',
                    amount: approvedPaidExpenses,
                    bar: 'from-rose-500 to-pink-600',
                  },
                  {
                    label: 'Clergy & Staff Net Take-Home Pay',
                    amount: totalPayrollNet,
                    bar: 'from-indigo-500 to-blue-600',
                  },
                  {
                    label: 'Kenya Statutory Remittances (PAYE + SHIF + NSSF)',
                    amount: totalPayrollStatutory,
                    bar: 'from-purple-500 to-violet-600',
                  },
                  {
                    label: 'Benevolence & Welfare Support Disbursed',
                    amount: totalWelfare,
                    bar: 'from-amber-500 to-orange-500',
                  },
                ].map((item) => {
                  const pct =
                    totalRealizedOutflow > 0
                      ? (item.amount / totalRealizedOutflow) * 100
                      : 0;
                  return (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span className="text-slate-700">{item.label}</span>
                        <span className="font-mono text-slate-900">
                          {fmtKES(item.amount)} ({pct.toFixed(1)}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${item.bar}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 5: OPERATING EXPENSES (WITH BULK ACTIONS)
      ══════════════════════════════════════════════════ */}
      {activeTab === 'expenses' && (
        <div className="space-y-3">
          {selectedIds.size > 0 && (
            <div className="bg-blue-600 text-white rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs font-bold shadow-lg no-print">
              <span>{selectedIds.size} expense voucher(s) selected</span>
              <div className="flex gap-2">
                <button
                  onClick={() => bulkExpenseStatus('Approved')}
                  className="px-3 py-1 rounded-lg bg-white text-blue-700 font-black"
                >
                  Approve Selected
                </button>
                <button
                  onClick={() => bulkExpenseStatus('Paid')}
                  className="px-3 py-1 rounded-lg bg-emerald-400 text-slate-900 font-black"
                >
                  Mark Paid
                </button>
                <button
                  onClick={() => setSelectedIds(new Set())}
                  className="px-2 py-1 text-white/80"
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search voucher, payee, description..."
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-56"
                />
                <select
                  value={filterCat}
                  onChange={(e) => {
                    setFilterCat(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                >
                  <option value="">All Categories</option>
                  {Array.from(new Set(expenses.map((e) => e.category).filter(Boolean))).map((c: any) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={filterStatus}
                  onChange={(e) => {
                    setFilterStatus(e.target.value);
                    setPage(1);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                >
                  <option value="">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
              <button
                onClick={() => setExpenseModal({ open: true, row: null })}
                className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                + Add Expense Voucher
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 no-print">
                      <input
                        type="checkbox"
                        onChange={(e) =>
                          setSelectedIds(
                            e.target.checked ? new Set(paginated.map((r: any) => r.id)) : new Set()
                          )
                        }
                      />
                    </th>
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
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        Loading vouchers...
                      </td>
                    </tr>
                  ) : paginated.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        No expense vouchers found.
                      </td>
                    </tr>
                  ) : (
                    paginated.map((e: any) => (
                      <tr key={e.id} className="hover:bg-blue-50/40">
                        <td className="px-4 py-3 no-print">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(e.id)}
                            onChange={() => toggleSelect(e.id)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-blue-600 block">
                            {e.voucher_number}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {fmtDate(e.expense_date)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 font-bold text-[10px]">
                            {e.category}
                          </span>
                          <p className="font-bold text-slate-900 mt-0.5">{e.description}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">{e.payee || '—'}</p>
                          <p className="text-[10px] text-slate-400">{e.payment_method}</p>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={async () => {
                              const next =
                                e.status === 'Pending'
                                  ? 'Approved'
                                  : e.status === 'Approved'
                                  ? 'Paid'
                                  : 'Pending';
                              await updateRecord('expenses_church', e.id, { status: next });
                              loadAll();
                            }}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                              e.status === 'Paid'
                                ? 'bg-emerald-100 text-emerald-700'
                                : e.status === 'Approved'
                                ? 'bg-blue-100 text-blue-700'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {e.status}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-black text-rose-600">
                          {fmtKES(e.amount)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                          <button
                            onClick={() => setVoucherRow(e)}
                            title="Print Voucher"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          >
                            <Printer size={14} />
                          </button>
                          <button
                            onClick={() => setExpenseModal({ open: true, row: e })}
                            title="Edit"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('Delete voucher?')) {
                                await deleteRecord('expenses_church', e.id);
                                loadAll();
                              }
                            }}
                            title="Delete"
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 6: BENEVOLENCE & WELFARE
      ══════════════════════════════════════════════════ */}
      {activeTab === 'welfare' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search beneficiary or case #..."
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64"
            />
            <button
              onClick={() => setWelfareModal({ open: true, row: null })}
              className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
            >
              + Add Welfare Case
            </button>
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
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No welfare cases recorded yet.
                    </td>
                  </tr>
                ) : (
                  paginated.map((w: any) => (
                    <tr key={w.id} className="hover:bg-emerald-50/30">
                      <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                        {w.case_number}
                      </td>
                      <td className="px-4 py-3 font-extrabold text-slate-900">
                        {w.beneficiary_name}{' '}
                        <span className="block text-[10px] font-normal text-slate-400">
                          {w.beneficiary_phone}
                        </span>
                      </td>
                      <td className="px-4 py-3">{w.support_type}</td>
                      <td className="px-4 py-3 font-mono">{fmtKES(w.amount_requested)}</td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-600">
                        {fmtKES(w.amount_disbursed)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={async () => {
                            const next =
                              w.status === 'Pending'
                                ? 'Approved'
                                : w.status === 'Approved'
                                ? 'Disbursed'
                                : 'Pending';
                            await updateRecord('welfare_benevolence_church', w.id, {
                              status: next,
                            });
                            loadAll();
                          }}
                          className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px]"
                        >
                          {w.status}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right no-print">
                        <button
                          onClick={() => setWelfareModal({ open: true, row: w })}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm('Delete case?')) {
                              await deleteRecord('welfare_benevolence_church', w.id);
                              loadAll();
                            }
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 7: CLERGY & CHURCH STAFF
      ══════════════════════════════════════════════════ */}
      {activeTab === 'staff' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search clergy or staff..."
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setRunPayrollOpen(true)}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                ▶ Run Monthly Payroll
              </button>
              <button
                onClick={() => setStaffModal({ open: true, row: null })}
                className="px-4 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
              >
                + Add Staff
              </button>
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
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No clergy/staff registered yet. Click + Add Staff above!
                    </td>
                  </tr>
                ) : (
                  paginated.map((st: any) => {
                    const gross =
                      Number(st.basic_salary || 0) +
                      Number(st.housing_allowance || 0) +
                      Number(st.transport_allowance || 0);
                    const calc = calculateKenyaPayroll(gross);
                    return (
                      <tr key={st.id} className="hover:bg-blue-50/40">
                        <td className="px-4 py-3 font-mono font-bold text-blue-600">
                          {st.staff_code}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-extrabold text-slate-900">{st.full_name}</p>
                          <p className="text-[10px] text-slate-500">{st.role_title}</p>
                        </td>
                        <td className="px-4 py-3">{st.department}</td>
                        <td className="px-4 py-3 text-[11px]">
                          {st.bank_name
                            ? `${st.bank_name} · ${st.bank_account}`
                            : st.mpesa_phone || st.phone || '—'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold">
                          {fmtKES(gross)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-black text-emerald-600">
                          {fmtKES(calc.net_pay)}
                        </td>
                        <td className="px-4 py-3 text-right no-print">
                          <button
                            onClick={() => setStaffModal({ open: true, row: st })}
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('Remove staff?')) {
                                await deleteRecord('staff_church', st.id);
                                loadAll();
                              }
                            }}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          TAB 8: PAYROLL & PAYSLIPS
      ══════════════════════════════════════════════════ */}
      {activeTab === 'payroll' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search month (2026-12) or staff..."
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-64"
            />
            <button
              onClick={() => setRunPayrollOpen(true)}
              className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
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
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-400">
                      No payroll runs yet. Add staff and click Run Monthly Payroll!
                    </td>
                  </tr>
                ) : (
                  paginated.map((pr: any) => (
                    <tr key={pr.id} className="hover:bg-blue-50/40">
                      <td className="px-4 py-3 font-mono font-bold">{pr.pay_month}</td>
                      <td className="px-4 py-3 font-extrabold text-slate-900">{pr.staff_name}</td>
                      <td className="px-4 py-3 text-right font-mono">{fmtKES(pr.gross_pay)}</td>
                      <td className="px-4 py-3 text-right font-mono text-rose-600">
                        {fmtKES(pr.paye_tax)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-amber-600">
                        {fmtKES(pr.nhif_shif)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-indigo-600">
                        {fmtKES(pr.nssf)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-black text-emerald-600">
                        {fmtKES(pr.net_pay)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={async () => {
                            const next = pr.payment_status === 'Paid' ? 'Approved' : 'Paid';
                            await updateRecord('payroll_church', pr.id, {
                              payment_status: next,
                            });
                            loadAll();
                          }}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black inline-flex items-center gap-1 ${
                            pr.payment_status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-blue-100 text-blue-700'
                          }`}
                        >
                          <CheckCircle2 size={11} /> {pr.payment_status}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right no-print">
                        <button
                          onClick={() => setPayslipRow(pr)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold text-[11px] inline-flex items-center gap-1 hover:bg-indigo-100"
                        >
                          <FileText size={12} /> Payslip
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Shared Pagination Footer */}
      {paginateVisible && (
        <div className="bg-white/85 rounded-2xl px-5 py-3 border border-white flex flex-wrap items-center justify-between gap-2 text-xs no-print shadow-sm">
          <span className="text-slate-500 font-semibold">
            Showing {filteredRows.length === 0 ? 0 : (safePage - 1) * perPage + 1}–
            {Math.min(safePage * perPage, filteredRows.length)} of {filteredRows.length} records
          </span>
          <div className="flex items-center gap-2">
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(1);
              }}
              className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold"
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>
                  {n} rows
                </option>
              ))}
            </select>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="px-3 py-1 rounded-lg bg-blue-600 text-white font-black">
              {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
            >
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <TreasuryAccountModal
        open={accountModal.open}
        onClose={() => setAccountModal({ open: false, row: null })}
        initialData={accountModal.row}
        onSaved={async () => {
          await loadAll();
        }}
      />
      <MpesaPaymentModal
        open={mpesaModalOpen}
        onClose={() => setMpesaModalOpen(false)}
        accounts={resolvedAccounts}
        onCompleted={async () => {
          await loadAll();
        }}
      />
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
      <StaffDirectoryModal
        open={staffModal.open}
        onClose={() => setStaffModal({ open: false, row: null })}
        initialData={staffModal.row}
        onSaved={() => loadAll()}
      />
      <RunPayrollModal
        open={runPayrollOpen}
        onClose={() => setRunPayrollOpen(false)}
        staffCount={staff.length}
        estimatedGross={estimatedMonthlyGross}
        staffList={staff}
        existingPayroll={payroll}
        onProcessed={async () => {
          await loadAll();
          switchTab('payroll');
        }}
      />
      <PayslipModal row={payslipRow} onClose={() => setPayslipRow(null)} />
      <VoucherPrintModal row={voucherRow} onClose={() => setVoucherRow(null)} />
    </div>
  );
}
