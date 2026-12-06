'use client';

import React from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate } from '@/lib/church-utils';
import { useChurchTradition } from '@/components/ChurchTraditionContext';

export default function VisitorsPage() {
  const { meta } = useChurchTradition();

  return (
    <ChurchCrudModule
      title="First-Timers & Visitor Follow-Up"
      subtitle={meta.visitorSubtitle}
      table="visitors_church"
      searchKeys={['full_name', 'phone', 'residence', 'assigned_to', 'invited_by']}
      filterField={{
        key: 'follow_up_status',
        label: 'Follow-Up Stage',
        options: ['New', 'Contacted', 'Visited', 'Discipleship', 'Integrated'],
      }}
      kpiCards={(rows) => [
        { label: 'Total Visitors', value: rows.length, accent: 'text-indigo-600' },
        { label: 'New (Needs Call)', value: rows.filter((r) => r.follow_up_status === 'New').length, accent: 'text-rose-600' },
        { label: 'In Discipleship', value: rows.filter((r) => r.follow_up_status === 'Discipleship').length, accent: 'text-amber-600' },
        { label: 'Integrated Members', value: rows.filter((r) => r.follow_up_status === 'Integrated').length, accent: 'text-emerald-600' },
      ]}
      columns={[
        { key: 'full_name', label: 'Visitor Name', render: (r) => <span className="font-bold text-slate-900">{r.full_name}</span> },
        { key: 'phone', label: 'Phone' },
        { key: 'service_attended', label: 'Service Attended' },
        { key: 'visit_date', label: 'Visit Date', render: (r) => fmtDate(r.visit_date) },
        { key: 'assigned_to', label: 'Follow-Up Officer' },
        {
          key: 'follow_up_status',
          label: 'Stage',
          render: (r) => (
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
              r.follow_up_status === 'Integrated'
                ? 'bg-emerald-100 text-emerald-700'
                : r.follow_up_status === 'New'
                ? 'bg-rose-100 text-rose-700'
                : 'bg-amber-100 text-amber-700'
            }`}>
              {r.follow_up_status}
            </span>
          ),
        },
      ]}
      fields={[
        { name: 'full_name', label: 'Full Name', required: true },
        { name: 'phone', label: 'Phone Number', required: true, placeholder: '+254712345678' },
        { name: 'email', label: 'Email' },
        { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female'], defaultValue: 'Male' },
        { name: 'age_group', label: 'Age Group', type: 'select', options: ['Child', 'Youth', 'Young Adult', 'Adult', 'Senior'], defaultValue: 'Adult' },
        { name: 'residence', label: 'Residence / Area' },
        { name: 'service_attended', label: 'Service Attended', defaultValue: meta.defaultServiceName },
        { name: 'visit_date', label: 'Visit Date', type: 'date', defaultValue: new Date().toISOString().slice(0, 10) },
        { name: 'invited_by', label: 'Invited By' },
        { name: 'assigned_to', label: 'Assigned Pastor / Deacon' },
        { name: 'follow_up_status', label: 'Follow-Up Stage', type: 'select', options: ['New', 'Contacted', 'Visited', 'Discipleship', 'Integrated'], defaultValue: 'New' },
        { name: 'wants_membership', label: 'Interested in Membership', type: 'checkbox', defaultValue: true },
        { name: 'prayer_need', label: 'Prayer Need', type: 'textarea', colSpan: 2 },
        { name: 'follow_up_notes', label: 'Follow-Up Notes', type: 'textarea', colSpan: 2 },
      ]}
    />
  );
}
