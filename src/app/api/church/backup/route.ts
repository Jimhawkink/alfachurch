export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';

const CHURCH_BACKUP_TABLES = [
  'details_church',
  'branches_church',
  'families_church',
  'cell_groups_church',
  'ministries_church',
  'members_church',
  'visitors_church',
  'services_church',
  'attendance_church',
  'volunteers_roster_church',
  'giving_funds_church',
  'tithes_offerings_church',
  'pledges_church',
  'pledge_payments_church',
  'expenses_church',
  'welfare_benevolence_church',
  'staff_church',
  'payroll_church',
  'prayer_requests_church',
  'pastoral_care_church',
  'sacraments_church',
  'sermons_church',
  'events_church',
  'assets_church',
  'announcements_church',
  'message_logs_church',
];

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req, ['pastor', 'treasurer', 'auditor']);
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = getServiceSupabase();
  const payload: Record<string, any> = {
    _meta: {
      system: 'Alpha Church Management System (_Church)',
      exported_at: new Date().toISOString(),
      exported_by: auth.session.username,
    },
  };

  for (const tbl of CHURCH_BACKUP_TABLES) {
    const { data, error } = await supabase.from(tbl).select('*').limit(5000);
    payload[tbl] = error ? { error: error.message } : data || [];
  }

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': `attachment; filename="alpha-church-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
