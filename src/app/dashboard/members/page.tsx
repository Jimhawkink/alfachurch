'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate, generateChurchCode } from '@/lib/church-utils';

export default function MembersPage() {
  const [tab, setTab] = useState<'members' | 'families'>('members');

  return (
    <div className="space-y-4">
      <div className="flex gap-2 bg-white border border-slate-200 rounded-2xl p-2 w-fit shadow-sm no-print">
        <button
          onClick={() => setTab('members')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'members' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Congregation Members
        </button>
        <button
          onClick={() => setTab('families')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
            tab === 'families' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          Family Units
        </button>
      </div>

      {tab === 'members' ? (
        <ChurchCrudModule
          title="Members Directory"
          subtitle="Manage congregation records, baptism status, spiritual gifts, and membership lifecycle"
          table="members_church"
          searchKeys={['member_number', 'first_name', 'last_name', 'phone', 'residence', 'spiritual_gifts']}
          filterField={{
            key: 'membership_status',
            label: 'Status',
            options: ['Active', 'New Convert', 'Associate', 'Visitor', 'Transferred', 'Inactive'],
          }}
          beforeInsert={(rec) => ({
            ...rec,
            member_number: rec.member_number || generateChurchCode('AGC'),
          })}
          kpiCards={(rows) => [
            { label: 'Total Members', value: rows.length, accent: 'text-indigo-600' },
            { label: 'Active', value: rows.filter((r) => r.membership_status === 'Active').length, accent: 'text-emerald-600' },
            { label: 'Baptized', value: rows.filter((r) => String(r.baptism_status || '').startsWith('Baptized')).length, accent: 'text-violet-600' },
            { label: 'New Converts', value: rows.filter((r) => r.membership_status === 'New Convert').length, accent: 'text-amber-600' },
          ]}
          columns={[
            { key: 'member_number', label: 'Member No.' },
            { key: 'name', label: 'Full Name', render: (r) => <span className="font-bold text-slate-900">{r.first_name} {r.last_name}</span> },
            { key: 'gender', label: 'Gender' },
            { key: 'phone', label: 'Phone' },
            { key: 'membership_type', label: 'Role / Type' },
            { key: 'baptism_status', label: 'Baptism' },
            {
              key: 'membership_status',
              label: 'Status',
              render: (r) => (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  r.membership_status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {r.membership_status}
                </span>
              ),
            },
            { key: 'joined_date', label: 'Joined', render: (r) => fmtDate(r.joined_date) },
          ]}
          fields={[
            { name: 'member_number', label: 'Member Number (auto if blank)', placeholder: 'AGC-2026-005' },
            { name: 'first_name', label: 'First Name', required: true },
            { name: 'last_name', label: 'Last Name', required: true },
            { name: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female'], defaultValue: 'Male', required: true },
            { name: 'phone', label: 'Phone Number', placeholder: '+254712345678' },
            { name: 'email', label: 'Email' },
            { name: 'marital_status', label: 'Marital Status', type: 'select', options: ['Single', 'Married', 'Widowed', 'Divorced'], defaultValue: 'Single' },
            { name: 'residence', label: 'Residence / Estate' },
            { name: 'membership_status', label: 'Membership Status', type: 'select', options: ['Active', 'New Convert', 'Associate', 'Visitor', 'Transferred', 'Inactive'], defaultValue: 'Active' },
            { name: 'membership_type', label: 'Membership Type', type: 'select', options: ['Full Member', 'Youth', 'Junior Church', 'Clergy', 'Elder', 'Deacon'], defaultValue: 'Full Member' },
            { name: 'baptism_status', label: 'Baptism Status', type: 'select', options: ['Baptized (Immersion)', 'Baptized (Infant)', 'Scheduled', 'Not Baptized'], defaultValue: 'Not Baptized' },
            { name: 'baptism_date', label: 'Baptism Date', type: 'date' },
            { name: 'spiritual_gifts', label: 'Spiritual Gifts / Talents', colSpan: 2, placeholder: 'Worship, Intercession, Teaching, Ushering...' },
            { name: 'emergency_contact_name', label: 'Next of Kin / Emergency Name' },
            { name: 'emergency_contact_phone', label: 'Emergency Phone' },
            { name: 'notes', label: 'Pastoral Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      ) : (
        <ChurchCrudModule
          title="Church Family Units"
          subtitle="Group married couples, parents, and children into household fellowships"
          table="families_church"
          searchKeys={['family_code', 'family_name', 'head_of_family', 'residence', 'phone']}
          beforeInsert={(rec) => ({
            ...rec,
            family_code: rec.family_code || generateChurchCode('FAM'),
          })}
          columns={[
            { key: 'family_code', label: 'Family Code' },
            { key: 'family_name', label: 'Family Name', render: (r) => <span className="font-bold text-slate-900">{r.family_name}</span> },
            { key: 'head_of_family', label: 'Head of Family' },
            { key: 'phone', label: 'Phone' },
            { key: 'residence', label: 'Residence' },
            { key: 'wedding_anniversary', label: 'Anniversary', render: (r) => fmtDate(r.wedding_anniversary) },
          ]}
          fields={[
            { name: 'family_code', label: 'Family Code (auto if blank)' },
            { name: 'family_name', label: 'Family Name', required: true, placeholder: 'The Kamau Family' },
            { name: 'head_of_family', label: 'Head of Family', required: true },
            { name: 'phone', label: 'Household Phone' },
            { name: 'email', label: 'Household Email' },
            { name: 'residence', label: 'Residence / Location' },
            { name: 'wedding_anniversary', label: 'Wedding Anniversary', type: 'date' },
          ]}
        />
      )}
    </div>
  );
}
