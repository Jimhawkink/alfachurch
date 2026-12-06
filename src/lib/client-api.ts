import {
  ChurchTradition,
  TRADITION_SCOPED_TABLES,
  TRADITION_STORAGE_KEY,
  normalizeTradition,
} from '@/lib/tradition';

export const TRADITION_CHANGE_EVENT = 'alpha-church-tradition-change';

export function getActiveTradition(): ChurchTradition {
  if (typeof window === 'undefined') return 'sabbath';
  try {
    const stored = localStorage.getItem(TRADITION_STORAGE_KEY);
    if (stored) return normalizeTradition(stored, 'sabbath');
  } catch {}
  return 'sabbath';
}

export function setActiveTradition(next: ChurchTradition) {
  const normalized = normalizeTradition(next, 'sabbath');
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(TRADITION_STORAGE_KEY, normalized);
      document.cookie = `${TRADITION_STORAGE_KEY}=${encodeURIComponent(normalized)}; path=/; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(new CustomEvent(TRADITION_CHANGE_EVENT, { detail: normalized }));
    } catch {}
  }
  return normalized;
}

export function getCsrfToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)alpha_church_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function apiFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const activeTradition = getActiveTradition();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-church-tradition': activeTradition,
    ...((options.headers as Record<string, string>) || {}),
  };

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const csrf = getCsrfToken();
    if (csrf) headers['x-csrf-token'] = csrf;
  }

  const res = await fetch(url, { ...options, headers, credentials: 'include' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json as T;
}

export async function fetchTable<T = any>(
  table: string,
  limit = 300,
  traditionOverride?: ChurchTradition
): Promise<T[]> {
  const t = traditionOverride ?? getActiveTradition();
  const scopedParam = TRADITION_SCOPED_TABLES.has(table.toLowerCase())
    ? `&tradition=${encodeURIComponent(t)}`
    : '';
  const res = await apiFetch<{ data: T[] }>(
    `/api/church/crud?table=${encodeURIComponent(table)}&limit=${limit}${scopedParam}`
  );
  return res.data || [];
}

export async function insertRecord<T = any>(table: string, record: Record<string, any>): Promise<T> {
  const t = getActiveTradition();
  const normalizedTable = table.toLowerCase();
  const payloadRecord =
    TRADITION_SCOPED_TABLES.has(normalizedTable) && !record.worship_tradition
      ? { ...record, worship_tradition: t === 'all' ? 'sabbath' : t }
      : record;

  const res = await apiFetch<{ data: T }>('/api/church/crud', {
    method: 'POST',
    body: JSON.stringify({ table, record: payloadRecord }),
  });
  return res.data;
}

export async function updateRecord<T = any>(table: string, id: number | string, updates: Record<string, any>): Promise<T> {
  const res = await apiFetch<{ data: T }>('/api/church/crud', {
    method: 'PATCH',
    body: JSON.stringify({ table, id, updates }),
  });
  return res.data;
}

export async function deleteRecord(table: string, id: number | string): Promise<void> {
  await apiFetch(`/api/church/crud?table=${encodeURIComponent(table)}&id=${encodeURIComponent(String(id))}`, {
    method: 'DELETE',
  });
}

export function exportCsv(filename: string, rows: Record<string, any>[]) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const csv = [
    keys.join(','),
    ...rows.map((r) =>
      keys.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
