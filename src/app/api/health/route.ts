export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export async function GET() {
  const supabaseUrlConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const anonKeyConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  const serviceRoleConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const sessionSecretConfigured = Boolean(process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16);

  if (!supabaseUrlConfigured || (!serviceRoleConfigured && !anonKeyConfigured)) {
    return NextResponse.json({
      ok: false,
      supabaseUrlConfigured,
      anonKeyConfigured,
      serviceRoleConfigured,
      sessionSecretConfigured,
      usersChurchTableReady: false,
      error: 'Missing Supabase environment variables on server',
    });
  }

  try {
    const supabase = getServiceSupabase();
    const { count, error } = await supabase
      .from('users_church')
      .select('id', { count: 'exact', head: true });

    return NextResponse.json({
      ok: !error,
      supabaseUrlConfigured,
      anonKeyConfigured,
      serviceRoleConfigured,
      sessionSecretConfigured,
      usersChurchTableReady: !error,
      seededUsersCount: count ?? 0,
      error: error?.message || null,
    });
  } catch (err: any) {
    return NextResponse.json({
      ok: false,
      supabaseUrlConfigured,
      anonKeyConfigured,
      serviceRoleConfigured,
      sessionSecretConfigured,
      usersChurchTableReady: false,
      error: err?.message || 'Health check failed',
    });
  }
}
