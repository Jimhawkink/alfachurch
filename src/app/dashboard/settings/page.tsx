'use client';

import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Save } from 'lucide-react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fetchTable, updateRecord } from '@/lib/client-api';
import { generateChurchCode } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';

export default function SettingsPage() {
  const [details, setDetails] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const { setTradition } = useChurchTradition();

  useEffect(() => {
    fetchTable('details_church', 1)
      .then((rows) => {
        if (rows[0]) setDetails(rows[0]);
      })
      .catch(() => {});
  }, []);

  const saveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!details?.id) return;
    setSaving(true);
    try {
      await updateRecord('details_church', details.id, {
        church_name: details.church_name,
        motto: details.motto,
        denomination: details.denomination,
        worship_tradition: details.worship_tradition || 'sabbath',
        senior_pastor: details.senior_pastor,
        phone: details.phone,
        email: details.email,
        address: details.address,
        mpesa_paybill: details.mpesa_paybill,
        mpesa_account_prefix: details.mpesa_account_prefix,
      });
      if (details.worship_tradition === 'sabbath' || details.worship_tradition === 'sunday') {
        setTradition(details.worship_tradition);
      }
      toast.success('Church profile & default worship tradition saved');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white/90 backdrop-blur-xl border border-white/95 rounded-[22px] p-6 shadow-[0_4px_24px_rgba(20,50,120,0.06)]">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-lg font-black text-slate-900 tracking-tight">Church Profile &amp; System Backup</h1>
            <p className="text-xs font-medium text-slate-500">Configure sanctuary identity, Sabbath/Sunday default tradition, M-Pesa Paybill, and download full _Church JSON backups</p>
          </div>
          <a
            href="/api/church/backup"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
          >
            <Download className="w-4 h-4" /> Download Full _Church Backup
          </a>
        </div>

        {details ? (
          <form onSubmit={saveDetails} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              ['church_name', 'Church Name'],
              ['motto', 'Motto / Vision'],
              ['denomination', 'Denomination'],
              ['senior_pastor', 'Senior Pastor'],
              ['phone', 'Official Phone'],
              ['email', 'Official Email'],
              ['address', 'Physical / Postal Address'],
              ['mpesa_paybill', 'M-Pesa Paybill / Till'],
              ['mpesa_account_prefix', 'M-Pesa Account Prefix'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
                <input
                  value={details[key] ?? ''}
                  onChange={(e) => setDetails({ ...details, [key]: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            ))}
            <div className="sm:col-span-2 p-4 rounded-2xl bg-[#f5f8fd] border border-blue-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black text-slate-900">Primary Sanctuary Worship Tradition</p>
                <p className="text-[11px] text-slate-500">Sets default Sabbath (Saturday) or Sunday sanctuary calendar across web &amp; mobile</p>
              </div>
              <div className="flex gap-2">
                {[
                  { id: 'sabbath', label: '🕯️ Sabbath Church (Saturday)', cls: 'bg-emerald-600 text-white' },
                  { id: 'sunday', label: '⛪ Sunday Church (Sunday)', cls: 'bg-blue-600 text-white' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDetails({ ...details, worship_tradition: opt.id })}
                    className={`px-3.5 py-2 rounded-xl text-xs font-black border transition ${
                      (details.worship_tradition || 'sabbath') === opt.id
                        ? `${opt.cls} border-transparent shadow-sm`
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700"
              >
                <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-slate-400">Run 001_alpha_church_schema.sql in Supabase to initialize details_Church.</p>
        )}
      </div>

      <ChurchCrudModule
        title="Church Branches & Campuses"
        subtitle="Manage Sabbath & Sunday satellite sanctuaries, campuses, and pastors-in-charge"
        table="branches_church"
        searchKeys={['branch_code', 'branch_name', 'pastor_in_charge', 'location', 'worship_tradition']}
        beforeInsert={(rec) => ({
          ...rec,
          branch_code: rec.branch_code || generateChurchCode('BR'),
          worship_day: rec.worship_tradition === 'sunday' ? 'Sunday' : 'Saturday',
        })}
        columns={[
          { key: 'branch_code', label: 'Code' },
          { key: 'branch_name', label: 'Branch Name', render: (r) => <span className="font-bold text-slate-900">{r.branch_name}</span> },
          {
            key: 'worship_tradition',
            label: 'Tradition',
            render: (r) => (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                r.worship_tradition === 'sunday' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
              }`}>
                {r.worship_tradition === 'sunday' ? 'Sunday' : 'Sabbath'}
              </span>
            ),
          },
          { key: 'pastor_in_charge', label: 'Pastor In Charge' },
          { key: 'phone', label: 'Phone' },
          { key: 'location', label: 'Location' },
        ]}
        fields={[
          { name: 'branch_code', label: 'Branch Code (auto if blank)' },
          { name: 'branch_name', label: 'Branch Name', required: true },
          {
            name: 'worship_tradition',
            label: 'Worship Tradition',
            type: 'select',
            options: [
              { value: 'sabbath', label: 'Sabbath Church (Saturday)' },
              { value: 'sunday', label: 'Sunday Church (Sunday)' },
            ],
            defaultValue: 'sabbath',
          },
          { name: 'pastor_in_charge', label: 'Pastor In Charge' },
          { name: 'phone', label: 'Phone' },
          { name: 'email', label: 'Email' },
          { name: 'location', label: 'Location' },
          { name: 'is_main', label: 'Main Sanctuary', type: 'checkbox', defaultValue: false },
        ]}
      />
    </div>
  );
}
