import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

let _browserClient: SupabaseClient<any, 'public', any> | null = null;

function createBuildSafeNoop(): any {
  const noop: any = new Proxy(() => Promise.resolve({ data: [], error: null }), {
    get: (_t, prop) => {
      if (prop === 'then') return (res: any) => Promise.resolve({ data: [], error: null }).then(res);
      return noop;
    },
    apply: () => noop,
  });
  return noop;
}

export const supabase: SupabaseClient<any, 'public', any> = new Proxy(
  {} as SupabaseClient<any, 'public', any>,
  {
    get(_target, prop) {
      if (!supabaseUrl || !supabaseAnonKey) return createBuildSafeNoop();
      if (!_browserClient) {
        _browserClient = createClient<any>(supabaseUrl, supabaseAnonKey);
      }
      const val = (_browserClient as any)[prop as string];
      return typeof val === 'function' ? val.bind(_browserClient) : val;
    },
  }
);

/**
 * Server-side Supabase client using Service Role key (bypasses RLS).
 * Never import this inside client components.
 */
export function getServiceSupabase(): SupabaseClient<any, 'public', any> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient<any>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
