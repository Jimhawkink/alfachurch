export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { generateChurchCode } from '@/lib/church-utils';
import { filterRowsByTradition, normalizeTradition, ScopedTradition } from '@/lib/tradition';
import { resolveRequestTradition, insertWithTraditionFallback } from '@/lib/server-tradition';

/**
 * Unified Mobile API for AlphaChurch APK (Member, Leader, Treasurer, Pastor).
 * Authenticated via signed Bearer token from /api/auth/portal-login.
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = getServiceSupabase();
  const session = auth.session;
  const role = (session.role || session.user_type || 'member').toLowerCase();

  try {
    const [detailsRes, announcementsRes, sermonsRes, eventsRes, fundsRes, ministriesRes, cellsRes] = await Promise.all([
      supabase.from('details_church').select('*').eq('id', 1).single(),
      supabase.from('announcements_church').select('*').order('created_at', { ascending: false }).limit(15),
      supabase.from('sermons_church').select('*').order('sermon_date', { ascending: false }).limit(15),
      supabase.from('events_church').select('*').gte('start_datetime', new Date(Date.now() - 86400000).toISOString()).order('start_datetime', { ascending: true }).limit(15),
      supabase.from('giving_funds_church').select('*').eq('is_active', true),
      supabase.from('ministries_church').select('*').eq('is_active', true),
      supabase.from('cell_groups_church').select('*').eq('is_active', true),
    ]);

    // Member-specific giving, pledges, prayers
    let myGiving: any[] = [];
    let myPledges: any[] = [];
    if (session.linked_member_id) {
      const [mg, mp] = await Promise.all([
        supabase.from('tithes_offerings_church').select('*').eq('member_id', session.linked_member_id).order('giving_date', { ascending: false }).limit(30),
        supabase.from('pledges_church').select('*').eq('member_id', session.linked_member_id).order('created_at', { ascending: false }),
      ]);
      myGiving = mg.data || [];
      myPledges = mp.data || [];
    }

    // Role-elevated data (pastor / treasurer / leader)
    let adminStats: any = null;
    let membersList: any[] = [];
    let visitorsList: any[] = [];
    let prayersList: any[] = [];
    let allGiving: any[] = [];
    let allPledges: any[] = [];
    let expensesList: any[] = [];
    let servicesList: any[] = [];
    let rosterList: any[] = [];

    if (['pastor', 'super_admin', 'treasurer', 'leader', 'elder', 'secretary'].includes(role)) {
      const [mRes, sRes, rRes] = await Promise.all([
        supabase.from('members_church').select('id, member_number, first_name, last_name, phone, membership_status, membership_type, baptism_status, cell_group_id, primary_ministry_id').order('first_name'),
        supabase.from('services_church').select('*').order('service_date', { ascending: false }).limit(10),
        supabase.from('volunteers_roster_church').select('*').order('service_date', { ascending: false }).limit(20),
      ]);
      membersList = mRes.data || [];
      servicesList = sRes.data || [];
      rosterList = rRes.data || [];
    }

    if (['pastor', 'super_admin', 'elder'].includes(role)) {
      const [vRes, pRes] = await Promise.all([
        supabase.from('visitors_church').select('*').order('visit_date', { ascending: false }).limit(25),
        supabase.from('prayer_requests_church').select('*').order('created_at', { ascending: false }).limit(25),
      ]);
      visitorsList = vRes.data || [];
      prayersList = pRes.data || [];
    }

    if (['treasurer', 'pastor', 'super_admin', 'elder'].includes(role)) {
      const [gRes, plRes, exRes] = await Promise.all([
        supabase.from('tithes_offerings_church').select('*').order('giving_date', { ascending: false }).limit(40),
        supabase.from('pledges_church').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('expenses_church').select('*').order('expense_date', { ascending: false }).limit(30),
      ]);
      allGiving = gRes.data || [];
      allPledges = plRes.data || [];
      expensesList = exRes.data || [];
    }

    const churchDetails = detailsRes.data || null;
    const defaultTradition: ScopedTradition =
      normalizeTradition(churchDetails?.worship_tradition, 'sabbath') === 'sunday' ? 'sunday' : 'sabbath';
    const activeTradition = resolveRequestTradition(req, defaultTradition);

    // Filter congregation, announcements, sermons, events, services cleanly by tradition
    const fAnnouncements = filterRowsByTradition(announcementsRes.data || [], activeTradition, defaultTradition);
    const fSermons = filterRowsByTradition(sermonsRes.data || [], activeTradition, defaultTradition);
    const fEvents = filterRowsByTradition(eventsRes.data || [], activeTradition, defaultTradition);
    const fMinistries = filterRowsByTradition(ministriesRes.data || [], activeTradition, defaultTradition);
    const fCells = filterRowsByTradition(cellsRes.data || [], activeTradition, defaultTradition);
    const fMembers = filterRowsByTradition(membersList, activeTradition, defaultTradition);
    const fVisitors = filterRowsByTradition(visitorsList, activeTradition, defaultTradition);
    const fPrayers = filterRowsByTradition(prayersList, activeTradition, defaultTradition);
    const fGiving = filterRowsByTradition(allGiving, activeTradition, defaultTradition);
    const fPledges = filterRowsByTradition(allPledges, activeTradition, defaultTradition);
    const fExpenses = filterRowsByTradition(expensesList, activeTradition, defaultTradition);
    const fServices = filterRowsByTradition(servicesList, activeTradition, defaultTradition);
    const fRoster = filterRowsByTradition(rosterList, activeTradition, defaultTradition);

    const totalGiving = fGiving.reduce((s, g) => s + Number(g.amount || 0), 0);
    const totalExpenses = fExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    adminStats = {
      membersCount: fMembers.length,
      visitorsPending: fVisitors.filter((v) => v.follow_up_status === 'New').length,
      prayersActive: fPrayers.filter((p) => p.status === 'Praying').length,
      latestAttendance: fServices[0]?.total_attendance || 0,
      totalGiving,
      totalExpenses,
      netBalance: totalGiving - totalExpenses,
    };

    const { data: chatMsgs } = await supabase
      .from('fellowship_messages_church')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);

    return NextResponse.json({
      church: churchDetails,
      activeTradition,
      announcements: fAnnouncements,
      sermons: fSermons,
      events: fEvents,
      funds: fundsRes.data || [],
      ministries: fMinistries,
      cellGroups: fCells,
      myGiving,
      myPledges,
      adminStats,
      membersList: fMembers,
      visitorsList: fVisitors,
      prayersList: fPrayers,
      allGiving: fGiving,
      allPledges: fPledges,
      expensesList: fExpenses,
      servicesList: fServices,
      rosterList: fRoster,
      chatMessages: (chatMsgs || []).reverse(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Mobile sync failed' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;

  const session = auth.session;
  const role = (session.role || session.user_type || 'member').toLowerCase();
  const supabase = getServiceSupabase();

  try {
    const body = await req.json();
    const action = String(body.action || '');
    const reqTradition = resolveRequestTradition(req, normalizeTradition(body.worship_tradition, 'sabbath'));
    const writeTradition: ScopedTradition = reqTradition === 'sunday' ? 'sunday' : 'sabbath';

    if (action === 'submit_prayer') {
      const { data, error } = await insertWithTraditionFallback(supabase, 'prayer_requests_church', {
        member_id: session.linked_member_id ?? null,
        requester_name: body.is_anonymous ? 'Anonymous Believer' : session.full_name,
        requester_phone: session.phone || null,
        category: body.category || 'General',
        request_text: String(body.request_text || '').trim(),
        is_confidential: !!body.is_confidential,
        is_anonymous: !!body.is_anonymous,
        status: 'Praying',
        worship_tradition: writeTradition,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data });
    }

    if (action === 'rsvp_event') {
      const { data, error } = await supabase
        .from('event_registrations_church')
        .insert([
          {
            event_id: body.event_id,
            member_id: session.linked_member_id ?? null,
            attendee_name: session.full_name,
            attendee_phone: session.phone || null,
            attendee_email: session.email || null,
            guests_count: Number(body.guests_count || 1),
          },
        ])
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data });
    }

    if (action === 'send_chat') {
      const text = String(body.message_text || '').trim();
      if (!text) return NextResponse.json({ error: 'Empty message' }, { status: 400 });
      const { data, error } = await supabase
        .from('fellowship_messages_church')
        .insert([
          {
            room_key: body.room_key || 'general_church',
            sender_id: session.id,
            sender_name: session.full_name,
            sender_role: role,
            message_text: text,
          },
        ])
        .select()
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data });
    }

    if (action === 'record_giving' && ['treasurer', 'pastor', 'super_admin'].includes(role)) {
      const receipt = generateChurchCode('CH');
      const { data, error } = await insertWithTraditionFallback(supabase, 'tithes_offerings_church', {
        receipt_number: receipt,
        member_id: body.member_id || null,
        donor_name: body.donor_name || 'Congregation Member',
        donor_phone: body.donor_phone || null,
        giving_type: body.giving_type || 'Tithe',
        amount: Number(body.amount),
        payment_method: body.payment_method || 'M-Pesa',
        mpesa_code: body.mpesa_code || null,
        recorded_by: session.full_name,
        giving_date: new Date().toISOString().slice(0, 10),
        worship_tradition: writeTradition,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      await auditLog({ action: 'mobile_record_giving', actor_id: session.id, actor_name: session.username, details: { receipt, amount: body.amount, tradition: writeTradition } });
      return NextResponse.json({ data });
    }

    if (action === 'record_service_attendance' && ['pastor', 'super_admin', 'leader', 'secretary'].includes(role)) {
      const isSabbath = writeTradition === 'sabbath';
      const { data, error } = await insertWithTraditionFallback(supabase, 'services_church', {
        service_name: body.service_name || (isSabbath ? 'Sabbath Divine Service' : 'Sunday Celebration Service'),
        service_type: body.service_type || (isSabbath ? 'Divine Service' : 'Sunday Service'),
        service_date: body.service_date || new Date().toISOString().slice(0, 10),
        preacher: body.preacher || 'Senior Pastor',
        men_count: Number(body.men_count || 0),
        women_count: Number(body.women_count || 0),
        youth_count: Number(body.youth_count || 0),
        children_count: Number(body.children_count || 0),
        visitors_count: Number(body.visitors_count || 0),
        salvations_count: Number(body.salvations_count || 0),
        worship_tradition: writeTradition,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data });
    }

    if (action === 'add_visitor' && ['pastor', 'super_admin', 'leader', 'secretary'].includes(role)) {
      const isSabbath = writeTradition === 'sabbath';
      const { data, error } = await insertWithTraditionFallback(supabase, 'visitors_church', {
        full_name: body.full_name,
        phone: body.phone,
        residence: body.residence || '',
        service_attended: body.service_attended || (isSabbath ? 'Sabbath Divine Service' : 'Sunday Main Service'),
        prayer_need: body.prayer_need || '',
        follow_up_status: 'New',
        worship_tradition: writeTradition,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ data });
    }

    return NextResponse.json({ error: 'Unauthorized or unsupported mobile action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Action failed' }, { status: 500 });
  }
}
