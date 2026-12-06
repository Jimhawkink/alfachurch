export type ChurchTradition = 'sabbath' | 'sunday' | 'all';
export type ScopedTradition = 'sabbath' | 'sunday';

export const TRADITION_STORAGE_KEY = 'alpha_church_tradition';

export interface TraditionPreset {
  id: ChurchTradition;
  label: string;
  shortLabel: string;
  badge: string;
  worshipDay: string;
  scheduleSummary: string;
  defaultServiceName: string;
  defaultServiceType: string;
  serviceTypes: string[];
  childrenProgramLabel: string;
  childrenAgeClasses: string[];
  dutyRosterLabel: string;
  dutyRoles: string[];
  sermonSeriesDefault: string;
  visitorSubtitle: string;
  sermonSubtitle: string;
  smsPlaceholder: string;
  hospitalityLabel: string;
  hospitalityDescription: string;
  accentHex: string;
  gradient: string;
  pillActiveClass: string;
}

export const TRADITION_META: Record<ChurchTradition, TraditionPreset> = {
  sabbath: {
    id: 'sabbath',
    label: 'Sabbath Church',
    shortLabel: 'Sabbath',
    badge: 'Saturday · Sabbath',
    worshipDay: 'Saturday (Sabbath)',
    scheduleSummary: 'Sabbath School 8:30 AM · Divine Service 11:00 AM · AY Study 2:30 PM',
    defaultServiceName: 'Sabbath Divine Service',
    defaultServiceType: 'Divine Service',
    serviceTypes: ['Sabbath School', 'Divine Service', 'AY / Youth Program', 'Friday Vespers', 'Midweek Prayer', 'Camp Meeting', 'Special'],
    childrenProgramLabel: 'Sabbath School Safety',
    childrenAgeClasses: [
      'Cradle Roll (0-3)',
      'Kindergarten (4-5)',
      'Primary (6-9)',
      'Juniors (10-12)',
      'Earliteen / Pathfinder (13-15)',
    ],
    dutyRosterLabel: 'Sabbath Duty Roster',
    dutyRoles: [
      'Elder on Duty',
      'Sabbath School Supt.',
      'Deacon / Usher',
      'Chorister / Praise',
      'PA & Livestream',
      'Children Sabbath Teacher',
      'Safety / Protocol',
    ],
    sermonSeriesDefault: 'Sabbath Word & Prophecy',
    visitorSubtitle: 'Track Sabbath visitors, assign follow-up elders & deacons, and shepherd guests into membership',
    sermonSubtitle: 'Publish Sabbath Divine sermons, Bible study lessons, scripture references, and livestream links',
    smsPlaceholder: 'Happy Sabbath! Join us this Saturday for Sabbath School at 8:30 AM and Divine Service at 11:00 AM...',
    hospitalityLabel: 'Sabbath Hospitality',
    hospitalityDescription: 'Sabbath Fellowship Meal, Water & Visitor Hospitality',
    accentHex: '#059669',
    gradient: 'linear-gradient(120deg, #041d29 0%, #059669 58%, #0d9488 100%)',
    pillActiveClass: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_4px_14px_rgba(5,150,105,0.35)]',
  },
  sunday: {
    id: 'sunday',
    label: 'Sunday Church',
    shortLabel: 'Sunday',
    badge: "Sunday · Lord's Day",
    worshipDay: 'Sunday (Main Worship)',
    scheduleSummary: 'First Service 7:30 AM · Celebration Service 10:00 AM · Youth 2:00 PM',
    defaultServiceName: 'Sunday Combined Celebration',
    defaultServiceType: 'Sunday Service',
    serviceTypes: ['Sunday Service', 'First Service', 'Second Service', 'Midweek', 'Youth', 'Kesha/Vigil', 'Revival', 'Special'],
    childrenProgramLabel: 'Sunday School Safety',
    childrenAgeClasses: [
      'Nursery (0-3)',
      'Beginners (4-5)',
      'Explorers (6-9)',
      'Pre-Teens (10-12)',
    ],
    dutyRosterLabel: 'Sunday Duty Roster',
    dutyRoles: [
      'Worship Lead',
      'Usher',
      'Sound Engineer',
      'Camera / Livestream',
      'Intercessor',
      'Sunday School Teacher',
      'Protocol / Security',
    ],
    sermonSeriesDefault: 'Sunday Word',
    visitorSubtitle: 'Track Sunday visitors, assign follow-up deacons, and shepherd guests into full membership',
    sermonSubtitle: 'Publish Sunday sermons, Bible study outlines, scripture references, and YouTube livestream links',
    smsPlaceholder: 'Shalom! Join us this Sunday at 9:30 AM for our Praise & Word Celebration Service...',
    hospitalityLabel: 'Sunday Hospitality',
    hospitalityDescription: 'Sunday Fellowship Tea, Cups & Guest Catering',
    accentHex: '#2563eb',
    gradient: 'linear-gradient(120deg, #071b45 0%, #2563eb 58%, #4f46e5 100%)',
    pillActiveClass: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_4px_14px_rgba(37,99,235,0.38)]',
  },
  all: {
    id: 'all',
    label: 'Combined Churches',
    shortLabel: 'Both',
    badge: 'Sabbath + Sunday',
    worshipDay: 'All Worship Days (Sat & Sun)',
    scheduleSummary: 'Unified Executive View · Saturday Sabbath + Sunday Celebration Sanctuaries',
    defaultServiceName: 'Sanctuary Worship Service',
    defaultServiceType: 'Divine Service',
    serviceTypes: [
      'Sabbath School',
      'Divine Service',
      'AY / Youth Program',
      'Friday Vespers',
      'Sunday Service',
      'First Service',
      'Second Service',
      'Midweek',
      'Kesha/Vigil',
      'Camp Meeting',
      'Revival',
      'Special',
    ],
    childrenProgramLabel: 'Children Ministry Safety',
    childrenAgeClasses: [
      'Cradle Roll / Nursery (0-3)',
      'Kindergarten / Beginners (4-5)',
      'Primary / Explorers (6-9)',
      'Juniors / Pre-Teens (10-12)',
      'Earliteen / Youth (13-15)',
    ],
    dutyRosterLabel: 'Service Duty Roster',
    dutyRoles: [
      'Elder on Duty',
      'Sabbath School Supt.',
      'Worship Lead',
      'Deacon / Usher',
      'Sound Engineer',
      'Camera / Livestream',
      'Children Ministry Teacher',
      'Safety / Protocol',
    ],
    sermonSeriesDefault: 'Sanctuary Word',
    visitorSubtitle: 'Track both Sabbath & Sunday first-timers, assign follow-up leaders, and shepherd guests',
    sermonSubtitle: 'Publish Sabbath & Sunday sermons, study outlines, scripture references, and livestream links',
    smsPlaceholder: 'Shalom & Happy Sabbath / Blessed Sunday! Join us at Alpha Grace Sanctuary...',
    hospitalityLabel: 'Sanctuary Hospitality',
    hospitalityDescription: 'Sanctuary Fellowship Refreshments & Guest Catering',
    accentHex: '#7c3aed',
    gradient: 'linear-gradient(120deg, #041d29 0%, #4f46e5 55%, #059669 100%)',
    pillActiveClass: 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-[0_4px_14px_rgba(99,102,241,0.38)]',
  },
};

