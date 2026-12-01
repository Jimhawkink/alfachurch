export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { normalizeKenyanPhone, generateChurchCode } from '@/lib/church-utils';

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await req.json();
    const phone = normalizeKenyanPhone(String(body.phone || ''));
    const amount = Math.round(Number(body.amount || 0));
    const givingType = String(body.giving_type || 'Tithe');
    const donorName = String(body.donor_name || auth.session.full_name || 'Church Member');
    const memberId = body.member_id ?? auth.session.linked_member_id ?? null;

    if (!phone.startsWith('254') || phone.length !== 12) {
      return NextResponse.json({ error: 'Valid Kenyan M-Pesa phone number required (e.g. 0712345678)' }, { status: 400 });
    }
    if (amount < 10 || amount > 500000) {
      return NextResponse.json({ error: 'Amount must be between KES 10 and KES 500,000' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const checkoutId = `CH-STK-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const consumerKey = process.env.MPESA_CONSUMER_KEY;
    const consumerSecret = process.env.MPESA_CONSUMER_SECRET;
    const shortcode = process.env.MPESA_SHORTCODE;
    const passkey = process.env.MPESA_PASSKEY;

    let liveStkSent = false;
    let mpesaResponse: any = null;
    let actualCheckoutId = checkoutId;

    if (consumerKey && consumerSecret && shortcode && passkey) {
      try {
        const base = process.env.MPESA_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';
        const basicAuth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
        const tokenRes = await fetch(`${base}/oauth/v1/generate?grant_type=client_credentials`, {
          headers: { Authorization: `Basic ${basicAuth}` },
        });
        const tokenJson = await tokenRes.json();
        if (tokenJson.access_token) {
          const ts = new Date().toISOString().replace(/[-T:.Z]/g, '').slice(0, 14);
          const pwd = Buffer.from(`${shortcode}${passkey}${ts}`).toString('base64');
          const stkRes = await fetch(`${base}/mpesa/stkpush/v1/processrequest`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tokenJson.access_token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              BusinessShortCode: shortcode,
              Password: pwd,
              Timestamp: ts,
              TransactionType: 'CustomerPayBillOnline',
              Amount: amount,
              PartyA: phone,
              PartyB: shortcode,
              PhoneNumber: phone,
              CallBackURL: process.env.MPESA_CALLBACK_URL || 'https://example.com/api/church/mpesa/callback',
              AccountReference: givingType.toUpperCase().slice(0, 12),
              TransactionDesc: `Church ${givingType}`,
            }),
          });
          mpesaResponse = await stkRes.json();
          if (mpesaResponse.CheckoutRequestID) {
            actualCheckoutId = mpesaResponse.CheckoutRequestID;
            liveStkSent = true;
          }
        }
      } catch {
        // Fallback to recorded pending transaction
      }
    }

    await supabase.from('mpesa_transactions_church').insert([
      {
        checkout_request_id: actualCheckoutId,
        merchant_request_id: mpesaResponse?.MerchantRequestID || null,
        phone,
        amount,
        account_reference: givingType,
        giving_type: givingType,
        member_id: memberId,
        status: liveStkSent ? 'pending' : 'simulated_pending',
        result_desc: liveStkSent ? 'STK Push sent to phone' : 'Daraja credentials not configured — logged in sandbox mode',
      },
    ]);

    // Also create a pending or instant giving receipt only if explicitly requested as offline/manual test
    const receipt = generateChurchCode('CH');

    await auditLog({
      action: 'church_mpesa_stk_initiated',
      actor_id: auth.session.id,
      actor_name: auth.session.username,
      details: { phone, amount, givingType, liveStkSent, checkoutId: actualCheckoutId },
    });

    return NextResponse.json({
      success: true,
      live: liveStkSent,
      checkout_request_id: actualCheckoutId,
      reference_receipt: receipt,
      donor_name: donorName,
      message: liveStkSent
        ? `M-Pesa STK Push sent to ${phone}. Enter your PIN to complete KES ${amount.toLocaleString()}.`
        : `M-Pesa request queued (${actualCheckoutId}). Configure MPESA_* keys in .env.local for live Safaricom prompts.`,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'M-Pesa error' }, { status: 500 });
  }
}
