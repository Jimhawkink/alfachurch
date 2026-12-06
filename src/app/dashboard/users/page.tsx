'use client';

import React, { useState } from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtDate } from '@/lib/church-utils';

export default function UsersPage() {
  const [tab, setTab] = useState<'staff' | 'portal' | 'audit'>('staff');

  return (
    <div className="space-y-4">
      <div className="bg-white/85 backdrop-blur-xl border border-white/95 rounded-[24px] p-1.5 w-fit shadow-[0_4px_24px_rgba(20,50,120,0.06)] flex flex-wrap gap-1.5 no-print">
        {[
          ['staff', '🛡️ Web Clergy & Staff Users'],
          ['portal', '📱 Mobile & Member Portal Users'],
          ['audit', '📜 Security Audit Trail'],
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

      {tab === 'staff' && (
        <ChurchCrudModule
          title="Church System Users & Roles"
          subtitle="Manage pastors, elders, treasurers, secretaries, ministry leaders, and read-only auditors"
          table="users_church"
          searchKeys={['username', 'full_name', 'role', 'email']}
          columns={[
            { key: 'username', label: 'Username', render: (r) => <span className="font-bold text-slate-900">{r.username}</span> },
            { key: 'full_name', label: 'Full Name' },
            { key: 'role', label: 'Role' },
            { key: 'phone', label: 'Phone' },
            { key: 'is_active', label: 'Active', render: (r) => (r.is_active ? 'Yes' : 'Disabled') },
            { key: 'last_login', label: 'Last Login', render: (r) => fmtDate(r.last_login) },
          ]}
          fields={[
            { name: 'username', label: 'Username', required: true },
            { name: 'full_name', label: 'Full Name', required: true },
            { name: 'role', label: 'System Role', type: 'select', options: ['super_admin', 'pastor', 'elder', 'treasurer', 'secretary', 'ministry_leader', 'auditor'], defaultValue: 'secretary', required: true },
            { name: 'password', label: 'Password (hashed with bcrypt)', type: 'password', required: true },
            { name: 'email', label: 'Email' },
            { name: 'phone', label: 'Phone' },
            { name: 'is_active', label: 'Account Active', type: 'checkbox', defaultValue: true },
          ]}
        />
      )}

      {tab === 'portal' && (
        <ChurchCrudModule
          title="Mobile APK & Member Portal Accounts"
          subtitle="Manage mobile logins for Pastor, Treasurer, Ministry Leader, and Congregation Members"
          table="portal_users_church"
          searchKeys={['username', 'full_name', 'user_type', 'phone']}
          columns={[
            { key: 'username', label: 'Username', render: (r) => <span className="font-bold text-slate-900">{r.username}</span> },
            { key: 'full_name', label: 'Full Name' },
            { key: 'user_type', label: 'Mobile Role' },
            { key: 'linked_member_id', label: 'Linked Member ID' },
            { key: 'is_active', label: 'Active', render: (r) => (r.is_active ? 'Yes' : 'Disabled') },
          ]}
          fields={[
            { name: 'username', label: 'Portal Username', required: true },
            { name: 'full_name', label: 'Full Name', required: true },
            { name: 'user_type', label: 'Mobile Role', type: 'select', options: ['pastor', 'treasurer', 'leader', 'member'], defaultValue: 'member', required: true },
            { name: 'password', label: 'Password (hashed with bcrypt)', type: 'password', required: true },
            { name: 'linked_member_id', label: 'Linked Member ID (optional)', type: 'number' },
            { name: 'phone', label: 'Phone' },
            { name: 'email', label: 'Email' },
            { name: 'is_active', label: 'Active', type: 'checkbox', defaultValue: true },
          ]}
        />
      )}

      {tab === 'audit' && (
        <ChurchCrudModule
          title="Security & Activity Audit Trail"
          subtitle="Immutable log of authentication events and database changes"
          table="audit_log_church"
          searchKeys={['action', 'actor_name', 'actor_role', 'target_table', 'ip_address']}
          readOnly
          columns={[
            { key: 'created_at', label: 'Timestamp', render: (r) => fmtDate(r.created_at) },
            { key: 'action', label: 'Action', render: (r) => <span className="font-bold text-indigo-700">{r.action}</span> },
            { key: 'actor_name', label: 'Actor' },
            { key: 'actor_role', label: 'Role' },
            { key: 'target_table', label: 'Table' },
            { key: 'ip_address', label: 'IP Address' },
          ]}
          fields={[]}
        />
      )}
    </div>
  );
}
