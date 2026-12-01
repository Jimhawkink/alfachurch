'use client';

import React from 'react';
import ChurchCrudModule from '@/components/ChurchCrudModule';
import { fmtKES, generateChurchCode } from '@/lib/church-utils';

export default function AssetsPage() {
  return (
    <ChurchCrudModule
      title="Church Assets & Equipment Register"
      subtitle="Track sanctuary sound systems, musical instruments, vehicles, furniture, and land/buildings"
      table="assets_church"
      searchKeys={['asset_tag', 'asset_name', 'category', 'location', 'custodian']}
      filterField={{
        key: 'category',
        label: 'Category',
        options: ['Audio/Visual', 'Musical Instruments', 'Furniture', 'Vehicles', 'Land & Building', 'IT Equipment'],
      }}
      beforeInsert={(rec) => ({
        ...rec,
        asset_tag: rec.asset_tag || generateChurchCode('AST'),
      })}
      kpiCards={(rows) => [
        { label: 'Total Assets', value: rows.length, accent: 'text-indigo-600' },
        { label: 'Current Value', value: fmtKES(rows.reduce((s, r) => s + Number(r.current_value || 0), 0)), accent: 'text-emerald-600' },
        { label: 'Good / Excellent', value: rows.filter((r) => ['Good', 'Excellent'].includes(r.condition)).length, accent: 'text-violet-600' },
        { label: 'Needs Repair', value: rows.filter((r) => r.condition === 'Needs Repair').length, accent: 'text-rose-600' },
      ]}
      columns={[
        { key: 'asset_tag', label: 'Asset Tag' },
        { key: 'asset_name', label: 'Asset Name', render: (r) => <span className="font-bold text-slate-900">{r.asset_name}</span> },
        { key: 'category', label: 'Category' },
        { key: 'location', label: 'Location' },
        { key: 'custodian', label: 'Custodian' },
        { key: 'current_value', label: 'Value', render: (r) => fmtKES(r.current_value) },
        { key: 'condition', label: 'Condition' },
      ]}
      fields={[
        { name: 'asset_tag', label: 'Asset Tag (auto if blank)' },
        { name: 'asset_name', label: 'Asset Name', required: true },
        { name: 'category', label: 'Category', type: 'select', options: ['Audio/Visual', 'Musical Instruments', 'Furniture', 'Vehicles', 'Land & Building', 'IT Equipment'], defaultValue: 'Audio/Visual', required: true },
        { name: 'location', label: 'Location', defaultValue: 'Main Sanctuary' },
        { name: 'custodian', label: 'Custodian / Department' },
        { name: 'serial_number', label: 'Serial Number' },
        { name: 'purchase_date', label: 'Purchase Date', type: 'date' },
        { name: 'purchase_cost', label: 'Purchase Cost (KES)', type: 'number', defaultValue: 0 },
        { name: 'current_value', label: 'Current Value (KES)', type: 'number', defaultValue: 0 },
        { name: 'condition', label: 'Condition', type: 'select', options: ['Excellent', 'Good', 'Fair', 'Needs Repair', 'Retired'], defaultValue: 'Good' },
        { name: 'notes', label: 'Notes', type: 'textarea', colSpan: 2 },
      ]}
    />
  );
}
