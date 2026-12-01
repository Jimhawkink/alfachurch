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

  const ipKey = `church_ip:${ip}`;
  const userKey = `church_user:${username.toLowerCase()}`;

  const ipCheck = checkRateLimit(ipKey);
  if (!ipCheck.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${Math.ceil(ipCheck.retryAfterMs / 60000)} min.` },
      { status: 429 }
    );
  }
  const userCheck = checkRateLimit(userKey);
  if (!userCheck.allowed) {
    return NextResponse.json(
      { error: `Account locked. Try again in ${Math.ceil(userCheck.retryAfterMs / 60000)} min.` },
      { status: 429 }
    );
  }

  const supabase = getServiceSupabase();
  const { data, error } = await supabase
    .from('users_church')
    .select('*')
    .ilike('username', username)
    .eq('is_active', true)
    .single();

  if (error || !data) {
    recordFailedAttempt(ipKey);
    recordFailedAttempt(userKey);
    await auditLog({ action: 'church_login_failed', details: { username, reason: 'not_found' }, ip_address: ip });
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
  }

  const valid = await verifyPassword(password, data.password_hash);
  if (!valid) {
    recordFailedAttempt(ipKey);
    recordFailedAttempt(userKey);
    await auditLog({ action: 'church_login_failed', actor_name: data.username, details: { reason: 'wrong_password' }, ip_address: ip });
    return NextResponse.json({ error: 'Invalid username or password' }, { status: 401 });
  }

  if (!isBcryptHash(data.password_hash)) {
    const newHash = await hashPassword(password);
    await supabase.from('users_church').update({ password_hash: newHash }).eq('id', data.id);
  }

  clearFailedAttempts(ipKey);
  clearFailedAttempts(userKey);
  await supabase.from('users_church').update({ last_login: new Date().toISOString() }).eq('id', data.id);

  const sessionData = {
    id: data.id,
    username: data.username,
    full_name: data.full_name,
    role: data.role,
    user_type: data.user_type || data.role,
    email: data.email || '',
    phone: data.phone || '',
    permissions: data.permissions || {},
  };

  await setSessionCookie(sessionData);
  await auditLog({
    action: 'church_login_success',
    actor_id: data.id,
    actor_name: data.username,
    actor_role: data.role,
    ip_address: ip,
  });

  return NextResponse.json({ success: true, user: sessionData });
}
