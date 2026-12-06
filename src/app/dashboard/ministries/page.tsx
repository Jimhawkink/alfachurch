'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate, fmtKES, generateChurchCode } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';

export default function MinistriesPage() {
  const [tab, setTab] = useState<'ministries' | 'roster'>('ministries');
  const { meta } = useChurchTradition();

  return (
    <div className="space-y-4">
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 w-fit shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-wrap gap-1.5 no-print">
        <button
          onClick={() => setTab('ministries')}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
            tab === 'ministries' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
          }`}
        >
          🤝 Ministries &amp; Departments
        </button>
        <button
          onClick={() => setTab('roster')}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
            tab === 'roster' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
          }`}
        >
          📋 {meta.dutyRosterLabel}
        </button>
      </div>

      {tab === 'ministries' ? (
        <ChurchCrudModule
          title="Church Ministries & Departments"
          subtitle="Manage worship, youth, ushers, media, men, women, and children departments"
          table="ministries_church"
          searchKeys={['ministry_code', 'ministry_name', 'leader_name', 'category']}
          beforeInsert={(rec) => ({
            ...rec,
            ministry_code: rec.ministry_code || generateChurchCode('MIN'),
          })}
          columns={[
            { key: 'ministry_code', label: 'Code' },
            { key: 'ministry_name', label: 'Ministry Name', render: (r) => <span className="font-bold text-slate-900">{r.ministry_name}</span> },
            { key: 'category', label: 'Category' },
            { key: 'leader_name', label: 'Leader' },
            { key: 'meeting_schedule', label: 'Schedule' },
            { key: 'budget_allocation', label: 'Budget', render: (r) => fmtKES(r.budget_allocation) },
          ]}
          fields={[
            { name: 'ministry_code', label: 'Ministry Code (auto if blank)' },
            { name: 'ministry_name', label: 'Ministry Name', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Worship', 'Youth', 'Children', 'Men', 'Women', 'Outreach', 'Hospitality', 'Media', 'Service'], defaultValue: 'Service' },
            { name: 'leader_name', label: 'Ministry Leader' },
            { name: 'leader_phone', label: 'Leader Phone' },
            { name: 'meeting_schedule', label: 'Meeting Schedule' },
            { name: 'budget_allocation', label: 'Annual Budget (KES)', type: 'number', defaultValue: 0 },
            { name: 'description', label: 'Description', type: 'textarea', colSpan: 2 },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title={meta.dutyRosterLabel}
          subtitle="Schedule elders, worship leaders, ushers, sound engineers, cameras, and children ministry teachers"
          table="volunteers_roster_church"
          searchKeys={['volunteer_name', 'duty_role', 'ministry_name', 'service_name']}
          filterField={{
            key: 'status',
            label: 'Status',
            options: ['Scheduled', 'Confirmed', 'Completed', 'Declined'],
          }}
          columns={[
            { key: 'service_date', label: 'Service Date', render: (r) => fmtDate(r.service_date) },
            { key: 'service_name', label: 'Service' },
            { key: 'volunteer_name', label: 'Volunteer', render: (r) => <span className="font-bold text-slate-900">{r.volunteer_name}</span> },
            { key: 'duty_role', label: 'Duty Role' },
            { key: 'ministry_name', label: 'Department' },
            { key: 'status', label: 'Status' },
          ]}
          fields={[
            { name: 'service_date', label: 'Service Date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'service_name', label: 'Service Name', defaultValue: meta.defaultServiceName, required: true },
            { name: 'volunteer_name', label: 'Volunteer Name', required: true },
            { name: 'duty_role', label: 'Duty Role', type: 'select', options: meta.dutyRoles, defaultValue: meta.dutyRoles[0] },
            { name: 'ministry_name', label: 'Ministry / Department' },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Confirmed', 'Completed', 'Declined'], defaultValue: 'Scheduled' },
            { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}
    </div>
  );
}
