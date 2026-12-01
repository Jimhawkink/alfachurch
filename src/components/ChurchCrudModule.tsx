'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus, Search, Download, Edit3, Trash2, X, RefreshCw, Printer,
} from 'lucide-react';
import { fetchTable, insertRecord, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';

export interface FieldDef {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'datetime-local' | 'select' | 'textarea' | 'checkbox' | 'password';
  options?: { value: string; label: string }[] | string[];
  required?: boolean;
  defaultValue?: any;
  placeholder?: string;
  colSpan?: 1 | 2;
}

export interface ColumnDef {
  key: string;
  label: string;
  render?: (row: any) => React.ReactNode;
}

interface Props {
  title: string;
  subtitle: string;
  table: string;
  columns: ColumnDef[];
  fields: FieldDef[];
  searchKeys: string[];
  filterField?: { key: string; label: string; options: string[] };
  defaultRecord?: Record<string, any>;
  beforeInsert?: (rec: Record<string, any>) => Record<string, any>;
  extraHeaderActions?: React.ReactNode;
  readOnly?: boolean;
  kpiCards?: (rows: any[]) => { label: string; value: string | number; accent: string }[];
}

export default function ChurchCrudModule({
  title,
  subtitle,
  table,
  columns,
  fields,
  searchKeys,
  filterField,
  defaultRecord = {},
  beforeInsert,
  extraHeaderActions,
  readOnly = false,
  kpiCards,
}: Props) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchTable(table);
      setRows(data);
    } catch (err: any) {
      toast.error(err.message || `Failed to load ${title}`);
    } finally {
      setLoading(false);
    }
  }, [table, title]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (filterField && filterVal !== 'All' && String(r[filterField.key] || '') !== filterVal) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q));
    });
  }, [rows, search, searchKeys, filterField, filterVal]);

  const openCreate = () => {
    const init: Record<string, any> = { ...defaultRecord };
    for (const f of fields) {
      if (init[f.name] === undefined && f.defaultValue !== undefined) {
        init[f.name] = f.defaultValue;
      }
    }
    setEditingRow(null);
    setForm(init);
    setModalOpen(true);
  };

  const openEdit = (row: any) => {
    setEditingRow(row);
    const init: Record<string, any> = {};
    for (const f of fields) {
      init[f.name] = f.type === 'password' ? '' : row[f.name] ?? f.defaultValue ?? '';
    }
    setForm(init);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingRow) {
        const updates = { ...form };
        for (const f of fields) {
          if (f.type === 'password' && !updates[f.name]) delete updates[f.name];
        }
        await updateRecord(table, editingRow.id, updates);
        toast.success('Record updated');
      } else {
        const payload = beforeInsert ? beforeInsert({ ...form }) : { ...form };
        await insertRecord(table, payload);
        toast.success('Record created');
      }
      setModalOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row: any) => {
    if (!confirm('Delete this record? This action is logged in the audit trail.')) return;
    try {
      await deleteRecord(table, row.id);
      toast.success('Deleted');
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err: any) {
      toast.error(err.message || 'Delete failed');
    }
  };

  const cards = kpiCards ? kpiCards(rows) : [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {extraHeaderActions}
          <button
            onClick={() => exportCsv(`${table}-${new Date().toISOString().slice(0, 10)}.csv`, filtered)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {!readOnly && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:opacity-95 text-sm font-semibold shadow-sm"
            >
              <Plus className="w-4 h-4" /> Add New
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      {cards.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {cards.map((c, idx) => (
            <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{c.label}</div>
              <div className={`text-2xl font-bold mt-1 ${c.accent}`}>{c.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm no-print">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        {filterField && (
          <select
            value={filterVal}
            onChange={(e) => setFilterVal(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="All">All {filterField.label}</option>
            {filterField.options.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        )}
      </div>

      {/* Data Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
              <tr>
                {columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 whitespace-nowrap">{col.label}</th>
                ))}
                {!readOnly && <th className="px-4 py-3 text-right no-print">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-slate-400">
                    No records found. Click &ldquo;Add New&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                    {columns.map((col) => (
                      <td key={col.key} className="px-4 py-3 text-slate-700 align-middle">
                        {col.render ? col.render(row) : (row[col.key] ?? '—')}
                      </td>
                    ))}
                    {!readOnly && (
                      <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                        <button
                          onClick={() => openEdit(row)}
                          className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 mr-1"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h2 className="text-lg font-bold text-slate-900">
                {editingRow ? `Edit ${title}` : `New ${title} Record`}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {fields.map((f) => {
                const val = form[f.name] ?? '';
                const spanClass = f.colSpan === 2 || f.type === 'textarea' ? 'sm:col-span-2' : '';
                return (
                  <div key={f.name} className={spanClass}>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      {f.label} {f.required && <span className="text-rose-500">*</span>}
                    </label>
                    {f.type === 'select' ? (
                      <select
                        required={f.required}
                        value={val}
                        onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select {f.label}...</option>
                        {(f.options || []).map((opt) => {
                          const oVal = typeof opt === 'string' ? opt : opt.value;
                          const oLbl = typeof opt === 'string' ? opt : opt.label;
                          return <option key={oVal} value={oVal}>{oLbl}</option>;
                        })}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea
                        rows={3}
                        required={f.required}
                        value={val}
                        placeholder={f.placeholder}
                        onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    ) : f.type === 'checkbox' ? (
                      <label className="inline-flex items-center gap-2 text-sm text-slate-700 mt-1">
                        <input
                          type="checkbox"
                          checked={!!val}
                          onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.checked }))}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        {f.placeholder || 'Enabled'}
                      </label>
                    ) : (
                      <input
                        type={f.type || 'text'}
                        required={f.required && !(editingRow && f.type === 'password')}
                        value={val}
                        placeholder={f.placeholder}
                        onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    )}
                  </div>
                );
              })}
              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingRow ? 'Update Record' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
