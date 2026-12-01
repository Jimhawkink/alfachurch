-- ============================================================================
-- ALPHA CHURCH MANAGEMENT SYSTEM — HARDENED RLS POLICIES (_Church tables)
-- Security Design (fixes AlphaSchool overly-broad anon policies):
--   1. service_role (Next.js server API routes) bypasses RLS for all CRUD & auth.
--   2. anon key ONLY reads non-sensitive public/portal display data.
--   3. Sensitive tables (users_church, staff_church, payroll_church, audit_log_church,
--      pastoral_care_church, mpesa_transactions_church) have ZERO anon access.
--   4. All writes go through authenticated Next.js API routes (HMAC session + CSRF).
-- ============================================================================

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename LIKE '%_church'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

-- Drop old church anon policies if re-running
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public' AND tablename LIKE '%_church'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- ── TIER 1: Public / Congregation Display Tables (SELECT only for anon) ──
CREATE POLICY "church_anon_read_details"       ON public.details_church       FOR SELECT TO anon USING (true);
CREATE POLICY "church_anon_read_branches"      ON public.branches_church      FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "church_anon_read_ministries"    ON public.ministries_church    FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "church_anon_read_cell_groups"   ON public.cell_groups_church   FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "church_anon_read_giving_funds"  ON public.giving_funds_church  FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "church_anon_read_sermons"       ON public.sermons_church       FOR SELECT TO anon USING (true);
CREATE POLICY "church_anon_read_events"        ON public.events_church        FOR SELECT TO anon USING (is_published = true);
CREATE POLICY "church_anon_read_announcements" ON public.announcements_church FOR SELECT TO anon USING (true);
CREATE POLICY "church_anon_read_services"      ON public.services_church      FOR SELECT TO anon USING (true);

-- Note: Mobile app authenticates & fetches member/finance data via /api/church/* & /api/auth/portal-login
-- (or authenticated Supabase session), never exposing raw staff payroll or confidential pastoral notes to anon!
