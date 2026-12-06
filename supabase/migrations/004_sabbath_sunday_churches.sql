-- ============================================================================
-- ALPHA CHURCH MANAGEMENT SYSTEM (ACMS) — MIGRATION 004
-- Clean Separation & Multi-Tradition Support for SABBATH CHURCH & SUNDAY CHURCH
-- Idempotent & safe to run on live databases (existing data defaults to 'sabbath')
-- ============================================================================

-- 1. Add worship_tradition & day metadata to Church Profile and Branches
ALTER TABLE public.details_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday')),
  ADD COLUMN IF NOT EXISTS sabbath_services JSONB DEFAULT '["Sabbath School (8:30 AM - 10:15 AM)", "Divine Service (10:45 AM - 12:45 PM)", "Adventist Youth / Afternoon Study (2:30 PM - 4:30 PM)"]'::jsonb;

ALTER TABLE public.branches_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday')),
  ADD COLUMN IF NOT EXISTS worship_day TEXT DEFAULT 'Saturday';

-- 2. Add worship_tradition partitioning column across all congregation, attendance, stewardship & ministry tables
ALTER TABLE public.members_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.visitors_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.services_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.attendance_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.cell_groups_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.cell_attendance_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.ministries_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.volunteers_roster_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.sunday_school_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.tithes_offerings_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.pledges_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.expenses_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.welfare_benevolence_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.prayer_requests_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.pastoral_care_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.sacraments_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.sermons_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.events_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.announcements_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

ALTER TABLE public.message_logs_Church
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

-- 3. Performance Indexes for Fast Tradition Switching
CREATE INDEX IF NOT EXISTS idx_members_church_tradition ON public.members_Church(worship_tradition);
CREATE INDEX IF NOT EXISTS idx_services_church_tradition ON public.services_Church(worship_tradition, service_date DESC);
CREATE INDEX IF NOT EXISTS idx_tithes_church_tradition ON public.tithes_offerings_Church(worship_tradition, giving_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_church_tradition ON public.expenses_Church(worship_tradition, expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_visitors_church_tradition ON public.visitors_Church(worship_tradition, visit_date DESC);

-- 4. Set Default Sanctuary Profile to Sabbath Church & Ensure Clean Branch Separation
UPDATE public.details_Church
SET worship_tradition = COALESCE(worship_tradition, 'sabbath')
WHERE id = 1;

UPDATE public.branches_Church
SET worship_tradition = 'sabbath', worship_day = 'Saturday'
WHERE branch_code = 'HQ-01';

INSERT INTO public.branches_Church (branch_code, branch_name, pastor_in_charge, phone, location, worship_tradition, worship_day, is_main)
VALUES (
  'SUN-01',
  'Sunday Worship Sanctuary',
  'Rev. Samuel Kamau',
  '+254712345678',
  'Sunday Celebration Wing',
  'sunday',
  'Sunday',
  FALSE
) ON CONFLICT (branch_code) DO UPDATE SET
  worship_tradition = 'sunday',
  worship_day = 'Sunday';

-- Tag initial sample Sunday service if it exists from seed 001 so Sabbath vs Sunday are separated cleanly
UPDATE public.services_Church
SET worship_tradition = 'sunday'
WHERE service_name ILIKE '%Sunday%' OR service_type ILIKE '%Sunday%';

-- Ensure Sabbath Church has real Saturday Sabbath School & Divine Service starter sessions for attendance & biometrics
INSERT INTO public.services_Church (
  service_name, service_type, service_date, start_time, preacher, sermon_title, scripture_text,
  men_count, women_count, youth_count, children_count, visitors_count, salvations_count, worship_tradition
)
SELECT
  'Sabbath School Lesson Study',
  'Sabbath School',
  CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::INT + 1) % 7),
  '08:30',
  'Elder John Otieno',
  'Stewards of the Kingdom (Quarterly Lesson)',
  'Exodus 20:8-11',
  110, 148, 82, 64, 12, 0, 'sabbath'
WHERE NOT EXISTS (
  SELECT 1 FROM public.services_Church WHERE worship_tradition = 'sabbath' AND service_type = 'Sabbath School'
);

INSERT INTO public.services_Church (
  service_name, service_type, service_date, start_time, preacher, sermon_title, scripture_text,
  men_count, women_count, youth_count, children_count, visitors_count, salvations_count, worship_tradition
)
SELECT
  'Sabbath Divine Service',
  'Divine Service',
  CURRENT_DATE - ((EXTRACT(DOW FROM CURRENT_DATE)::INT + 1) % 7),
  '11:00',
  'Rev. Dr. Samuel Kamau',
  'Rest & Revival in His Presence',
  'Isaiah 58:13-14',
  156, 212, 108, 84, 21, 7, 'sabbath'
WHERE NOT EXISTS (
  SELECT 1 FROM public.services_Church WHERE worship_tradition = 'sabbath' AND service_type = 'Divine Service'
);

INSERT INTO public.events_Church (title, category, start_datetime, location, description, organizer, capacity, registration_required, worship_tradition)
SELECT
  'Quarterly Holy Communion Sabbath (Foot-Washing & Lord''s Supper)',
  'Fellowship',
  ((CURRENT_DATE + ((6 - EXTRACT(DOW FROM CURRENT_DATE)::INT + 7) % 7))::TEXT || ' 10:30:00+03')::TIMESTAMPTZ,
  'Main Sanctuary',
  'Sabbath School at 8:30 AM followed by Ordinance of Humility and Holy Communion Divine Service.',
  'Elders & Deacons',
  1200,
  FALSE,
  'sabbath'
WHERE NOT EXISTS (
  SELECT 1 FROM public.events_Church WHERE worship_tradition = 'sabbath' AND title ILIKE '%Communion Sabbath%'
);
