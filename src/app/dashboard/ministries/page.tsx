'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate, fmtKES, generateChurchCode } from '@/lib/church-utils';

export default function MinistriesPage() {
  const [tab, setTab] = useState<'ministries' | 'roster'>('ministries');

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-2 w-fit shadow-sm no-print">
        <button
          onClick={() => setTab('ministries')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'ministries' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Ministries &amp; Departments
        </button>
        <button
          onClick={() => setTab('roster')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'roster' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Sunday Duty Roster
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
          title="Volunteer & Service Duty Roster"
          subtitle="Schedule worship leaders, ushers, sound engineers, cameras, and Sunday school teachers"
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
            { name: 'service_name', label: 'Service Name', defaultValue: 'Sunday Main Service', required: true },
            { name: 'volunteer_name', label: 'Volunteer Name', required: true },
            { name: 'duty_role', label: 'Duty Role', type: 'select', options: ['Worship Lead', 'Usher', 'Sound Engineer', 'Camera / Livestream', 'Intercessor', 'Sunday School Teacher', 'Protocol / Security'], defaultValue: 'Usher' },
            { name: 'ministry_name', label: 'Ministry / Department' },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Confirmed', 'Completed', 'Declined'], defaultValue: 'Scheduled' },
            { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}
    </div>
  );
}
