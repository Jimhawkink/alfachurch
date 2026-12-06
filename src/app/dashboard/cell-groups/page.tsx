'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate, fmtKES, generateChurchCode } from '@/lib/church-utils';

export default function CellGroupsPage() {
  const [tab, setTab] = useState<'groups' | 'reports'>('groups');

  return (
    <div className="space-y-4">
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 w-fit shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-wrap gap-1.5 no-print">
        <button
          onClick={() => setTab('groups')}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
            tab === 'groups' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
          }`}
        >
          🏠 Home Fellowships / Cell Groups
        </button>
        <button
          onClick={() => setTab('reports')}
          className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
            tab === 'reports' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
          }`}
        >
          📝 Weekly Cell Reports
        </button>
      </div>

      {tab === 'groups' ? (
        <ChurchCrudModule
          title="Cell Groups & Home Fellowships"
          subtitle="Organize midweek home fellowships by zone, host home, meeting day, and cell leader"
          table="cell_groups_church"
          searchKeys={['cell_code', 'cell_name', 'zone', 'leader_name']}
          beforeInsert={(rec) => ({
            ...rec,
            cell_code: rec.cell_code || generateChurchCode('CELL'),
          })}
          columns={[
            { key: 'cell_code', label: 'Code' },
            { key: 'cell_name', label: 'Cell Name', render: (r) => <span className="font-bold text-slate-900">{r.cell_name}</span> },
            { key: 'zone', label: 'Zone / Estate' },
            { key: 'meeting_day', label: 'Day' },
            { key: 'meeting_time', label: 'Time' },
            { key: 'leader_name', label: 'Leader' },
            { key: 'leader_phone', label: 'Phone' },
          ]}
          fields={[
            { name: 'cell_code', label: 'Cell Code (auto if blank)' },
            { name: 'cell_name', label: 'Cell Group Name', required: true },
            { name: 'zone', label: 'Zone / Estate', required: true },
            { name: 'meeting_day', label: 'Meeting Day', type: 'select', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], defaultValue: 'Wednesday' },
            { name: 'meeting_time', label: 'Meeting Time', defaultValue: '6:30 PM' },
            { name: 'host_name', label: 'Host Family / Name' },
            { name: 'host_location', label: 'Host Location / Landmark' },
            { name: 'leader_name', label: 'Cell Leader Name', required: true },
            { name: 'leader_phone', label: 'Leader Phone' },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title="Weekly Cell Meeting Reports"
          subtitle="Track cell group attendance, study topics, visitors, and home fellowship offerings"
          table="cell_attendance_church"
          searchKeys={['topic', 'submitted_by', 'testimonies_notes']}
          columns={[
            { key: 'meeting_date', label: 'Date', render: (r) => fmtDate(r.meeting_date) },
            { key: 'cell_group_id', label: 'Cell ID' },
            { key: 'topic', label: 'Study Topic', render: (r) => <span className="font-bold text-slate-900">{r.topic}</span> },
            { key: 'adults_count', label: 'Adults' },
            { key: 'children_count', label: 'Kids' },
            { key: 'visitors_count', label: 'Visitors' },
            { key: 'offering_amount', label: 'Offering', render: (r) => fmtKES(r.offering_amount) },
            { key: 'submitted_by', label: 'Submitted By' },
          ]}
          fields={[
            { name: 'cell_group_id', label: 'Cell Group ID', type: 'number', required: true, defaultValue: 1 },
            { name: 'meeting_date', label: 'Meeting Date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'topic', label: 'Bible Study Topic', required: true },
            { name: 'adults_count', label: 'Adults Present', type: 'number', defaultValue: 0 },
            { name: 'children_count', label: 'Children Present', type: 'number', defaultValue: 0 },
            { name: 'visitors_count', label: 'Visitors', type: 'number', defaultValue: 0 },
            { name: 'offering_amount', label: 'Cell Offering (KES)', type: 'number', defaultValue: 0 },
            { name: 'submitted_by', label: 'Submitted By' },
            { name: 'testimonies_notes', label: 'Testimonies & Prayer Needs', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}
    </div>
  );
}
