'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Play } from 'lucide-react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { apiFetch } from '@/lib/client-api';
import { fmtKES, fmtDate, generateChurchCode } from '@/lib/church-utils';

export default function FinancePage() {
  const [tab, setTab] = useState<'expenses' | 'welfare' | 'staff' | 'payroll'>('expenses');
  const [runningPayroll, setRunningPayroll] = useState(false);

  const handleRunPayroll = async () => {
    const payMonth = prompt('Enter payroll month (YYYY-MM):', new Date().toISOString().slice(0, 7));
    if (!payMonth) return;
    setRunningPayroll(true);
    try {
      const res = await apiFetch('/api/church/payroll', {
        method: 'POST',
        body: JSON.stringify({ pay_month: payMonth }),
      });
      toast.success(`Payroll processed for ${res.count} staff (${payMonth})`);
      setTab('payroll');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setRunningPayroll(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap gap-2 bg-white border border-slate-200 rounded-2xl p-2 shadow-sm">
          {[
            ['expenses', 'Church Expenses'],
            ['welfare', 'Benevolence & Welfare'],
            ['staff', 'Pastors & Staff Directory'],
            ['payroll', 'Payroll Ledger'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                tab === id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          onClick={handleRunPayroll}
          disabled={runningPayroll}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 shadow-sm"
        >
          <Play className="w-3.5 h-3.5" /> {runningPayroll ? 'Running...' : 'Run Monthly Payroll'}
        </button>
      </div>

      {tab === 'expenses' && (
        <ChurchCrudModule
          title="Church Operating Expenses"
          subtitle="Track utilities, ministry budgets, missions outreach, sound/media, and maintenance vouchers"
          table="expenses_church"
          searchKeys={['voucher_number', 'category', 'description', 'payee']}
          filterField={{
            key: 'category',
            label: 'Category',
            options: ['Utilities', 'Ministry Support', 'Maintenance', 'Missions', 'Sound/Media', 'Stationery', 'Transport', 'Hospitality'],
          }}
          beforeInsert={(rec) => ({
            ...rec,
            voucher_number: rec.voucher_number || generateChurchCode('VCH'),
          })}
          kpiCards={(rows) => [
            { label: 'Total Expenses', value: fmtKES(rows.reduce((s, r) => s + Number(r.amount || 0), 0)), accent: 'text-rose-600' },
            { label: 'Vouchers Count', value: rows.length, accent: 'text-indigo-600' },
            { label: 'Approved / Paid', value: rows.filter((r) => r.status !== 'Pending').length, accent: 'text-emerald-600' },
            { label: 'Pending Approval', value: rows.filter((r) => r.status === 'Pending').length, accent: 'text-amber-600' },
          ]}
          columns={[
            { key: 'voucher_number', label: 'Voucher #' },
            { key: 'expense_date', label: 'Date', render: (r) => fmtDate(r.expense_date) },
            { key: 'category', label: 'Category' },
            { key: 'description', label: 'Description', render: (r) => <span className="font-semibold text-slate-900">{r.description}</span> },
            { key: 'payee', label: 'Payee' },
            { key: 'amount', label: 'Amount', render: (r) => <span className="font-bold text-rose-600">{fmtKES(r.amount)}</span> },
            { key: 'status', label: 'Status' },
          ]}
          fields={[
            { name: 'voucher_number', label: 'Voucher # (auto if blank)' },
            { name: 'category', label: 'Category', type: 'select', options: ['Utilities', 'Ministry Support', 'Maintenance', 'Missions', 'Sound/Media', 'Stationery', 'Transport', 'Hospitality'], defaultValue: 'Utilities', required: true },
            { name: 'description', label: 'Expense Description', required: true, colSpan: 2 },
            { name: 'payee', label: 'Payee / Vendor' },
            { name: 'amount', label: 'Amount (KES)', type: 'number', required: true },
            { name: 'payment_method', label: 'Method', type: 'select', options: ['M-Pesa', 'Cash', 'Bank Transfer', 'Cheque'], defaultValue: 'M-Pesa' },
            { name: 'expense_date', label: 'Expense Date', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'approved_by', label: 'Approved By' },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Paid'], defaultValue: 'Approved' },
          ]}
        />
      )}

      {tab === 'welfare' && (
        <ChurchCrudModule
          title="Benevolence & Welfare Support"
          subtitle="Manage medical aid, bereavement support, food relief, and tuition benevolence cases"
          table="welfare_benevolence_church"
          searchKeys={['case_number', 'beneficiary_name', 'support_type']}
          filterField={{ key: 'status', label: 'Status', options: ['Pending', 'Approved', 'Disbursed', 'Declined'] }}
          beforeInsert={(rec) => ({
            ...rec,
            case_number: rec.case_number || generateChurchCode('WLF'),
          })}
          columns={[
            { key: 'case_number', label: 'Case #' },
            { key: 'beneficiary_name', label: 'Beneficiary', render: (r) => <span className="font-bold text-slate-900">{r.beneficiary_name}</span> },
            { key: 'support_type', label: 'Support Type' },
            { key: 'amount_requested', label: 'Requested', render: (r) => fmtKES(r.amount_requested) },
            { key: 'amount_disbursed', label: 'Disbursed', render: (r) => <span className="font-bold text-emerald-600">{fmtKES(r.amount_disbursed)}</span> },
            { key: 'status', label: 'Status' },
          ]}
          fields={[
            { name: 'case_number', label: 'Case # (auto if blank)' },
            { name: 'beneficiary_name', label: 'Beneficiary Name', required: true },
            { name: 'beneficiary_phone', label: 'Phone' },
            { name: 'support_type', label: 'Support Type', type: 'select', options: ['Medical', 'Bereavement', 'School Fees', 'Food/Rent', 'Business Grant', 'Disaster Relief'], defaultValue: 'Medical', required: true },
            { name: 'amount_requested', label: 'Amount Requested (KES)', type: 'number', defaultValue: 0 },
            { name: 'amount_disbursed', label: 'Amount Disbursed (KES)', type: 'number', defaultValue: 0 },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Disbursed', 'Declined'], defaultValue: 'Pending' },
            { name: 'disbursement_date', label: 'Disbursement Date', type: 'date' },
            { name: 'notes', label: 'Case Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}

      {tab === 'staff' && (
        <ChurchCrudModule
          title="Clergy & Church Staff Directory"
          subtitle="Manage pastors, administrators, worship directors, and support staff salary details"
          table="staff_church"
          searchKeys={['staff_code', 'full_name', 'role_title', 'department']}
          beforeInsert={(rec) => ({
            ...rec,
            staff_code: rec.staff_code || generateChurchCode('STF'),
          })}
          columns={[
            { key: 'staff_code', label: 'Code' },
            { key: 'full_name', label: 'Full Name', render: (r) => <span className="font-bold text-slate-900">{r.full_name}</span> },
            { key: 'role_title', label: 'Title' },
            { key: 'department', label: 'Department' },
            { key: 'phone', label: 'Phone' },
            { key: 'basic_salary', label: 'Basic Salary', render: (r) => fmtKES(r.basic_salary) },
          ]}
          fields={[
            { name: 'staff_code', label: 'Staff Code (auto if blank)' },
            { name: 'full_name', label: 'Full Name', required: true },
            { name: 'role_title', label: 'Role / Title', required: true, placeholder: 'Associate Pastor' },
            { name: 'department', label: 'Department', defaultValue: 'Pastoral' },
            { name: 'phone', label: 'Phone' },
            { name: 'email', label: 'Email' },
            { name: 'kra_pin', label: 'KRA PIN' },
            { name: 'bank_name', label: 'Bank Name' },
            { name: 'bank_account', label: 'Bank Account' },
            { name: 'basic_salary', label: 'Basic Salary (KES)', type: 'number', defaultValue: 0, required: true },
            { name: 'housing_allowance', label: 'Housing Allowance (KES)', type: 'number', defaultValue: 0 },
            { name: 'transport_allowance', label: 'Transport Allowance (KES)', type: 'number', defaultValue: 0 },
          ]}
        />
      )}

      {tab === 'payroll' && (
        <ChurchCrudModule
          title="Church Payroll Ledger"
          subtitle="Automated PAYE, SHIF, NSSF, and Net Pay records (click Run Monthly Payroll above)"
          table="payroll_church"
          searchKeys={['staff_name', 'pay_month', 'payment_status']}
          readOnly
          columns={[
            { key: 'pay_month', label: 'Month' },
            { key: 'staff_name', label: 'Staff Name', render: (r) => <span className="font-bold text-slate-900">{r.staff_name}</span> },
            { key: 'gross_pay', label: 'Gross Pay', render: (r) => fmtKES(r.gross_pay) },
            { key: 'paye_tax', label: 'PAYE', render: (r) => fmtKES(r.paye_tax) },
            { key: 'nhif_shif', label: 'SHIF', render: (r) => fmtKES(r.nhif_shif) },
            { key: 'nssf', label: 'NSSF', render: (r) => fmtKES(r.nssf) },
            { key: 'net_pay', label: 'Net Pay', render: (r) => <span className="font-bold text-emerald-600">{fmtKES(r.net_pay)}</span> },
            { key: 'payment_status', label: 'Status' },
          ]}
          fields={[]}
        />
      )}
    </div>
  );
}
