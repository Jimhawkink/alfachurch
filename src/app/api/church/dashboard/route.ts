export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { filterRowsByTradition, normalizeTradition, ScopedTradition } from '@/lib/tradition';
import { resolveRequestTradition } from '@/lib/server-tradition';

function summarizeTradition(
  tradition: ScopedTradition,
  allMembers: any[],
  allVisitors: any[],
  allServices: any[],
  allGiving: any[],
  allExpenses: any[],
  defaultTradition: ScopedTradition,
  monthKey: string
) {
  const mem = filterRowsByTradition(allMembers, tradition, defaultTradition);
  const vis = filterRowsByTradition(allVisitors, tradition, defaultTradition);
  const svc = filterRowsByTradition(allServices, tradition, defaultTradition);
  const giv = filterRowsByTradition(allGiving, tradition, defaultTradition);
  const exp = filterRowsByTradition(allExpenses, tradition, defaultTradition);

  const totalGiving = giv.reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
  const monthlyGiving = giv
    .filter((g: any) => String(g.giving_date || '').startsWith(monthKey))
    .reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
  const totalExpenses = exp.reduce((s: number, e: any) => s + Number(e.amount || 0), 0);

  return {
    membersCount: mem.length,
    visitorsCount: vis.length,
    servicesCount: svc.length,
    latestAttendance: svc[0]?.total_attendance || 0,
    latestServiceName: svc[0]?.service_name || (tradition === 'sabbath' ? 'No Sabbath service yet' : 'No Sunday service yet'),
    monthlyGiving,
    totalGiving,
    totalExpenses,
    netSurplus: totalGiving - totalExpenses,
  };
}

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
      rosterRes,
      assetsRes,
      branchesRes,
    ] = await Promise.all([
      supabase.from('members_church').select('*'),
      supabase.from('visitors_church').select('*').order('visit_date', { ascending: false }).limit(250),
      supabase.from('services_church').select('*').order('service_date', { ascending: false }).limit(60),
      supabase.from('tithes_offerings_church').select('*').order('giving_date', { ascending: false }).limit(700),
      supabase.from('pledges_church').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('expenses_church').select('*').order('expense_date', { ascending: false }).limit(300),
      supabase.from('prayer_requests_church').select('*').order('created_at', { ascending: false }).limit(80),
      supabase.from('events_church').select('*').gte('start_datetime', new Date(Date.now() - 86400000).toISOString()).order('start_datetime', { ascending: true }).limit(25),
      supabase.from('ministries_church').select('*').eq('is_active', true),
      supabase.from('cell_groups_church').select('*').eq('is_active', true),
      supabase.from('details_church').select('*').eq('id', 1).single(),
      supabase.from('welfare_benevolence_church').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('volunteers_roster_church').select('*').order('service_date', { ascending: false }).limit(50),
      supabase.from('assets_church').select('id, current_value, condition'),
      supabase.from('branches_church').select('*').eq('is_active', true),
    ]);

    const details = detailsRes.data || null;
    const defaultChurchTradition: ScopedTradition =
      normalizeTradition(details?.worship_tradition, 'sabbath') === 'sunday' ? 'sunday' : 'sabbath';

    const requested = resolveRequestTradition(req, defaultChurchTradition);

    const allMembers = membersRes.data || [];
    const allVisitors = visitorsRes.data || [];
    const allServices = servicesRes.data || [];
    const allGiving = givingRes.data || [];
    const allPledges = pledgesRes.data || [];
    const allExpenses = expensesRes.data || [];
    const allPrayers = prayersRes.data || [];
    const allEvents = eventsRes.data || [];
    const allMinistries = ministriesRes.data || [];
    const allCells = cellsRes.data || [];
    const allWelfare = welfareRes.data || [];
    const allRoster = rosterRes.data || [];
    const assets = assetsRes.data || [];
    const branches = branchesRes.data || [];

    const schemaSeparated =
      (details && 'worship_tradition' in details) ||
      allServices.some((r: any) => 'worship_tradition' in r) ||
      allMembers.some((r: any) => 'worship_tradition' in r) ||
      branches.some((r: any) => 'worship_tradition' in r);

    const now = new Date();
    const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthKey = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;

    const comparison = {
      sabbath: summarizeTradition('sabbath', allMembers, allVisitors, allServices, allGiving, allExpenses, defaultChurchTradition, thisMonthKey),
      sunday: summarizeTradition('sunday', allMembers, allVisitors, allServices, allGiving, allExpenses, defaultChurchTradition, thisMonthKey),
    };

    const members = filterRowsByTradition(allMembers, requested, defaultChurchTradition);
    const visitors = filterRowsByTradition(allVisitors, requested, defaultChurchTradition);
    const services = filterRowsByTradition(allServices, requested, defaultChurchTradition);
    const giving = filterRowsByTradition(allGiving, requested, defaultChurchTradition);
    const pledges = filterRowsByTradition(allPledges, requested, defaultChurchTradition);
    const expenses = filterRowsByTradition(allExpenses, requested, defaultChurchTradition);
    const prayers = filterRowsByTradition(allPrayers, requested, defaultChurchTradition);
    const events = filterRowsByTradition(allEvents, requested, defaultChurchTradition);
    const ministries = filterRowsByTradition(allMinistries, requested, defaultChurchTradition);
    const cells = filterRowsByTradition(allCells, requested, defaultChurchTradition);
    const welfare = filterRowsByTradition(allWelfare, requested, defaultChurchTradition);
    const roster = filterRowsByTradition(allRoster, requested, defaultChurchTradition);

    const totalGivingAll = giving.reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
    const monthlyGiving = giving
      .filter((g: any) => String(g.giving_date || '').startsWith(thisMonthKey))
      .reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
    const prevMonthGiving = giving
      .filter((g: any) => String(g.giving_date || '').startsWith(lastMonthKey))
      .reduce((s: number, g: any) => s + Number(g.amount || 0), 0);

    const totalExpensesAll = expenses.reduce((s: number, e: any) => s + Number(e.amount || 0), 0);
    const monthlyExpenses = expenses
      .filter((e: any) => String(e.expense_date || '').startsWith(thisMonthKey))
      .reduce((s: number, e: any) => s + Number(e.amount || 0), 0);

    const totalPledged = pledges.reduce((s: number, p: any) => s + Number(p.pledged_amount || 0), 0);
    const totalPledgePaid = pledges.reduce((s: number, p: any) => s + Number(p.paid_amount || 0), 0);
    const totalWelfareDisbursed = welfare
      .filter((w: any) => w.status === 'Disbursed')
      .reduce((s: number, w: any) => s + Number(w.amount_disbursed || 0), 0);
    const totalAssetsValue = assets.reduce((s: number, a: any) => s + Number(a.current_value || 0), 0);

    // 12-month Stewardship + Attendance trend (tradition-scoped)
    const monthlyTrend: { label: string; giving: number; expenses: number; net: number; attendance: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-KE', { month: 'short' });
      const gSum = giving
        .filter((g: any) => String(g.giving_date || '').startsWith(key))
        .reduce((s: number, g: any) => s + Number(g.amount || 0), 0);
      const eSum = expenses
        .filter((e: any) => String(e.expense_date || '').startsWith(key))
        .reduce((s: number, e: any) => s + Number(e.amount || 0), 0);
      const monthServices = services.filter((sv: any) => String(sv.service_date || '').startsWith(key));
      const avgAtt = monthServices.length
        ? Math.round(monthServices.reduce((s: number, sv: any) => s + Number(sv.total_attendance || 0), 0) / monthServices.length)
        : 0;
      monthlyTrend.push({ label, giving: gSum, expenses: eSum, net: gSum - eSum, attendance: avgAtt });
    }

    const byTypeMap: Record<string, number> = {};
    const byMethodMap: Record<string, number> = {};
    for (const g of giving) {
      const t = g.giving_type || 'Offering';
      byTypeMap[t] = (byTypeMap[t] || 0) + Number(g.amount || 0);
      const m = g.payment_method || 'M-Pesa';
      byMethodMap[m] = (byMethodMap[m] || 0) + Number(g.amount || 0);
    }

    const serviceSeries = [...services]
      .slice(0, 10)
      .reverse()
      .map((s: any) => ({
        date: String(s.service_date || '').slice(5, 10),
        name: s.service_name,
        total: Number(s.total_attendance || 0),
        men: Number(s.men_count || 0),
        women: Number(s.women_count || 0),
        youth: Number(s.youth_count || 0),
        children: Number(s.children_count || 0),
        visitors: Number(s.visitors_count || 0),
        salvations: Number(s.salvations_count || 0),
      }));

    const funnelStages = ['New', 'Contacted', 'Visited', 'Discipleship', 'Integrated'];
    const visitorFunnel = funnelStages.map((stage) => ({
      stage,
      count: visitors.filter((v: any) => v.follow_up_status === stage).length,
    }));

    const latestService = services[0] || null;
    const prevService = services[1] || null;
    const baptizedCount = members.filter((m: any) => String(m.baptism_status || '').startsWith('Baptized')).length;
    const totalSalvations = services.reduce((s: number, sv: any) => s + Number(sv.salvations_count || 0), 0);

    return NextResponse.json({
      church: details,
      branches,
      activeTradition: requested,
      defaultChurchTradition,
      schemaSeparated,
      comparison,
      kpis: {
        totalMembers: members.length,
        activeMembers: members.filter((m: any) => m.membership_status === 'Active').length,
        newConverts: members.filter((m: any) => m.membership_status === 'New Convert').length,
        baptizedMembers: baptizedCount,
        baptizedPct: members.length ? Math.round((baptizedCount / members.length) * 100) : 0,
        maleMembers: members.filter((m: any) => m.gender === 'Male').length,
        femaleMembers: members.filter((m: any) => m.gender === 'Female').length,
        totalVisitors: visitors.length,
        pendingVisitors: visitors.filter((v: any) => v.follow_up_status === 'New' || v.follow_up_status === 'Contacted').length,
        integratedVisitors: visitors.filter((v: any) => v.follow_up_status === 'Integrated').length,
        latestAttendance: latestService?.total_attendance || 0,
        prevAttendance: prevService?.total_attendance || 0,
        latestServiceName: latestService?.service_name || (requested === 'sabbath' ? 'No Sabbath service logged' : requested === 'sunday' ? 'No Sunday service logged' : 'No service logged'),
        latestSalvations: latestService?.salvations_count || 0,
        totalSalvations,
        monthlyGiving,
        prevMonthGiving,
        totalGivingAll,
        monthlyExpenses,
        totalExpensesAll,
        netSurplus: totalGivingAll - totalExpensesAll,
        totalPledged,
        totalPledgePaid,
        pledgeCompletionPct: totalPledged > 0 ? Math.round((totalPledgePaid / totalPledged) * 100) : 0,
        totalWelfareDisbursed,
        activePrayers: prayers.filter((p: any) => p.status === 'Praying').length,
        answeredPrayers: prayers.filter((p: any) => p.status === 'Answered').length,
        ministriesCount: ministries.length,
        cellGroupsCount: cells.length,
        totalAssetsValue,
        upcomingEventsCount: events.length,
      },
      monthlyTrend,
      serviceSeries,
      visitorFunnel,
      givingBreakdown: Object.entries(byTypeMap)
        .map(([type, total]) => ({ type, total }))
        .sort((a, b) => b.total - a.total),
      paymentMethods: Object.entries(byMethodMap)
        .map(([method, total]) => ({ method, total }))
        .sort((a, b) => b.total - a.total),
      recentGiving: giving.slice(0, 20),
      recentServices: services.slice(0, 12),
      recentVisitors: visitors.slice(0, 15),
      pledges: pledges.slice(0, 15),
      recentPrayers: prayers.slice(0, 15),
      upcomingEvents: events,
      ministries,
      cells,
      roster,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Dashboard query failed' }, { status: 500 });
  }
}
