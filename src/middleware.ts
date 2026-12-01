import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE = 'alpha_church_session';
const CSRF_COOKIE = 'alpha_church_csrf';
const PUBLIC_ROUTES = ['/', '/portal/login'];
const SUPER_ADMIN_ROLES = ['super_admin', 'super-admin', 'superadmin'];

// Complete role-protected route matrix (fixes AlphaSchool's incomplete ROLE_ROUTES)
const ROLE_ROUTES: Record<string, string[]> = {
  '/dashboard/users': ['super_admin', 'pastor', 'elder', 'auditor'],
  '/dashboard/settings': ['super_admin', 'pastor'],
  '/dashboard/finance': ['super_admin', 'treasurer', 'elder', 'pastor', 'auditor'],
  '/dashboard/giving': ['super_admin', 'treasurer', 'elder', 'pastor', 'auditor'],
  '/dashboard/pledges': ['super_admin', 'treasurer', 'elder', 'pastor', 'auditor'],
  '/dashboard/pastoral-care': ['super_admin', 'pastor', 'elder'],
  '/dashboard/communication': ['super_admin', 'pastor', 'secretary', 'treasurer'],
};

// Edge-safe HMAC-SHA256 verification using Web Crypto
async function getEdgeSecret(): Promise<string | null> {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;
  const keyMaterial = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!keyMaterial) return null;
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`alphachurch:${keyMaterial}`));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyEdgeSession(token: string): Promise<any | null> {
  try {
    const dotIdx = token.lastIndexOf('.');
    if (dotIdx <= 0) return null;

    const b64 = token.slice(0, dotIdx);
    const sigHex = token.slice(dotIdx + 1);
    if (!/^[0-9a-f]{64}$/.test(sigHex)) return null;

    const secret = await getEdgeSecret();
    if (secret) {
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['verify']
      );
      const sigBytes = new Uint8Array(sigHex.match(/.{1,2}/g)!.map((b) => parseInt(b, 16)));
      const valid = await crypto.subtle.verify('HMAC', key, sigBytes, enc.encode(b64));
      if (!valid) return null;
    }

    // base64url -> JSON
    const normB64 = b64.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normB64.length % 4 === 0 ? '' : '='.repeat(4 - (normB64.length % 4));
    const jsonStr = atob(normB64 + pad);
    const payload = JSON.parse(jsonStr);

    if (!payload._ts || Date.now() - payload._ts > 8 * 60 * 60 * 1000) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/favicon') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  if (PUBLIC_ROUTES.some((r) => pathname === r)) {
    return NextResponse.next();
  }

  const sessionCookie = req.cookies.get(SESSION_COOKIE)?.value;
  if (!sessionCookie) {
    const loginPath = pathname.startsWith('/portal/') ? '/portal/login' : '/';
    return NextResponse.redirect(new URL(loginPath, req.url));
  }

  const decoded = await verifyEdgeSession(sessionCookie);
  if (!decoded) {
    const loginPath = pathname.startsWith('/portal/') ? '/portal/login' : '/';
    const res = NextResponse.redirect(new URL(loginPath, req.url));
    res.cookies.delete(SESSION_COOKIE);
    res.cookies.delete(CSRF_COOKIE);
    return res;
  }

  const userRole = String(decoded.role || decoded.user_type || '').toLowerCase();

  if (pathname.startsWith('/portal/member') && !['member', 'leader', 'pastor', 'treasurer', ...SUPER_ADMIN_ROLES].includes(userRole)) {
    return NextResponse.redirect(new URL('/portal/login', req.url));
  }

  if (!SUPER_ADMIN_ROLES.includes(userRole)) {
    for (const [route, allowed] of Object.entries(ROLE_ROUTES)) {
      if (pathname.startsWith(route) && !allowed.includes(userRole)) {
        const url = new URL('/dashboard', req.url);
        url.searchParams.set('access_denied', '1');
        return NextResponse.redirect(url);
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
