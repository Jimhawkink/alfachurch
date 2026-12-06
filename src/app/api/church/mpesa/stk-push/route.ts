export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { normalizeKenyanPhone, generateChurchCode } from '@/lib/church-utils';
import { resolveRequestTradition } from '@/lib/server-tradition';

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
    const channelType = body.channel_type === 'Buy Goods Till' ? 'Buy Goods Till' : 'Paybill STK';
    const customShortCode = String(body.short_code || process.env.MPESA_SHORTCODE || '522522');
    const accountRef = String(body.account_reference || givingType).toUpperCase().slice(0, 12);
    const tradition = resolveRequestTradition(req, 'sabbath');
    const writeTradition = tradition === 'sunday' ? 'sunday' : 'sabbath';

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
              BusinessShortCode: customShortCode,
              Password: pwd,
              Timestamp: ts,
              TransactionType: channelType === 'Buy Goods Till' ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline',
              Amount: amount,
              PartyA: phone,
              PartyB: customShortCode,
              PhoneNumber: phone,
              CallBackURL: process.env.MPESA_CALLBACK_URL || `${req.nextUrl.origin}/api/church/mpesa/callback`,
              AccountReference: accountRef,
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

    const richTx = {
      checkout_request_id: actualCheckoutId,
      merchant_request_id: mpesaResponse?.MerchantRequestID || null,
      phone,
      amount,
      account_reference: accountRef,
      giving_type: givingType,
      member_id: memberId,
      status: liveStkSent ? 'pending' : 'simulated_pending',
      result_desc: liveStkSent ? `${channelType} prompt sent to phone` : `${channelType} (${customShortCode}) queued in sandbox mode`,
      channel_type: channelType,
      short_code: customShortCode,
      donor_name: donorName,
      account_id: body.account_id ? Number(body.account_id) : null,
      worship_tradition: writeTradition,
    };
    const insFirst = await supabase.from('mpesa_transactions_church').insert([richTx]);
    if (insFirst.error) {
      const { channel_type: _c, short_code: _s, donor_name: _d, account_id: _a, worship_tradition: _w, ...baseTx } = richTx;
      await supabase.from('mpesa_transactions_church').insert([baseTx]);
    }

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
