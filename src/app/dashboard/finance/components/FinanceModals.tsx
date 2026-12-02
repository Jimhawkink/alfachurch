'use client';

import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  X, Receipt, HeartHandshake, UserCheck, Play, Printer, FileText, CheckCircle2,
} from 'lucide-react';
import { apiFetch, insertRecord, updateRecord } from '@/lib/client-api';
import { fmtKES, fmtDate, generateChurchCode, calculateKenyaPayroll } from '@/lib/church-utils';

export function ExpenseVoucherModal({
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
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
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
    } else {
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
    }
  }, [open, initialData]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        voucher_number: form.voucher_number.trim() || generateChurchCode('VCH'),
        amount: Number(form.amount),
      };
      if (initialData?.id) {
        await updateRecord('expenses_church', initialData.id, payload);
        toast.success('Expense voucher updated');
      } else {
        await insertRecord('expenses_church', payload);
        toast.success(`Voucher ${payload.voucher_number} recorded`);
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
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white/80 shadow-2xl w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(120deg, #071b45 0%, #7c3aed 55%, #ec4899 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-black">{initialData ? 'Edit Expense Voucher' : 'New Church Expense Voucher'}</h2>
              <p className="text-[11px] text-purple-100 font-mono">{form.voucher_number}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={submit} className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Voucher Number</label>
            <input value={form.voucher_number} onChange={(e) => setForm({ ...form, voucher_number: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono font-bold bg-slate-50" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Expense Category *</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white font-semibold">
              {['Utilities', 'Ministry Support', 'Maintenance', 'Missions', 'Sound/Media', 'Stationery', 'Transport', 'Hospitality', 'Construction'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Description / Purpose *</label>
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Sanctuary Electricity Bill / Sound System Cables" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Payee / Supplier</label>
            <input value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} placeholder="Kenya Power / Vendor Name" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Amount (KES) *</label>
            <input type="number" required min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Payment Method</label>
            <select value={form.payment_method} onChange={(e) => setForm({ ...form, payment_method: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              {['M-Pesa', 'Cash', 'Bank Transfer', 'Cheque'].map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Reference / M-Pesa Code</label>
            <input value={form.reference_number} onChange={(e) => setForm({ ...form, reference_number: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Expense Date *</label>
            <input type="date" required value={form.expense_date} onChange={(e) => setForm({ ...form, expense_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Approval Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white font-semibold">
              {['Pending', 'Approved', 'Paid'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Approved By</label>
            <input value={form.approved_by} onChange={(e) => setForm({ ...form, approved_by: e.target.value })} placeholder="Deaconess Martha Chebet / Finance Board" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-white text-xs font-black" style={{ background: 'linear-gradient(95deg, #2563eb 0%, #059669 100%)' }}>
              {saving ? 'Saving...' : initialData ? 'Update Voucher' : 'Save Expense Voucher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function WelfareCaseModal({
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
        amount_requested: '0',
        amount_disbursed: '0',
        status: 'Pending',
        disbursement_date: '',
        approved_by: '',
        notes: '',
      });
    }
  }, [open, initialData]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        case_number: form.case_number || generateChurchCode('WLF'),
        amount_requested: Number(form.amount_requested || 0),
        amount_disbursed: Number(form.amount_disbursed || 0),
        disbursement_date: form.disbursement_date || null,
      };
      if (initialData?.id) {
        await updateRecord('welfare_benevolence_church', initialData.id, payload);
        toast.success('Welfare case updated');
      } else {
        await insertRecord('welfare_benevolence_church', payload);
        toast.success('Benevolence case logged');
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
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white/80 shadow-2xl w-full max-w-xl overflow-hidden max-h-[92vh] flex flex-col">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(120deg, #041d29 0%, #059669 65%, #14b8a6 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-black">{initialData ? 'Edit Benevolence Case' : 'Benevolence & Compassion Support'}</h2>
              <p className="text-[11px] text-emerald-100 font-mono">{form.case_number}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={submit} className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Beneficiary Name *</label>
            <input required value={form.beneficiary_name} onChange={(e) => setForm({ ...form, beneficiary_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Phone</label>
            <input value={form.beneficiary_phone} onChange={(e) => setForm({ ...form, beneficiary_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Support Type</label>
            <select value={form.support_type} onChange={(e) => setForm({ ...form, support_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white">
              {['Medical', 'Bereavement', 'School Fees', 'Food/Rent', 'Business Grant', 'Disaster Relief'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white font-semibold">
              {['Pending', 'Approved', 'Disbursed', 'Declined'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Requested (KES)</label>
            <input type="number" min={0} value={form.amount_requested} onChange={(e) => setForm({ ...form, amount_requested: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Disbursed (KES)</label>
            <input type="number" min={0} value={form.amount_disbursed} onChange={(e) => setForm({ ...form, amount_disbursed: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold text-emerald-700" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Disbursement Date</label>
            <input type="date" value={form.disbursement_date} onChange={(e) => setForm({ ...form, disbursement_date: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Approved By</label>
            <input value={form.approved_by} onChange={(e) => setForm({ ...form, approved_by: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Case Notes</label>
            <textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black">
              {saving ? 'Saving...' : 'Save Welfare Case'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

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

  if (!open) return null;

  const gross = Number(form.basic_salary || 0) + Number(form.housing_allowance || 0) + Number(form.transport_allowance || 0);
  const calc = calculateKenyaPayroll(gross);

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
        toast.success('Staff record updated');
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
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] border border-white/80 shadow-2xl w-full max-w-3xl overflow-hidden max-h-[92vh] flex flex-col">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{ background: 'linear-gradient(120deg, #071b45 0%, #2563eb 55%, #059669 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <UserCheck className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-black">{initialData ? 'Edit Clergy / Staff' : 'Add Clergy or Church Staff'}</h2>
              <p className="text-[11px] text-emerald-100">Live Net Pay Estimate: <strong className="text-amber-300">{fmtKES(calc.net_pay)}</strong></p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"><X className="w-4 h-4" /></button>
        </div>

        <form onSubmit={submit} className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Staff Code</label>
            <input value={form.staff_code} onChange={(e) => setForm({ ...form, staff_code: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Full Name *</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Role / Title *</label>
            <input required value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} placeholder="Senior Pastor / Caretaker" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Department</label>
            <select value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white">
              {['Pastoral', 'Administration', 'Worship & Media', 'Maintenance & Security', 'Missions', 'Youth & Kids'].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">KRA PIN</label>
            <input value={form.kra_pin} onChange={(e) => setForm({ ...form, kra_pin: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bank Name</label>
            <input value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} placeholder="KCB / Equity" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Bank Account</label>
            <input value={form.bank_account} onChange={(e) => setForm({ ...form, bank_account: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">M-Pesa Pay Phone</label>
            <input value={form.mpesa_phone} onChange={(e) => setForm({ ...form, mpesa_phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Basic Salary (KES) *</label>
            <input type="number" required min={0} value={form.basic_salary} onChange={(e) => setForm({ ...form, basic_salary: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Housing Allowance</label>
            <input type="number" min={0} value={form.housing_allowance} onChange={(e) => setForm({ ...form, housing_allowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Transport Allowance</label>
            <input type="number" min={0} value={form.transport_allowance} onChange={(e) => setForm({ ...form, transport_allowance: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs" />
          </div>

          <div className="sm:col-span-3 p-3.5 rounded-2xl bg-[#f5f8fd] border border-blue-100 grid grid-cols-5 gap-2 text-center text-xs">
            <div><span className="text-[10px] text-slate-400 block">GROSS</span><strong className="text-slate-900">{fmtKES(gross)}</strong></div>
            <div><span className="text-[10px] text-slate-400 block">PAYE</span><strong className="text-rose-600">{fmtKES(calc.paye)}</strong></div>
            <div><span className="text-[10px] text-slate-400 block">SHIF</span><strong className="text-amber-600">{fmtKES(calc.nhif_shif)}</strong></div>
            <div><span className="text-[10px] text-slate-400 block">NSSF</span><strong className="text-indigo-600">{fmtKES(calc.nssf)}</strong></div>
            <div><span className="text-[10px] text-slate-400 block">NET PAY</span><strong className="text-emerald-600">{fmtKES(calc.net_pay)}</strong></div>
          </div>

          <div className="sm:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl text-white text-xs font-black" style={{ background: 'linear-gradient(95deg, #2563eb 0%, #059669 100%)' }}>
              {saving ? 'Saving...' : 'Save Staff Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function RunPayrollModal({
  open,
  onClose,
  staffCount,
  estimatedGross,
  onProcessed,
}: {
  open: boolean;
  onClose: () => void;
  staffCount: number;
  estimatedGross: number;
  onProcessed: () => Promise<void>;
}) {
  const [payMonth, setPayMonth] = useState(new Date().toISOString().slice(0, 7));
  const [running, setRunning] = useState(false);

  if (!open) return null;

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
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] p-6 max-w-md w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2"><Play className="w-5 h-5 text-indigo-600" /> Run Monthly Church Payroll</h3>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 rounded-2xl bg-[#f5f8fd] border border-blue-100 space-y-1 text-xs">
          <p>Active Clergy &amp; Staff: <strong className="text-blue-700">{staffCount}</strong></p>
          <p>Estimated Monthly Gross: <strong className="text-emerald-700">{fmtKES(estimatedGross)}</strong></p>
          <p className="text-[11px] text-slate-500">Automatically computes Kenya PAYE, SHIF (2.75%), and NSSF deductions.</p>
        </div>
        <form onSubmit={handleRun} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Payroll Month (YYYY-MM)</label>
            <input type="month" required value={payMonth} onChange={(e) => setPayMonth(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Cancel</button>
            <button type="submit" disabled={running} className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> {running ? 'Processing...' : 'Approve & Generate Payslips'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PayslipModal({ row, onClose }: { row: any | null; onClose: () => void }) {
  if (!row) return null;
  const totalDed = Number(row.paye_tax || 0) + Number(row.nhif_shif || 0) + Number(row.nssf || 0) + Number(row.other_deductions || 0);

  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] p-6 max-w-lg w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-amber-300 flex items-center justify-center font-black">✝</div>
            <div>
              <h3 className="text-sm font-black text-slate-900">ALPHA GRACE SANCTUARY PAYSLIP</h3>
              <p className="text-[11px] text-slate-500">Period: {row.pay_month} · {row.payment_method}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 no-print"><X className="w-4 h-4" /></button>
        </div>

        <div className="space-y-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 flex justify-between">
            <span>Employee: <strong className="text-slate-900">{row.staff_name}</strong></span>
            <span>Status: <strong className="text-emerald-700">{row.payment_status}</strong></span>
          </div>
          <div className="border border-slate-200 rounded-xl divide-y divide-slate-100">
            <div className="flex justify-between px-4 py-2"><span>Basic Salary</span><strong>{fmtKES(row.basic_salary)}</strong></div>
            <div className="flex justify-between px-4 py-2"><span>Allowances</span><strong>{fmtKES(row.allowances)}</strong></div>
            <div className="flex justify-between px-4 py-2 bg-blue-50/60 font-bold"><span>Gross Pay</span><span>{fmtKES(row.gross_pay)}</span></div>
            <div className="flex justify-between px-4 py-2 text-rose-600"><span>PAYE Tax</span><span>- {fmtKES(row.paye_tax)}</span></div>
            <div className="flex justify-between px-4 py-2 text-rose-600"><span>SHIF / NHIF</span><span>- {fmtKES(row.nhif_shif)}</span></div>
            <div className="flex justify-between px-4 py-2 text-rose-600"><span>NSSF</span><span>- {fmtKES(row.nssf)}</span></div>
            <div className="flex justify-between px-4 py-2 bg-emerald-50 font-black text-sm text-emerald-800">
              <span>NET PAY (Total Deductions: {fmtKES(totalDed)})</span>
              <span>{fmtKES(row.net_pay)}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 no-print">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Close</button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Printer className="w-3.5 h-3.5" /> Print Payslip
          </button>
        </div>
      </div>
    </div>
  );
}

export function VoucherPrintModal({ row, onClose }: { row: any | null; onClose: () => void }) {
  if (!row) return null;
  return (
    <div className="fixed inset-0 z-[120] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[26px] p-6 max-w-lg w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-black text-slate-900">PAYMENT VOUCHER · {row.voucher_number}</h3>
              <p className="text-[11px] text-slate-500">Alpha Grace Sanctuary · {fmtDate(row.expense_date)}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-slate-100 no-print"><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Payee</span><strong>{row.payee || '—'}</strong></div>
          <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Category</span><strong>{row.category}</strong></div>
          <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Description</span><strong>{row.description}</strong></div>
          <div className="flex justify-between py-1.5 border-b border-slate-100"><span className="text-slate-500">Method / Ref</span><strong>{row.payment_method} {row.reference_number ? `(${row.reference_number})` : ''}</strong></div>
          <div className="flex justify-between py-2.5 px-3 rounded-xl bg-rose-50 text-rose-800 font-black text-sm"><span>Amount Disbursed</span><span>{fmtKES(row.amount)}</span></div>
          <div className="grid grid-cols-3 gap-2 pt-4 text-[10px] text-slate-500 text-center">
            <div className="border-t border-slate-300 pt-1">Prepared By</div>
            <div className="border-t border-slate-300 pt-1">Approved ({row.approved_by || 'Treasurer'})</div>
            <div className="border-t border-slate-300 pt-1">Receiver Signature</div>
          </div>
        </div>
        <div className="flex justify-end gap-2 no-print">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold">Close</button>
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold">
            <Printer className="w-3.5 h-3.5" /> Print Voucher
          </button>
        </div>
      </div>
    </div>
  );
}
