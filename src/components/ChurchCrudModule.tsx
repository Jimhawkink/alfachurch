'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Plus, Search, Download, Edit3, Trash2, RefreshCw, Printer,
  Layers, CheckCircle2, ChevronLeft, ChevronRight, Sparkles, Database, Filter,
} from 'lucide-react';
import { fetchTable, insertRecord, updateRecord, deleteRecord, exportCsv } from '@/lib/client-api';
import { useChurchTradition } from '@/components/ChurchTraditionContext';
import { TRADITION_SCOPED_TABLES, inferRowTradition } from '@/lib/tradition';
import { UltraModalShell } from '@/components/UltraModalShell';
import { UltraHeroCard, OrbVariant } from '@/components/UltraHeroCard';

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

const ORB_CYCLE: OrbVariant[] = ['blue', 'purple', 'emerald', 'amber'];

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
  const { tradition, scopedTradition, meta, switchVersion } = useChurchTradition();
  const isScopedTable = TRADITION_SCOPED_TABLES.has(table.toLowerCase());

  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterVal, setFilterVal] = useState('All');
  const [perPage, setPerPage] = useState(10);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [saving, setSaving] = useState(false);

  const effectiveFields = useMemo(() => {
    if (!isScopedTable || fields.some((f) => f.name === 'worship_tradition')) return fields;
    return [
      ...fields,
      {
        name: 'worship_tradition',
        label: 'Congregation / Tradition',
        type: 'select' as const,
        options: [
          { value: 'sabbath', label: 'Sabbath Church (Saturday)' },
          { value: 'sunday', label: 'Sunday Church (Sunday)' },
        ],
        defaultValue: scopedTradition,
      },
    ];
  }, [fields, isScopedTable, scopedTradition]);

  const effectiveColumns = useMemo(() => {
    if (!isScopedTable || tradition !== 'all' || columns.some((c) => c.key === 'worship_tradition')) {
      return columns;
    }
    return [
      ...columns,
      {
        key: 'worship_tradition',
        label: 'Church',
        render: (r: any) => {
          const t = inferRowTradition(r, 'sabbath');
          return (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                t === 'sabbath'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-blue-50 text-blue-700 border-blue-200'
              }`}
            >
              {t === 'sabbath' ? 'Sabbath' : 'Sunday'}
            </span>
          );
        },
      },
    ];
  }, [columns, isScopedTable, tradition]);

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
  }, [table, title, tradition, switchVersion]);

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

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const openCreate = () => {
    const init: Record<string, any> = { ...defaultRecord };
    for (const f of effectiveFields) {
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
    for (const f of effectiveFields) {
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
        for (const f of effectiveFields) {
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

  const customCards = kpiCards ? kpiCards(rows) : [];
  const heroCards =
    customCards.length > 0
      ? customCards.slice(0, 4).map((c, idx) => ({
          label: c.label,
          value: c.value,
          badge: meta.shortLabel,
          variant: ORB_CYCLE[idx % ORB_CYCLE.length],
        }))
      : [
          { label: `Total ${title.split(' ')[0]}`, value: rows.length, badge: meta.shortLabel, variant: 'blue' as OrbVariant },
          { label: 'Filtered Results', value: filtered.length, badge: filterVal === 'All' ? 'All' : filterVal, variant: 'purple' as OrbVariant },
          { label: 'Active Tradition', value: meta.shortLabel, badge: meta.worshipDay.split(' ')[0], variant: 'emerald' as OrbVariant },
          { label: 'Current Page', value: `${safePage} / ${totalPages}`, badge: `${perPage} rows`, variant: 'amber' as OrbVariant },
        ];

  return (
    <div className="space-y-4">
      {/* 1. APSIMS 3D-ORB WAVE HERO STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {heroCards.map((hc, idx) => (
          <UltraHeroCard
            key={idx}
            variant={hc.variant}
            icon={
              idx === 0 ? <Database size={21} /> :
              idx === 1 ? <Filter size={21} /> :
              idx === 2 ? <Sparkles size={21} /> : <Layers size={21} />
            }
            value={hc.value}
            label={hc.label}
            badge={hc.badge}
          />
        ))}
      </div>

      {/* 2. APSIMS GLASS HEADER & TOOLBAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white/85 backdrop-blur-xl border border-white/95 rounded-[22px] px-5 py-4 shadow-[0_4px_24px_rgba(20,50,120,0.06)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg font-black text-slate-800 tracking-tight">{title}</h1>
            {isScopedTable && (
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
                  tradition === 'sabbath'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : tradition === 'sunday'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                }`}
              >
                {meta.label}
              </span>
            )}
          </div>
          <p className="text-[11px] font-medium text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          {extraHeaderActions}
          <button
            onClick={() => exportCsv(`${table}-${new Date().toISOString().slice(0, 10)}.csv`, filtered)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs transition"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs transition"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            onClick={load}
            title="Refresh"
            className="inline-flex items-center gap-1.5 p-2 rounded-xl border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {!readOnly && (
            <button
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-black shadow-[0_6px_18px_rgba(37,99,235,0.3)] hover:opacity-95 transition"
              style={{ background: meta.gradient }}
            >
              <Plus className="w-4 h-4" /> Add New
            </button>
          )}
        </div>
      </div>

      {/* 3. DATA TABLE CONTAINER WITH EMBEDDED SEARCH & FILTER */}
      <div className="bg-white/90 backdrop-blur-xl border border-white/95 rounded-[22px] shadow-[0_4px_24px_rgba(20,50,120,0.06)] overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={`Search ${title.toLowerCase()}...`}
              className="w-full pl-9 pr-4 py-2 rounded-full border border-slate-200 bg-[#f5f8fd] text-xs font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>
          {filterField && (
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', ...filterField.options].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => { setFilterVal(opt); setPage(1); }}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                    filterVal === opt
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#f5f8fd] border-b border-slate-200 text-[10px] uppercase text-slate-500 font-black tracking-wider">
              <tr>
                {effectiveColumns.map((col) => (
                  <th key={col.key} className="px-4 py-3 whitespace-nowrap">{col.label}</th>
                ))}
                {!readOnly && <th className="px-4 py-3 text-right no-print">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={effectiveColumns.length + 1} className="px-4 py-12 text-center text-slate-400 font-medium">
                    Loading records...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={effectiveColumns.length + 1} className="px-4 py-12 text-center text-slate-400 font-medium">
                    No records found for {meta.label}. Click &ldquo;Add New&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                paginated.map((row) => (
                  <tr key={row.id} className="hover:bg-blue-50/40 transition-colors">
                    {effectiveColumns.map((col) => (
                      <td key={col.key} className="px-4 py-3 text-slate-700 align-middle">
                        {col.render ? col.render(row) : (row[col.key] ?? '—')}
                      </td>
                    ))}
                    {!readOnly && (
                      <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                        <button
                          onClick={() => openEdit(row)}
                          className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 mr-1"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(row)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-5 py-3 bg-[#f8faff] border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs no-print">
          <span className="text-slate-500 font-semibold">
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * perPage + 1}–{Math.min(safePage * perPage, filtered.length)} of {filtered.length} records
          </span>
          <div className="flex items-center gap-2">
            <select value={perPage} onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }} className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold">
              {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n} rows</option>)}
            </select>
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronLeft size={13} /></button>
            <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-black text-[11px]">{safePage} / {totalPages}</span>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="p-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"><ChevronRight size={13} /></button>
          </div>
        </div>
      </div>

      {/* 4. ULTRA MODAL SHELL FOR CREATE / EDIT */}
      <UltraModalShell
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
        gradient={meta.gradient}
        icon={<Layers className="w-5 h-5 text-amber-300" />}
        title={editingRow ? `Edit ${title}` : `New ${title} Entry`}
        subtitle={`${meta.label} · Validated _Church Ledger Record`}
        footer={
          <>
            <span className="text-xs text-slate-500 font-medium">Table: <strong className="font-mono text-slate-700">{table}</strong></span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="crud-ultra-form"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl text-white text-xs font-black shadow-lg inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50"
                style={{ background: meta.gradient }}
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving ? 'Saving...' : editingRow ? 'Update Record' : 'Create Record'}
              </button>
            </div>
          </>
        }
      >
        <form id="crud-ultra-form" onSubmit={handleSave} className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {effectiveFields.map((f) => {
            const val = form[f.name] ?? '';
            const spanClass = f.colSpan === 2 || f.type === 'textarea' || (f.type === 'select' && (f.options?.length || 0) <= 6) ? 'sm:col-span-2' : '';
            const opts = f.options || [];

            return (
              <div key={f.name} className={spanClass}>
                <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  {f.label} {f.required && <span className="text-rose-500">*</span>}
                </label>

                {f.type === 'select' && opts.length > 0 && opts.length <= 6 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {opts.map((opt) => {
                      const oVal = typeof opt === 'string' ? opt : opt.value;
                      const oLbl = typeof opt === 'string' ? opt : opt.label;
                      const active = String(val) === String(oVal);
                      return (
                        <button
                          key={oVal}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, [f.name]: oVal }))}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                            active
                              ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50'
                          }`}
                        >
                          {oLbl}
                        </button>
                      );
                    })}
                  </div>
                ) : f.type === 'select' ? (
                  <select
                    required={f.required}
                    value={val}
                    onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select {f.label}...</option>
                    {opts.map((opt) => {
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                ) : f.type === 'checkbox' ? (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 mt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!val}
                      onChange={(e) => setForm((p) => ({ ...p, [f.name]: e.target.checked }))}
                      className="rounded border-slate-300 text-blue-600"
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
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                )}
              </div>
            );
          })}
        </form>
      </UltraModalShell>
    </div>
  );
}
