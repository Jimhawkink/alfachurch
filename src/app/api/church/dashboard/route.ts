export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const supabase = getServiceSupabase();

    const [
      membersRes,
      visitorsRes,
      servicesRes,
      givingRes,
      pledgesRes,
      expensesRes,
      prayersRes,
      eventsRes,
      ministriesRes,
      cellsRes,
      detailsRes,
      welfareRes,
    ] = await Promise.all([
      supabase.from('members_church').select('id, gender, membership_status, baptism_status, joined_date'),
      supabase.from('visitors_church').select('id, full_name, follow_up_status, visit_date, service_attended').order('visit_date', { ascending: false }).limit(50),
      supabase.from('services_church').select('*').order('service_date', { ascending: false }).limit(12),
      supabase.from('tithes_offerings_church').select('id, donor_name, giving_type, amount, payment_method, giving_date, receipt_number').order('giving_date', { ascending: false }).limit(200),
      supabase.from('pledges_church').select('id, campaign_name, pledged_amount, paid_amount, status'),
      supabase.from('expenses_church').select('id, category, amount, expense_date, status'),
      supabase.from('prayer_requests_church').select('id, requester_name, category, status, created_at').order('created_at', { ascending: false }).limit(20),
      supabase.from('events_church').select('id, title, category, start_datetime, location, capacity').gte('start_datetime', new Date().toISOString()).order('start_datetime', { ascending: true }).limit(6),
      supabase.from('ministries_church').select('id, ministry_name').eq('is_active', true),
      supabase.from('cell_groups_church').select('id, cell_name').eq('is_active', true),
      supabase.from('details_church').select('*').eq('id', 1).single(),
      supabase.from('welfare_benevolence_church').select('id, amount_disbursed, status'),
    ]);

    const members = membersRes.data || [];
    const visitors = visitorsRes.data || [];
    const services = servicesRes.data || [];
    const giving = givingRes.data || [];
    const pledges = pledgesRes.data || [];
    const expenses = expensesRes.data || [];
    const prayers = prayersRes.data || [];
    const events = eventsRes.data || [];
    const welfare = welfareRes.data || [];

    const now = new Date();
    const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const totalGivingAll = giving.reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
    const monthlyGiving = giving
      .filter((g: any) => String(g.giving_date || '').startsWith(thisMonthKey))
      .reduce((s: number, g: any) => s + Number(g.amount || 0), 0);

    const monthlyExpenses = expenses
      .filter((e: any) => String(e.expense_date || '').startsWith(thisMonthKey))
      .reduce((s: number, e: any) => s + Number(e.amount || 0), 0);

    const totalPledged = pledges.reduce((s: number, p: any) => s + Number(p.pledged_amount || 0), 0);
    const totalPledgePaid = pledges.reduce((s: number, p: any) => s + Number(p.paid_amount || 0), 0);
    const totalWelfareDisbursed = welfare
      .filter((w: any) => w.status === 'Disbursed')
      .reduce((s: number, w: any) => s + Number(w.amount_disbursed || 0), 0);

    // 6-month trend
    const monthlyTrend: { label: string; giving: number; expenses: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-KE', { month: 'short' });
      const gSum = giving
        .filter((g: any) => String(g.giving_date || '').startsWith(key))
        .reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
      const eSum = expenses
        .filter((e: any) => String(e.expense_date || '').startsWith(key))
        .reduce((s: number, e: any) => s + Number(e.amount || 0), 0);
      monthlyTrend.push({ label, giving: gSum, expenses: eSum });
    }

    // Breakdown by giving_type
    const byTypeMap: Record<string, number> = {};
    for (const g of giving) {
      const t = g.giving_type || 'Offering';
      byTypeMap[t] = (byTypeMap[t] || 0) + Number(g.amount || 0);
    }

    const latestService = services[0] || null;

    return NextResponse.json({
      church: detailsRes.data || null,
      kpis: {
        totalMembers: members.length,
        activeMembers: members.filter((m: any) => m.membership_status === 'Active').length,
        baptizedMembers: members.filter((m: any) => String(m.baptism_status || '').startsWith('Baptized')).length,
        maleMembers: members.filter((m: any) => m.gender === 'Male').length,
        femaleMembers: members.filter((m: any) => m.gender === 'Female').length,
        totalVisitors: visitors.length,
        pendingVisitors: visitors.filter((v: any) => v.follow_up_status === 'New' || v.follow_up_status === 'Contacted').length,
        latestAttendance: latestService?.total_attendance || 0,
        latestServiceName: latestService?.service_name || 'No service logged',
        latestSalvations: latestService?.salvations_count || 0,
        monthlyGiving,
        totalGivingAll,
        monthlyExpenses,
        totalPledged,
        totalPledgePaid,
        pledgeCompletionPct: totalPledged > 0 ? Math.round((totalPledgePaid / totalPledged) * 100) : 0,
        totalWelfareDisbursed,
        activePrayers: prayers.filter((p: any) => p.status === 'Praying').length,
        ministriesCount: (ministriesRes.data || []).length,
        cellGroupsCount: (cellsRes.data || []).length,
      },
      monthlyTrend,
      givingBreakdown: Object.entries(byTypeMap).map(([type, total]) => ({ type, total })),
      recentGiving: giving.slice(0, 8),
      recentServices: services.slice(0, 6),
      recentVisitors: visitors.slice(0, 6),
      upcomingEvents: events,
      recentPrayers: prayers.slice(0, 6),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Dashboard query failed' }, { status: 500 });
  }
}
