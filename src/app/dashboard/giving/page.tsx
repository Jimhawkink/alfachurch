'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  DollarSign, Smartphone, Wallet, Building2, Printer,
  Download, RefreshCw, Search, Edit3, Trash2, CheckCircle2, Receipt,
  CreditCard, Landmark, Banknote, FileCheck2, Sparkles, Copy, Plus,
  Clock, Layers, Coins,
} from 'lucide-react';
import { apiFetch, fetchTable, insertRecord, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { fmtKES, fmtDate, generateChurchCode } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import { UltraModalShell } from '@/components/UltraModalShell';
import { UltraHeroCard } from '@/components/UltraHeroCard';
import {
  KES_DENOMINATIONS,
  createEmptyCashUnits,
  getServiceCardsForTradition,
  getDefaultServiceForTradition,
  computeCashUnits,
  formatCashUnitsSummary,
  encodeNotesWithUnits,
  decodeNotesAndUnits,
  type CashUnitMap,
} from '@/lib/cash-denominations';
import { CashUnitCounterGrid } from './components/CashUnitCounterGrid';

type GivingTab = 'ledger' | 'funds' | 'breakdown';

const GIVING_CATEGORIES = [
  { id: 'Tithe', label: 'Tithe (10%)', hint: 'Return / Covenant', tint: 'from-emerald-500 to-teal-600' },
  { id: 'Offering', label: 'Worship Offering', hint: 'Combined / Service', tint: 'from-blue-500 to-indigo-600' },
  { id: 'Thanksgiving', label: 'Thanksgiving', hint: 'Praise & Gratitude', tint: 'from-amber-500 to-orange-600' },
  { id: 'Building Fund', label: 'Building Fund', hint: 'Sanctuary Expansion', tint: 'from-violet-500 to-purple-600' },
  { id: 'Missions', label: 'Missions / Camp', hint: 'Outreach & Camp', tint: 'from-cyan-500 to-blue-600' },
  { id: 'Welfare', label: 'Welfare & Poor', hint: 'Dorcas / Compassion', tint: 'from-rose-500 to-pink-600' },
  { id: 'First Fruit', label: 'First Fruit', hint: 'Dedication Seed', tint: 'from-indigo-500 to-purple-600' },
  { id: 'Seed', label: 'Special Seed', hint: 'Dedicated Gift', tint: 'from-slate-600 to-slate-800' },
] as const;

const PAYMENT_RAILS = [
  { id: 'M-Pesa', label: 'M-Pesa', icon: Smartphone },
  { id: 'Cash', label: 'Cash Units', icon: Banknote },
  { id: 'Bank Transfer', label: 'Bank EFT', icon: Landmark },
  { id: 'Cheque', label: 'Cheque', icon: FileCheck2 },
  { id: 'Card', label: 'POS / Card', icon: CreditCard },
] as const;

export default function UltraGivingPage() {
  const { tradition, scopedTradition, meta, switchVersion } = useChurchTradition();
  const [giving, setGiving] = useState<any[]>([]);
  const [funds, setFunds] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<GivingTab>('ledger');
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterService, setFilterService] = useState('');

  // Giving modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [cashUnits, setCashUnits] = useState<CashUnitMap>(() => createEmptyCashUnits());
  const [form, setForm] = useState({
    receipt_number: '',
    member_id: '',
    donor_name: 'Anonymous / Congregation',
    donor_phone: '',
    giving_type: 'Tithe',
    amount: '',
    payment_method: 'M-Pesa',
    mpesa_code: '',
    reference_number: '',
    service_name: 'Sabbath Divine Service',
    giving_date: new Date().toISOString().slice(0, 10),
    recorded_by: '',
    notes: '',
    worship_tradition: 'sabbath' as 'sabbath' | 'sunday',
  });

  // Fund modal
  const [fundModalOpen, setFundModalOpen] = useState(false);
  const [fundForm, setFundForm] = useState({ fund_code: '', fund_name: '', target_amount: '1000000', description: '' });

  // STK Push modal
  const [stkOpen, setStkOpen] = useState(false);
  const [stkForm, setStkForm] = useState({ phone: '', amount: '1000', giving_type: 'Tithe', donor_name: '' });
  const [sendingStk, setSendingStk] = useState(false);

  // Print receipt modal
  const [receiptRow, setReceiptRow] = useState<any | null>(null);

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
        const [g, f, m] = await Promise.all([
          safeFetch('tithes_offerings_church', 600),
          safeFetch('giving_funds_church', 100),
          safeFetch('members_church', 500),
        ]);
        setGiving(g);
        setFunds(f);
        setMembers(m);
        if (isRefresh) toast.success(`${meta.label} stewardship ledger synced`);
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

  const cashTally = useMemo(() => computeCashUnits(cashUnits), [cashUnits]);

  const handleCashUnitChange = (key: string, nextCount: number) => {
    setCashUnits((prev) => {
      const updated = { ...prev, [key]: nextCount };
      const { totalAmount } = computeCashUnits(updated);
      setForm((f) => ({
        ...f,
        payment_method: 'Cash',
        amount: totalAmount > 0 ? String(totalAmount) : '',
      }));
      return updated;
    });
  };

  const handleResetCashUnits = () => {
    setCashUnits(createEmptyCashUnits());
    setForm((f) => ({ ...f, amount: '' }));
  };

  const openCreate = (
    presetType = 'Tithe',
    opts?: {
      paymentMethod?: string;
      serviceName?: string;
      traditionOverride?: 'sabbath' | 'sunday';
    }
  ) => {
    const targetTrad: 'sabbath' | 'sunday' =
      opts?.traditionOverride || (scopedTradition === 'sunday' ? 'sunday' : 'sabbath');
    const targetService =
      opts?.serviceName || getDefaultServiceForTradition(targetTrad);
    const targetRail = opts?.paymentMethod || 'M-Pesa';

    setEditing(null);
    setCashUnits(createEmptyCashUnits());
    setForm({
      receipt_number: generateChurchCode('CH'),
      member_id: '',
      donor_name: targetRail === 'Cash' ? `${targetService} Envelope Count` : 'Anonymous / Congregation',
      donor_phone: '',
      giving_type: presetType,
      amount: '',
      payment_method: targetRail,
      mpesa_code: '',
      reference_number: '',
      service_name: targetService,
      giving_date: new Date().toISOString().slice(0, 10),
      recorded_by: '',
      notes: '',
      worship_tradition: targetTrad,
    });
    setModalOpen(true);
  };

  const openEdit = (row: any) => {
    const trad: 'sabbath' | 'sunday' =
      row.worship_tradition === 'sunday' ? 'sunday' : 'sabbath';
    const { cleanNotes, units } = decodeNotesAndUnits(row.notes);
    setEditing(row);
    setCashUnits(units);
    setForm({
      receipt_number: row.receipt_number || '',
      member_id: row.member_id ? String(row.member_id) : '',
      donor_name: row.donor_name || '',
      donor_phone: row.donor_phone || '',
      giving_type: row.giving_type || 'Tithe',
      amount: String(row.amount ?? ''),
      payment_method: row.payment_method || 'M-Pesa',
      mpesa_code: row.mpesa_code || '',
      reference_number: row.reference_number || '',
      service_name: row.service_name || getDefaultServiceForTradition(trad),
      giving_date: row.giving_date || new Date().toISOString().slice(0, 10),
      recorded_by: row.recorded_by || '',
      notes: cleanNotes,
      worship_tradition: trad,
    });
    setModalOpen(true);
  };

  const switchModalTradition = (nextTrad: 'sabbath' | 'sunday') => {
    const cards = getServiceCardsForTradition(nextTrad);
    const keepsService = cards.some((c) => c.id === form.service_name);
    setForm((prev) => ({
      ...prev,
      worship_tradition: nextTrad,
      service_name: keepsService ? prev.service_name : getDefaultServiceForTradition(nextTrad),
    }));
  };

  const handleSave = async (printAfter = false) => {
    const amt = Number(form.amount || 0);
    if (!amt || amt <= 0) {
      toast.error('Enter a valid amount or count cash denomination units above KES 0');
      return;
    }
    setSaving(true);
    try {
      const unitsSummary =
        form.payment_method === 'Cash' && cashTally.totalUnits > 0
          ? formatCashUnitsSummary(cashUnits)
          : '';
      const encodedNotes =
        form.payment_method === 'Cash'
          ? encodeNotesWithUnits(form.notes, cashUnits)
          : form.notes.trim();

      const payload = {
        receipt_number: form.receipt_number.trim() || generateChurchCode('CH'),
        member_id: form.member_id ? Number(form.member_id) : null,
        donor_name: form.donor_name.trim() || 'Anonymous / Congregation',
        donor_phone: form.donor_phone.trim() || null,
        giving_type: form.giving_type,
        amount: amt,
        payment_method: form.payment_method,
        mpesa_code: form.mpesa_code.trim() || null,
        reference_number:
          form.reference_number.trim() || (unitsSummary ? `CASH: ${unitsSummary}` : null),
        service_name: form.service_name || getDefaultServiceForTradition(form.worship_tradition),
        giving_date: form.giving_date,
        recorded_by: form.recorded_by.trim() || null,
        notes: encodedNotes || null,
        worship_tradition: form.worship_tradition,
      };

      const saved = editing?.id
        ? await updateRecord('tithes_offerings_church', editing.id, payload)
        : await insertRecord('tithes_offerings_church', payload);
      toast.success(
        `Receipt ${payload.receipt_number} saved for ${payload.service_name} (${fmtKES(payload.amount)})`
      );
      setModalOpen(false);
      await loadAll();
      if (printAfter && saved) setReceiptRow(saved);
    } catch (err: any) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleStkPush = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingStk(true);
    try {
      const res = await apiFetch('/api/church/mpesa/stk-push', {
        method: 'POST',
        body: JSON.stringify({
          phone: stkForm.phone,
          amount: Number(stkForm.amount),
          giving_type: stkForm.giving_type,
          donor_name: stkForm.donor_name || 'Church Donor',
        }),
      });
      toast.success(res.message);
      setStkOpen(false);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSendingStk(false);
    }
  };

  const handleCreateFund = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await insertRecord('giving_funds_church', {
        fund_code: fundForm.fund_code || generateChurchCode('FND'),
        fund_name: fundForm.fund_name,
        target_amount: Number(fundForm.target_amount || 0),
        description: fundForm.description,
      });
      toast.success('Giving vote head added');
      setFundModalOpen(false);
      await loadAll();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Totals
  const totalAll = useMemo(() => giving.reduce((s, r) => s + Number(r.amount || 0), 0), [giving]);
  const totalTithes = useMemo(
    () => giving.filter((r) => r.giving_type === 'Tithe').reduce((s, r) => s + Number(r.amount || 0), 0),
    [giving]
  );
  const totalOfferings = useMemo(
    () => giving.filter((r) => r.giving_type === 'Offering').reduce((s, r) => s + Number(r.amount || 0), 0),
    [giving]
  );
  const totalProjects = useMemo(
    () =>
      giving
        .filter((r) => ['Building Fund', 'Missions', 'Thanksgiving'].includes(r.giving_type))
        .reduce((s, r) => s + Number(r.amount || 0), 0),
    [giving]
  );

  // Per-Service Cards & Aggregated Cash Units Vault
  const serviceCards = useMemo(() => getServiceCardsForTradition(tradition), [tradition]);

  const serviceAggregates = useMemo(() => {
    const matchService = (row: any, presetId: string, trad: 'sabbath' | 'sunday') => {
      const sName = String(row.service_name || '').trim().toLowerCase();
      const target = presetId.toLowerCase();
      if (sName === target) return true;
      if (
        !row.service_name &&
        ((trad === 'sunday' && presetId === 'Sunday Main Service') ||
          (trad === 'sabbath' && presetId === 'Sabbath Divine Service'))
      ) {
        return (row.worship_tradition || 'sabbath') === trad;
      }
      // Graceful fuzzy matches for legacy labels like "First Service" or "Divine Service"
      if (target.includes('1st') && sName.includes('first')) return true;
      if (target.includes('2nd') && sName.includes('second')) return true;
      if (target.includes('main') && (sName === 'sunday service' || sName.includes('celebration'))) return true;
      if (target.includes('divine') && sName.includes('divine')) return true;
      return false;
    };

    return serviceCards.map((card) => {
      const rows = giving.filter((r) => matchService(r, card.id, card.tradition));
      const total = rows.reduce((s, r) => s + Number(r.amount || 0), 0);
      const cashTotal = rows
        .filter((r) => String(r.payment_method || '').toLowerCase() === 'cash')
        .reduce((s, r) => s + Number(r.amount || 0), 0);
      const digitalTotal = total - cashTotal;

      const vaultUnits = createEmptyCashUnits();
      rows.forEach((r) => {
        const { units } = decodeNotesAndUnits(r.notes);
        KES_DENOMINATIONS.forEach((d) => {
          vaultUnits[d.key] = (vaultUnits[d.key] || 0) + (units[d.key] || 0);
        });
      });

      const unitSummary = computeCashUnits(vaultUnits);
      const compactUnits = formatCashUnitsSummary(vaultUnits);

      return {
        ...card,
        count: rows.length,
        total,
        cashTotal,
        digitalTotal,
        vaultUnits,
        unitSummary,
        compactUnits,
      };
    });
  }, [serviceCards, giving]);

  // Vault-wide Denomination Totals across all displayed giving receipts
  const vaultTotals = useMemo(() => {
    const combined = createEmptyCashUnits();
    let totalCashReceipts = 0;
    let totalCashKES = 0;
    giving.forEach((r) => {
      if (String(r.payment_method || '').toLowerCase() === 'cash') {
        totalCashReceipts += 1;
        totalCashKES += Number(r.amount || 0);
      }
      const { units } = decodeNotesAndUnits(r.notes);
      KES_DENOMINATIONS.forEach((d) => {
        combined[d.key] = (combined[d.key] || 0) + (units[d.key] || 0);
      });
    });
    return {
      units: combined,
      summary: computeCashUnits(combined),
      totalCashReceipts,
      totalCashKES,
    };
  }, [giving]);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    giving.forEach((r) => {
      const k = r.giving_type || 'Offering';
      map[k] = (map[k] || 0) + Number(r.amount || 0);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [giving]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return giving.filter((r) => {
      if (filterType && r.giving_type !== filterType) return false;
      if (filterService && (r.service_name || '') !== filterService) return false;
      if (!q) return true;
      return `${r.receipt_number} ${r.donor_name} ${r.donor_phone || ''} ${r.giving_type} ${r.service_name || ''} ${r.reference_number || ''} ${r.mpesa_code || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [giving, search, filterType, filterService]);

  const modalServiceCards = useMemo(
    () => getServiceCardsForTradition(form.worship_tradition),
    [form.worship_tradition]
  );

  const modalDecodedReceiptUnits = useMemo(
    () => (receiptRow ? decodeNotesAndUnits(receiptRow.notes) : null),
    [receiptRow]
  );

  return (
    <div className="space-y-4">
      {/* 1. 4 ULTRA HERO CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <UltraHeroCard
          variant="emerald"
          icon={<DollarSign size={22} />}
          value={fmtKES(totalAll)}
          label={`Total Stewardship (${meta.shortLabel})`}
          badge={`${giving.length} Receipts`}
        />
        <UltraHeroCard
          variant="blue"
          icon={<Sparkles size={22} />}
          value={fmtKES(totalTithes)}
          label="Faithfulness Tithes"
          badge={`${totalAll ? Math.round((totalTithes / totalAll) * 100) : 0}%`}
        />
        <UltraHeroCard
          variant="purple"
          icon={<Wallet size={22} />}
          value={fmtKES(totalOfferings)}
          label="Worship Offerings"
          badge={`${totalAll ? Math.round((totalOfferings / totalAll) * 100) : 0}%`}
        />
        <UltraHeroCard
          variant="amber"
          icon={<Banknote size={22} />}
          value={fmtKES(vaultTotals.totalCashKES)}
          label="Physical Cash Counted"
          badge={
            vaultTotals.summary.totalUnits > 0
              ? `${vaultTotals.summary.totalUnits} units tallied`
              : `${vaultTotals.totalCashReceipts} cash slips`
          }
        />
      </div>

      {/* 2. 8 PASTEL QUICK ACTIONS */}
      <div className="bg-white/90 rounded-[22px] border border-white px-5 py-3.5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] no-print">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {[
            {
              label: '+ Cash Units',
              icon: Banknote,
              bg: 'linear-gradient(180deg,#fffbeb,#fef3c7)',
              color: '#b45309',
              onClick: () => openCreate('Offering', { paymentMethod: 'Cash' }),
            },
            {
              label: '+ Record Tithe',
              icon: DollarSign,
              bg: 'linear-gradient(180deg,#f0fdf4,#dcfce7)',
              color: '#059669',
              onClick: () => openCreate('Tithe'),
            },
            {
              label: '+ Offering',
              icon: Wallet,
              bg: 'linear-gradient(180deg,#eff6ff,#dbeafe)',
              color: '#2563eb',
              onClick: () => openCreate('Offering'),
            },
            {
              label: 'M-Pesa STK',
              icon: Smartphone,
              bg: 'linear-gradient(180deg,#ecfeff,#cffafe)',
              color: '#0891b2',
              onClick: () => setStkOpen(true),
            },
            {
              label: 'Missions / Camp',
              icon: Sparkles,
              bg: 'linear-gradient(180deg,#fff7ed,#fed7aa)',
              color: '#ea580c',
              onClick: () => openCreate('Missions'),
            },
            {
              label: 'Building Seed',
              icon: Building2,
              bg: 'linear-gradient(180deg,#faf5ff,#ede9fe)',
              color: '#7c3aed',
              onClick: () => openCreate('Building Fund'),
            },
            {
              label: '+ Vote Head',
              icon: Plus,
              bg: 'linear-gradient(180deg,#f8fafc,#e2e8f0)',
              color: '#334155',
              onClick: () => setFundModalOpen(true),
            },
            {
              label: 'Sync Ledger',
              icon: RefreshCw,
              bg: 'linear-gradient(180deg,#f0fdf4,#dcfce7)',
              color: '#059669',
              onClick: () => loadAll(true),
            },
          ].map((btn, i) => {
            const Icon = btn.icon;
            return (
              <button
                key={i}
                type="button"
                onClick={btn.onClick}
                className="flex flex-col items-center justify-center p-2.5 rounded-[16px] border border-white hover:-translate-y-0.5 hover:shadow-md transition"
                style={{ background: btn.bg }}
              >
                <Icon
                  size={20}
                  style={{ color: btn.color }}
                  className={`mb-1 ${btn.label === 'Sync Ledger' && refreshing ? 'animate-spin' : ''}`}
                />
                <span className="text-[10px] font-black text-slate-700 whitespace-nowrap">
                  {btn.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. RESPECTIVE SERVICE COLLECTION & CASH UNITS CARDS */}
      <div className="bg-white/90 backdrop-blur-xl rounded-[24px] border border-white p-4 sm:p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-black uppercase">
                {meta.label} Services
              </span>
              <span className="text-[11px] font-bold text-slate-400">
                Click any card to filter ledger or count cash notes (1000 / 500 / 200 / 100 / 50)
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-black text-slate-900 mt-1">
              Respective Service Collections &amp; Cash Denomination Units
            </h2>
          </div>
          {filterService && (
            <button
              type="button"
              onClick={() => setFilterService('')}
              className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-[11px] font-bold"
            >
              Showing: {filterService} · Clear Filter ✕
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {serviceAggregates.map((svc) => {
            const active = filterService === svc.id;
            return (
              <div
                key={`${svc.tradition}-${svc.id}`}
                className={`rounded-[20px] border transition overflow-hidden flex flex-col justify-between bg-white ${
                  active
                    ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-lg'
                    : 'border-slate-200/85 shadow-sm hover:shadow-md'
                }`}
              >
                <div
                  onClick={() => setFilterService(active ? '' : svc.id)}
                  className="cursor-pointer"
                >
                  <div
                    style={{ background: svc.hexGradient }}
                    className={`bg-gradient-to-r ${svc.gradient} px-4 py-3 text-white`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-white/20 text-[9px] font-black uppercase">
                        {svc.tradition === 'sunday' ? '⛪ Sunday' : '🕯️ Sabbath'}
                      </span>
                      <span className="text-[10px] font-bold text-white/85 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {svc.timeSlot.split('·')[0].trim()}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-black mt-1.5">{svc.title}</h3>
                    <p className="text-lg font-mono font-black text-amber-300 mt-0.5">
                      {fmtKES(svc.total)}
                    </p>
                  </div>

                  <div className="p-3.5 space-y-2 text-[11px]">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2 rounded-xl bg-amber-50/70 border border-amber-100">
                        <span className="text-[9px] font-black uppercase text-amber-700 block">
                          Cash Basket
                        </span>
                        <strong className="font-mono text-slate-900">{fmtKES(svc.cashTotal)}</strong>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-100">
                        <span className="text-[9px] font-black uppercase text-emerald-700 block">
                          M-Pesa / Bank
                        </span>
                        <strong className="font-mono text-slate-900">
                          {fmtKES(svc.digitalTotal)}
                        </strong>
                      </div>
                    </div>

                    {svc.compactUnits ? (
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/70 text-[10px]">
                        <span className="font-black text-slate-600 block mb-0.5">
                          Cash Units Tallied ({svc.unitSummary.totalUnits} pcs):
                        </span>
                        <span className="font-mono font-bold text-emerald-700 break-words">
                          {svc.compactUnits}
                        </span>
                      </div>
                    ) : (
                      <div className="px-2 py-1.5 rounded-xl bg-slate-50/70 text-[10px] text-slate-400 font-semibold">
                        {svc.count} receipt(s) · No cash units tallied yet
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-3.5 pb-3.5 pt-1 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      openCreate('Offering', {
                        paymentMethod: 'Cash',
                        serviceName: svc.id,
                        traditionOverride: svc.tradition,
                      })
                    }
                    className="flex-1 py-1.5 px-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-[10px] font-black shadow-xs inline-flex items-center justify-center gap-1"
                  >
                    <Banknote className="w-3.5 h-3.5" /> Count Cash Units
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openCreate('Tithe', {
                        paymentMethod: 'M-Pesa',
                        serviceName: svc.id,
                        traditionOverride: svc.tradition,
                      })
                    }
                    className="py-1.5 px-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-[10px] font-black"
                  >
                    + Tithe
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Sanctuary Banknote Vault Strip */}
        <div className="rounded-2xl bg-[#f5f8fd] border border-blue-100/90 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="text-[11px] font-black text-slate-800">
              Counted Cash Denomination Vault ({vaultTotals.summary.totalUnits} total pieces):
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {KES_DENOMINATIONS.filter((d) => d.kind === 'note' || (vaultTotals.units[d.key] || 0) > 0).map(
              (d) => {
                const qty = vaultTotals.units[d.key] || 0;
                return (
                  <span
                    key={d.key}
                    className={`px-2 py-1 rounded-full text-[10px] font-mono font-black border inline-flex items-center gap-1.5 ${
                      qty > 0
                        ? 'bg-white border-emerald-300 text-emerald-900 shadow-sm'
                        : 'bg-white/90 border-slate-200 text-slate-600'
                    }`}
                  >
                    <span
                      style={{ background: d.hexGradient }}
                      className="px-1.5 py-0.5 rounded-md text-white text-[9px] font-black"
                    >
                      {d.short}
                    </span>
                    <span>× {qty}</span>
                  </span>
                );
              }
            )}
          </div>
        </div>
      </div>

      {/* 4. PILL TABS */}
      <div className="bg-white/85 rounded-[24px] p-1.5 border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex items-center gap-1.5 overflow-x-auto no-print">
        {[
          { id: 'ledger', label: `Tithes & Offerings (${giving.length})`, emoji: '💎' },
          { id: 'funds', label: `Giving Vote Heads (${funds.length})`, emoji: '🏦' },
          { id: 'breakdown', label: 'Systematic Envelope Split', emoji: '📊' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as GivingTab)}
            className={`px-4 py-2 rounded-full text-xs font-black flex items-center gap-1.5 transition shrink-0 ${
              tab === t.id ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow' : 'text-slate-600 hover:bg-emerald-50'
            }`}
          >
            <span>{t.emoji}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: STEWARDSHIP LEDGER */}
      {tab === 'ledger' && (
        <div className="bg-white/95 rounded-[22px] border border-white shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search receipt, donor, service, cash units..."
                  className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold w-60"
                />
              </div>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="">All Categories</option>
                {GIVING_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
              <select
                value={filterService}
                onChange={(e) => setFilterService(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="">All Worship Services</option>
                {serviceCards.map((sc) => (
                  <option key={`${sc.tradition}-${sc.id}`} value={sc.id}>
                    {sc.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => openCreate('Offering', { paymentMethod: 'Cash' })}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black inline-flex items-center gap-1"
              >
                <Banknote size={13} /> Count Cash Units
              </button>
              <button
                onClick={() => openCreate('Tithe')}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                + Record Giving
              </button>
              <button
                onClick={() => exportCsv(`giving-${meta.id}.csv`, filtered)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 inline-flex items-center gap-1"
              >
                <Download size={13} /> CSV
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Receipt &amp; Date</th>
                  <th className="px-4 py-3">Donor &amp; Service</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Rail &amp; Cash Units / Ref</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Loading stewardship records...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No giving entries found for {meta.label}.
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const decoded = decodeNotesAndUnits(r.notes);
                    const unitsText =
                      decoded.summary.totalUnits > 0
                        ? formatCashUnitsSummary(decoded.units)
                        : '';
                    return (
                      <tr key={r.id} className="hover:bg-emerald-50/30">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-blue-600 block">
                            {r.receipt_number}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {fmtDate(r.giving_date)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-extrabold text-slate-900 block">
                            {r.donor_name}
                          </span>
                          <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold">
                            {r.service_name ||
                              (r.worship_tradition === 'sunday'
                                ? 'Sunday Main Service'
                                : 'Sabbath Divine Service')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                            {r.giving_type}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-slate-800">{r.payment_method}</span>
                          {r.mpesa_code && (
                            <span className="font-mono text-slate-500 block text-[10px]">
                              M-Pesa: {r.mpesa_code}
                            </span>
                          )}
                          {unitsText && (
                            <span className="mt-0.5 inline-block px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 font-mono text-[10px] font-bold text-amber-900">
                              💵 {unitsText}
                            </span>
                          )}
                          {!unitsText && r.reference_number && (
                            <span className="font-mono text-slate-500 block text-[10px]">
                              {r.reference_number}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-black text-emerald-700">
                          {fmtKES(r.amount)}
                        </td>
                        <td className="px-4 py-3 text-right no-print whitespace-nowrap">
                          <button
                            onClick={() => setReceiptRow(r)}
                            title="Print Receipt"
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50"
                          >
                            <Printer size={14} />
                          </button>
                          <button
                            onClick={() => openEdit(r)}
                            title="Edit"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={async () => {
                              if (confirm('Delete receipt?')) {
                                await deleteRecord('tithes_offerings_church', r.id);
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FUNDS */}
      {tab === 'funds' && (
        <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900">
              Sanctuary Giving Vote Heads &amp; Funds ({fmtKES(totalProjects)} in Projects)
            </h3>
            <button
              onClick={() => setFundModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
            >
              + Add Fund
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {funds.map((f) => (
              <div
                key={f.id}
                className="p-4 rounded-2xl bg-[#f8faff] border border-slate-200/80 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-[10px] font-mono font-bold text-indigo-600">
                    {f.fund_code}
                  </span>
                  <h4 className="text-sm font-black text-slate-900">{f.fund_name}</h4>
                  <p className="text-[11px] text-slate-500">
                    {f.description || 'Active church account'}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 block">Target</span>
                  <strong className="font-mono text-xs text-emerald-700">
                    {fmtKES(f.target_amount)}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ENVELOPE BREAKDOWN */}
      {tab === 'breakdown' && (
        <div className="bg-white/95 rounded-[22px] border border-white p-5 shadow-[0_4px_24px_rgba(20,50,120,0.06)] space-y-3">
          <h3 className="text-sm font-black text-slate-900">
            Systematic Tithe &amp; Offering Allocation ({meta.label})
          </h3>
          {byCategory.map(([cat, amt]) => {
            const pct = totalAll > 0 ? Math.round((amt / totalAll) * 100) : 0;
            return (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-slate-800">{cat}</span>
                  <span className="font-mono text-emerald-700">
                    {fmtKES(amt)} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          ULTRA STEWARDSHIP, SERVICE & CASH UNITS STUDIO MODAL
      ══════════════════════════════════════════════════ */}
      <UltraModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-5xl"
        gradient="linear-gradient(120deg, #041d29 0%, #059669 52%, #2563eb 100%)"
        icon={<Receipt className="w-5 h-5 text-amber-300" />}
        title={
          editing
            ? 'Edit Tithe / Offering & Cash Units Receipt'
            : 'Ultra Stewardship, Service & Cash Denomination Studio'
        }
        subtitle={`${
          form.worship_tradition === 'sunday' ? 'Sunday Church' : 'Sabbath Church'
        } · Service Cards · KES 1000 / 500 / 200 / 100 / 50 Cash Units`}
        badge={
          <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-bold text-amber-200">
            {form.receipt_number}
          </span>
        }
        footer={
          <>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>
                Total:{' '}
                <strong className="text-emerald-700 font-mono text-sm">
                  {fmtKES(form.amount)}
                </strong>
              </span>
              {form.payment_method === 'Cash' && cashTally.totalUnits > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">
                  💵 {cashTally.totalUnits} units counted
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(true)}
                className="px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-extrabold inline-flex items-center gap-1"
              >
                <Printer size={13} /> Save &amp; Print
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave(false)}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />{' '}
                {saving ? 'Saving...' : 'Save Receipt'}
              </button>
            </div>
          </>
        }
      >
        <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT WORKSPACE */}
          <div className="lg:col-span-7 space-y-4">
            {/* 1. Tradition + Respective Sunday / Sabbath Service Cards */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'sabbath' as const, label: '🕯️ Sabbath Church' },
                  { id: 'sunday' as const, label: '⛪ Sunday Church' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => switchModalTradition(opt.id)}
                    className={`py-2 rounded-xl border text-xs font-black transition ${
                      form.worship_tradition === opt.id
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm'
                        : 'border-slate-200 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-blue-600" /> Respective{' '}
                  {form.worship_tradition === 'sunday' ? 'Sunday' : 'Sabbath'} Service Card *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {modalServiceCards.map((sc) => {
                    const selected = form.service_name === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setForm({ ...form, service_name: sc.id })}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          selected
                            ? 'border-blue-600 bg-blue-50/90 ring-1 ring-blue-500/25 shadow-sm'
                            : 'border-slate-200 bg-slate-50/70 hover:bg-white'
                        }`}
                      >
                        <p className="text-[11px] font-black text-slate-900">{sc.title}</p>
                        <p className="text-[9px] text-slate-500 font-semibold">{sc.timeSlot}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 2. Payment Channel + Cash Denomination Units Counter (Promoted near top!) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">
                  Payment Channel (Select Cash Units for 1000 / 500 / 200 / 100 / 50 Shs Notes &amp; Coins)
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {PAYMENT_RAILS.map((r) => {
                    const Icon = r.icon;
                    const isCashActive = r.id === 'Cash' && form.payment_method === 'Cash';
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setForm({ ...form, payment_method: r.id })}
                        className={`p-2 rounded-xl border text-center transition ${
                          isCashActive
                            ? 'border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-500/30'
                            : form.payment_method === r.id
                            ? 'border-blue-500 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 mx-auto mb-0.5" />
                        <span className="text-[9px] font-black block truncate">{r.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {form.payment_method === 'Cash' && (
                <CashUnitCounterGrid
                  units={cashUnits}
                  onChange={handleCashUnitChange}
                  onReset={handleResetCashUnits}
                />
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                    Amount (KES) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-black"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                    Giving Date *
                  </label>
                  <input
                    type="date"
                    value={form.giving_date}
                    onChange={(e) => setForm({ ...form, giving_date: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                    Counted By / Usher
                  </label>
                  <input
                    value={form.recorded_by}
                    onChange={(e) => setForm({ ...form, recorded_by: e.target.value })}
                    placeholder="Deacon / Treasurer"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  value={form.mpesa_code}
                  onChange={(e) => setForm({ ...form, mpesa_code: e.target.value.toUpperCase() })}
                  placeholder="M-Pesa / Bank Ref Code (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono uppercase"
                />
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Envelope note (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                />
              </div>
            </div>

            {/* 3. Envelope / Vote Category */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">
                Envelope / Vote Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {GIVING_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setForm({ ...form, giving_type: c.id })}
                    className={`p-2 rounded-xl border text-left transition ${
                      form.giving_type === c.id
                        ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/20'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <p className="text-[11px] font-black text-slate-900">{c.label}</p>
                    <p className="text-[9px] text-slate-400 truncate">{c.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Donor / Member Details */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                    Donor / Member / Desk
                  </label>
                  <input
                    value={form.donor_name}
                    onChange={(e) => setForm({ ...form, donor_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">
                    Donor Phone / Usher
                  </label>
                  <input
                    value={form.donor_phone}
                    onChange={(e) => setForm({ ...form, donor_phone: e.target.value })}
                    placeholder="0712... or Deacon Name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono"
                  />
                </div>
              </div>

              {members.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {members.slice(0, 4).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          member_id: String(m.id),
                          donor_name: `${m.first_name} ${m.last_name}`,
                          donor_phone: m.phone || '',
                        })
                      }
                      className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-emerald-50 text-[10px] font-bold text-slate-700"
                    >
                      + {m.first_name} {m.last_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT STICKY RECEIPT & CASH SLIP PREVIEW */}
          <div className="lg:col-span-5 lg:sticky lg:top-0 space-y-3">
            <div className="rounded-[24px] bg-white border border-slate-200 shadow-lg overflow-hidden">
              <div
                className="p-4 text-white"
                style={{
                  background:
                    form.worship_tradition === 'sunday'
                      ? 'linear-gradient(135deg, #1e3a8a, #2563eb)'
                      : 'linear-gradient(135deg, #064e3b, #059669)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[10px] uppercase tracking-widest text-white/80 font-bold">
                    Official Stewardship Receipt Preview
                  </p>
                  <span className="px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-black uppercase">
                    {form.payment_method}
                  </span>
                </div>
                <p className="text-xs font-mono font-black text-amber-300 mt-1">
                  {form.receipt_number}
                </p>
                <p className="text-2xl font-black font-mono mt-1.5">{fmtKES(form.amount)}</p>
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-dashed">
                  <span className="text-slate-500">Tradition</span>
                  <strong>
                    {form.worship_tradition === 'sabbath' ? '🕯️ Sabbath Church' : '⛪ Sunday Church'}
                  </strong>
                </div>
                <div className="flex justify-between py-1 border-b border-dashed">
                  <span className="text-slate-500">Service Card</span>
                  <strong className="text-blue-700">{form.service_name}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-dashed">
                  <span className="text-slate-500">Category</span>
                  <strong className="text-emerald-700">{form.giving_type}</strong>
                </div>
                <div className="flex justify-between py-1 border-b border-dashed">
                  <span className="text-slate-500">Donor / Desk</span>
                  <strong className="truncate max-w-[180px]">{form.donor_name}</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-500">Date</span>
                  <strong className="font-mono">{fmtDate(form.giving_date)}</strong>
                </div>

                {/* Live Cash Units Slip Inside Preview */}
                {form.payment_method === 'Cash' && (
                  <div className="mt-3 rounded-2xl bg-amber-50/80 border border-amber-200 p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase text-amber-900">
                      <span>Cash Denomination Tally</span>
                      <span className="font-mono">{cashTally.totalUnits} pieces</span>
                    </div>
                    {cashTally.lines.length === 0 ? (
                      <p className="text-[11px] text-amber-800/80">
                        Specify units for 1000, 500, 200, 100, 50 notes on the left to generate a verified banknote slip.
                      </p>
                    ) : (
                      <div className="space-y-1 pt-1 border-t border-amber-200/70">
                        {cashTally.lines.map((line) => (
                          <div
                            key={line.key}
                            className="flex items-center justify-between text-[11px] font-mono"
                          >
                            <span className="text-slate-700 font-bold">
                              KES {line.value.toLocaleString()} × {line.count}
                            </span>
                            <strong className="text-emerald-800">{fmtKES(line.subtotal)}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </UltraModalShell>

      {/* STK PUSH MODAL */}
      <UltraModalShell
        open={stkOpen}
        onClose={() => setStkOpen(false)}
        maxWidth="max-w-md"
        gradient="linear-gradient(120deg, #064e3b, #059669)"
        icon={<Smartphone className="w-5 h-5 text-amber-300" />}
        title="M-Pesa Safaricom STK Push"
        subtitle={`Prompt member phone for ${meta.label} giving`}
      >
        <form onSubmit={handleStkPush} className="p-6 space-y-3 bg-white">
          <input
            value={stkForm.donor_name}
            onChange={(e) => setStkForm({ ...stkForm, donor_name: e.target.value })}
            placeholder="Donor Name"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            required
            value={stkForm.phone}
            onChange={(e) => setStkForm({ ...stkForm, phone: e.target.value })}
            placeholder="Safaricom Phone (e.g. 0712345678)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
          />
          <div className="grid grid-cols-3 gap-1.5">
            {['Tithe', 'Offering', 'Building Fund', 'Missions', 'Thanksgiving', 'Welfare'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setStkForm({ ...stkForm, giving_type: t })}
                className={`py-1.5 rounded-lg text-[11px] font-bold border ${
                  stkForm.giving_type === t
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            required
            type="number"
            min={10}
            value={stkForm.amount}
            onChange={(e) => setStkForm({ ...stkForm, amount: e.target.value })}
            placeholder="Amount KES"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStkOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sendingStk}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black"
            >
              {sendingStk ? 'Sending...' : 'Send M-Pesa Prompt'}
            </button>
          </div>
        </form>
      </UltraModalShell>

      {/* ADD FUND MODAL */}
      <UltraModalShell
        open={fundModalOpen}
        onClose={() => setFundModalOpen(false)}
        maxWidth="max-w-md"
        gradient="linear-gradient(120deg, #071b45, #2563eb)"
        icon={<Building2 className="w-5 h-5 text-amber-300" />}
        title="Add Church Giving Vote Head"
        subtitle="Configure designated congregation accounts"
      >
        <form onSubmit={handleCreateFund} className="p-6 space-y-3 bg-white">
          <input
            required
            value={fundForm.fund_name}
            onChange={(e) => setFundForm({ ...fundForm, fund_name: e.target.value })}
            placeholder="Fund Name (e.g. Camp Meeting / Building)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            value={fundForm.fund_code}
            onChange={(e) => setFundForm({ ...fundForm, fund_code: e.target.value.toUpperCase() })}
            placeholder="Code (auto if blank)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono uppercase"
          />
          <input
            type="number"
            value={fundForm.target_amount}
            onChange={(e) => setFundForm({ ...fundForm, target_amount: e.target.value })}
            placeholder="Annual Target (KES)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold"
          />
          <textarea
            rows={2}
            value={fundForm.description}
            onChange={(e) => setFundForm({ ...fundForm, description: e.target.value })}
            placeholder="Fund description..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFundModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black"
            >
              Save Fund
            </button>
          </div>
        </form>
      </UltraModalShell>

      {/* PRINT RECEIPT MODAL */}
      <UltraModalShell
        open={Boolean(receiptRow)}
        onClose={() => setReceiptRow(null)}
        maxWidth="max-w-md"
        gradient="linear-gradient(120deg, #041d29, #059669)"
        icon={<Receipt className="w-5 h-5 text-amber-300" />}
        title={`TITHE RECEIPT · ${receiptRow?.receipt_number || ''}`}
        subtitle={`Alpha Grace Sanctuary · ${fmtDate(receiptRow?.giving_date)}`}
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                if (!receiptRow) return;
                const decoded = decodeNotesAndUnits(receiptRow.notes);
                const uStr =
                  decoded.summary.totalUnits > 0
                    ? ` · Cash Units: ${formatCashUnitsSummary(decoded.units)}`
                    : '';
                navigator.clipboard?.writeText(
                  `RECEIPT ${receiptRow.receipt_number}: ${receiptRow.donor_name} · ${
                    receiptRow.service_name || 'Worship Service'
                  } · ${receiptRow.giving_type} · ${fmtKES(receiptRow.amount)}${uStr}`
                );
                toast.success('Receipt copied');
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Copy size={13} /> Copy
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setReceiptRow(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black inline-flex items-center gap-1"
              >
                <Printer size={13} /> Print
              </button>
            </div>
          </>
        }
      >
        {receiptRow && (
          <div className="p-6 space-y-3 bg-white text-xs">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Service</span>
              <strong className="text-blue-700">
                {receiptRow.service_name ||
                  (receiptRow.worship_tradition === 'sunday'
                    ? 'Sunday Main Service'
                    : 'Sabbath Divine Service')}
              </strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Donor / Desk</span>
              <strong>{receiptRow.donor_name}</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Vote / Category</span>
              <strong className="text-emerald-700">{receiptRow.giving_type}</strong>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span>Method / Ref</span>
              <strong>
                {receiptRow.payment_method}{' '}
                {receiptRow.mpesa_code ? `(${receiptRow.mpesa_code})` : ''}
              </strong>
            </div>

            {modalDecodedReceiptUnits && modalDecodedReceiptUnits.summary.totalUnits > 0 && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 space-y-1">
                <div className="flex justify-between text-[10px] font-black uppercase text-amber-900 pb-1 border-b border-amber-200">
                  <span>Cash Units Slip</span>
                  <span>{modalDecodedReceiptUnits.summary.totalUnits} pieces</span>
                </div>
                {modalDecodedReceiptUnits.summary.lines.map((l) => (
                  <div key={l.key} className="flex justify-between font-mono text-[11px]">
                    <span>
                      KES {l.value.toLocaleString()} × {l.count}
                    </span>
                    <strong className="text-emerald-800">{fmtKES(l.subtotal)}</strong>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-between py-3 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-black text-sm">
              <span>Amount Received</span>
              <span className="font-mono">{fmtKES(receiptRow.amount)}</span>
            </div>
          </div>
        )}
      </UltraModalShell>
    </div>
  );
}
