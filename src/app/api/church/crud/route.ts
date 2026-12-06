export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, validateCsrf, hashPassword, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { TRADITION_SCOPED_TABLES } from '@/lib/tradition';
import {
  resolveRequestTradition,
  selectWithTraditionFallback,
  insertWithTraditionFallback,
  updateWithTraditionFallback,
} from '@/lib/server-tradition';

// Strict allowlist of _Church tables and permitted roles
const TABLE_POLICIES: Record<string, { read: string[]; write: string[]; orderBy?: string }> = {
  details_church:            { read: ['*'], write: ['super_admin', 'pastor'] },
  branches_church:           { read: ['*'], write: ['super_admin', 'pastor'] },
  families_church:           { read: ['*'], write: ['super_admin', 'pastor', 'secretary'] },
  cell_groups_church:        { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'] },
  cell_attendance_church:    { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'meeting_date' },
  ministries_church:         { read: ['*'], write: ['super_admin', 'pastor', 'secretary'] },
  ministry_members_church:   { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'] },
  members_church:            { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'elder'], orderBy: 'created_at' },
  visitors_church:           { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'elder', 'ministry_leader'], orderBy: 'visit_date' },
  services_church:           { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'service_date' },
  attendance_church:         { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'attendance_date' },
  biometric_devices_church:  { read: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], write: ['super_admin', 'pastor', 'secretary'], orderBy: 'id' },
  biometric_enrollments_church: { read: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'enrolled_at' },
  biometric_logs_church:     { read: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'punch_time' },
  volunteers_roster_church:  { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'service_date' },
  sunday_school_church:      { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'] },
  giving_funds_church:       { read: ['*'], write: ['super_admin', 'treasurer', 'pastor'] },
  tithes_offerings_church:   { read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer', 'pastor'], orderBy: 'giving_date' },
  pledges_church:            { read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer', 'pastor'], orderBy: 'created_at' },
  pledge_payments_church:    { read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer', 'pastor'], orderBy: 'payment_date' },
  expenses_church:           { read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer', 'pastor'], orderBy: 'expense_date' },
  accounts_church:           { read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer', 'pastor'], orderBy: 'id' },
  mpesa_transactions_church: { read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer', 'pastor'], orderBy: 'created_at' },
  welfare_benevolence_church:{ read: ['super_admin', 'pastor', 'elder', 'treasurer', 'auditor'], write: ['super_admin', 'pastor', 'treasurer', 'elder'], orderBy: 'created_at' },
  staff_church:              { read: ['super_admin', 'pastor', 'treasurer', 'auditor'], write: ['super_admin', 'pastor', 'treasurer'] },
  payroll_church:            { read: ['super_admin', 'pastor', 'treasurer', 'auditor'], write: ['super_admin', 'treasurer'], orderBy: 'pay_month' },
  prayer_requests_church:    { read: ['super_admin', 'pastor', 'elder', 'ministry_leader'], write: ['super_admin', 'pastor', 'elder', 'ministry_leader', 'secretary'], orderBy: 'created_at' },
  pastoral_care_church:      { read: ['super_admin', 'pastor', 'elder'], write: ['super_admin', 'pastor', 'elder'], orderBy: 'care_date' },
  sacraments_church:         { read: ['super_admin', 'pastor', 'elder', 'secretary'], write: ['super_admin', 'pastor', 'secretary'], orderBy: 'ceremony_date' },
  sermons_church:            { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'sermon_date' },
  events_church:             { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'start_datetime' },
  event_registrations_church:{ read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'] },
  assets_church:             { read: ['*'], write: ['super_admin', 'pastor', 'treasurer', 'secretary'] },
  announcements_church:      { read: ['*'], write: ['super_admin', 'pastor', 'secretary', 'ministry_leader'], orderBy: 'created_at' },
  message_logs_church:       { read: ['super_admin', 'pastor', 'secretary', 'treasurer', 'auditor'], write: ['super_admin', 'pastor', 'secretary', 'treasurer'], orderBy: 'created_at' },
  users_church:              { read: ['super_admin', 'pastor', 'elder', 'auditor'], write: ['super_admin', 'pastor'] },
  portal_users_church:       { read: ['super_admin', 'pastor', 'secretary'], write: ['super_admin', 'pastor', 'secretary'] },
  audit_log_church:          { read: ['super_admin', 'pastor', 'elder', 'auditor'], write: [], orderBy: 'created_at' },
};

function canAccess(role: string, allowed: string[]): boolean {
  const r = role.toLowerCase();
  if (r === 'super_admin' || r === 'super-admin') return true;
  if (allowed.includes('*')) return true;
  return allowed.includes(r);
}

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const table = (searchParams.get('table') || '').toLowerCase();
  const policy = TABLE_POLICIES[table];
  if (!policy) {
    return NextResponse.json({ error: `Unknown or restricted table: ${table}` }, { status: 400 });
  }
  if (!canAccess(auth.session.role, policy.read)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const limit = Math.min(Number(searchParams.get('limit') || 250), 1000);
  const supabase = getServiceSupabase();
  const isScoped = TRADITION_SCOPED_TABLES.has(table);
  const requestedTradition = isScoped ? resolveRequestTradition(req, 'all') : 'all';

  const { data, schemaSeparated, error } = await selectWithTraditionFallback(
    supabase,
    table,
    requestedTradition,
    (q) => {
      let ordered = policy.orderBy ? q.order(policy.orderBy, { ascending: false }) : q.order('id', { ascending: false });
      return ordered.limit(limit);
    },
    'sabbath'
  );
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Never send password hashes to client
  const sanitized = (data || []).map((row: any) => {
    if ('password_hash' in row) {
      const { password_hash, ...rest } = row;
      return rest;
    }
    return row;
  });

  return NextResponse.json({ data: sanitized, tradition: requestedTradition, schemaSeparated });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const body = await req.json();
  const table = String(body?.table || '').toLowerCase();
  const policy = TABLE_POLICIES[table];
  if (!policy || policy.write.length === 0) {
    return NextResponse.json({ error: `Table not writable: ${table}` }, { status: 400 });
  }
  if (!canAccess(auth.session.role, policy.write)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const record = { ...(body?.record || {}) };
  if ((table === 'users_church' || table === 'portal_users_church') && record.password) {
    record.password_hash = await hashPassword(String(record.password));
    delete record.password;
  }
  if (TRADITION_SCOPED_TABLES.has(table) && !record.worship_tradition) {
    const reqTrad = resolveRequestTradition(req, 'sabbath');
    record.worship_tradition = reqTrad === 'sunday' ? 'sunday' : 'sabbath';
  }

  const supabase = getServiceSupabase();
  const { data, error } = await insertWithTraditionFallback(supabase, table, record);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // If recording a pledge payment, automatically increment pledge paid_amount and status
  if (table === 'pledge_payments_church' && record.pledge_id && record.amount) {
    const { data: pledge } = await supabase
      .from('pledges_church')
      .select('pledged_amount, paid_amount')
      .eq('id', record.pledge_id)
      .single();
    if (pledge) {
      const newPaid = Number(pledge.paid_amount || 0) + Number(record.amount);
      const status = newPaid >= Number(pledge.pledged_amount) ? 'Fulfilled' : 'Partial';
      await supabase
        .from('pledges_church')
        .update({ paid_amount: newPaid, status, updated_at: new Date().toISOString() })
        .eq('id', record.pledge_id);
    }
  }

  await auditLog({
    action: `insert_${table}`,
    actor_id: auth.session.id,
    actor_name: auth.session.username,
    actor_role: auth.session.role,
    target_table: table,
    target_id: String(data?.id || ''),
  });

  if (data && 'password_hash' in data) delete data.password_hash;
  return NextResponse.json({ data });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const body = await req.json();
  const table = String(body?.table || '').toLowerCase();
  const id = body?.id;
  const policy = TABLE_POLICIES[table];
  if (!policy || policy.write.length === 0 || !id) {
    return NextResponse.json({ error: 'Invalid table or record id' }, { status: 400 });
  }
  if (!canAccess(auth.session.role, policy.write)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const updates = { ...(body?.updates || {}) };
  delete updates.id;
  delete updates.created_at;
  if ((table === 'users_church' || table === 'portal_users_church') && updates.password) {
    updates.password_hash = await hashPassword(String(updates.password));
    delete updates.password;
  }

  const supabase = getServiceSupabase();
  const { data, error } = await updateWithTraditionFallback(supabase, table, id, updates);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await auditLog({
    action: `update_${table}`,
    actor_id: auth.session.id,
    actor_name: auth.session.username,
    actor_role: auth.session.role,
    target_table: table,
    target_id: String(id),
  });

  if (data && 'password_hash' in data) delete data.password_hash;
  return NextResponse.json({ data });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const table = (searchParams.get('table') || '').toLowerCase();
  const id = searchParams.get('id');
  const policy = TABLE_POLICIES[table];
  if (!policy || policy.write.length === 0 || !id) {
    return NextResponse.json({ error: 'Invalid table or id' }, { status: 400 });
  }
  if (!canAccess(auth.session.role, policy.write)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const supabase = getServiceSupabase();
  const { error } = await supabase.from(table).delete().eq('id', id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await auditLog({
    action: `delete_${table}`,
    actor_id: auth.session.id,
    actor_name: auth.session.username,
    actor_role: auth.session.role,
    target_table: table,
    target_id: String(id),
  });

  return NextResponse.json({ success: true });
}
