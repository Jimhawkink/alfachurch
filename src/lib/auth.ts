import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from './supabase';

const SALT_ROUNDS = 12;
export const SESSION_COOKIE = 'alpha_church_session';
export const CSRF_COOKIE = 'alpha_church_csrf';
const SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 hours

// Ephemeral fallback ONLY for local dev when no env secret exists
const DEV_EPHEMERAL_SECRET = randomBytes(32).toString('hex');

export function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;
  const keyMaterial = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (keyMaterial) {
    return createHash('sha256').update(`alphachurch:${keyMaterial}`).digest('hex');
  }
  return DEV_EPHEMERAL_SECRET;
}

export interface ChurchSession {
  id: number;
  username: string;
  full_name: string;
  role: string;
  user_type: string;
  email?: string;
  phone?: string;
  permissions?: Record<string, boolean>;
  linked_member_id?: number | null;
  portal_user_id?: number;
}

// ─── Password Hashing ────────────────────────────────────────────────────────

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  if (hash.startsWith('$2')) {
    return bcrypt.compare(plain, hash);
  }
  return plain === hash;
}

export function isBcryptHash(hash: string): boolean {
  return typeof hash === 'string' && hash.startsWith('$2');
}

// ─── Signed Session Tokens (HMAC-SHA256) ─────────────────────────────────────

function signPayload(b64Payload: string): string {
  return createHmac('sha256', getSessionSecret()).update(b64Payload).digest('hex');
}

export function encodeSession(data: ChurchSession): string {
  const payload = JSON.stringify({ ...data, _ts: Date.now() });
  const b64 = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = signPayload(b64);
  return `${b64}.${sig}`;
}

export function decodeSession(token: string): ChurchSession | null {
  try {
    const dotIdx = token.lastIndexOf('.');
    if (dotIdx <= 0) return null; // Strictly reject unsigned tokens

    const b64 = token.slice(0, dotIdx);
    const sig = token.slice(dotIdx + 1);
    if (!/^[0-9a-f]{64}$/.test(sig)) return null;

    const expectedSig = signPayload(b64);
    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const payload = JSON.parse(Buffer.from(b64, 'base64url').toString('utf8'));
    if (!payload._ts || Date.now() - payload._ts > SESSION_MAX_AGE_MS) {
      return null;
    }

    const { _ts, ...session } = payload;
    return session as ChurchSession;
  } catch {
    return null;
  }
}

// ─── Cookie Management ───────────────────────────────────────────────────────

export async function setSessionCookie(data: ChurchSession): Promise<string> {
  const token = encodeSession(data);
  const csrf = randomBytes(32).toString('hex');
  const cookieStore = await cookies();
  const maxAgeSec = 8 * 60 * 60;

  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: maxAgeSec,
    path: '/',
  });

  cookieStore.set(CSRF_COOKIE, csrf, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: maxAgeSec,
    path: '/',
  });

  return token;
}

export async function getSession(req?: NextRequest): Promise<ChurchSession | null> {
  // Support Bearer token for mobile APK clients as well as httpOnly cookie for web
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const bearer = authHeader.slice(7).trim();
      const decoded = decodeSession(bearer);
      if (decoded) return decoded;
    }
    const cookieToken = req.cookies.get(SESSION_COOKIE)?.value;
    if (cookieToken) return decodeSession(cookieToken);
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return decodeSession(token);
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
  cookieStore.delete(CSRF_COOKIE);
}

export async function validateCsrf(req: NextRequest): Promise<boolean> {
  // Mobile clients authenticated with signed Bearer token skip cookie CSRF check
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return !!decodeSession(authHeader.slice(7).trim());
  }
  const headerToken = req.headers.get('x-csrf-token');
  const cookieToken = req.cookies.get(CSRF_COOKIE)?.value;
  if (!headerToken || !cookieToken) return false;
  return headerToken === cookieToken;
}

/**
 * Guard helper for API routes.
 * Checks valid HMAC session + optional allowed roles list.
 */
export async function requireApiAuth(
  req: NextRequest,
  allowedRoles?: string[]
): Promise<{ session: ChurchSession; errorResponse?: never } | { session?: never; errorResponse: NextResponse }> {
  const session = await getSession(req);
  if (!session) {
    return { errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  const role = (session.role || '').toLowerCase();
  if (role === 'auditor' && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return { errorResponse: NextResponse.json({ error: 'Auditor account is read-only' }, { status: 403 }) };
  }
  if (allowedRoles && allowedRoles.length > 0) {
    const normalized = allowedRoles.map((r) => r.toLowerCase());
    if (!['super_admin', 'super-admin'].includes(role) && !normalized.includes(role)) {
      return { errorResponse: NextResponse.json({ error: 'Forbidden: insufficient role permissions' }, { status: 403 }) };
    }
  }
  return { session };
}

// ─── Rate Limiting ───────────────────────────────────────────────────────────

interface RateEntry {
  count: number;
  lockedUntil: number;
}
const loginAttempts = new Map<string, RateEntry>();

function getLockoutMs(count: number): number {
  if (count >= 20) return 24 * 60 * 60 * 1000;
  if (count >= 10) return 60 * 60 * 1000;
  if (count >= 5) return 15 * 60 * 1000;
  return 0;
}

export function checkRateLimit(key: string): { allowed: boolean; retryAfterMs: number } {
  const entry = loginAttempts.get(key);
  if (!entry) return { allowed: true, retryAfterMs: 0 };
  if (entry.lockedUntil > Date.now()) {
    return { allowed: false, retryAfterMs: entry.lockedUntil - Date.now() };
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= Date.now()) {
    loginAttempts.delete(key);
  }
  return { allowed: true, retryAfterMs: 0 };
}

export function recordFailedAttempt(key: string): void {
  const entry = loginAttempts.get(key) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  const lockMs = getLockoutMs(entry.count);
  if (lockMs > 0) entry.lockedUntil = Date.now() + lockMs;
  loginAttempts.set(key, entry);
}

export function clearFailedAttempts(key: string): void {
  loginAttempts.delete(key);
}

// ─── Audit Logging ───────────────────────────────────────────────────────────

export async function auditLog(params: {
  action: string;
  actor_id?: number;
  actor_name?: string;
  actor_role?: string;
  target_table?: string;
  target_id?: string;
  details?: Record<string, any>;
  ip_address?: string;
}): Promise<void> {
  try {
    const supabase = getServiceSupabase();
    await supabase.from('audit_log_church').insert([
      {
        action: params.action,
        actor_id: params.actor_id ?? null,
        actor_name: params.actor_name ?? null,
        actor_role: params.actor_role ?? null,
        target_table: params.target_table ?? null,
        target_id: params.target_id ?? null,
        details: params.details ?? {},
        ip_address: params.ip_address ?? null,
      },
    ]);
  } catch {
    // Non-blocking audit logging
  }
}