/**
 * Tables that support clean separation between Sabbath Church and Sunday Church.
 */
export const TRADITION_SCOPED_TABLES = new Set([
  'members_church',
  'visitors_church',
  'services_church',
  'attendance_church',
  'cell_groups_church',
  'cell_attendance_church',
  'ministries_church',
  'volunteers_roster_church',
  'sunday_school_church',
  'tithes_offerings_church',
  'pledges_church',
  'expenses_church',
  'accounts_church',
  'mpesa_transactions_church',
  'welfare_benevolence_church',
  'prayer_requests_church',
  'pastoral_care_church',
  'sacraments_church',
  'sermons_church',
  'events_church',
  'announcements_church',
  'message_logs_church',
  'branches_church',
]);

export function normalizeTradition(val: unknown, fallback: ChurchTradition = 'sabbath'): ChurchTradition {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'sabbath' || s === 'saturday' || s === 'sda') return 'sabbath';
  if (s === 'sunday') return 'sunday';
  if (s === 'all' || s === 'both' || s === 'combined') return 'all';
  return fallback;
}

/**
 * Infers whether a row belongs to 'sabbath' or 'sunday'.
 * 1. If the row has an explicit `worship_tradition` column from Migration 004, trust it strictly.
 * 2. Otherwise (pre-Migration 004 graceful compatibility mode), inspect liturgy keywords and fall back to defaultTradition.
 */
export function inferRowTradition(row: any, defaultTradition: ScopedTradition = 'sabbath'): ScopedTradition {
  if (!row || typeof row !== 'object') return defaultTradition;
  if (row.worship_tradition === 'sunday' || row.worship_tradition === 'sabbath') {
    return row.worship_tradition;
  }

  const haystack = [
    row.service_type,
    row.service_name,
    row.service_attended,
    row.series_name,
    row.title,
    row.ministry_name,
    row.meeting_schedule,
    row.donor_name,
    row.branch_name,
    row.worship_day,
    row.age_class,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/\b(sabbath|saturday|divine service|vespers|pathfinder|cradle roll|earliteen|adventist|ay\b|camp meeting)\b/i.test(haystack)) {
    return 'sabbath';
  }
  if (/\b(sunday|kesha|sunday school|first service|second service)\b/i.test(haystack)) {
    return 'sunday';
  }
  return defaultTradition;
}

export function filterRowsByTradition<T = any>(
  rows: T[],
  tradition: ChurchTradition,
  defaultTradition: ScopedTradition = 'sabbath'
): T[] {
  if (tradition === 'all') return rows;
  return rows.filter((r) => inferRowTradition(r, defaultTradition) === tradition);
}
