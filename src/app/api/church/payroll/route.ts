export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, validateCsrf, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { calculateKenyaPayroll } from '@/lib/church-utils';

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ['treasurer', 'pastor']);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const payMonth = String(body.pay_month || new Date().toISOString().slice(0, 7));
    const supabase = getServiceSupabase();

    const { data: staffList, error } = await supabase
      .from('staff_church')
      .select('*')
      .eq('is_active', true);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!staffList || staffList.length === 0) {
      return NextResponse.json({ error: 'No active church staff found to run payroll' }, { status: 400 });
    }

    const rows = staffList.map((st: any) => {
      const basic = Number(st.basic_salary || 0);
      const allowances = Number(st.housing_allowance || 0) + Number(st.transport_allowance || 0);
      const gross = basic + allowances;
      const calc = calculateKenyaPayroll(gross);
      return {
        staff_id: st.id,
        staff_name: st.full_name,
        pay_month: payMonth,
        basic_salary: basic,
        allowances,
        gross_pay: gross,
        paye_tax: calc.paye,
        nhif_shif: calc.nhif_shif,
        nssf: calc.nssf,
        other_deductions: 0,
        net_pay: calc.net_pay,
        payment_status: 'Approved',
        payment_date: new Date().toISOString().slice(0, 10),
        payment_method: st.bank_account ? 'Bank Transfer' : 'M-Pesa',
      };
    });

    const { data: inserted, error: upErr } = await supabase
      .from('payroll_church')
      .upsert(rows, { onConflict: 'staff_id,pay_month' })
      .select();

    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });

    await auditLog({
      action: 'church_payroll_run',
      actor_id: auth.session.id,
      actor_name: auth.session.username,
      details: { payMonth, staffCount: rows.length },
    });

    return NextResponse.json({ success: true, count: rows.length, data: inserted });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Payroll run failed' }, { status: 500 });
  }
}
