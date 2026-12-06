'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate, generateChurchCode } from '@/lib/church-utils';

export default function PastoralCarePage() {
  const [tab, setTab] = useState<'prayers' | 'visits' | 'sacraments'>('prayers');

  return (
    <div className="space-y-4">
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 w-fit shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-wrap gap-1.5 no-print">
        {[
          ['prayers', '🙏 Prayer Requests'],
          ['visits', '🩺 Counseling & Visitations'],
          ['sacraments', '💧 Baptisms, Dedications & Marriages'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id as any)}
            className={`px-4 py-2 rounded-full text-xs font-black transition-all ${
              tab === id ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_16px_rgba(37,99,235,0.35)]' : 'text-slate-600 hover:bg-blue-50/70'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'prayers' && (
        <ChurchCrudModule
          title="Congregation Prayer Requests"
          subtitle="Track prayer needs, assign intercessors/pastors, and record answered testimonies"
          table="prayer_requests_church"
          searchKeys={['requester_name', 'category', 'request_text', 'assigned_pastor']}
          filterField={{ key: 'status', label: 'Status', options: ['Praying', 'Answered', 'Follow-Up Needed'] }}
          columns={[
            { key: 'requester_name', label: 'Requester', render: (r) => <span className="font-bold text-slate-900">{r.requester_name}</span> },
            { key: 'category', label: 'Category' },
            { key: 'request_text', label: 'Prayer Request', render: (r) => <span className="line-clamp-2 max-w-md">{r.request_text}</span> },
            { key: 'assigned_pastor', label: 'Assigned Pastor' },
            { key: 'status', label: 'Status' },
          ]}
          fields={[
            { name: 'requester_name', label: 'Requester Name', required: true },
            { name: 'requester_phone', label: 'Phone' },
            { name: 'category', label: 'Category', type: 'select', options: ['Healing', 'Family', 'Financial Breakthrough', 'Salvation', 'Guidance', 'Thanksgiving', 'General'], defaultValue: 'General' },
            { name: 'assigned_pastor', label: 'Assigned Pastor' },
            { name: 'status', label: 'Status', type: 'select', options: ['Praying', 'Answered', 'Follow-Up Needed'], defaultValue: 'Praying' },
            { name: 'is_confidential', label: 'Confidential', type: 'checkbox', defaultValue: false },
            { name: 'request_text', label: 'Prayer Request', type: 'textarea', required: true, colSpan: 2 },
            { name: 'testimony', label: 'Answered Prayer Testimony', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}

      {tab === 'visits' && (
        <ChurchCrudModule
          title="Pastoral Care, Counseling & Visitations"
          subtitle="Confidential log of hospital visits, home visitations, bereavement care, and counseling"
          table="pastoral_care_church"
          searchKeys={['member_name', 'care_type', 'pastor_name', 'location']}
          filterField={{ key: 'care_type', label: 'Care Type', options: ['Hospital Visit', 'Home Visit', 'Counseling', 'Bereavement', 'Premarital', 'Discipleship'] }}
          columns={[
            { key: 'care_date', label: 'Date', render: (r) => fmtDate(r.care_date) },
            { key: 'member_name', label: 'Member / Family', render: (r) => <span className="font-bold text-slate-900">{r.member_name}</span> },
            { key: 'care_type', label: 'Care Type' },
            { key: 'pastor_name', label: 'Minister' },
            { key: 'location', label: 'Location' },
            { key: 'status', label: 'Status' },
          ]}
          fields={[
            { name: 'member_name', label: 'Member / Family Name', required: true },
            { name: 'care_type', label: 'Care Type', type: 'select', options: ['Hospital Visit', 'Home Visit', 'Counseling', 'Bereavement', 'Premarital', 'Discipleship'], defaultValue: 'Home Visit', required: true },
            { name: 'care_date', label: 'Visit / Session Date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'pastor_name', label: 'Officiating Pastor', required: true },
            { name: 'location', label: 'Location / Hospital' },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Completed', 'Follow-Up'], defaultValue: 'Completed' },
            { name: 'summary', label: 'Pastoral Summary', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}

      {tab === 'sacraments' && (
        <ChurchCrudModule
          title="Sacraments & Certificates Register"
          subtitle="Record Water Baptisms, Child Dedications, Holy Matrimony, and Membership Confirmations"
          table="sacraments_church"
          searchKeys={['certificate_number', 'recipient_name', 'sacrament_type', 'officiating_minister']}
          filterField={{ key: 'sacrament_type', label: 'Sacrament', options: ['Water Baptism', 'Child Dedication', 'Holy Matrimony', 'Membership Confirmation'] }}
          beforeInsert={(rec) => ({
            ...rec,
            certificate_number: rec.certificate_number || generateChurchCode('CERT'),
          })}
          columns={[
            { key: 'certificate_number', label: 'Certificate #' },
            { key: 'sacrament_type', label: 'Sacrament' },
            { key: 'recipient_name', label: 'Recipient', render: (r) => <span className="font-bold text-slate-900">{r.recipient_name}</span> },
            { key: 'secondary_name', label: 'Spouse / Parents' },
            { key: 'ceremony_date', label: 'Date', render: (r) => fmtDate(r.ceremony_date) },
            { key: 'officiating_minister', label: 'Officiating Minister' },
          ]}
          fields={[
            { name: 'certificate_number', label: 'Certificate # (auto if blank)' },
            { name: 'sacrament_type', label: 'Sacrament Type', type: 'select', options: ['Water Baptism', 'Child Dedication', 'Holy Matrimony', 'Membership Confirmation'], defaultValue: 'Water Baptism', required: true },
            { name: 'recipient_name', label: 'Recipient / Groom / Child Name', required: true },
            { name: 'secondary_name', label: 'Bride / Parents Names' },
            { name: 'ceremony_date', label: 'Ceremony Date', type: 'date', required: true, defaultValue: new Date().toISOString().slice(0, 10) },
            { name: 'officiating_minister', label: 'Officiating Minister', required: true },
            { name: 'location', label: 'Location', defaultValue: 'Main Sanctuary' },
            { name: 'witnesses', label: 'Witnesses / Godparents' },
            { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
          ]}
        />
      )}
    </div>
  );
}
