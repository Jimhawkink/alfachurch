export const T = {
  bg: '#F8FAFF',
  bgCard: '#FFFFFF',
  bgSoft: '#F0F4FF',

  gradPrimary: ['#4F46E5', '#7C3AED'] as [string, string],
  gradGold: ['#F59E0B', '#D97706'] as [string, string],
  gradGreen: ['#10B981', '#059669'] as [string, string],
  gradTeal: ['#14B8A6', '#0D9488'] as [string, string],
  gradRose: ['#F43F5E', '#E11D48'] as [string, string],

  indigo: '#4F46E5',
  purple: '#7C3AED',
  green: '#059669',
  teal: '#0D9488',
  amber: '#D97706',
  red: '#DC2626',

  indigoLight: '#EEF2FF',
  greenLight: '#D1FAE5',
  amberLight: '#FEF3C7',
  purpleLight: '#F3E8FF',
  redLight: '#FEE2E2',

  text: '#0F172A',
  textSub: '#475569',
  textDim: '#94A3B8',
  border: '#E2E8F0',
};

export const fmtKES = (n: number | string | null | undefined) =>
  `KES ${Number(n || 0).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;

export const fmtDate = (iso?: string | null) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-KE', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const cardStyle = {
  backgroundColor: T.bgCard,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: T.border,
  padding: 16,
  shadowColor: '#4F46E5',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.06,
  shadowRadius: 12,
  elevation: 3,
};
