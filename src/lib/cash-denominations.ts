import type { ChurchTradition } from '@/lib/tradition';

export interface DenominationSpec {
  value: number;
  key: string;
  label: string;
  short: string;
  kind: 'note' | 'coin';
  tint: string;
  hexGradient: string;
  softBg: string;
}

export const KES_DENOMINATIONS: DenominationSpec[] = [
  {
    value: 1000,
    key: '1000',
    label: 'KES 1,000 Note',
    short: '1,000 Shs',
    kind: 'note',
    tint: 'from-amber-600 to-yellow-700',
    hexGradient: 'linear-gradient(135deg, #d97706 0%, #92400e 100%)',
    softBg: 'bg-amber-50/90 border-amber-200 text-amber-950',
  },
  {
    value: 500,
    key: '500',
    label: 'KES 500 Note',
    short: '500 Shs',
    kind: 'note',
    tint: 'from-emerald-600 to-green-700',
    hexGradient: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
    softBg: 'bg-emerald-50/90 border-emerald-200 text-emerald-950',
  },
  {
    value: 200,
    key: '200',
    label: 'KES 200 Note',
    short: '200 Shs',
    kind: 'note',
    tint: 'from-blue-600 to-indigo-700',
    hexGradient: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
    softBg: 'bg-blue-50/90 border-blue-200 text-blue-950',
  },
  {
    value: 100,
    key: '100',
    label: 'KES 100 Note',
    short: '100 Shs',
    kind: 'note',
    tint: 'from-violet-600 to-purple-700',
    hexGradient: 'linear-gradient(135deg, #7c3aed 0%, #5b21b6 100%)',
    softBg: 'bg-violet-50/90 border-violet-200 text-violet-950',
  },
  {
    value: 50,
    key: '50',
    label: 'KES 50 Note',
    short: '50 Shs',
    kind: 'note',
    tint: 'from-rose-600 to-pink-700',
    hexGradient: 'linear-gradient(135deg, #e11d48 0%, #be123c 100%)',
    softBg: 'bg-rose-50/90 border-rose-200 text-rose-950',
  },
  {
    value: 40,
    key: '40',
    label: 'KES 40 Coin',
    short: '40',
    kind: 'coin',
    tint: 'from-slate-600 to-slate-700',
    hexGradient: 'linear-gradient(135deg, #475569 0%, #334155 100%)',
    softBg: 'bg-slate-50 border-slate-200 text-slate-800',
  },
  {
    value: 20,
    key: '20',
    label: 'KES 20 Coin',
    short: '20',
    kind: 'coin',
    tint: 'from-cyan-600 to-sky-700',
    hexGradient: 'linear-gradient(135deg, #0891b2 0%, #0369a1 100%)',
    softBg: 'bg-cyan-50/80 border-cyan-200 text-cyan-900',
  },
  {
    value: 10,
    key: '10',
    label: 'KES 10 Coin',
    short: '10',
    kind: 'coin',
    tint: 'from-orange-500 to-amber-600',
    hexGradient: 'linear-gradient(135deg, #f97316 0%, #d97706 100%)',
    softBg: 'bg-orange-50/80 border-orange-200 text-orange-900',
  },
  {
    value: 5,
    key: '5',
    label: 'KES 5 Coin',
    short: '5',
    kind: 'coin',
    tint: 'from-teal-600 to-emerald-700',
    hexGradient: 'linear-gradient(135deg, #0d9488 0%, #047857 100%)',
    softBg: 'bg-teal-50/80 border-teal-200 text-teal-900',
  },
  {
    value: 1,
    key: '1',
    label: 'KES 1 Coin',
    short: '1',
    kind: 'coin',
    tint: 'from-zinc-500 to-slate-600',
    hexGradient: 'linear-gradient(135deg, #71717a 0%, #475569 100%)',
    softBg: 'bg-zinc-50 border-zinc-200 text-zinc-800',
  },
];

export type CashUnitMap = Record<string, number>;

export function createEmptyCashUnits(): CashUnitMap {
  return Object.fromEntries(KES_DENOMINATIONS.map((d) => [d.key, 0]));
}

export interface ServiceCardPreset {
  id: string;
  tradition: 'sabbath' | 'sunday';
  title: string;
  timeSlot: string;
  gradient: string;
  hexGradient: string;
  badgeClass: string;
}

