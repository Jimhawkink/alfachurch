export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { generateChurchCode } from '@/lib/church-utils';

/**
 * Safaricom Daraja STK Push Callback + C2B Paybill / Buy Goods Till Validation & Confirmation Endpoint
 * Configure MPESA_CALLBACK_URL to: https://<your-domain>/api/church/mpesa/callback
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const supabase = getServiceSupabase();

    // 1. Daraja STK Push Callback format (Body.stkCallback)
    if (body?.Body?.stkCallback) {
      const stk = body.Body.stkCallback;
      const checkoutId = String(stk.CheckoutRequestID || '');
      const resultCode = Number(stk.ResultCode ?? -1);
      const resultDesc = String(stk.ResultDesc || '');
      const metaItems: { Name: string; Value?: any }[] = stk.CallbackMetadata?.Item || [];
      const findMeta = (name: string) => metaItems.find((i) => i.Name === name)?.Value;

      const receiptNo = findMeta('MpesaReceiptNumber') ? String(findMeta('MpesaReceiptNumber')) : null;
      const paidAmt = Number(findMeta('Amount') || 0);
      const paidPhone = findMeta('PhoneNumber') ? String(findMeta('PhoneNumber')) : null;

      const { data: existingTx } = await supabase
        .from('mpesa_transactions_church')
        .select('*')
        .eq('checkout_request_id', checkoutId)
        .maybeSingle();

      const status = resultCode === 0 ? 'completed' : 'failed';
      await supabase
        .from('mpesa_transactions_church')
        .update({
          result_code: resultCode,
          result_desc: resultDesc,
          mpesa_receipt_number: receiptNo,
          status,
          updated_at: new Date().toISOString(),
        })
        .eq('checkout_request_id', checkoutId);

      // Post verified STK payment automatically into tithes_offerings_church if completed and not yet posted
      if (resultCode === 0 && existingTx && !existingTx.posted_to_ledger) {
        const finalAmt = paidAmt > 0 ? paidAmt : Number(existingTx.amount || 0);
        if (finalAmt > 0) {
          const chReceipt = generateChurchCode('CH');
          const baseRow: Record<string, any> = {
            receipt_number: chReceipt,
            member_id: existingTx.member_id || null,
            donor_name: existingTx.donor_name || `M-Pesa Member (${paidPhone || existingTx.phone})`,
            donor_phone: paidPhone || existingTx.phone,
            giving_type: existingTx.giving_type || 'Tithe',
            amount: finalAmt,
            payment_method: 'M-Pesa',
            mpesa_code: receiptNo || checkoutId,
            giving_date: new Date().toISOString().slice(0, 10),
            recorded_by: 'M-Pesa Auto Callback',
          };
          await supabase.from('tithes_offerings_church').insert([baseRow]);
          await supabase
            .from('mpesa_transactions_church')
            .update({ posted_to_ledger: true })
            .eq('checkout_request_id', checkoutId);
        }
      }

      return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    }

    // 2. Daraja C2B Paybill / Buy Goods Till Confirmation format (TransID, TransAmount, BusinessShortCode, BillRefNumber)
    if (body?.TransID && body?.TransAmount) {
      const transId = String(body.TransID);
      const amount = Number(body.TransAmount || 0);
      const phone = String(body.MSISDN || '');
      const shortCode = String(body.BusinessShortCode || '');
      const billRef = String(body.BillRefNumber || 'Offering');
      const donorName = [body.FirstName, body.MiddleName, body.LastName].filter(Boolean).join(' ') || `M-Pesa Donor (${phone})`;

      const channelType = body.TransactionType === 'Pay Bill' ? 'Paybill C2B' : 'Buy Goods Till';
      const inferredGivingType =
        /tithe/i.test(billRef) ? 'Tithe' :
        /build/i.test(billRef) ? 'Building Fund' :
        /miss/i.test(billRef) ? 'Missions' :
        /welf/i.test(billRef) ? 'Welfare' : 'Offering';

      // Log into mpesa_transactions_church (ignore errors on optional migration-005 cols safely)
      await supabase.from('mpesa_transactions_church').upsert(
        [
          {
            checkout_request_id: `C2B-${transId}`,
            phone: phone || '254700000000',
            amount,
            account_reference: billRef,
            giving_type: inferredGivingType,
            mpesa_receipt_number: transId,
            result_code: 0,
            result_desc: `${channelType} (${shortCode}) confirmed`,
            status: 'completed',
          },
        ],
        { onConflict: 'checkout_request_id' }
      );

      // Post straight to tithes_offerings_church
      await supabase.from('tithes_offerings_church').insert([
        {
          receipt_number: generateChurchCode('CH'),
          donor_name: donorName,
          donor_phone: phone || null,
          giving_type: inferredGivingType,
          amount,
          payment_method: 'M-Pesa',
          mpesa_code: transId,
          reference_number: `${shortCode} · ${billRef}`,
          giving_date: new Date().toISOString().slice(0, 10),
          recorded_by: `${channelType} (${shortCode})`,
        },
      ]);

      return NextResponse.json({ ResultCode: 0, ResultDesc: 'C2B Payment Recorded' });
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Validation OK' });
  } catch (err: any) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: err?.message || 'Callback error' }, { status: 500 });
  }
}
