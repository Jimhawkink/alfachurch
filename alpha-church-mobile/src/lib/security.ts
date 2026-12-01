import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export interface ChurchUserSession {
  id: number;
  portal_user_id: number;
  username: string;
  full_name: string;
  user_type: 'pastor' | 'treasurer' | 'leader' | 'member';
  role: string;
  token: string;
  linked_member_id: number | null;
  member_number?: string | null;
  baptism_status?: string | null;
  phone?: string;
  email?: string;
  loggedInAt: number;
}

const SESSION_KEY = 'alpha_church_session_v1';
const ATTEMPTS_KEY = 'alpha_church_login_attempts';
const LOCKOUT_KEY = 'alpha_church_lockout_until';
const API_BASE_KEY = 'alpha_church_api_base';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;

export async function saveApiBaseUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(API_BASE_KEY, url.trim().replace(/\/+$/, ''));
}

export async function getApiBaseUrl(): Promise<string> {
  const saved = await AsyncStorage.getItem(API_BASE_KEY);
  return saved || process.env.EXPO_PUBLIC_CHURCH_API_URL || 'https://alphachurch.vercel.app';
}

export async function saveSession(session: ChurchUserSession): Promise<void> {
  try {
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  } catch {
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  }
}

export async function getSession(): Promise<ChurchUserSession | null> {
  try {
    let raw: string | null = null;
    try {
      raw = await SecureStore.getItemAsync(SESSION_KEY);
    } catch {
      raw = await AsyncStorage.getItem(SESSION_KEY);
    }
    if (!raw) return null;
    const session: ChurchUserSession = JSON.parse(raw);
    if (!session.token || Date.now() - session.loggedInAt > SESSION_TTL_MS) {
      await clearSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  try { await SecureStore.deleteItemAsync(SESSION_KEY); } catch {}
  try { await AsyncStorage.removeItem(SESSION_KEY); } catch {}
}

export async function isRateLimited(): Promise<{ limited: boolean; minutesLeft: number }> {
  try {
    const raw = await AsyncStorage.getItem(LOCKOUT_KEY);
    if (!raw) return { limited: false, minutesLeft: 0 };
    const until = parseInt(raw, 10);
    if (until > Date.now()) {
      return { limited: true, minutesLeft: Math.ceil((until - Date.now()) / 60000) };
    }
    await AsyncStorage.multiRemove([ATTEMPTS_KEY, LOCKOUT_KEY]);
    return { limited: false, minutesLeft: 0 };
  } catch {
    return { limited: false, minutesLeft: 0 };
  }
}

export async function recordFailedAttempt(): Promise<{ locked: boolean; attemptsLeft: number }> {
  try {
    const raw = await AsyncStorage.getItem(ATTEMPTS_KEY);
    const attempts = (raw ? parseInt(raw, 10) : 0) + 1;
    await AsyncStorage.setItem(ATTEMPTS_KEY, String(attempts));
    if (attempts >= MAX_ATTEMPTS) {
      await AsyncStorage.setItem(LOCKOUT_KEY, String(Date.now() + LOCKOUT_MS));
      return { locked: true, attemptsLeft: 0 };
    }
    return { locked: false, attemptsLeft: MAX_ATTEMPTS - attempts };
  } catch {
    return { locked: false, attemptsLeft: MAX_ATTEMPTS };
  }
}

export async function clearRateLimit(): Promise<void> {
  await AsyncStorage.multiRemove([ATTEMPTS_KEY, LOCKOUT_KEY]);
}

export function validateKenyanPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-+]/g, '');
  return (
    (cleaned.startsWith('254') && cleaned.length === 12) ||
    (cleaned.startsWith('0') && cleaned.length === 10)
  );
}
