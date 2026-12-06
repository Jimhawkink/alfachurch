'use client';

import React, { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Receipt, HeartHandshake, UserCheck, Play, Printer, FileText, CheckCircle2,
  Zap, Wrench, Globe, Music, Car, Coffee, Building2, Smartphone, Landmark, Banknote,
  FileCheck2, Plus, Trash2, Sparkles, ShieldCheck, AlertTriangle, Copy, Calculator,
  Stethoscope, GraduationCap, Home, Briefcase, CloudLightning, Heart, Clock, Check,
  Ban, Calendar, Hash, User, Vault, ArrowUpRight,
} from 'lucide-react';
import { apiFetch, insertRecord, updateRecord } from '@/lib/client-api';
import { fmtKES, fmtDate, generateChurchCode, calculateKenyaPayroll } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import { UltraModalShell } from '@/components/UltraModalShell';

/* ───────────────────────────────────────────────────────────────────────────
   SHARED CONSTANTS
─────────────────────────────────────────────────────────────────────────── */

const EXPENSE_CATEGORIES = [
  { id: 'Utilities', label: 'Utilities', hint: 'Power / Water / Net', icon: Zap, tint: 'from-amber-500 to-orange-600', pill: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'Ministry Support', label: 'Ministry Support', hint: 'Cell / Clergy Care', icon: HeartHandshake, tint: 'from-rose-500 to-pink-600', pill: 'bg-rose-50 text-rose-800 border-rose-200' },
  { id: 'Maintenance', label: 'Maintenance', hint: 'Repairs & Upkeep', icon: Wrench, tint: 'from-slate-600 to-slate-800', pill: 'bg-slate-100 text-slate-800 border-slate-200' },
  { id: 'Missions', label: 'Missions', hint: 'Crusades & Outreach', icon: Globe, tint: 'from-emerald-500 to-teal-600', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { id: 'Sound/Media', label: 'Sound & Media', hint: 'AV / Livestream / Gear', icon: Music, tint: 'from-violet-500 to-purple-600', pill: 'bg-violet-50 text-violet-800 border-violet-200' },
  { id: 'Stationery', label: 'Stationery', hint: 'Printing & Office', icon: FileText, tint: 'from-sky-500 to-blue-600', pill: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'Transport', label: 'Transport', hint: 'Fuel & Travel', icon: Car, tint: 'from-indigo-500 to-blue-700', pill: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { id: 'Hospitality', label: 'Hospitality', hint: 'Fellowship & Tea', icon: Coffee, tint: 'from-orange-500 to-amber-600', pill: 'bg-orange-50 text-orange-800 border-orange-200' },
  { id: 'Construction', label: 'Construction', hint: 'Sanctuary Projects', icon: Building2, tint: 'from-cyan-600 to-blue-700', pill: 'bg-cyan-50 text-cyan-800 border-cyan-200' },
] as const;

const PAYMENT_RAILS = [
  { id: 'M-Pesa', label: 'M-Pesa', sub: 'Paybill / Till / Pochi', icon: Smartphone, refLabel: 'M-Pesa Transaction Code', prefix: 'MPESA' },
  { id: 'Bank Transfer', label: 'Bank EFT', sub: 'RTGS / Pesalink', icon: Landmark, refLabel: 'EFT / RTGS Reference', prefix: 'EFT' },
  { id: 'Cash', label: 'Petty Cash', sub: 'Sanctuary Safe', icon: Banknote, refLabel: 'Petty Cash Slip No', prefix: 'CSH' },
  { id: 'Cheque', label: 'Cheque', sub: 'Signed Leaf', icon: FileCheck2, refLabel: 'Cheque Leaf Number', prefix: 'CHQ' },
] as const;

const EXPENSE_TEMPLATES = [
  { label: 'Kenya Power', category: 'Utilities', payee: 'Kenya Power PLC', description: 'Sanctuary Electricity Token / Monthly Bill', payment_method: 'M-Pesa', amount: '12500' },
  { label: 'Sound & Cables', category: 'Sound/Media', payee: 'AudioPro Nairobi', description: 'Sanctuary Sound System Cables & Batteries', payment_method: 'M-Pesa', amount: '4500' },
  { label: 'Sabbath Hospitality', category: 'Hospitality', payee: 'Naivas Supermarket', description: 'Sabbath Fellowship Meal, Water & Visitor Hospitality', payment_method: 'Cash', amount: '3500' },
  { label: 'Sunday Hospitality', category: 'Hospitality', payee: 'Naivas Supermarket', description: 'Sunday Fellowship Tea, Cups & Guest Catering', payment_method: 'Cash', amount: '3200' },
  { label: 'Pastor Fuel', category: 'Transport', payee: 'TotalEnergies Station', description: 'Pastoral Visitation & Missions Fuel', payment_method: 'M-Pesa', amount: '5000' },
  { label: 'Missions Grant', category: 'Missions', payee: 'Outreach Team', description: 'Weekend Evangelism & Rural Church Support', payment_method: 'Bank Transfer', amount: '15000' },
] as const;

const WELFARE_TYPES = [
  { id: 'Medical', label: 'Medical Aid', icon: Stethoscope, tone: 'from-rose-500 to-red-600' },
  { id: 'Bereavement', label: 'Bereavement', icon: Heart, tone: 'from-slate-600 to-slate-800' },
  { id: 'School Fees', label: 'School Fees', icon: GraduationCap, tone: 'from-blue-500 to-indigo-600' },
  { id: 'Food/Rent', label: 'Food & Rent', icon: Home, tone: 'from-emerald-500 to-teal-600' },
  { id: 'Business Grant', label: 'Business Seed', icon: Briefcase, tone: 'from-amber-500 to-orange-600' },
  { id: 'Disaster Relief', label: 'Emergency Relief', icon: CloudLightning, tone: 'from-violet-500 to-purple-600' },
] as const;

const STAFF_DEPARTMENTS = ['Pastoral', 'Administration', 'Worship & Media', 'Maintenance & Security', 'Missions', 'Youth & Kids'] as const;

/* ───────────────────────────────────────────────────────────────────────────
   1. ULTRA SANCTUARY EXPENSE VOUCHER STUDIO
─────────────────────────────────────────────────────────────────────────── */

interface LineItem {
  id: string;
  label: string;
  qty: string;
  unitPrice: string;
}

export function ExpenseVoucherModal({
  open,
  onClose,
  initialData,
  onSaved,
  existingExpenses = [],
  staffList = [],
  netSurplus,
  onSaveAndPrint,
}: {
  open: boolean;
  onClose: () => void;
  initialData: any | null;
  onSaved: () => Promise<void>;
  existingExpenses?: any[];
  staffList?: any[];
  netSurplus?: number;
  onSaveAndPrint?: (savedRow: any) => void;
}) {
  const [form, setForm] = useState({
    voucher_number: '',
    category: 'Utilities',
    description: '',
    payee: '',
    amount: '',
    payment_method: 'M-Pesa',
    reference_number: '',
    expense_date: new Date().toISOString().slice(0, 10),
    approved_by: '',
    status: 'Approved',
  });
  const [itemizeMode, setItemizeMode] = useState(false);
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', label: '', qty: '1', unitPrice: '' },
  ]);
  const [savingMode, setSavingMode] = useState<'none' | 'save' | 'next' | 'print'>('none');

  const resetFreshForm = () => {
    setForm({
      voucher_number: generateChurchCode('VCH'),
      category: 'Utilities',
      description: '',
      payee: '',
      amount: '',
      payment_method: 'M-Pesa',
      reference_number: '',
      expense_date: new Date().toISOString().slice(0, 10),
      approved_by: '',
      status: 'Approved',
    });
    setItemizeMode(false);
    setItems([{ id: '1', label: '', qty: '1', unitPrice: '' }]);
  };

  useEffect(() => {
    if (!open) return;
    setSavingMode('none');
    if (initialData) {
      setForm({
        voucher_number: initialData.voucher_number || '',
        category: initialData.category || 'Utilities',
        description: initialData.description || '',
        payee: initialData.payee || '',
        amount: String(initialData.amount ?? ''),
        payment_method: initialData.payment_method || 'M-Pesa',
        reference_number: initialData.reference_number || '',
        expense_date: initialData.expense_date || new Date().toISOString().slice(0, 10),
        approved_by: initialData.approved_by || '',
        status: initialData.status || 'Approved',
      });
      setItemizeMode(false);
      setItems([{ id: '1', label: '', qty: '1', unitPrice: '' }]);
    } else {
      resetFreshForm();
    }
  }, [open, initialData]);

  // Itemized line-item subtotal computation
  const itemizedTotal = useMemo(
    () => items.reduce((s, it) => s + Math.max(0, Number(it.qty || 0)) * Math.max(0, Number(it.unitPrice || 0)), 0),
    [items]
  );

  useEffect(() => {
    if (itemizeMode && itemizedTotal > 0) {
      setForm((prev) => ({ ...prev, amount: String(Math.round(itemizedTotal)) }));
    }
  }, [itemizeMode, itemizedTotal]);

  const recentPayees = useMemo(() => {
    const seeded = ['Kenya Power PLC', 'Nairobi Water', 'Safaricom Fiber', 'Naivas Supermarket', 'TotalEnergies'];
    const fromDb = existingExpenses.map((e) => String(e.payee || '').trim()).filter(Boolean);
    return Array.from(new Set([...fromDb, ...seeded])).slice(0, 6);
  }, [existingExpenses]);

  const categorySpendMap = useMemo(() => {
    const map: Record<string, number> = {};
    existingExpenses.forEach((e) => {
      const k = e.category || 'Other';
      map[k] = (map[k] || 0) + Number(e.amount || 0);
    });
    return map;
  }, [existingExpenses]);

  const approverChips = useMemo(() => {
    const defaults = ['Deaconess Martha Chebet / Finance Board', 'Senior Pastor', 'Church Treasurer'];
    const leaders = staffList
      .filter((s) => /pastor|treasurer|admin|elder|finance/i.test(String(s.role_title || '')))
      .map((s) => `${s.full_name} (${s.role_title})`);
    return Array.from(new Set([...leaders, ...defaults])).slice(0, 4);
  }, [staffList]);

  const numericAmount = Number(form.amount || 0);
  const previousAmount = Number(initialData?.amount || 0);
  const projectedSurplus = typeof netSurplus === 'number' ? netSurplus + previousAmount - numericAmount : undefined;
  const activeCat = EXPENSE_CATEGORIES.find((c) => c.id === form.category) || EXPENSE_CATEGORIES[0];
  const activeRail = PAYMENT_RAILS.find((r) => r.id === form.payment_method) || PAYMENT_RAILS[0];
  const CatIcon = activeCat.icon;

  const buildPayload = () => {
    const itemSummary = itemizeMode
      ? items
          .filter((it) => it.label.trim() && Number(it.unitPrice || 0) > 0)
          .map((it) => `${it.qty || 1}x ${it.label.trim()} @ ${Number(it.unitPrice).toLocaleString('en-KE')}`)
          .join('; ')
      : '';

    const baseDesc = form.description.trim();
    const combinedDesc = itemSummary
      ? baseDesc.includes('[Items:')
        ? baseDesc
        : baseDesc
          ? `${baseDesc} [Items: ${itemSummary}]`
          : `Itemized Voucher (${itemSummary})`
      : baseDesc;

    return {
      voucher_number: form.voucher_number.trim() || generateChurchCode('VCH'),
      category: form.category,
      description: combinedDesc,
      payee: form.payee.trim() || null,
      amount: Number(form.amount),
      payment_method: form.payment_method,
      reference_number: form.reference_number.trim() || null,
      expense_date: form.expense_date,
      approved_by: form.approved_by.trim() || null,
      status: form.status,
    };
  };

  const handlePersist = async (mode: 'save' | 'next' | 'print') => {
    if (!form.description.trim() && !(itemizeMode && items.some((i) => i.label.trim()))) {
      toast.error('Please enter a voucher description or itemized line items');
      return;
    }
    if (!numericAmount || numericAmount <= 0) {
      toast.error('Please enter a valid voucher amount greater than KES 0');
      return;
    }

    setSavingMode(mode);
    try {
      const payload = buildPayload();
      let saved: any;
      if (initialData?.id) {
        saved = await updateRecord('expenses_church', initialData.id, payload);
        toast.success(`Voucher ${payload.voucher_number} updated`);
      } else {
        saved = await insertRecord('expenses_church', payload);
        toast.success(`Voucher ${payload.voucher_number} recorded (${fmtKES(payload.amount)})`);
      }
      await onSaved();

      if (mode === 'next') {
        resetFreshForm();
      } else if (mode === 'print') {
        onClose();
        if (onSaveAndPrint && saved) onSaveAndPrint(saved);
      } else {
        onClose();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save voucher');
    } finally {
      setSavingMode('none');
    }
  };

  const saving = savingMode !== 'none';

  return (
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-5xl"
      gradient="linear-gradient(120deg, #041d29 0%, #1d4ed8 46%, #7c3aed 78%, #db2777 100%)"
      icon={<Receipt className="w-5 h-5 text-amber-300" />}
      title={initialData ? 'Edit Sanctuary Expense Voucher' : 'Ultra Church Expense Voucher Studio'}
      subtitle="Smart Category Routing · Live Treasury Impact · Itemized Builder · Instant Print"
      badge={
        <span className="px-2.5 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-mono font-bold text-amber-200">
          {form.voucher_number || 'VCH-AUTO'}
        </span>
      }
      footer={
        <>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>
              Payee: <strong className="text-slate-800">{form.payee || 'Unspecified'}</strong> ·{' '}
              <strong className="text-rose-600 font-mono">{fmtKES(numericAmount)}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
            >
              Cancel
            </button>
            {!initialData && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handlePersist('next')}
                className="px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-extrabold transition"
              >
                {savingMode === 'next' ? 'Saving...' : 'Save & Add Next'}
              </button>
            )}
            {onSaveAndPrint && (
              <button
                type="button"
                disabled={saving}
                onClick={() => handlePersist('print')}
                className="px-4 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition"
              >
                <Printer className="w-3.5 h-3.5" />
                {savingMode === 'print' ? 'Preparing...' : 'Save & Print'}
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => handlePersist('save')}
              className="px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-[0_8px_20px_rgba(37,99,235,0.3)] hover:opacity-95 inline-flex items-center gap-1.5 transition"
              style={{ background: 'linear-gradient(95deg, #1d4ed8 0%, #7c3aed 55%, #059669 100%)' }}
            >
              <CheckCircle2 className="w-4 h-4" />
              {savingMode === 'save' ? 'Recording...' : initialData ? 'Update Voucher' : 'Save Expense Voucher'}
            </button>
          </div>
        </>
      }
    >
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT PANE: Interactive Builder */}
        <div className="lg:col-span-7 space-y-5">
          {/* Quick Preset Strip */}
          {!initialData && (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Quick Sanctuary Presets
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">1-Click Auto-Fill</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {EXPENSE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        category: tpl.category,
                        payee: tpl.payee,
                        description: tpl.description,
                        payment_method: tpl.payment_method,
                        amount: tpl.amount,
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[11px] font-bold text-slate-700 hover:text-blue-700 transition"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Voucher # & Date Row */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Voucher Number</label>
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={form.voucher_number}
                    onChange={(e) => setForm({ ...form, voucher_number: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-black text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, voucher_number: generateChurchCode('VCH') })}
                  title="Generate fresh voucher number"
                  className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[10px] font-black text-slate-700 transition"
                >
                  New #
                </button>
              </div>
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Expense Date *</label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  required
                  value={form.expense_date}
                  onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Visual Category Grid (Replaces native <select>) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Expense Category *</label>
              <span className="text-[10px] font-bold text-slate-400">
                Prior Spend: <strong className="text-slate-700">{fmtKES(categorySpendMap[form.category] || 0)}</strong>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {EXPENSE_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = form.category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setForm({ ...form, category: cat.id })}
                    className={`group text-left p-2.5 rounded-xl border transition-all flex items-center gap-2 ${
                      active
                        ? 'border-blue-500 bg-blue-50/80 shadow-[0_4px_14px_rgba(37,99,235,0.14)] ring-1 ring-blue-500/30'
                        : 'border-slate-200/90 bg-slate-50/70 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${cat.tint} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[11px] font-extrabold leading-tight truncate ${active ? 'text-blue-900' : 'text-slate-800'}`}>
                        {cat.label}
                      </p>
                      <p className="text-[9px] text-slate-400 truncate">{cat.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description, Payee + Amount / Itemized Line Builder */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Description / Ministry Purpose *</label>
              <input
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="e.g. Sanctuary Electricity Bill / Sound System Cables"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Payee / Supplier</label>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={form.payee}
                  onChange={(e) => setForm({ ...form, payee: e.target.value })}
                  placeholder="Kenya Power / Vendor Name"
                  className="w-full pl-8 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {recentPayees.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setForm({ ...form, payee: p })}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                      form.payee === p
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount + Itemized Breakdown Toggle */}
            <div className="pt-1 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Amount Disbursed (KES) *</label>
                <button
                  type="button"
                  onClick={() => setItemizeMode((v) => !v)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 border transition ${
                    itemizeMode
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                  }`}
                >
                  <Calculator className="w-3 h-3" />
                  {itemizeMode ? 'Using Itemized Builder' : 'Itemize Line Items'}
                </button>
              </div>

              {!itemizeMode ? (
                <div className="space-y-2">
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">KES</span>
                    <input
                      type="number"
                      required
                      min={1}
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-base font-mono font-black text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[500, 1000, 2500, 5000, 10000, 25000].map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setForm({ ...form, amount: String(Number(form.amount || 0) + val) })}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-mono font-black transition"
                      >
                        +{val.toLocaleString('en-KE')}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2 bg-slate-50/90 p-3 rounded-xl border border-slate-200">
                  {items.map((it, idx) => (
                    <div key={it.id} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        placeholder={`Item #${idx + 1} (e.g. XLR Cable)`}
                        value={it.label}
                        onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, label: e.target.value } : x)))}
                        className="col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold"
                      />
                      <input
                        type="number"
                        min={1}
                        placeholder="Qty"
                        value={it.qty}
                        onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, qty: e.target.value } : x)))}
                        className="col-span-2 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono text-center"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Unit KES"
                        value={it.unitPrice}
                        onChange={(e) => setItems((prev) => prev.map((x) => (x.id === it.id ? { ...x, unitPrice: e.target.value } : x)))}
                        className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-right"
                      />
                      <button
                        type="button"
                        onClick={() => setItems((prev) => (prev.length > 1 ? prev.filter((x) => x.id !== it.id) : prev))}
                        className="col-span-1 p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => setItems((prev) => [...prev, { id: String(Date.now()), label: '', qty: '1', unitPrice: '' }])}
                      className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-600 hover:text-indigo-800"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Line Item
                    </button>
                    <span className="text-xs font-black text-slate-800 font-mono">
                      Total: {fmtKES(itemizedTotal)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Payment Rail Selector + Approval Stepper */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-4">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-2">Payment Method Rail</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {PAYMENT_RAILS.map((rail) => {
                  const Icon = rail.icon;
                  const active = form.payment_method === rail.id;
                  return (
                    <button
                      key={rail.id}
                      type="button"
                      onClick={() => setForm({ ...form, payment_method: rail.id })}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30 shadow-sm'
                          : 'border-slate-200 bg-slate-50/70 hover:bg-white'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-1 ${active ? 'text-emerald-600' : 'text-slate-500'}`} />
                      <p className="text-[11px] font-black text-slate-900">{rail.label}</p>
                      <p className="text-[9px] text-slate-400 truncate">{rail.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">{activeRail.refLabel}</label>
                <div className="flex gap-1.5">
                  <input
                    value={form.reference_number}
                    onChange={(e) => setForm({ ...form, reference_number: e.target.value.toUpperCase() })}
                    placeholder={`e.g. ${activeRail.prefix}-84920`}
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold uppercase focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, reference_number: generateChurchCode(activeRail.prefix) })}
                    className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[10px] font-black text-slate-700"
                  >
                    Gen Ref
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Approval Pipeline Stage</label>
                <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                  {[
                    { id: 'Pending', tone: 'bg-amber-500 text-white shadow' },
                    { id: 'Approved', tone: 'bg-blue-600 text-white shadow' },
                    { id: 'Paid', tone: 'bg-emerald-600 text-white shadow' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setForm({ ...form, status: st.id })}
                      className={`py-1.5 rounded-lg text-[11px] font-black transition ${
                        form.status === st.id ? st.tone : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {st.id}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase tracking-wider mb-1.5">Authorized / Approved By</label>
              <input
                value={form.approved_by}
                onChange={(e) => setForm({ ...form, approved_by: e.target.value })}
                placeholder="Deaconess Martha Chebet / Finance Board"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <div className="flex flex-wrap gap-1 mt-2">
                {approverChips.map((ap) => (
                  <button
                    key={ap}
                    type="button"
                    onClick={() => setForm({ ...form, approved_by: ap })}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition ${
                      form.approved_by === ap
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
                    }`}
                  >
                    {ap}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANE: Live Digital Voucher Card & Treasury Impact */}
        <div className="lg:col-span-5 space-y-4">
          <div className="lg:sticky lg:top-0 space-y-4">
            {/* Holographic Voucher Preview Card */}
            <div className="rounded-[24px] overflow-hidden border border-slate-200 bg-white shadow-[0_14px_38px_rgba(15,23,42,0.09)]">
              <div
                className="p-4 text-white relative overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #071b45 0%, #1e3a8a 60%, #4338ca 100%)' }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[9px] uppercase tracking-widest text-blue-200 font-bold">Live Voucher Preview</p>
                    <p className="text-sm font-mono font-black text-amber-300 mt-0.5">{form.voucher_number || 'VCH-PENDING'}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                      form.status === 'Paid'
                        ? 'bg-emerald-400/25 text-emerald-200 border border-emerald-300/40'
                        : form.status === 'Approved'
                          ? 'bg-sky-400/25 text-sky-100 border border-sky-300/40'
                          : 'bg-amber-400/25 text-amber-200 border border-amber-300/40'
                    }`}
                  >
                    {form.status}
                  </span>
                </div>
                <div className="mt-4 pt-3 border-t border-white/15 flex items-end justify-between">
                  <div>
                    <p className="text-[10px] text-blue-200">Disbursement Total</p>
                    <p className="text-2xl font-black font-mono tracking-tight text-white">{fmtKES(numericAmount)}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center">
                    <CatIcon className="w-5 h-5 text-amber-300" />
                  </div>
                </div>
              </div>

              <div className="p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-dashed border-slate-200">
                  <span className="text-slate-400 font-semibold">Category</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${activeCat.pill}`}>
                    {form.category}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-dashed border-slate-200">
                  <span className="text-slate-400 font-semibold">Payee / Vendor</span>
                  <strong className="text-slate-800 truncate max-w-[60%] text-right">{form.payee || 'Not specified yet'}</strong>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-dashed border-slate-200">
                  <span className="text-slate-400 font-semibold">Payment Rail</span>
                  <strong className="text-slate-800">{form.payment_method} {form.reference_number ? `· ${form.reference_number}` : ''}</strong>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-dashed border-slate-200">
                  <span className="text-slate-400 font-semibold">Voucher Date</span>
                  <strong className="text-slate-800">{fmtDate(form.expense_date)}</strong>
                </div>
                <div className="pt-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Purpose Summary</span>
                  <p className="text-[11px] font-semibold text-slate-700 bg-slate-50 rounded-xl p-2.5 border border-slate-100 min-h-[44px]">
                    {form.description.trim() || (itemizeMode ? 'Itemized lines will append automatically on save...' : 'Start typing a purpose or choose a Quick Preset above...')}
                  </p>
                </div>
              </div>
            </div>

            {/* Treasury Impact & Policy Guardrails */}
            <div className="rounded-[22px] bg-white border border-slate-200/80 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">Live Treasury Impact</span>
                {numericAmount >= 25000 ? (
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-black inline-flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Board Co-Sign Tier
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[9px] font-black">
                    Standard Approval Tier
                  </span>
                )}
              </div>

              {typeof netSurplus === 'number' && typeof projectedSurplus === 'number' && (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 block">Before Voucher</span>
                    <strong className={`font-mono ${netSurplus >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
                      {fmtKES(netSurplus)}
                    </strong>
                  </div>
                  <div className={`p-2.5 rounded-xl border ${projectedSurplus >= 0 ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50 border-rose-200'}`}>
                    <span className="text-[10px] text-slate-500 block">After Posting</span>
                    <strong className={`font-mono ${projectedSurplus >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {fmtKES(projectedSurplus)}
                    </strong>
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-500 flex items-start gap-2 bg-[#f5f8fd] p-2.5 rounded-xl border border-blue-100">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Category MTD/Cumulative after this voucher:{' '}
                  <strong className="text-slate-900 font-mono">
                    {fmtKES((categorySpendMap[form.category] || 0) - previousAmount + numericAmount)}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </UltraModalShell>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   2. ULTRA COMPASSION & BENEVOLENCE STUDIO MODAL
─────────────────────────────────────────────────────────────────────────── */

export function WelfareCaseModal({
  open,
  onClose,
  initialData,
  onSaved,
  staffList = [],
}: {
  open: boolean;
  onClose: () => void;
  initialData: any | null;
  onSaved: () => Promise<void>;
  staffList?: any[];
}) {
  const [form, setForm] = useState({
    case_number: '',
    beneficiary_name: '',
    beneficiary_phone: '',
    support_type: 'Medical',
    amount_requested: '0',
    amount_disbursed: '0',
    status: 'Pending',
    disbursement_date: '',
    approved_by: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        case_number: initialData.case_number || '',
        beneficiary_name: initialData.beneficiary_name || '',
        beneficiary_phone: initialData.beneficiary_phone || '',
        support_type: initialData.support_type || 'Medical',
        amount_requested: String(initialData.amount_requested ?? 0),
        amount_disbursed: String(initialData.amount_disbursed ?? 0),
        status: initialData.status || 'Pending',
        disbursement_date: initialData.disbursement_date || '',
        approved_by: initialData.approved_by || '',
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        case_number: generateChurchCode('WLF'),
        beneficiary_name: '',
        beneficiary_phone: '',
        support_type: 'Medical',
        amount_requested: '5000',
        amount_disbursed: '0',
        status: 'Pending',
        disbursement_date: '',
        approved_by: '',
        notes: '',
      });
    }
  }, [open, initialData]);

  const requested = Number(form.amount_requested || 0);
  const disbursed = Number(form.amount_disbursed || 0);
  const coveragePct = requested > 0 ? Math.min(100, Math.round((disbursed / requested) * 100)) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.beneficiary_name.trim()) {
      toast.error('Beneficiary name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        case_number: form.case_number || generateChurchCode('WLF'),
        amount_requested: requested,
        amount_disbursed: disbursed,
        disbursement_date: form.disbursement_date || null,
      };
      if (initialData?.id) {
        await updateRecord('welfare_benevolence_church', initialData.id, payload);
        toast.success('Welfare case updated');
      } else {
        await insertRecord('welfare_benevolence_church', payload);
        toast.success(`Compassion case ${payload.case_number} logged`);
      }
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-4xl"
      gradient="linear-gradient(120deg, #041d29 0%, #059669 58%, #0d9488 100%)"
      icon={<HeartHandshake className="w-5 h-5 text-amber-300" />}
      title={initialData ? 'Edit Benevolence & Compassion Case' : 'Benevolence & Compassion Studio'}
      subtitle="Support Category · Coverage Progress · Pastoral Sign-Off"
      badge={<span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-bold text-amber-200">{form.case_number}</span>}
      footer={
        <>
          <span className="text-xs text-slate-500">
            Coverage: <strong className="text-emerald-700 font-mono">{coveragePct}%</strong> ({fmtKES(disbursed)} / {fmtKES(requested)})
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
            <button type="submit" form="welfare-ultra-form" disabled={saving} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Saving...' : initialData ? 'Update Case' : 'Save Compassion Case'}
            </button>
          </div>
        </>
      }
    >
      <form id="welfare-ultra-form" onSubmit={submit} className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Beneficiary Full Name *</label>
              <input required value={form.beneficiary_name} onChange={(e) => setForm({ ...form, beneficiary_name: e.target.value })} placeholder="Member or Household Name" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Phone / M-Pesa Contact</label>
              <input value={form.beneficiary_phone} onChange={(e) => setForm({ ...form, beneficiary_phone: e.target.value })} placeholder="+254 7XX XXX XXX" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono focus:bg-white focus:ring-2 focus:ring-emerald-500 outline-none" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <label className="block text-[10px] font-black text-slate-500 uppercase mb-2">Support Need Category</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WELFARE_TYPES.map((wt) => {
                const Icon = wt.icon;
                const active = form.support_type === wt.id;
                return (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => setForm({ ...form, support_type: wt.id })}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition ${
                      active ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/30' : 'border-slate-200 bg-slate-50/70 hover:bg-white'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${wt.tone} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-[11px] font-extrabold text-slate-800">{wt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Requested (KES)</label>
                <input type="number" min={0} value={form.amount_requested} onChange={(e) => setForm({ ...form, amount_requested: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase">Disbursed (KES)</label>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, amount_disbursed: form.amount_requested, status: 'Disbursed', disbursement_date: form.disbursement_date || new Date().toISOString().slice(0, 10) })}
                    className="text-[10px] font-black text-emerald-600 hover:underline"
                  >
                    Match 100%
                  </button>
                </div>
                <input type="number" min={0} value={form.amount_disbursed} onChange={(e) => setForm({ ...form, amount_disbursed: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-emerald-50/50 text-xs font-mono font-black text-emerald-700" />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Case Status Stage</label>
              <div className="grid grid-cols-4 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'Pending', icon: Clock, cls: 'bg-amber-500 text-white' },
                  { id: 'Approved', icon: Check, cls: 'bg-blue-600 text-white' },
                  { id: 'Disbursed', icon: CheckCircle2, cls: 'bg-emerald-600 text-white' },
                  { id: 'Declined', icon: Ban, cls: 'bg-rose-600 text-white' },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          status: s.id,
                          disbursement_date: s.id === 'Disbursed' && !form.disbursement_date ? new Date().toISOString().slice(0, 10) : form.disbursement_date,
                        })
                      }
                      className={`py-1.5 rounded-lg text-[10px] font-black inline-flex items-center justify-center gap-1 transition ${
                        form.status === s.id ? `${s.cls} shadow-sm` : 'text-slate-600'
                      }`}
                    >
                      <Icon className="w-3 h-3" /> {s.id}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Disbursement Date</label>
                <input type="date" value={form.disbursement_date} onChange={(e) => setForm({ ...form, disbursement_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Approved By</label>
                <input value={form.approved_by} onChange={(e) => setForm({ ...form, approved_by: e.target.value })} placeholder="Deacon Board / Pastor" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
              </div>
            </div>
            {staffList.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {staffList.slice(0, 3).map((st) => (
                  <button key={st.id} type="button" onClick={() => setForm({ ...form, approved_by: st.full_name })} className="px-2 py-0.5 rounded-full bg-slate-100 hover:bg-emerald-50 text-[10px] font-bold text-slate-600">
                    + {st.full_name}
                  </button>
                ))}
              </div>
            )}

            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Pastoral & Welfare Notes</label>
              <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Hospital bill summary, family context, follow-up date..." className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </div>
          </div>
        </div>

        {/* Right Live Compassion Dossier Card */}
        <div className="lg:col-span-5">
          <div className="rounded-[24px] bg-white border border-slate-200 shadow-lg overflow-hidden">
            <div className="p-4 text-white" style={{ background: 'linear-gradient(135deg, #064e3b 0%, #059669 100%)' }}>
              <p className="text-[10px] uppercase tracking-widest text-emerald-200 font-bold">Compassion Dossier Preview</p>
              <h3 className="text-base font-black mt-0.5">{form.beneficiary_name || 'Beneficiary Name'}</h3>
              <p className="text-[11px] font-mono text-emerald-100">{form.case_number} · {form.support_type}</p>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-[11px] font-bold mb-1">
                  <span className="text-slate-500">Grant Fulfillment</span>
                  <span className="text-emerald-700 font-mono">{coveragePct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all" style={{ width: `${coveragePct}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-slate-50">
                  <span className="text-[10px] text-slate-400 block">Requested</span>
                  <strong className="font-mono text-slate-800">{fmtKES(requested)}</strong>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50">
                  <span className="text-[10px] text-emerald-700 block">Disbursed</span>
                  <strong className="font-mono text-emerald-700">{fmtKES(disbursed)}</strong>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-[11px]">
                <p>Status: <strong className="text-slate-900">{form.status}</strong></p>
                <p>Approved By: <strong className="text-slate-900">{form.approved_by || 'Pending Board'}</strong></p>
                <p>Date: <strong className="text-slate-900">{fmtDate(form.disbursement_date)}</strong></p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </UltraModalShell>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   3. ULTRA CLERGY & STAFF COMPENSATION DESIGNER MODAL
─────────────────────────────────────────────────────────────────────────── */

export function StaffDirectoryModal({
  open,
  onClose,
  initialData,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialData: any | null;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    staff_code: '',
    full_name: '',
    role_title: '',
    department: 'Pastoral',
    phone: '',
    email: '',
    kra_pin: '',
    nssf_number: '',
    nhif_shif_number: '',
    bank_name: '',
    bank_account: '',
    mpesa_phone: '',
    basic_salary: '0',
    housing_allowance: '0',
    transport_allowance: '0',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialData) {
      setForm({
        staff_code: initialData.staff_code || '',
        full_name: initialData.full_name || '',
        role_title: initialData.role_title || '',
        department: initialData.department || 'Pastoral',
        phone: initialData.phone || '',
        email: initialData.email || '',
        kra_pin: initialData.kra_pin || '',
        nssf_number: initialData.nssf_number || '',
        nhif_shif_number: initialData.nhif_shif_number || '',
        bank_name: initialData.bank_name || '',
        bank_account: initialData.bank_account || '',
        mpesa_phone: initialData.mpesa_phone || '',
        basic_salary: String(initialData.basic_salary ?? 0),
        housing_allowance: String(initialData.housing_allowance ?? 0),
        transport_allowance: String(initialData.transport_allowance ?? 0),
      });
    } else {
      setForm({
        staff_code: generateChurchCode('STF'),
        full_name: '',
        role_title: '',
        department: 'Pastoral',
        phone: '',
        email: '',
        kra_pin: '',
        nssf_number: '',
        nhif_shif_number: '',
        bank_name: '',
        bank_account: '',
        mpesa_phone: '',
        basic_salary: '35000',
        housing_allowance: '5000',
        transport_allowance: '3000',
      });
    }
  }, [open, initialData]);

  const gross = Number(form.basic_salary || 0) + Number(form.housing_allowance || 0) + Number(form.transport_allowance || 0);
  const calc = calculateKenyaPayroll(gross);
  const totalDed = calc.paye + calc.nhif_shif + calc.nssf;
  const netPct = gross > 0 ? Math.round((calc.net_pay / gross) * 100) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        staff_code: form.staff_code || generateChurchCode('STF'),
        basic_salary: Number(form.basic_salary || 0),
        housing_allowance: Number(form.housing_allowance || 0),
        transport_allowance: Number(form.transport_allowance || 0),
      };
      if (initialData?.id) {
        await updateRecord('staff_church', initialData.id, payload);
        toast.success('Clergy/Staff record updated');
      } else {
        await insertRecord('staff_church', payload);
        toast.success(`${payload.full_name} added to Clergy & Staff`);
      }
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-5xl"
      gradient="linear-gradient(120deg, #071b45 0%, #2563eb 55%, #059669 100%)"
      icon={<UserCheck className="w-5 h-5 text-amber-300" />}
      title={initialData ? 'Edit Clergy / Church Staff Profile' : 'Clergy & Staff Compensation Studio'}
      subtitle="Kenya KRA PAYE · SHIF (2.75%) · NSSF Live Take-Home Simulator"
      badge={<span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-bold text-amber-200">{form.staff_code}</span>}
      footer={
        <>
          <span className="text-xs text-slate-500">
            Estimated Monthly Net: <strong className="text-emerald-700 font-mono">{fmtKES(calc.net_pay)}</strong> ({netPct}% take-home)
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
            <button type="submit" form="staff-ultra-form" disabled={saving} className="px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5" style={{ background: 'linear-gradient(95deg, #2563eb 0%, #059669 100%)' }}>
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Clergy / Staff Member'}
            </button>
          </div>
        </>
      }
    >
      <form id="staff-ultra-form" onSubmit={submit} className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Full Name *</label>
              <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Pastor / Staff Full Name" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Role / Ministerial Title *</label>
              <input required value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} placeholder="Senior Pastor / Caretaker" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Department</label>
              <div className="flex flex-wrap gap-1.5">
                {STAFF_DEPARTMENTS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setForm({ ...form, department: d })}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                      form.department === d
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Phone</label>
              <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">KRA PIN</label>
              <input value={form.kra_pin} onChange={(e) => setForm({ ...form, kra_pin: e.target.value.toUpperCase() })} placeholder="A001234567Z" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono uppercase" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Staff Code</label>
              <input value={form.staff_code} onChange={(e) => setForm({ ...form, staff_code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Bank Name</label>
              <input value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} placeholder="KCB / Equity" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Bank Account</label>
              <input value={form.bank_account} onChange={(e) => setForm({ ...form, bank_account: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">M-Pesa Pay Phone</label>
              <input value={form.mpesa_phone} onChange={(e) => setForm({ ...form, mpesa_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-black text-slate-500 uppercase">Compensation Scale Presets</span>
              <div className="flex flex-wrap gap-1">
                {[
                  { label: 'Caretaker', b: '22000', h: '3000', t: '2000' },
                  { label: 'Admin/Media', b: '38000', h: '6000', t: '4000' },
                  { label: 'Assoc. Pastor', b: '65000', h: '12000', t: '8000' },
                  { label: 'Senior Pastor', b: '110000', h: '25000', t: '15000' },
                ].map((sc) => (
                  <button
                    key={sc.label}
                    type="button"
                    onClick={() => setForm({ ...form, basic_salary: sc.b, housing_allowance: sc.h, transport_allowance: sc.t })}
                    className="px-2 py-0.5 rounded-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[10px] font-bold border border-indigo-200"
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Basic Salary (KES) *</label>
                <input type="number" required min={0} value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-black" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Housing Allowance</label>
                <input type="number" min={0} value={form.housing_allowance} onChange={(e) => setForm({ ...form, housing_allowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Transport Allowance</label>
                <input type="number" min={0} value={form.transport_allowance} onChange={(e) => setForm({ ...form, transport_allowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Kenya Statutory Visualizer */}
        <div className="lg:col-span-5">
          <div className="rounded-[24px] bg-white border border-slate-200 shadow-lg overflow-hidden">
            <div className="p-4 text-white" style={{ background: 'linear-gradient(135deg, #071b45 0%, #1d4ed8 100%)' }}>
              <p className="text-[10px] uppercase tracking-widest text-blue-200 font-bold">Live Kenya Statutory Calculator</p>
              <p className="text-2xl font-black font-mono mt-1 text-emerald-300">{fmtKES(calc.net_pay)}</p>
              <p className="text-[11px] text-blue-100">Monthly Take-Home ({netPct}% of {fmtKES(gross)} Gross)</p>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="h-3 rounded-full bg-slate-100 overflow-hidden flex">
                {gross > 0 && (
                  <>
                    <div className="bg-emerald-500" style={{ width: `${(calc.net_pay / gross) * 100}%` }} title="Net Pay" />
                    <div className="bg-rose-500" style={{ width: `${(calc.paye / gross) * 100}%` }} title="PAYE" />
                    <div className="bg-amber-500" style={{ width: `${(calc.nhif_shif / gross) * 100}%` }} title="SHIF" />
                    <div className="bg-indigo-500" style={{ width: `${(calc.nssf / gross) * 100}%` }} title="NSSF" />
                  </>
                )}
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                <div className="flex justify-between px-3.5 py-2 bg-slate-50"><span>Gross Package</span><strong className="font-mono">{fmtKES(gross)}</strong></div>
                <div className="flex justify-between px-3.5 py-2 text-rose-600"><span>KRA PAYE Tax</span><strong className="font-mono">- {fmtKES(calc.paye)}</strong></div>
                <div className="flex justify-between px-3.5 py-2 text-amber-600"><span>SHIF (2.75%)</span><strong className="font-mono">- {fmtKES(calc.nhif_shif)}</strong></div>
                <div className="flex justify-between px-3.5 py-2 text-indigo-600"><span>NSSF Contribution</span><strong className="font-mono">- {fmtKES(calc.nssf)}</strong></div>
                <div className="flex justify-between px-3.5 py-2.5 bg-emerald-50 font-black text-emerald-800"><span>Net Disbursable</span><span className="font-mono">{fmtKES(calc.net_pay)}</span></div>
              </div>
              <div className="p-3 rounded-xl bg-[#f5f8fd] border border-blue-100 text-[11px] flex justify-between">
                <span className="text-slate-500">Annualized Sanctuary Cost</span>
                <strong className="font-mono text-slate-900">{fmtKES(gross * 12)}</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 text-[10px] text-slate-500">
                Total Statutory Remittance: <strong className="text-slate-800 font-mono">{fmtKES(totalDed)}</strong>
              </div>
            </div>
          </div>
        </div>
      </form>
    </UltraModalShell>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   4. ULTRA BATCH PAYROLL EXECUTION ENGINE MODAL
─────────────────────────────────────────────────────────────────────────── */

export function RunPayrollModal({
  open,
  onClose,
  staffCount,
  estimatedGross,
  onProcessed,
  staffList = [],
  existingPayroll = [],
}: {
  open: boolean;
  onClose: () => void;
  staffCount: number;
  estimatedGross: number;
  onProcessed: () => Promise<void>;
  staffList?: any[];
  existingPayroll?: any[];
}) {
  const [payMonth, setPayMonth] = useState(new Date().toISOString().slice(0, 7));
  const [running, setRunning] = useState(false);

  const previewRows = useMemo(
    () =>
      staffList
        .filter((s) => s.is_active !== false)
        .map((st) => {
          const gross = Number(st.basic_salary || 0) + Number(st.housing_allowance || 0) + Number(st.transport_allowance || 0);
          const calc = calculateKenyaPayroll(gross);
          return {
            id: st.id,
            name: st.full_name,
            role: st.role_title,
            gross,
            ...calc,
          };
        }),
    [staffList]
  );

  const totals = useMemo(
    () =>
      previewRows.reduce(
        (acc, r) => ({
          gross: acc.gross + r.gross,
          paye: acc.paye + r.paye,
          shif: acc.shif + r.nhif_shif,
          nssf: acc.nssf + r.nssf,
          net: acc.net + r.net_pay,
        }),
        { gross: 0, paye: 0, shif: 0, nssf: 0, net: 0 }
      ),
    [previewRows]
  );

  const existingForMonth = existingPayroll.filter((p) => p.pay_month === payMonth).length;

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const res = await apiFetch('/api/church/payroll', {
        method: 'POST',
        body: JSON.stringify({ pay_month: payMonth }),
      });
      toast.success(`Processed payroll for ${res.count} clergy/staff (${payMonth})`);
      await onProcessed();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      gradient="linear-gradient(120deg, #071b45 0%, #4338ca 55%, #7c3aed 100%)"
      icon={<Play className="w-5 h-5 text-amber-300" />}
      title="Monthly Church Payroll Execution Engine"
      subtitle="Pre-Run Roster Simulation · Automated KRA PAYE, SHIF & NSSF Remittance"
      footer={
        <>
          <span className="text-xs text-slate-500">
            Active Roster: <strong className="text-slate-900">{previewRows.length || staffCount}</strong> · Net Disbursable:{' '}
            <strong className="text-emerald-700 font-mono">{fmtKES(totals.net || estimatedGross)}</strong>
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
            <button type="submit" form="payroll-ultra-form" disabled={running} className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {running ? 'Generating Payslips...' : `Approve & Generate ${payMonth} Payslips`}
            </button>
          </div>
        </>
      }
    >
      <form id="payroll-ultra-form" onSubmit={handleRun} className="p-5 sm:p-6 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Payroll Period (YYYY-MM)</label>
            <input type="month" required value={payMonth} onChange={(e) => setPayMonth(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-black" />
          </div>
          {existingForMonth > 0 ? (
            <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{existingForMonth} payslips already exist for {payMonth} — running updates them cleanly.</span>
            </div>
          ) : (
            <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Fresh period ready for batch generation.</span>
            </div>
          )}
        </div>

        {/* Pre-Run Statutory Totals Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80"><span className="text-[10px] text-slate-400 block">GROSS</span><strong className="text-xs font-mono text-slate-900">{fmtKES(totals.gross || estimatedGross)}</strong></div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80"><span className="text-[10px] text-slate-400 block">PAYE</span><strong className="text-xs font-mono text-rose-600">{fmtKES(totals.paye)}</strong></div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80"><span className="text-[10px] text-slate-400 block">SHIF</span><strong className="text-xs font-mono text-amber-600">{fmtKES(totals.shif)}</strong></div>
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80"><span className="text-[10px] text-slate-400 block">NSSF</span><strong className="text-xs font-mono text-indigo-600">{fmtKES(totals.nssf)}</strong></div>
          <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 col-span-2 sm:col-span-1"><span className="text-[10px] text-emerald-700 block font-bold">NET PAY</span><strong className="text-xs font-mono font-black text-emerald-800">{fmtKES(totals.net)}</strong></div>
        </div>

        {/* Roster Preview Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="px-4 py-2.5 bg-[#f5f8fd] border-b border-slate-200 text-[10px] font-black uppercase text-slate-500">
            Live Pre-Run Roster Preview ({previewRows.length} Active Staff)
          </div>
          <div className="max-h-56 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] text-slate-400 uppercase border-b border-slate-100">
                <tr>
                  <th className="px-4 py-2">Staff &amp; Role</th>
                  <th className="px-3 py-2 text-right">Gross</th>
                  <th className="px-3 py-2 text-right">Deductions</th>
                  <th className="px-4 py-2 text-right">Net Pay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-slate-400">Add Clergy &amp; Staff records first to preview payroll.</td></tr>
                ) : previewRows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2"><strong className="text-slate-900">{r.name}</strong><span className="block text-[10px] text-slate-400">{r.role}</span></td>
                    <td className="px-3 py-2 text-right font-mono">{fmtKES(r.gross)}</td>
                    <td className="px-3 py-2 text-right font-mono text-rose-600">{fmtKES(r.paye + r.nhif_shif + r.nssf)}</td>
                    <td className="px-4 py-2 text-right font-mono font-black text-emerald-700">{fmtKES(r.net_pay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </form>
    </UltraModalShell>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   5. EXECUTIVE PRINT-READY PAYSLIP & PAYMENT VOUCHER MODALS
─────────────────────────────────────────────────────────────────────────── */

export function PayslipModal({ row, onClose }: { row: any | null; onClose: () => void }) {
  if (!row) return null;
  const totalDed = Number(row.paye_tax || 0) + Number(row.nhif_shif || 0) + Number(row.nssf || 0) + Number(row.other_deductions || 0);

  const copyText = () => {
    const summary = `ALPHA GRACE SANCTUARY PAYSLIP (${row.pay_month})\nStaff: ${row.staff_name}\nGross: ${fmtKES(row.gross_pay)}\nDeductions: ${fmtKES(totalDed)}\nNet Pay: ${fmtKES(row.net_pay)} (${row.payment_status})`;
    navigator.clipboard?.writeText(summary);
    toast.success('Payslip summary copied');
  };

  return (
    <UltraModalShell
      open={Boolean(row)}
      onClose={onClose}
      maxWidth="max-w-xl"
      gradient="linear-gradient(120deg, #071b45 0%, #3730a3 60%, #059669 100%)"
      icon={<FileText className="w-5 h-5 text-amber-300" />}
      title="ALPHA GRACE SANCTUARY PAYSLIP"
      subtitle={`Pay Period: ${row.pay_month} · Rail: ${row.payment_method || 'Bank Transfer'}`}
      footer={
        <>
          <button type="button" onClick={copyText} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold inline-flex items-center gap-1.5">
            <Copy className="w-3.5 h-3.5" /> Copy Summary
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Close</button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black">
              <Printer className="w-3.5 h-3.5" /> Print Payslip
            </button>
          </div>
        </>
      }
    >
      <div className="p-6 space-y-4 bg-white">
        <div className="p-4 rounded-2xl bg-[#f5f8fd] border border-blue-100 flex items-center justify-between text-xs">
          <div>
            <span className="text-[10px] uppercase text-slate-400 font-bold block">Clergy / Staff Recipient</span>
            <strong className="text-sm font-black text-slate-900">{row.staff_name}</strong>
          </div>
          <span className={`px-3 py-1 rounded-full text-[11px] font-black ${row.payment_status === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-700'}`}>
            {row.payment_status}
          </span>
        </div>
        <div className="border border-slate-200 rounded-2xl divide-y divide-slate-100 text-xs overflow-hidden">
          <div className="flex justify-between px-4 py-2.5"><span>Basic Salary</span><strong className="font-mono">{fmtKES(row.basic_salary)}</strong></div>
          <div className="flex justify-between px-4 py-2.5"><span>Housing &amp; Transport Allowances</span><strong className="font-mono">{fmtKES(row.allowances)}</strong></div>
          <div className="flex justify-between px-4 py-2.5 bg-blue-50/70 font-black"><span>Gross Pay</span><span className="font-mono">{fmtKES(row.gross_pay)}</span></div>
          <div className="flex justify-between px-4 py-2.5 text-rose-600"><span>KRA PAYE Tax</span><span className="font-mono">- {fmtKES(row.paye_tax)}</span></div>
          <div className="flex justify-between px-4 py-2.5 text-amber-700"><span>SHIF / NHIF</span><span className="font-mono">- {fmtKES(row.nhif_shif)}</span></div>
          <div className="flex justify-between px-4 py-2.5 text-indigo-700"><span>NSSF</span><span className="font-mono">- {fmtKES(row.nssf)}</span></div>
          <div className="flex justify-between px-4 py-3 bg-emerald-50 font-black text-sm text-emerald-900">
            <span>NET PAY (Deductions: {fmtKES(totalDed)})</span>
            <span className="font-mono">{fmtKES(row.net_pay)}</span>
          </div>
        </div>
      </div>
    </UltraModalShell>
  );
}

export function VoucherPrintModal({ row, onClose }: { row: any | null; onClose: () => void }) {
  if (!row) return null;

  const copySummary = () => {
    const txt = `PAYMENT VOUCHER ${row.voucher_number}\nDate: ${fmtDate(row.expense_date)}\nPayee: ${row.payee || '—'}\nCategory: ${row.category}\nAmount: ${fmtKES(row.amount)}\nDescription: ${row.description}`;
    navigator.clipboard?.writeText(txt);
    toast.success('Voucher details copied');
  };

  return (
    <UltraModalShell
      open={Boolean(row)}
      onClose={onClose}
      maxWidth="max-w-xl"
      gradient="linear-gradient(120deg, #071b45 0%, #7c3aed 58%, #db2777 100%)"
      icon={<Receipt className="w-5 h-5 text-amber-300" />}
      title={`PAYMENT VOUCHER · ${row.voucher_number}`}
      subtitle={`Alpha Grace Sanctuary · ${fmtDate(row.expense_date)}`}
      badge={<span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-black text-amber-200">{row.status || 'Approved'}</span>}
      footer={
        <>
          <button type="button" onClick={copySummary} className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold inline-flex items-center gap-1.5">
            <Copy className="w-3.5 h-3.5" /> Copy Details
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Close</button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-black">
              <Printer className="w-3.5 h-3.5" /> Print Voucher
            </button>
          </div>
        </>
      }
    >
      <div className="p-6 space-y-3 text-xs bg-white">
        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Payee / Supplier</span><strong className="text-slate-900">{row.payee || '—'}</strong></div>
        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Category</span><span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-black">{row.category}</span></div>
        <div className="py-2 border-b border-slate-100"><span className="text-slate-500 block mb-1">Description / Itemization</span><strong className="text-slate-900">{row.description}</strong></div>
        <div className="flex justify-between py-2 border-b border-slate-100"><span className="text-slate-500">Method / Reference</span><strong>{row.payment_method} {row.reference_number ? `(${row.reference_number})` : ''}</strong></div>
        <div className="flex justify-between py-3 px-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 font-black text-sm">
          <span>Amount Disbursed</span>
          <span className="font-mono">{fmtKES(row.amount)}</span>
        </div>
        <div className="grid grid-cols-3 gap-3 pt-6 text-[10px] text-slate-500 text-center">
          <div className="border-t border-slate-300 pt-1.5">Prepared By</div>
          <div className="border-t border-slate-300 pt-1.5">Approved ({row.approved_by || 'Treasurer'})</div>
          <div className="border-t border-slate-300 pt-1.5">Receiver Signature</div>
        </div>
      </div>
    </UltraModalShell>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   6. ULTRA TREASURY ACCOUNT / PAYBILL / BUY GOODS TILL STUDIO MODAL
─────────────────────────────────────────────────────────────────────────── */

const ACCOUNT_TYPES = [
  { id: 'M-Pesa Paybill', label: 'M-Pesa Paybill', sub: 'Business Paybill + Ref', icon: Smartphone, tint: 'from-emerald-500 to-teal-600' },
  { id: 'M-Pesa Till', label: 'Buy Goods Till', sub: 'Lipa Na M-Pesa Till', icon: Sparkles, tint: 'from-teal-500 to-cyan-600' },
  { id: 'Bank', label: 'Bank Account', sub: 'KCB / Equity / Co-op', icon: Landmark, tint: 'from-blue-600 to-indigo-700' },
  { id: 'Petty Cash', label: 'Petty Cash Safe', sub: 'Sanctuary Physical Vault', icon: Vault, tint: 'from-amber-500 to-orange-600' },
  { id: 'Mobile Wallet', label: 'Mobile / Pochi', sub: 'Treasurer Line', icon: Smartphone, tint: 'from-violet-500 to-purple-600' },
  { id: 'Reserve', label: 'Project Reserve', sub: 'Building / Endowment', icon: Building2, tint: 'from-slate-600 to-slate-800' },
] as const;

export function TreasuryAccountModal({
  open,
  onClose,
  initialData,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initialData: any | null;
  onSaved: () => Promise<void>;
}) {
  const { scopedTradition } = useChurchTradition();
  const [form, setForm] = useState({
    account_code: '',
    account_name: '',
    account_type: 'M-Pesa Paybill',
    provider_name: 'Safaricom M-Pesa',
    account_number: '',
    paybill_or_till: '',
    account_reference_format: 'TITHE / OFFERING',
    opening_balance: '0',
    worship_tradition: scopedTradition,
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialData && !initialData.__virtual) {
      setForm({
        account_code: initialData.account_code || '',
        account_name: initialData.account_name || '',
        account_type: initialData.account_type || 'M-Pesa Paybill',
        provider_name: initialData.provider_name || 'Safaricom M-Pesa',
        account_number: initialData.account_number || '',
        paybill_or_till: initialData.paybill_or_till || '',
        account_reference_format: initialData.account_reference_format || 'TITHE / OFFERING',
        opening_balance: String(initialData.opening_balance ?? 0),
        worship_tradition: initialData.worship_tradition || scopedTradition,
        notes: initialData.notes || '',
      });
    } else {
      setForm({
        account_code: generateChurchCode('ACC'),
        account_name: initialData?.account_name || '',
        account_type: initialData?.account_type || 'M-Pesa Paybill',
        provider_name: initialData?.provider_name || 'Safaricom M-Pesa',
        account_number: initialData?.account_number || '',
        paybill_or_till: initialData?.paybill_or_till || '',
        account_reference_format: initialData?.account_reference_format || 'TITHE / OFFERING',
        opening_balance: String(initialData?.opening_balance ?? 0),
        worship_tradition: scopedTradition,
        notes: initialData?.notes || '',
      });
    }
  }, [open, initialData, scopedTradition]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.account_name.trim()) {
      toast.error('Account or Paybill/Till name is required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        account_code: form.account_code.trim() || generateChurchCode('ACC'),
        opening_balance: Number(form.opening_balance || 0),
        is_active: true,
      };
      if (initialData?.id && !initialData.__virtual) {
        await updateRecord('accounts_church', initialData.id, payload);
        toast.success('Treasury account updated');
      } else {
        await insertRecord('accounts_church', payload);
        toast.success(`${payload.account_name} saved to Treasury`);
      }
      await onSaved();
      onClose();
    } catch (err: any) {
      toast.error(
        err?.message?.includes('accounts_church')
          ? 'Run migration 005_finance_accounts_mpesa.sql in Supabase SQL Editor first to persist custom accounts.'
          : err.message
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-4xl"
      gradient="linear-gradient(120deg, #041d29 0%, #059669 52%, #1d4ed8 100%)"
      icon={<Landmark className="w-5 h-5 text-amber-300" />}
      title={initialData && !initialData.__virtual ? 'Edit Bank Account / Paybill / Till' : 'Configure Sanctuary Account, Paybill or Buy Goods Till'}
      subtitle="Safaricom Lipa Na M-Pesa · Bank Settlement · Petty Cash Safe · Tradition Isolation"
      badge={<span className="px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-bold text-amber-200">{form.account_code}</span>}
      footer={
        <>
          <span className="text-xs text-slate-500">Opening Balance: <strong className="text-emerald-700 font-mono">{fmtKES(form.opening_balance)}</strong></span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
            <button type="submit" form="treasury-acc-form" disabled={saving} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Treasury Account'}
            </button>
          </div>
        </>
      }
    >
      <form id="treasury-acc-form" onSubmit={submit} className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
            <label className="block text-[10px] font-black text-slate-500 uppercase">Account / Collection Channel Type *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ACCOUNT_TYPES.map((t) => {
                const Icon = t.icon;
                const active = form.account_type === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setForm({ ...form, account_type: t.id })}
                    className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition ${
                      active ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500/30' : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${t.tint} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-black text-slate-900 truncate">{t.label}</p>
                      <p className="text-[9px] text-slate-400 truncate">{t.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 grid grid-cols-2 gap-2">
              {[
                { id: 'sabbath' as const, label: '🕯️ Sabbath Church Treasury' },
                { id: 'sunday' as const, label: '⛪ Sunday Church Treasury' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setForm({ ...form, worship_tradition: opt.id })}
                  className={`py-2 rounded-xl border text-xs font-black ${
                    form.worship_tradition === opt.id ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Account / Till / Paybill Label *</label>
              <input required value={form.account_name} onChange={(e) => setForm({ ...form, account_name: e.target.value })} placeholder="e.g. Sabbath Sanctuary Paybill (522522) / Till 884422" className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Bank / Provider Name</label>
              <input value={form.provider_name} onChange={(e) => setForm({ ...form, provider_name: e.target.value })} placeholder="Safaricom / KCB / Equity" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Paybill / Till / Shortcode</label>
              <input value={form.paybill_or_till} onChange={(e) => setForm({ ...form, paybill_or_till: e.target.value })} placeholder="522522 or Till 884422" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Bank Account / Wallet #</label>
              <input value={form.account_number} onChange={(e) => setForm({ ...form, account_number: e.target.value })} placeholder="1280449201" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Opening Balance (KES)</label>
              <input type="number" value={form.opening_balance} onChange={(e) => setForm({ ...form, opening_balance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-black" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Account Reference Format (for Paybill)</label>
              <input value={form.account_reference_format} onChange={(e) => setForm({ ...form, account_reference_format: e.target.value })} placeholder="e.g. TITHE / OFFERING / CAMP" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono" />
            </div>
          </div>
        </div>

        {/* Right Pane Live Paybill / Till / Account Instruction Card */}
        <div className="lg:col-span-5">
          <div className="rounded-[24px] bg-white border border-slate-200 shadow-lg overflow-hidden">
            <div className="p-4 text-white" style={{ background: 'linear-gradient(135deg, #064e3b, #059669)' }}>
              <span className="px-2 py-0.5 rounded-full bg-white/15 text-[9px] font-black uppercase">{form.account_type}</span>
              <h3 className="text-base font-black mt-1.5">{form.account_name || 'Sanctuary Treasury Account'}</h3>
              <p className="text-xl font-black font-mono text-amber-300 mt-1">{form.paybill_or_till || form.account_number || '522522'}</p>
            </div>
            <div className="p-4 space-y-2.5 text-xs">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                <p className="font-black text-[11px]">Congregation Payment Card Preview</p>
                <p>Provider: <strong>{form.provider_name || 'Safaricom M-Pesa'}</strong></p>
                <p>{form.account_type === 'M-Pesa Till' ? 'Till No:' : form.account_type === 'M-Pesa Paybill' ? 'Paybill:' : 'Account #:'}{' '}
                  <strong className="font-mono">{form.paybill_or_till || form.account_number || 'Pending'}</strong>
                </p>
                <p>Account / Ref: <strong className="font-mono">{form.account_reference_format || 'TITHE'}</strong></p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex justify-between">
                <span className="text-slate-500">Opening Balance</span>
                <strong className="font-mono text-slate-900">{fmtKES(form.opening_balance)}</strong>
              </div>
            </div>
          </div>
        </div>
      </form>
    </UltraModalShell>
  );
}

/* ───────────────────────────────────────────────────────────────────────────
   7. ULTRA M-PESA PAYBILL / BUY GOODS TILL & PAYMENT COLLECTION STUDIO
─────────────────────────────────────────────────────────────────────────── */

export function MpesaPaymentModal({
  open,
  onClose,
  accounts = [],
  onCompleted,
}: {
  open: boolean;
  onClose: () => void;
  accounts?: any[];
  onCompleted: () => Promise<void>;
}) {
  const { scopedTradition, meta } = useChurchTradition();
  const [mode, setMode] = useState<'stk' | 'direct'>('stk');
  const [channelType, setChannelType] = useState<'Paybill STK' | 'Buy Goods Till'>('Paybill STK');
  const [form, setForm] = useState({
    donor_name: '',
    phone: '',
    amount: '1000',
    giving_type: 'Tithe',
    short_code: '522522',
    account_reference: 'TITHE',
    mpesa_code: '',
    account_id: '',
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const paybillAcc = accounts.find((a) => a.account_type === 'M-Pesa Paybill');
    const tillAcc = accounts.find((a) => a.account_type === 'M-Pesa Till');
    const active = channelType === 'Buy Goods Till' ? tillAcc : paybillAcc;
    setForm((prev) => ({
      ...prev,
      short_code: active?.paybill_or_till || active?.account_number || (channelType === 'Buy Goods Till' ? '8844220' : '522522'),
      account_id: active?.id && !active.__virtual ? String(active.id) : '',
    }));
  }, [open, channelType, accounts]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(form.amount || 0);
    if (!amt || amt <= 0) {
      toast.error('Enter a valid amount');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'stk') {
        const res = await apiFetch('/api/church/mpesa/stk-push', {
          method: 'POST',
          body: JSON.stringify({
            phone: form.phone,
            amount: amt,
            giving_type: form.giving_type,
            donor_name: form.donor_name || 'Church Member',
            channel_type: channelType,
            short_code: form.short_code,
            account_reference: form.account_reference || form.giving_type,
            account_id: form.account_id ? Number(form.account_id) : null,
          }),
        });
        toast.success(res.message);
      } else {
        const code = form.mpesa_code.trim().toUpperCase() || generateChurchCode('MPESA');
        await insertRecord('tithes_offerings_church', {
          receipt_number: generateChurchCode('CH'),
          donor_name: form.donor_name.trim() || 'M-Pesa Congregation Donor',
          donor_phone: form.phone.trim() || null,
          giving_type: form.giving_type,
          amount: amt,
          payment_method: 'M-Pesa',
          mpesa_code: code,
          reference_number: `${form.short_code} · ${form.account_reference || form.giving_type}`,
          giving_date: new Date().toISOString().slice(0, 10),
          recorded_by: `Finance Desk (${channelType})`,
          worship_tradition: scopedTradition,
        });
        toast.success(`Verified ${channelType} payment (${code}) posted to ledger!`);
      }
      await onCompleted();
      onClose();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <UltraModalShell
      open={open}
      onClose={onClose}
      maxWidth="max-w-3xl"
      gradient="linear-gradient(120deg, #064e3b 0%, #059669 58%, #0284c7 100%)"
      icon={<Smartphone className="w-5 h-5 text-amber-300" />}
      title="M-Pesa Paybill, Buy Goods Till & STK Collection Studio"
      subtitle={`${meta.label} · Instant Safaricom Prompt or Confirmed Till/Paybill Slip Posting`}
      footer={
        <>
          <span className="text-xs text-slate-500">
            {channelType} <strong className="font-mono text-slate-900">{form.short_code}</strong> · <strong className="text-emerald-700 font-mono">{fmtKES(form.amount)}</strong>
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold">Cancel</button>
            <button type="submit" form="mpesa-pay-form" disabled={busy} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5">
              <ArrowUpRight className="w-4 h-4" />
              {busy ? 'Processing...' : mode === 'stk' ? `Send ${channelType} Prompt` : 'Post Verified Payment'}
            </button>
          </div>
        </>
      }
    >
      <form id="mpesa-pay-form" onSubmit={submit} className="p-5 sm:p-6 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm grid grid-cols-2 gap-2">
          {[
            { id: 'stk' as const, label: '📲 Send Live STK Prompt' },
            { id: 'direct' as const, label: '✅ Record Confirmed Paybill / Till Slip' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`py-2 px-3 rounded-xl text-xs font-black border transition ${
                mode === m.id ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {(['Paybill STK', 'Buy Goods Till'] as const).map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => setChannelType(ct)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  channelType === ct ? 'border-blue-500 bg-blue-50 text-blue-900' : 'border-slate-200 bg-slate-50 text-slate-600'
                }`}
              >
                <p className="text-xs font-black">{ct}</p>
                <p className="text-[10px] opacity-75">{ct === 'Paybill STK' ? 'CustomerPayBillOnline + Account Ref' : 'CustomerBuyGoodsOnline Direct Till'}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Safaricom Phone *</label>
              <input required={mode === 'stk'} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="0712345678" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Donor Name</label>
              <input value={form.donor_name} onChange={(e) => setForm({ ...form, donor_name: e.target.value })} placeholder="Member / Congregation Name" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Paybill / Till Shortcode</label>
              <input value={form.short_code} onChange={(e) => setForm({ ...form, short_code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-black" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Account Reference / Envelope</label>
              <input value={form.account_reference} onChange={(e) => setForm({ ...form, account_reference: e.target.value.toUpperCase() })} placeholder="TITHE / OFFERING / BUILD" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono uppercase" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Amount (KES) *</label>
              <input required type="number" min={10} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-black" />
            </div>
            {mode === 'direct' && (
              <div>
                <label className="block text-[10px] font-black text-slate-500 uppercase mb-1">Confirmed M-Pesa Receipt Code</label>
                <input value={form.mpesa_code} onChange={(e) => setForm({ ...form, mpesa_code: e.target.value.toUpperCase() })} placeholder="e.g. UB12XYZ890" className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono font-bold uppercase" />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {['Tithe', 'Offering', 'Thanksgiving', 'Building Fund', 'Missions', 'Welfare'].map((gt) => (
              <button
                key={gt}
                type="button"
                onClick={() => setForm({ ...form, giving_type: gt, account_reference: gt.toUpperCase().slice(0, 10) })}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                  form.giving_type === gt ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                }`}
              >
                {gt}
              </button>
            ))}
          </div>
        </div>
      </form>
    </UltraModalShell>
  );
}
