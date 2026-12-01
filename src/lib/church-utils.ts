export const fmtKES = (amount: number | string | null | undefined): string => {
  const n = Number(amount || 0);
  return `KES ${n.toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;
};

export const fmtDate = (iso: string | null | undefined): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-KE', { year: 'numeric', month: 'short', day: 'numeric' });
};

export function normalizeKenyanPhone(phone: string): string {
  const digits = phone.replace(/[\s\-+]/g, '');
  if (digits.startsWith('254') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return `254${digits}`;
  return digits;
}

export function generateChurchCode(prefix: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${y}${m}${d}-${rand}`;
}

/**
 * Calculate Kenya statutory deductions (PAYE simplified bands, SHIF/NHIF 2.75%, NSSF Tier I+II).
 */
export function calculateKenyaPayroll(grossPay: number) {
  const nssf = Math.min(grossPay * 0.06, 2160);
  const shif = Math.round(grossPay * 0.0275);
  const taxable = Math.max(0, grossPay - nssf);

  let tax = 0;
  let rem = taxable;
  const band1 = Math.min(rem, 24000);
  tax += band1 * 0.1;
  rem -= band1;

  if (rem > 0) {
    const band2 = Math.min(rem, 8333);
    tax += band2 * 0.25;
    rem -= band2;
  }
  if (rem > 0) {
    const band3 = Math.min(rem, 467667);
    tax += band3 * 0.3;
    rem -= band3;
  }
  if (rem > 0) {
    tax += rem * 0.325;
  }

  const personalRelief = 2400;
  const paye = Math.max(0, Math.round(tax - personalRelief));
  const netPay = Math.max(0, Math.round(grossPay - paye - shif - nssf));
  return { paye, nhif_shif: shif, nssf: Math.round(nssf), net_pay: netPay };
}

export const CHURCH_ROLES = [
  { id: 'super_admin', label: 'Senior Pastor / Super Admin', desc: 'Full unrestricted church & branch access' },
  { id: 'pastor', label: 'Pastor / Clergy', desc: 'Members, visitors, pastoral care, attendance, sermons, events' },
  { id: 'elder', label: 'Church Elder / Board', desc: 'Oversight across members, ministries, care & financial reports' },
  { id: 'treasurer', label: 'Church Treasurer', desc: 'Tithes, offerings, pledges, M-Pesa, expenses, welfare & payroll' },
  { id: 'secretary', label: 'Church Secretary', desc: 'Members, visitors, attendance, events, sermons, SMS broadcasts' },
  { id: 'ministry_leader', label: 'Ministry / Cell Leader', desc: 'Own ministry roster, cell group reports, attendance & events' },
  { id: 'auditor', label: 'Church Auditor (Read-Only)', desc: 'Read-only financial & system audit access' },
] as const;

export const ROLE_NAV_ACCESS: Record<string, string[]> = {
  super_admin: ['*'],
  pastor: ['dashboard', 'members', 'visitors', 'attendance', 'ministries', 'cell-groups', 'pastoral-care', 'sermons', 'events', 'communication', 'giving', 'pledges', 'assets'],
  elder: ['dashboard', 'members', 'visitors', 'attendance', 'ministries', 'cell-groups', 'pastoral-care', 'sermons', 'events', 'giving', 'pledges', 'finance'],
  treasurer: ['dashboard', 'giving', 'pledges', 'finance', 'assets', 'events', 'communication'],
  secretary: ['dashboard', 'members', 'visitors', 'attendance', 'ministries', 'cell-groups', 'sermons', 'events', 'communication', 'assets'],
  ministry_leader: ['dashboard', 'members', 'attendance', 'ministries', 'cell-groups', 'events', 'sermons'],
  auditor: ['dashboard', 'giving', 'pledges', 'finance', 'assets', 'users'],
};

export function canRoleAccessModule(role: string, moduleKey: string): boolean {
  const r = (role || '').toLowerCase();
  const allowed = ROLE_NAV_ACCESS[r];
  if (!allowed) return moduleKey === 'dashboard';
  return allowed.includes('*') || allowed.includes(moduleKey);
}
