import AsyncStorage from '@react-native-async-storage/async-storage';
import { ChurchUserSession, getApiBaseUrl, saveSession } from './security';

const CACHE_KEY = 'alpha_church_mobile_bundle_v1';

export interface ChurchMobileBundle {
  church: any;
  announcements: any[];
  sermons: any[];
  events: any[];
  funds: any[];
  ministries: any[];
  cellGroups: any[];
  myGiving: any[];
  myPledges: any[];
  adminStats: any;
  membersList: any[];
  visitorsList: any[];
  prayersList: any[];
  allGiving: any[];
  allPledges: any[];
  expensesList: any[];
  servicesList: any[];
  rosterList: any[];
  chatMessages: any[];
}

export async function loginChurchMobile(username: string, password: string): Promise<ChurchUserSession> {
  const base = await getApiBaseUrl();
  const res = await fetch(`${base}/api/auth/portal-login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success || !json.token) {
    throw new Error(json.error || 'Invalid username or password');
  }
  const session: ChurchUserSession = {
    ...json.user,
    token: json.token,
    loggedInAt: Date.now(),
  };
  await saveSession(session);
  return session;
}

export async function fetchChurchBundle(token: string): Promise<{ data: ChurchMobileBundle; offline: boolean }> {
  const base = await getApiBaseUrl();
  try {
    const res = await fetch(`${base}/api/church/mobile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Sync failed');
    await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(json));
    return { data: json as ChurchMobileBundle, offline: false };
  } catch (err) {
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) {
      return { data: JSON.parse(cached) as ChurchMobileBundle, offline: true };
    }
    throw err;
  }
}

export async function postChurchAction(token: string, body: Record<string, any>): Promise<any> {
  const base = await getApiBaseUrl();
  const res = await fetch(`${base}/api/church/mobile`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'Action failed');
  return json;
}

export async function initiateChurchMpesa(
  token: string,
  payload: { phone: string; amount: number; giving_type: string; donor_name?: string }
): Promise<any> {
  const base = await getApiBaseUrl();
  const res = await fetch(`${base}/api/church/mpesa/stk-push`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || 'M-Pesa request failed');
  return json;
}
