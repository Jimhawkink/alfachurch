'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate } from '@/lib/church-utils';

export default function AttendancePage() {
  const [tab, setTab] = useState<'services' | 'kids'>('services');

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-2 w-fit shadow-sm no-print">
        <button
          onClick={() => setTab('services')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'services' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Service Headcount &amp; Salvations
        </button>
        <button
          onClick={() => setTab('kids')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'kids' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Sunday School Security Check-In
        </button>
      </div>

      {tab === 'services' ? (
        <ChurchCrudModule
          title="Service Attendance & Altar Calls"
          subtitle="Record Sunday, midweek, youth, and revival attendance by demographic plus salvations"
          table="services_church"
          searchKeys={['service_name', 'preacher', 'sermon_title', 'service_type']}
          filterField={{
            key: 'service_type',
            label: 'Service Type',
            options: ['Sunday Service', 'Midweek', 'Youth', 'Kesha/Vigil', 'Revival', 'Special'],
          }}
          kpiCards={(rows) => [
            { label: 'Services Logged', value: rows.length, accent: 'text-indigo-600' },
            { label: 'Latest Attendance', value: rows[0]?.total_attendance ?? 0, accent: 'text-emerald-600' },
            { label: 'Total Visitors', value: rows.reduce((s, r) => s + Number(r.visitors_count || 0), 0), accent: 'text-amber-600' },
            { label: 'Total Salvations', value: rows.reduce((s, r) => s + Number(r.salvations_count || 0), 0), accent: 'text-violet-600' },
          ]}
          columns={[
            { key: 'service_date', label: 'Date', render: (r) => fmtDate(r.service_date) },
            { key: 'service_name', label: 'Service', render: (r) => <span className="font-bold text-slate-900">{r.service_name}</span> },
            { key: 'preacher', label: 'Preacher' },
            { key: 'men_count', label: 'Men' },
            { key: 'women_count', label: 'Women' },
            { key: 'youth_count', label: 'Youth' },
            { key: 'children_count', label: 'Kids' },
            { key: 'visitors_count', label: 'Visitors' },
            { key: 'total_attendance', label: 'Total', render: (r) => <span className="font-extrabold text-indigo-700">{r.total_attendance}</span> },
            { key: 'salvations_count', label: 'Salvations' },
          ]}
          fields={[
            { name: 'service_name', label: 'Service Name', required: true, defaultValue: 'Sunday Combined Celebration' },
            { name: 'service_type', label: 'Service Type', type: 'select', options: ['Sunday Service', 'Midweek', 'Youth', 'Kesha/Vigil', 'Revival', 'Special'], defaultValue: 'Sunday Service' },
            { name: 'service_date', label: 'Service Date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'start_time', label: 'Start Time', defaultValue: '09:00' },
            { name: 'preacher', label: 'Preacher' },
            { name: 'sermon_title', label: 'Sermon Title' },
            { name: 'scripture_text', label: 'Scripture Text' },
            { name: 'men_count', label: 'Men Count', type: 'number', defaultValue: 0 },
            { name: 'women_count', label: 'Women Count', type: 'number', defaultValue: 0 },
            { name: 'youth_count', label: 'Youth Count', type: 'number', defaultValue: 0 },
            { name: 'children_count', label: 'Children Count', type: 'number', defaultValue: 0 },
            { name: 'visitors_count', label: 'First-Time Visitors', type: 'number', defaultValue: 0 },
            { name: 'salvations_count', label: 'Altar Call Salvations', type: 'number', defaultValue: 0 },
            { name: 'notes', label: 'Service Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title="Sunday School Check-In & Child Safety"
          subtitle="Track children classes, parent guardian contacts, allergies, and security tag codes"
          table="sunday_school_church"
          searchKeys={['child_name', 'parent_name', 'parent_phone', 'security_tag_code']}
          filterField={{
            key: 'age_class',
            label: 'Class',
            options: ['Nursery (0-3)', 'Beginners (4-5)', 'Ages 6-9 (Explorers)', 'Pre-Teens (10-12)'],
          }}
          columns={[
            { key: 'child_name', label: 'Child Name', render: (r) => <span className="font-bold text-slate-900">{r.child_name}</span> },
            { key: 'age_class', label: 'Class' },
            { key: 'parent_name', label: 'Parent / Guardian' },
            { key: 'parent_phone', label: 'Parent Phone' },
            { key: 'security_tag_code', label: 'Tag Code' },
            { key: 'allergies_notes', label: 'Allergies / Notes' },
          ]}
          fields={[
            { name: 'child_name', label: 'Child Full Name', required: true },
            { name: 'age_class', label: 'Age Class', type: 'select', options: ['Nursery (0-3)', 'Beginners (4-5)', 'Ages 6-9 (Explorers)', 'Pre-Teens (10-12)'], defaultValue: 'Ages 6-9 (Explorers)' },
            { name: 'parent_name', label: 'Parent / Guardian Name', required: true },
            { name: 'parent_phone', label: 'Parent Phone', required: true },
            { name: 'security_tag_code', label: 'Security Tag Code', placeholder: 'TAG-104' },
            { name: 'checked_in', label: 'Currently Checked In', type: 'checkbox', defaultValue: true },
            { name: 'allergies_notes', label: 'Allergies / Special Care Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}
    </div>
  );
}
