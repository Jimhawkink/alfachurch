export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, validateCsrf, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { generateChurchCode } from '@/lib/church-utils';
import { insertWithTraditionFallback, resolveRequestTradition } from '@/lib/server-tradition';

/**
 * Reconcile / Post a pending or C2B M-Pesa Paybill / Till / STK transaction directly into tithes_offerings_church.
 */
export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ['treasurer', 'pastor', 'super_admin']);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const txId = body.transaction_id;
    const mpesaCode = String(body.mpesa_receipt_number || '').trim().toUpperCase();
    const tradition = resolveRequestTradition(req, 'sabbath');
    const writeTradition = tradition === 'sunday' ? 'sunday' : 'sabbath';

    if (!txId) {
      return NextResponse.json({ error: 'transaction_id is required' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const { data: tx, error: txErr } = await supabase
      .from('mpesa_transactions_church')
      .select('*')
      .eq('id', txId)
      .single();

    if (txErr || !tx) {
      return NextResponse.json({ error: 'M-Pesa transaction not found' }, { status: 404 });
    }

    if (tx.posted_to_ledger) {
      return NextResponse.json(
        {
          success: true,
          already_reconciled: true,
          mpesa_code: tx.mpesa_receipt_number || tx.checkout_request_id,
          message: `Transaction ${tx.mpesa_receipt_number || tx.checkout_request_id} is already posted to ledger`,
        },
        { status: 200 }
      );
    }

    const finalCode = mpesaCode || tx.mpesa_receipt_number || tx.checkout_request_id;
    const receiptNumber = generateChurchCode('CH');

    // Update mpesa transaction status cleanly
    const updatePayload: Record<string, any> = {
      status: 'completed',
      result_code: 0,
      result_desc: `Verified & reconciled by ${auth.session.full_name}`,
      mpesa_receipt_number: finalCode,
      updated_at: new Date().toISOString(),
    };
    await supabase.from('mpesa_transactions_church').update(updatePayload).eq('id', tx.id);

    // Best-effort mark posted_to_ledger when migration 005 columns exist
    await supabase
      .from('mpesa_transactions_church')
      .update({ posted_to_ledger: true })
      .eq('id', tx.id);

    // Post to tithes_offerings_church ledger
    const givingRecord: Record<string, any> = {
      receipt_number: receiptNumber,
      member_id: tx.member_id || null,
      donor_name: body.donor_name || tx.donor_name || `M-Pesa Member (${tx.phone})`,
      donor_phone: tx.phone,
      giving_type: body.giving_type || tx.giving_type || 'Tithe',
      amount: Number(tx.amount),
      payment_method: 'M-Pesa',
      mpesa_code: finalCode,
      reference_number: tx.account_reference || null,
      giving_date: new Date().toISOString().slice(0, 10),
      recorded_by: auth.session.full_name,
      worship_tradition: tx.worship_tradition || writeTradition,
    };

    const { data: posted, error: postErr } = await insertWithTraditionFallback(
      supabase,
      'tithes_offerings_church',
      givingRecord
    );

    if (postErr) {
      return NextResponse.json({ error: postErr.message }, { status: 500 });
    }

    await auditLog({
      action: 'church_mpesa_reconciled',
      actor_id: auth.session.id,
      actor_name: auth.session.username,
      target_table: 'tithes_offerings_church',
      target_id: String(posted?.id || ''),
      details: { receiptNumber, mpesaCode: finalCode, amount: tx.amount },
    });

    return NextResponse.json({
      success: true,
      receipt: posted,
      mpesa_code: finalCode,
      message: `Verified & posted receipt ${receiptNumber} (${finalCode}) to ledger`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Reconciliation failed' }, { status: 500 });
  }
}