export const SERVICE_CARDS_BY_TRADITION: Record<'sabbath' | 'sunday', ServiceCardPreset[]> = {
  sunday: [
    {
      id: 'Sunday 1st Service',
      tradition: 'sunday',
      title: 'Sunday 1st Service',
      timeSlot: '7:30 AM · Early Glory',
      gradient: 'from-sky-600 to-blue-700',
      hexGradient: 'linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%)',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      id: 'Sunday Main Service',
      tradition: 'sunday',
      title: 'Sunday Main Service',
      timeSlot: '10:00 AM · Celebration',
      gradient: 'from-blue-600 to-indigo-700',
      hexGradient: 'linear-gradient(135deg, #2563eb 0%, #4338ca 100%)',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      id: 'Sunday 2nd / Family Service',
      tradition: 'sunday',
      title: 'Sunday 2nd / Family',
      timeSlot: '11:30 AM · Word & Family',
      gradient: 'from-indigo-600 to-violet-700',
      hexGradient: 'linear-gradient(135deg, #4f46e5 0%, #6d28d9 100%)',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      id: 'Sunday Evening / Youth',
      tradition: 'sunday',
      title: 'Sunday Evening / Youth',
      timeSlot: '2:30 PM · Youth & Praise',
      gradient: 'from-violet-600 to-purple-700',
      hexGradient: 'linear-gradient(135deg, #7c3aed 0%, #6b21a8 100%)',
      badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    },
  ],
  sabbath: [
    {
      id: 'Sabbath School',
      tradition: 'sabbath',
      title: 'Sabbath School',
      timeSlot: '8:30 AM · Lesson Study',
      gradient: 'from-teal-600 to-emerald-700',
      hexGradient: 'linear-gradient(135deg, #0d9488 0%, #047857 100%)',
      badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    },
    {
      id: 'Sabbath Divine Service',
      tradition: 'sabbath',
      title: 'Sabbath Divine Service',
      timeSlot: '11:00 AM · Main Sermon',
      gradient: 'from-emerald-600 to-green-700',
      hexGradient: 'linear-gradient(135deg, #059669 0%, #15803d 100%)',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      id: 'AY / Youth Program',
      tradition: 'sabbath',
      title: 'AY / Youth Program',
      timeSlot: '2:30 PM · Afternoon Study',
      gradient: 'from-cyan-600 to-teal-700',
      hexGradient: 'linear-gradient(135deg, #0891b2 0%, #0f766e 100%)',
      badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    },
    {
      id: 'Friday Vespers',
      tradition: 'sabbath',
      title: 'Friday Vespers',
      timeSlot: '5:45 PM · Welcome Sabbath',
      gradient: 'from-indigo-600 to-blue-700',
      hexGradient: 'linear-gradient(135deg, #4f46e5 0%, #1d4ed8 100%)',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
  ],
};

export function getServiceCardsForTradition(tradition: ChurchTradition): ServiceCardPreset[] {
  if (tradition === 'sunday') return SERVICE_CARDS_BY_TRADITION.sunday;
  if (tradition === 'sabbath') return SERVICE_CARDS_BY_TRADITION.sabbath;
  return [...SERVICE_CARDS_BY_TRADITION.sabbath, ...SERVICE_CARDS_BY_TRADITION.sunday];
}

export function getDefaultServiceForTradition(tradition: 'sabbath' | 'sunday'): string {
  return tradition === 'sunday' ? 'Sunday Main Service' : 'Sabbath Divine Service';
}

export function computeCashUnits(units: CashUnitMap) {
  let totalAmount = 0;
  let totalUnits = 0;
  let noteCount = 0;
  let coinCount = 0;
  const lines: { value: number; key: string; label: string; kind: 'note' | 'coin'; count: number; subtotal: number }[] = [];

  for (const spec of KES_DENOMINATIONS) {
    const count = Math.max(0, Math.floor(Number(units[spec.key] || 0)));
    if (count > 0) {
      const subtotal = count * spec.value;
      totalAmount += subtotal;
      totalUnits += count;
      if (spec.kind === 'note') noteCount += count;
      else coinCount += count;
      lines.push({
        value: spec.value,
        key: spec.key,
        label: spec.label,
        kind: spec.kind,
        count,
        subtotal,
      });
    }
  }

  return { totalAmount, totalUnits, noteCount, coinCount, lines };
}

export function formatCashUnitsSummary(units: CashUnitMap): string {
  const { lines } = computeCashUnits(units);
  return lines.map((l) => `${l.value}x${l.count}`).join(' · ');
}

const UNITS_TAG_REGEX = /\[\[UNITS:(\{[^}]*\})\]\]/i;

export function encodeNotesWithUnits(plainNotes: string, units: CashUnitMap): string {
  const cleaned = plainNotes.replace(UNITS_TAG_REGEX, '').trim();
  const compact: Record<string, number> = {};
  for (const spec of KES_DENOMINATIONS) {
    const c = Math.max(0, Math.floor(Number(units[spec.key] || 0)));
    if (c > 0) compact[spec.key] = c;
  }
  if (Object.keys(compact).length === 0) return cleaned;
  const tag = `[[UNITS:${JSON.stringify(compact)}]]`;
  return cleaned ? `${cleaned} ${tag}` : tag;
}

export function decodeNotesAndUnits(rawNotes?: string | null): {
  cleanNotes: string;
  units: CashUnitMap;
  summary: ReturnType<typeof computeCashUnits>;
} {
  const raw = String(rawNotes || '');
  const units = createEmptyCashUnits();
  const match = raw.match(UNITS_TAG_REGEX);
  if (match && match[1]) {
    try {
      const parsed = JSON.parse(match[1]);
      for (const spec of KES_DENOMINATIONS) {
        if (parsed[spec.key] !== undefined) {
          units[spec.key] = Math.max(0, Math.floor(Number(parsed[spec.key] || 0)));
        }
      }
    } catch {
      // Ignore malformed unit tags gracefully
    }
  }
  const cleanNotes = raw.replace(UNITS_TAG_REGEX, '').trim();
  return {
    cleanNotes,
    units,
    summary: computeCashUnits(units),
  };
}
