'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { Smartphone, X } from 'lucide-react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { apiFetch } from '@/lib/client-api';
import { fmtKES, fmtDate, generateChurchCode } from '@/lib/church-utils';

export default function GivingPage() {
  const [tab, setTab] = useState<'tithes' | 'funds'>('tithes');
  const [stkOpen, setStkOpen] = useState(false);
  const [stkForm, setStkForm] = useState({ phone: '', amount: '1000', giving_type: 'Tithe', donor_name: '' });
  const [sendingStk, setSendingStk] = useState(false);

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-2 shadow-sm">
          <button
            onClick={() => setTab('tithes')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'tithes' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tithes, Offerings &amp; Seeds
          </button>
          <button
            onClick={() => setTab('funds')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              tab === 'funds' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Giving Funds &amp; Accounts
          </button>
        </div>

        <button
          onClick={() => setStkOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-sm"
        >
          <Smartphone className="w-4 h-4" /> Send M-Pesa STK Prompt
        </button>
      </div>

      {tab === 'tithes' ? (
        <ChurchCrudModule
          title="Tithes, Offerings & Giving Ledger"
          subtitle="Record M-Pesa, Cash, Bank, and Cheque giving with instant receipt numbers"
          table="tithes_offerings_church"
          searchKeys={['receipt_number', 'donor_name', 'donor_phone', 'giving_type', 'mpesa_code']}
          filterField={{
            key: 'giving_type',
            label: 'Giving Type',
            options: ['Tithe', 'Offering', 'Thanksgiving', 'Missions', 'Building Fund', 'Seed', 'Welfare', 'First Fruit'],
          }}
          beforeInsert={(rec) => ({
            ...rec,
            receipt_number: rec.receipt_number || generateChurchCode('CH'),
          })}
          kpiCards={(rows) => [
            { label: 'Total Recorded', value: fmtKES(rows.reduce((s, r) => s + Number(r.amount || 0), 0)), accent: 'text-emerald-600' },
            { label: 'Tithes', value: fmtKES(rows.filter((r) => r.giving_type === 'Tithe').reduce((s, r) => s + Number(r.amount || 0), 0)), accent: 'text-indigo-600' },
            { label: 'Offerings', value: fmtKES(rows.filter((r) => r.giving_type === 'Offering').reduce((s, r) => s + Number(r.amount || 0), 0)), accent: 'text-violet-600' },
            { label: 'Building / Missions', value: fmtKES(rows.filter((r) => ['Building Fund', 'Missions'].includes(r.giving_type)).reduce((s, r) => s + Number(r.amount || 0), 0)), accent: 'text-amber-600' },
          ]}
          columns={[
            { key: 'receipt_number', label: 'Receipt #' },
            { key: 'giving_date', label: 'Date', render: (r) => fmtDate(r.giving_date) },
            { key: 'donor_name', label: 'Donor / Congregation', render: (r) => <span className="font-bold text-slate-900">{r.donor_name}</span> },
            { key: 'giving_type', label: 'Category' },
            { key: 'payment_method', label: 'Method' },
            { key: 'mpesa_code', label: 'Ref / M-Pesa' },
            { key: 'amount', label: 'Amount', render: (r) => <span className="font-extrabold text-emerald-600">{fmtKES(r.amount)}</span> },
          ]}
          fields={[
            { name: 'receipt_number', label: 'Receipt Number (auto if blank)' },
            { name: 'donor_name', label: 'Donor / Member Name', required: true, defaultValue: 'Anonymous / Congregation' },
            { name: 'donor_phone', label: 'Donor Phone' },
            { name: 'giving_type', label: 'Giving Type', type: 'select', options: ['Tithe', 'Offering', 'Thanksgiving', 'Missions', 'Building Fund', 'Seed', 'Welfare', 'First Fruit'], defaultValue: 'Tithe', required: true },
            { name: 'amount', label: 'Amount (KES)', type: 'number', required: true },
            { name: 'payment_method', label: 'Payment Method', type: 'select', options: ['M-Pesa', 'Cash', 'Bank Transfer', 'Cheque', 'Card'], defaultValue: 'M-Pesa', required: true },
            { name: 'mpesa_code', label: 'M-Pesa / Transaction Code' },
            { name: 'service_name', label: 'Service', defaultValue: 'Sunday Main Service' },
            { name: 'giving_date', label: 'Giving Date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'recorded_by', label: 'Recorded By' },
            { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title="Church Giving Funds & Vote Heads"
          subtitle="Configure designated church accounts and annual financial targets"
          table="giving_funds_church"
          searchKeys={['fund_code', 'fund_name', 'description']}
          beforeInsert={(rec) => ({
            ...rec,
            fund_code: rec.fund_code || generateChurchCode('FND'),
          })}
          columns={[
            { key: 'fund_code', label: 'Fund Code' },
            { key: 'fund_name', label: 'Fund Name', render: (r) => <span className="font-bold text-slate-900">{r.fund_name}</span> },
            { key: 'target_amount', label: 'Annual Target', render: (r) => fmtKES(r.target_amount) },
            { key: 'description', label: 'Purpose' },
          ]}
          fields={[
            { name: 'fund_code', label: 'Fund Code (auto if blank)' },
            { name: 'fund_name', label: 'Fund Name', required: true },
            { name: 'target_amount', label: 'Target Amount (KES)', type: 'number', defaultValue: 0 },
            { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}

      {/* M-Pesa STK Push Modal */}
      {stkOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-600" /> M-Pesa Giving Prompt
              </h3>
              <button onClick={() => setStkOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleStkPush} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Donor Name</label>
                <input
                  value={stkForm.donor_name}
                  onChange={(e) => setStkForm({ ...stkForm, donor_name: e.target.value })}
                  placeholder="Optional member name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">M-Pesa Phone *</label>
                <input
                  required
                  value={stkForm.phone}
                  onChange={(e) => setStkForm({ ...stkForm, phone: e.target.value })}
                  placeholder="0712345678"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Giving Category</label>
                <select
                  value={stkForm.giving_type}
                  onChange={(e) => setStkForm({ ...stkForm, giving_type: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                >
                  <option>Tithe</option>
                  <option>Offering</option>
                  <option>Building Fund</option>
                  <option>Missions</option>
                  <option>Thanksgiving</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Amount (KES) *</label>
                <input
                  type="number"
                  required
                  min={10}
                  value={stkForm.amount}
                  onChange={(e) => setStkForm({ ...stkForm, amount: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={sendingStk}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700"
              >
                {sendingStk ? 'Sending Prompt...' : 'Send M-Pesa STK Push'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
