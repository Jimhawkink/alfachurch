export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import {
  verifyPassword,
  isBcryptHash,
  hashPassword,
  setSessionCookie,
  checkRateLimit,
  recordFailedAttempt,
  clearFailedAttempts,
  auditLog,
} from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || req.headers.get('x-real-ip') || 'unknown';

    let body: { username?: string; password?: string };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
    }

    const username = body?.username?.trim() || '';
    const password = body?.password?.trim() || '';
    if (!username || !password) {
      return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
    }

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
      return NextResponse.json(
        { error: 'Missing Supabase environment variables on server.' },
        { status: 500 }
      );
    }

    const ipKey = `church_portal_ip:${ip}`;
    const userKey = `church_portal_user:${username.toLowerCase()}`;
    if (!checkRateLimit(ipKey).allowed || !checkRateLimit(userKey).allowed) {
      return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
    }

    const supabase = getServiceSupabase();
    const { data: portalUser, error } = await supabase
      .from('portal_users_church')
      .select('*')
      .ilike('username', username)
      .eq('is_active', true)
      .single();

    if (error && error.code !== 'PGRST116') {
      return NextResponse.json({ error: `Database error: ${error.message}` }, { status: 500 });
    }
    if (!portalUser) {
      recordFailedAttempt(ipKey);
      recordFailedAttempt(userKey);
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
    }

    const valid = await verifyPassword(password, portalUser.password_hash);
    if (!valid) {
      recordFailedAttempt(ipKey);
      recordFailedAttempt(userKey);
      await auditLog({ action: 'church_portal_login_failed', actor_name: portalUser.username, ip_address: ip });
      return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
    }

    if (!isBcryptHash(portalUser.password_hash)) {
      const newHash = await hashPassword(password);
      await supabase.from('portal_users_church').update({ password_hash: newHash }).eq('id', portalUser.id);
    }

    clearFailedAttempts(ipKey);
    clearFailedAttempts(userKey);
    await supabase.from('portal_users_church').update({ last_login: new Date().toISOString() }).eq('id', portalUser.id);

    let memberProfile: any = null;
    if (portalUser.linked_member_id) {
      const { data: m } = await supabase
        .from('members_church')
        .select('id, member_number, first_name, last_name, phone, email, membership_status, membership_type, baptism_status, cell_group_id, primary_ministry_id')
        .eq('id', portalUser.linked_member_id)
        .single();
      memberProfile = m;
    }

    const sessionData = {
      id: portalUser.id,
      portal_user_id: portalUser.id,
      username: portalUser.username,
      full_name: portalUser.full_name,
      role: portalUser.user_type,
      user_type: portalUser.user_type,
      email: portalUser.email || memberProfile?.email || '',
      phone: portalUser.phone || memberProfile?.phone || '',
      linked_member_id: portalUser.linked_member_id ?? null,
    };

    const token = await setSessionCookie(sessionData);
    await auditLog({
      action: 'church_portal_login_success',
      actor_id: portalUser.id,
      actor_name: portalUser.username,
      actor_role: portalUser.user_type,
      ip_address: ip,
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        ...sessionData,
        member_number: memberProfile?.member_number ?? null,
        membership_type: memberProfile?.membership_type ?? null,
        baptism_status: memberProfile?.baptism_status ?? null,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Portal login failed' }, { status: 500 });
  }
}
