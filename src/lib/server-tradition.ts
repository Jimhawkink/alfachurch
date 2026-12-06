import { NextRequest } from 'next/server';
import {
  ChurchTradition,
  ScopedTradition,
  normalizeTradition,
  filterRowsByTradition,
} from '@/lib/tradition';

export function isMissingTraditionColumnError(error: any): boolean {
  const code = String(error?.code || '');
  const msg = String(error?.message || '').toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    msg.includes('worship_tradition') ||
    msg.includes('worship_day') ||
    msg.includes('sabbath_services')
  );
}

export function resolveRequestTradition(
  req: NextRequest,
  fallback: ChurchTradition = 'sabbath'
): ChurchTradition {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('tradition');
  const h = req.headers.get('x-church-tradition');
  const c = req.cookies.get('alpha_church_tradition')?.value;
  return normalizeTradition(q || h || c, fallback);
}

export function stripTraditionColumns(obj: Record<string, any>): Record<string, any> {
  const copy = { ...obj };
  delete copy.worship_tradition;
  delete copy.worship_day;
  delete copy.sabbath_services;
  return copy;
}

export async function selectWithTraditionFallback<T = any>(
  supabase: any,
  table: string,
  tradition: ChurchTradition,
  buildQuery: (q: any) => any,
  defaultTradition: ScopedTradition = 'sabbath'
): Promise<{ data: T[]; schemaSeparated: boolean; error: any }> {
  let query = supabase.from(table).select('*');
  if (tradition !== 'all') {
    query = query.eq('worship_tradition', tradition);
  }
  query = buildQuery(query);

  const first = await query;
  if (!first.error) {
    const rows = (first.data || []) as T[];
    const hasCol = rows.some((r: any) => r && 'worship_tradition' in r);
    return { data: rows, schemaSeparated: hasCol || tradition !== 'all', error: null };
  }

  if (isMissingTraditionColumnError(first.error)) {
    const retryQuery = buildQuery(supabase.from(table).select('*'));
    const retry = await retryQuery;
    if (retry.error) {
      return { data: [], schemaSeparated: false, error: retry.error };
    }
    const raw = (retry.data || []) as T[];
    return {
      data: filterRowsByTradition(raw, tradition, defaultTradition),
      schemaSeparated: false,
      error: null,
    };
  }

  return { data: [], schemaSeparated: false, error: first.error };
}

export async function insertWithTraditionFallback(
  supabase: any,
  table: string,
  record: Record<string, any>
): Promise<{ data: any; error: any }> {
  const first = await supabase.from(table).insert([record]).select().single();
  if (!first.error || !isMissingTraditionColumnError(first.error)) {
    return first;
  }
  return await supabase.from(table).insert([stripTraditionColumns(record)]).select().single();
}

export async function updateWithTraditionFallback(
  supabase: any,
  table: string,
  id: number | string,
  updates: Record<string, any>
): Promise<{ data: any; error: any }> {
  const first = await supabase.from(table).update(updates).eq('id', id).select().single();
  if (!first.error || !isMissingTraditionColumnError(first.error)) {
    return first;
  }
  const clean = stripTraditionColumns(updates);
  if (Object.keys(clean).length === 0) {
    return await supabase.from(table).select('*').eq('id', id).single();
  }
  return await supabase.from(table).update(clean).eq('id', id).select().single();
}
