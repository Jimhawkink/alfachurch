'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtKES, fmtDate, generateChurchCode } from '@/lib/church-utils';

export default function PledgesPage() {
  const [tab, setTab] = useState<'pledges' | 'payments'>('pledges');

  return (
    <div className="space-y-4">
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 w-fit shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-wrap gap-1.5 no-print">
        <button
          onClick={() => setTab('pledges')}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
            tab === 'pledges' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
          }`}
        >
          🏛️ Campaign Pledges
        </button>
        <button
          onClick={() => setTab('payments')}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
            tab === 'payments' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
          }`}
        >
          💳 Pledge Installments
        </button>
      </div>

      {tab === 'pledges' ? (
        <ChurchCrudModule
          title="Pledges & Building Fund Campaigns"
          subtitle="Track sanctuary building pledges, harvest commitments, and fulfillment progress"
          table="pledges_church"
          searchKeys={['pledge_code', 'campaign_name', 'pledger_name', 'pledger_phone']}
          filterField={{
            key: 'status',
            label: 'Status',
            options: ['Active', 'Partial', 'Fulfilled', 'Cancelled'],
          }}
          beforeInsert={(rec) => ({
            ...rec,
            pledge_code: rec.pledge_code || generateChurchCode('PLG'),
          })}
          kpiCards={(rows) => {
            const pledged = rows.reduce((s, r) => s + Number(r.pledged_amount || 0), 0);
            const paid = rows.reduce((s, r) => s + Number(r.paid_amount || 0), 0);
            return [
              { label: 'Total Pledged', value: fmtKES(pledged), accent: 'text-indigo-600' },
              { label: 'Total Collected', value: fmtKES(paid), accent: 'text-emerald-600' },
              { label: 'Balance Pending', value: fmtKES(Math.max(0, pledged - paid)), accent: 'text-amber-600' },
              { label: 'Fulfilled Pledges', value: rows.filter((r) => r.status === 'Fulfilled').length, accent: 'text-violet-600' },
            ];
          }}
          columns={[
            { key: 'pledge_code', label: 'Code' },
            { key: 'campaign_name', label: 'Campaign' },
            { key: 'pledger_name', label: 'Member / Pledger', render: (r) => <span className="font-bold text-slate-900">{r.pledger_name}</span> },
            { key: 'pledged_amount', label: 'Pledged', render: (r) => fmtKES(r.pledged_amount) },
            { key: 'paid_amount', label: 'Paid', render: (r) => <span className="text-emerald-600 font-bold">{fmtKES(r.paid_amount)}</span> },
            { key: 'due_date', label: 'Due Date', render: (r) => fmtDate(r.due_date) },
            {
              key: 'status',
              label: 'Status',
              render: (r) => (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  r.status === 'Fulfilled' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {r.status}
                </span>
              ),
            },
          ]}
          fields={[
            { name: 'pledge_code', label: 'Pledge Code (auto if blank)' },
            { name: 'campaign_name', label: 'Campaign Name', required: true, defaultValue: 'Sanctuary Building Fund 2026' },
            { name: 'pledger_name', label: 'Pledger Full Name', required: true },
            { name: 'pledger_phone', label: 'Phone Number' },
            { name: 'pledged_amount', label: 'Pledged Amount (KES)', type: 'number', required: true },
            { name: 'paid_amount', label: 'Initial Deposit Paid (KES)', type: 'number', defaultValue: 0 },
            { name: 'due_date', label: 'Target Completion Date', type: 'date' },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Partial', 'Fulfilled', 'Cancelled'], defaultValue: 'Active' },
            { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title="Pledge Installment Payments"
          subtitle="Record pledge installments — automatically updates the parent pledge balance"
          table="pledge_payments_church"
          searchKeys={['receipt_number', 'mpesa_code', 'payment_method']}
          beforeInsert={(rec) => ({
            ...rec,
            receipt_number: rec.receipt_number || generateChurchCode('PLP'),
          })}
          columns={[
            { key: 'pledge_id', label: 'Pledge ID' },
            { key: 'receipt_number', label: 'Receipt #' },
            { key: 'amount', label: 'Amount', render: (r) => <span className="font-bold text-emerald-600">{fmtKES(r.amount)}</span> },
            { key: 'payment_method', label: 'Method' },
            { key: 'mpesa_code', label: 'M-Pesa Ref' },
            { key: 'payment_date', label: 'Date', render: (r) => fmtDate(r.payment_date) },
          ]}
          fields={[
            { name: 'pledge_id', label: 'Pledge ID', type: 'number', required: true },
            { name: 'amount', label: 'Installment Amount (KES)', type: 'number', required: true },
            { name: 'payment_method', label: 'Payment Method', type: 'select', options: ['M-Pesa', 'Cash', 'Bank Transfer', 'Cheque'], defaultValue: 'M-Pesa' },
            { name: 'mpesa_code', label: 'M-Pesa / Reference Code' },
            { name: 'receipt_number', label: 'Receipt # (auto if blank)' },
            { name: 'payment_date', label: 'Payment Date', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
          ]}
        />
      )}
    </div>
  );
}
