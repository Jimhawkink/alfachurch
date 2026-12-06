/**
 * Exact Sabbath & Quarter Calendar Calculations
 * Supports Saturday Sabbath worship (Fri Sunset -> Sat Sunset), 13-Sabbath Quarters,
 * and Sunday Worship comparison.
 */

export function formatIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseLocalDate(iso: string): Date {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

/**
 * Returns today if today is Saturday (day 6), otherwise the upcoming Saturday.
 */
export function getNextSabbathDate(from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const diff = (6 - d.getDay() + 7) % 7;
  d.setDate(d.getDate() + diff);
  return formatIsoDate(d);
}

/**
 * Returns today if Saturday, else the most recent past Saturday (useful for logging Sabbath attendance).
 */
export function getPreviousOrCurrentSabbathDate(from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const diff = (d.getDay() - 6 + 7) % 7;
  d.setDate(d.getDate() - diff);
  return formatIsoDate(d);
}

/**
 * Returns Friday sunset date before a given Saturday ISO date.
 */
export function getFridayVespersForSabbath(sabbathIso: string): string {
  const d = parseLocalDate(sabbathIso);
  d.setDate(d.getDate() - 1);
  return formatIsoDate(d);
}

export function getNextSundayDate(from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const diff = (7 - d.getDay()) % 7;
  d.setDate(d.getDate() + diff);
  return formatIsoDate(d);
}

export function getWeekdayMeta(iso: string): { weekday: number; label: string; isSabbath: boolean; isFriday: boolean; isSunday: boolean } {
  const d = parseLocalDate(iso);
  const w = d.getDay();
  return {
    weekday: w,
    label: d.toLocaleDateString('en-KE', { weekday: 'long' }),
    isSabbath: w === 6,
    isFriday: w === 5,
    isSunday: w === 0,
  };
}

export interface QuarterSabbathEntry {
  dateStr: string;
  quarter: number;
  year: number;
  sabbathNumber: number;
  totalSabbaths: number;
  isFirstOfMonth: boolean;
  isThirteenth: boolean;
  themeLabel: string;
}

/**
 * Computes every exact Saturday (Sabbath #1 .. #13/14) for the quarter containing (year, monthIndex 0-11).
 */
export function getQuarterSabbaths(year: number, monthIndex: number): QuarterSabbathEntry[] {
  const quarter = Math.floor(monthIndex / 3) + 1;
  const startMonth = (quarter - 1) * 3;
  const endMonth = startMonth + 2;
  const cursor = new Date(year, startMonth, 1);
  const end = new Date(year, endMonth + 1, 0);

  const saturdays: Date[] = [];
  while (cursor <= end) {
    if (cursor.getDay() === 6) {
      saturdays.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  const total = saturdays.length;
  const seenMonths = new Set<number>();

  return saturdays.map((sat, idx) => {
    const sabbathNumber = idx + 1;
    const isFirstOfMonth = !seenMonths.has(sat.getMonth());
    seenMonths.add(sat.getMonth());
    const isThirteenth = sabbathNumber === total;

    let themeLabel = `Sabbath ${sabbathNumber} · Lesson ${sabbathNumber}`;
    if (isThirteenth) {
      themeLabel = `${sabbathNumber}th Sabbath · Special Mission Program`;
    } else if (sabbathNumber === total - 1) {
      themeLabel = `Quarterly Holy Communion Sabbath`;
    } else if (isFirstOfMonth) {
      themeLabel = `1st Sabbath · Prayer & Consecration`;
    } else if (sabbathNumber === 6) {
      themeLabel = `Stewardship & Family Life Sabbath`;
    } else if (sabbathNumber === 9) {
      themeLabel = `Adventist Youth & Pathfinder Sabbath`;
    }

    return {
      dateStr: formatIsoDate(sat),
      quarter,
      year,
      sabbathNumber,
      totalSabbaths: total,
      isFirstOfMonth,
      isThirteenth,
      themeLabel,
    };
  });
}
