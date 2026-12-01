'use client';

import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Download, Save } from 'lucide-react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fetchTable, updateRecord } from '@/lib/client-api';
import { generateChurchCode } from '@/lib/church-utils';

export default function SettingsPage() {
  const [details, setDetails] = useState<any>(null);
  const [saving, setSaving] = useState(false);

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
        senior_pastor: details.senior_pastor,
        phone: details.phone,
        email: details.email,
        address: details.address,
        mpesa_paybill: details.mpesa_paybill,
        mpesa_account_prefix: details.mpesa_account_prefix,
      });
      toast.success('Church profile saved');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">Church Profile &amp; System Backup</h1>
            <p className="text-xs text-slate-500">Configure sanctuary identity, M-Pesa Paybill, and download full _Church JSON backups</p>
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
        subtitle="Manage satellite sanctuaries and pastors-in-charge"
        table="branches_church"
        searchKeys={['branch_code', 'branch_name', 'pastor_in_charge', 'location']}
        beforeInsert={(rec) => ({
          ...rec,
          branch_code: rec.branch_code || generateChurchCode('BR'),
        })}
        columns={[
          { key: 'branch_code', label: 'Code' },
          { key: 'branch_name', label: 'Branch Name', render: (r) => <span className="font-bold text-slate-900">{r.branch_name}</span> },
          { key: 'pastor_in_charge', label: 'Pastor In Charge' },
          { key: 'phone', label: 'Phone' },
          { key: 'location', label: 'Location' },
        ]}
        fields={[
          { name: 'branch_code', label: 'Branch Code (auto if blank)' },
          { name: 'branch_name', label: 'Branch Name', required: true },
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
