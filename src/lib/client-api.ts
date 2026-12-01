export function getCsrfToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|;\s*)alpha_church_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : '';
}

export async function apiFetch<T = any>(url: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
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

export async function fetchTable<T = any>(table: string, limit = 300): Promise<T[]> {
  const res = await apiFetch<{ data: T[] }>(`/api/church/crud?table=${encodeURIComponent(table)}&limit=${limit}`);
  return res.data || [];
}

export async function insertRecord<T = any>(table: string, record: Record<string, any>): Promise<T> {
  const res = await apiFetch<{ data: T }>('/api/church/crud', {
    method: 'POST',
    body: JSON.stringify({ table, record }),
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
