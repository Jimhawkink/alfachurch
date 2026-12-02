export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { requireApiAuth, validateCsrf, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth(req, ['pastor', 'secretary', 'ministry_leader']);
  if (auth.errorResponse) return auth.errorResponse;
  if (!(await validateCsrf(req))) {
    return NextResponse.json({ error: 'Invalid CSRF token' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const memberId = Number(body.member_id);
    const biometricType = String(body.biometric_type || 'WebAuthn Passkey');
    const credentialId = body.credential_id ? String(body.credential_id) : `BIO-${memberId}-${Date.now()}`;
    const deviceUserId = body.device_user_id ? String(body.device_user_id) : String(memberId);
    const publicKey = body.public_key ? String(body.public_key) : null;

    if (!memberId) {
      return NextResponse.json({ error: 'Select a valid member to enroll' }, { status: 400 });
    }

    const supabase = getServiceSupabase();
    const { data: member } = await supabase
      .from('members_church')
      .select('id, member_number, first_name, last_name')
      .eq('id', memberId)
      .single();

    if (!member) {
      return NextResponse.json({ error: 'Member not found' }, { status: 404 });
    }

    const fullName = `${member.first_name} ${member.last_name}`;
    const { data, error } = await supabase
      .from('biometric_enrollments_church')
      .upsert(
        [
          {
            member_id: member.id,
            member_number: member.member_number,
            member_name: fullName,
            credential_id: credentialId,
            device_user_id: deviceUserId,
            biometric_type: biometricType,
            public_key: publicKey,
            is_active: true,
            enrolled_at: new Date().toISOString(),
          },
        ],
        { onConflict: 'member_id,biometric_type' }
      )
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await auditLog({
      action: 'church_biometric_enrolled',
      actor_id: auth.session.id,
      actor_name: auth.session.username,
      target_table: 'biometric_enrollments_church',
      target_id: String(member.id),
      details: { fullName, biometricType, deviceUserId },
    });

    return NextResponse.json({ success: true, data });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Enrollment failed' }, { status: 500 });
  }
}
