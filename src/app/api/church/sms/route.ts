export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, validateCsrf, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { normalizeKenyanPhone } from '@/lib/church-utils';
import { resolveRequestTradition, insertWithTraditionFallback } from '@/lib/server-tradition';

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ['pastor', 'secretary', 'treasurer']);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const phones: string[] = Array.isArray(body.phones) ? body.phones : [];
    const message = String(body.message || '').trim();
    const recipientGroup = String(body.recipient_group || 'Selected Members');
    const channel = String(body.channel || 'SMS');

    if (!message || phones.length === 0) {
      return NextResponse.json({ error: 'Message body and at least one phone number are required' }, { status: 400 });
    }

    const normalized = Array.from(
      new Set(phones.map((p) => normalizeKenyanPhone(String(p))).filter((p) => p.length >= 10))
    ).map((p) => `+${p}`);

    let providerStatus = 'Logged (Configure AT_API_KEY for live SMS)';
    if (channel === 'SMS' && process.env.AT_API_KEY && process.env.AT_USERNAME) {
      const form = new URLSearchParams({
        username: process.env.AT_USERNAME,
        to: normalized.join(','),
        message,
      });
      if (process.env.AT_SENDER_ID) form.set('from', process.env.AT_SENDER_ID);

      const res = await fetch('https://api.africastalking.com/version1/messaging', {
        method: 'POST',
        headers: {
          apiKey: process.env.AT_API_KEY,
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      providerStatus = res.ok ? 'Dispatched via AfricaTalking' : `Gateway HTTP ${res.status}`;
    }

    const supabase = getServiceSupabase();
    const activeTradition = resolveRequestTradition(req, 'sabbath');
    await insertWithTraditionFallback(supabase, 'message_logs_church', {
      channel,
      recipient_group: recipientGroup,
      recipient_count: normalized.length,
      recipient_phone: normalized.slice(0, 5).join(', '),
      message_body: message,
      status: providerStatus,
      cost_kes: normalized.length * 0.8,
      sent_by: auth.session.full_name,
      worship_tradition: activeTradition === 'sunday' ? 'sunday' : 'sabbath',
    });

    await auditLog({
      action: 'church_broadcast_sent',
      actor_id: auth.session.id,
      actor_name: auth.session.username,
      details: { channel, count: normalized.length, recipientGroup },
    });

    return NextResponse.json({ success: true, count: normalized.length, status: providerStatus });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Broadcast failed' }, { status: 500 });
  }
}
