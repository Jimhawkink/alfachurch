export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { getSession, auditLog } from '@/lib/auth';
import { getServiceSupabase } from '@/lib/supabase';
import { normalizeTradition } from '@/lib/tradition';
import { isMissingTraditionColumnError } from '@/lib/server-tradition';

/**
 * Biometric Attendance Push & Kiosk Check-In Endpoint
 * Mode 1: Hardware Scanner (ZKTeco / Hikvision / USB Bridge) using X-API-Key header
 * Mode 2: Authenticated Web Kiosk (WebAuthn Passkey / Instant Fingerprint Check-In)
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = getServiceSupabase();
    const apiKey = req.headers.get('x-api-key') || req.headers.get('X-API-Key');
    const session = await getSession(req);

    let device: any = null;
    if (apiKey) {
      const { data: dev } = await supabase
        .from('biometric_devices_church')
        .select('*')
        .eq('api_key', apiKey)
        .eq('status', 'Active')
        .maybeSingle();
      if (!dev) {
        return NextResponse.json({ error: 'Invalid or inactive device API key' }, { status: 401 });
      }
      device = dev;
    } else if (!session) {
      return NextResponse.json({ error: 'Unauthorized: sign in or provide X-API-Key' }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const credentialId = body.credential_id ? String(body.credential_id) : null;
    const deviceUserId = body.device_user_id ? String(body.device_user_id) : null;
    const explicitMemberId = body.member_id ? Number(body.member_id) : null;
    const verifyMethod = String(body.verify_method || (credentialId ? 'WebAuthn Passkey' : 'Fingerprint'));
    const punchType = String(body.punch_type || 'check_in');
    const punchTime = body.punch_time ? String(body.punch_time) : new Date().toISOString();

    // 1. Resolve Member from enrollment or explicit ID
    let enrollment: any = null;
    if (credentialId) {
      const { data } = await supabase
        .from('biometric_enrollments_church')
        .select('*')
        .eq('credential_id', credentialId)
        .eq('is_active', true)
        .maybeSingle();
      enrollment = data;
    } else if (deviceUserId) {
      const { data } = await supabase
        .from('biometric_enrollments_church')
        .select('*')
        .eq('device_user_id', deviceUserId)
        .eq('is_active', true)
        .maybeSingle();
      enrollment = data;
    } else if (explicitMemberId) {
      const { data } = await supabase
        .from('biometric_enrollments_church')
        .select('*')
        .eq('member_id', explicitMemberId)
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();
      enrollment = data;
    }

    const resolvedMemberId = enrollment?.member_id || explicitMemberId;
    let member: any = null;
    if (resolvedMemberId) {
      const { data } = await supabase
        .from('members_church')
        .select('id, member_number, first_name, last_name, phone, membership_type')
        .eq('id', resolvedMemberId)
        .maybeSingle();
      member = data;
    }

    if (!member && !enrollment) {
      return NextResponse.json(
        { error: 'Biometric template not enrolled to any church member yet.' },
        { status: 404 }
      );
    }

    const matchedName = member
      ? `${member.first_name} ${member.last_name}`
      : enrollment?.member_name || 'Member';

    const requestedTrad = normalizeTradition(body.tradition || req.headers.get('x-church-tradition'), 'sabbath');
    const resolvedTrad = requestedTrad === 'sunday' ? 'sunday' : 'sabbath';

    // 2. Determine Service (passed service_id, or latest service matching tradition, or latest overall)
    let serviceId: number | null = body.service_id ? Number(body.service_id) : null;
    if (!serviceId) {
      const scopedSvc = await supabase
        .from('services_church')
        .select('id')
        .eq('worship_tradition', resolvedTrad)
        .order('service_date', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!scopedSvc.error && scopedSvc.data?.id) {
        serviceId = scopedSvc.data.id;
      } else {
        const { data: latestSvc } = await supabase
          .from('services_church')
          .select('id')
          .order('service_date', { ascending: false })
          .limit(1)
          .maybeSingle();
        serviceId = latestSvc?.id || null;
      }
    }

    // 3. Log biometric scan
    const { data: logRow, error: logErr } = await supabase
      .from('biometric_logs_church')
      .insert([
        {
          device_id: device?.id || null,
          member_id: member?.id || resolvedMemberId,
          service_id: serviceId,
          matched_name: matchedName,
          device_user_id: deviceUserId || enrollment?.device_user_id || member?.member_number || null,
          verify_method: verifyMethod,
          punch_type: punchType,
          punch_time: punchTime,
          synced_to_attendance: Boolean(member?.id),
          raw_data: body,
        },
      ])
      .select()
      .single();

    if (logErr) {
      return NextResponse.json({ error: logErr.message }, { status: 500 });
    }

    // 4. Automatically record attendance into attendance_church
    const todayDate = punchTime.slice(0, 10);
    if (member?.id && serviceId) {
      const attRow = {
        service_id: serviceId,
        member_id: member.id,
        attendance_date: todayDate,
        status: 'Present',
        check_in_method: 'Biometric',
        marked_by: device ? device.device_name : session?.full_name || 'Biometric Kiosk',
        worship_tradition: resolvedTrad,
      };
      const upFirst = await supabase.from('attendance_church').upsert([attRow], { onConflict: 'service_id,member_id' });
      if (upFirst.error && isMissingTraditionColumnError(upFirst.error)) {
        const { worship_tradition: _omit, ...plainRow } = attRow;
        await supabase.from('attendance_church').upsert([plainRow], { onConflict: 'service_id,member_id' });
      }
    }

    if (device?.id) {
      await supabase
        .from('biometric_devices_church')
        .update({ last_heartbeat_at: new Date().toISOString() })
        .eq('id', device.id);
    }

    await auditLog({
      action: 'church_biometric_attendance',
      actor_id: session?.id,
      actor_name: session?.username || device?.device_name || 'biometric_device',
      target_table: 'attendance_church',
      target_id: String(member?.id || ''),
      details: { matchedName, verifyMethod, serviceId },
    });

    return NextResponse.json({
      success: true,
      log: logRow,
      member: {
        id: member?.id,
        member_number: member?.member_number,
        full_name: matchedName,
        membership_type: member?.membership_type || 'Member',
      },
      service_id: serviceId,
      recorded_at: punchTime,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Biometric check-in error' }, { status: 500 });
  }
}
