import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const store: Record<string, string> = {};

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (k: string) => store[k] ?? null),
    setItem: jest.fn(async (k: string, v: string) => { store[k] = v; }),
    removeItem: jest.fn(async (k: string) => { delete store[k]; }),
    multiRemove: jest.fn(async (keys: string[]) => { keys.forEach((k) => delete store[k]); }),
  },
}));

jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: jest.fn(async (k: string) => store[k] ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => { store[k] = v; }),
  deleteItemAsync: jest.fn(async (k: string) => { delete store[k]; }),
}));

import { validateKenyanPhone, isRateLimited, recordFailedAttempt, clearRateLimit } from '../src/lib/security';
import { fmtKES } from '../src/theme/PremiumTheme';

describe('AlphaChurch Mobile Helpers & Security', () => {
  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];
  });

  test('validateKenyanPhone accepts 07xx and 2547xx formats', () => {
    expect(validateKenyanPhone('0712345678')).toBe(true);
    expect(validateKenyanPhone('+254712345678')).toBe(true);
    expect(validateKenyanPhone('254712345678')).toBe(true);
    expect(validateKenyanPhone('12345')).toBe(false);
  });

  test('fmtKES formats Kenyan Shillings cleanly', () => {
    expect(fmtKES(15000)).toBe('KES 15,000');
    expect(fmtKES(0)).toBe('KES 0');
  });

  test('rate limiting locks out after 5 failed attempts and resets on clearRateLimit', async () => {
    for (let i = 0; i < 4; i++) {
      const res = await recordFailedAttempt();
      expect(res.locked).toBe(false);
    }
    const fifth = await recordFailedAttempt();
    expect(fifth.locked).toBe(true);
    const status = await isRateLimited();
    expect(status.limited).toBe(true);

    await clearRateLimit();
    const afterClear = await isRateLimited();
    expect(afterClear.limited).toBe(false);
  });
});
