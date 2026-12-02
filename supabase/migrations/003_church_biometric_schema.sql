-- ============================================================================
-- ALPHA CHURCH — BIOMETRIC ATTENDANCE TABLES (_Church Extension)
-- Supports WebAuthn Passkeys (Fingerprint / Face ID / Windows Hello) AND
-- Hardware Biometric Scanners (ZKTeco / Hikvision / USB ZK9500 Push API)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.biometric_devices_Church (
  id BIGSERIAL PRIMARY KEY,
  device_name TEXT NOT NULL,
  device_model TEXT DEFAULT 'WebAuthn / ZKTeco F18',
  serial_number TEXT UNIQUE,
  location TEXT DEFAULT 'Main Sanctuary Entrance',
  api_key TEXT UNIQUE NOT NULL,
  status TEXT DEFAULT 'Active', -- Active, Inactive, Maintenance
  last_heartbeat_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.biometric_enrollments_Church (
  id BIGSERIAL PRIMARY KEY,
  member_id BIGINT NOT NULL REFERENCES public.members_Church(id) ON DELETE CASCADE,
  member_number TEXT,
  member_name TEXT NOT NULL,
  credential_id TEXT UNIQUE, -- WebAuthn credential ID or template hash
  device_user_id TEXT,       -- Hardware scanner user PIN / ID (e.g. 101)
  biometric_type TEXT DEFAULT 'WebAuthn Passkey', -- WebAuthn Passkey, Fingerprint, Face ID, USB ZK9500
  public_key TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  enrolled_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(member_id, biometric_type)
);

CREATE TABLE IF NOT EXISTS public.biometric_logs_Church (
  id BIGSERIAL PRIMARY KEY,
  device_id BIGINT REFERENCES public.biometric_devices_Church(id) ON DELETE SET NULL,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  service_id BIGINT REFERENCES public.services_Church(id) ON DELETE SET NULL,
  matched_name TEXT,
  device_user_id TEXT,
  verify_method TEXT DEFAULT 'Fingerprint',
  punch_type TEXT DEFAULT 'check_in', -- check_in, check_out
  punch_time TIMESTAMPTZ DEFAULT NOW(),
  synced_to_attendance BOOLEAN DEFAULT TRUE,
  raw_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bio_enroll_cred_church ON public.biometric_enrollments_Church(credential_id);
CREATE INDEX IF NOT EXISTS idx_bio_enroll_devuser_church ON public.biometric_enrollments_Church(device_user_id);
CREATE INDEX IF NOT EXISTS idx_bio_logs_time_church ON public.biometric_logs_Church(punch_time DESC);

-- Enable RLS (service_role bypasses; zero anon exposure)
ALTER TABLE public.biometric_devices_Church ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometric_enrollments_Church ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biometric_logs_Church ENABLE ROW LEVEL SECURITY;

-- Seed default Sanctuary Kiosk Device
INSERT INTO public.biometric_devices_Church (device_name, device_model, serial_number, location, api_key, status)
VALUES (
  'Main Sanctuary Biometric Kiosk',
  'WebAuthn + ZKTeco Push Bridge',
  'CH-KIOSK-001',
  'Main Sanctuary Foyer',
  'ch_bio_kiosk_default_2026_key',
  'Active'
) ON CONFLICT (serial_number) DO NOTHING;
