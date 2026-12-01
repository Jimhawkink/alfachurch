-- ============================================================================
-- ALPHA CHURCH MANAGEMENT SYSTEM (ACMS) — COMPLETE POSTGRESQL / SUPABASE SCHEMA
-- Shares the same Supabase database as AlphaSchool (school_*) using _Church suffix
-- All tables are safe to co-exist with school_* tables with zero naming collisions.
-- ============================================================================

-- 1. Church Profile & Branches
CREATE TABLE IF NOT EXISTS public.details_Church (
  id BIGSERIAL PRIMARY KEY,
  church_name TEXT NOT NULL DEFAULT 'Alpha Grace Sanctuary',
  motto TEXT DEFAULT 'Building Faith, Transforming Communities',
  denomination TEXT DEFAULT 'Interdenominational / Pentecostal',
  branch_name TEXT DEFAULT 'Main Sanctuary',
  senior_pastor TEXT DEFAULT 'Rev. Dr. Samuel Kamau',
  phone TEXT DEFAULT '+254 700 000 000',
  email TEXT DEFAULT 'info@alphachurch.org',
  website TEXT DEFAULT 'https://alphachurch.org',
  address TEXT DEFAULT 'P.O. Box 12345 - 00100, Nairobi, Kenya',
  county TEXT DEFAULT 'Nairobi',
  logo_url TEXT,
  mpesa_paybill TEXT DEFAULT '522522',
  mpesa_account_prefix TEXT DEFAULT 'TITHE',
  currency TEXT DEFAULT 'KES',
  sunday_services JSONB DEFAULT '["First Service (7:30 AM - 9:30 AM)", "Second Service (10:00 AM - 12:30 PM)", "Youth Service (2:00 PM - 4:00 PM)"]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.branches_Church (
  id BIGSERIAL PRIMARY KEY,
  branch_code TEXT UNIQUE NOT NULL,
  branch_name TEXT NOT NULL,
  pastor_in_charge TEXT,
  phone TEXT,
  email TEXT,
  location TEXT,
  is_main BOOLEAN DEFAULT FALSE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. System Users, Roles & Audit Log
CREATE TABLE IF NOT EXISTS public.users_Church (
  id BIGSERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'secretary', -- super_admin, pastor, elder, treasurer, secretary, ministry_leader, auditor
  user_type TEXT DEFAULT 'staff',
  email TEXT,
  phone TEXT,
  branch_id BIGINT REFERENCES public.branches_Church(id) ON DELETE SET NULL,
  permissions JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_log_Church (
  id BIGSERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  actor_id BIGINT,
  actor_name TEXT,
  actor_role TEXT,
  target_table TEXT,
  target_id TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.settings_Church (
  id BIGSERIAL PRIMARY KEY,
  setting_key TEXT UNIQUE NOT NULL,
  setting_value TEXT,
  category TEXT DEFAULT 'general',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Families, Members & Baptisms / Sacraments
CREATE TABLE IF NOT EXISTS public.families_Church (
  id BIGSERIAL PRIMARY KEY,
  family_code TEXT UNIQUE NOT NULL,
  family_name TEXT NOT NULL,
  head_of_family TEXT,
  residence TEXT,
  phone TEXT,
  email TEXT,
  wedding_anniversary DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cell_groups_Church (
  id BIGSERIAL PRIMARY KEY,
  cell_code TEXT UNIQUE NOT NULL,
  cell_name TEXT NOT NULL,
  zone TEXT DEFAULT 'Central',
  meeting_day TEXT DEFAULT 'Wednesday',
  meeting_time TEXT DEFAULT '6:30 PM',
  host_name TEXT,
  host_location TEXT,
  leader_name TEXT,
  leader_phone TEXT,
  branch_id BIGINT REFERENCES public.branches_Church(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ministries_Church (
  id BIGSERIAL PRIMARY KEY,
  ministry_code TEXT UNIQUE NOT NULL,
  ministry_name TEXT NOT NULL,
  category TEXT DEFAULT 'Service', -- Worship, Youth, Children, Men, Women, Outreach, Hospitality, Media
  leader_name TEXT,
  leader_phone TEXT,
  meeting_schedule TEXT,
  description TEXT,
  budget_allocation NUMERIC(14,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.members_Church (
  id BIGSERIAL PRIMARY KEY,
  member_number TEXT UNIQUE NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  gender TEXT CHECK (gender IN ('Male', 'Female', 'Other')) DEFAULT 'Male',
  date_of_birth DATE,
  marital_status TEXT DEFAULT 'Single', -- Single, Married, Widowed, Divorced
  phone TEXT,
  alt_phone TEXT,
  email TEXT,
  national_id TEXT,
  residence TEXT,
  occupation TEXT,
  family_id BIGINT REFERENCES public.families_Church(id) ON DELETE SET NULL,
  cell_group_id BIGINT REFERENCES public.cell_groups_Church(id) ON DELETE SET NULL,
  primary_ministry_id BIGINT REFERENCES public.ministries_Church(id) ON DELETE SET NULL,
  branch_id BIGINT REFERENCES public.branches_Church(id) ON DELETE SET NULL,
  membership_status TEXT DEFAULT 'Active', -- Active, New Convert, Associate, Visitor, Transferred, Inactive
  membership_type TEXT DEFAULT 'Full Member', -- Full Member, Youth, Junior Church, Clergy, Elder, Deacon
  salvation_date DATE,
  baptism_status TEXT DEFAULT 'Not Baptized', -- Baptized (Immersion), Baptized (Infant), Scheduled, Not Baptized
  baptism_date DATE,
  spiritual_gifts TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  photo_url TEXT,
  joined_date DATE DEFAULT CURRENT_DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ministry_members_Church (
  id BIGSERIAL PRIMARY KEY,
  ministry_id BIGINT NOT NULL REFERENCES public.ministries_Church(id) ON DELETE CASCADE,
  member_id BIGINT NOT NULL REFERENCES public.members_Church(id) ON DELETE CASCADE,
  role_in_ministry TEXT DEFAULT 'Member', -- Leader, Assistant, Secretary, Treasurer, Member
  joined_at DATE DEFAULT CURRENT_DATE,
  is_active BOOLEAN DEFAULT TRUE,
  UNIQUE(ministry_id, member_id)
);

-- 4. First-Timers / Visitors Follow-Up Pipeline
CREATE TABLE IF NOT EXISTS public.visitors_Church (
  id BIGSERIAL PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  gender TEXT DEFAULT 'Male',
  residence TEXT,
  age_group TEXT DEFAULT 'Adult', -- Child, Youth, Young Adult, Adult, Senior
  service_attended TEXT DEFAULT 'Sunday Main Service',
  visit_date DATE DEFAULT CURRENT_DATE,
  invited_by TEXT,
  prayer_need TEXT,
  wants_membership BOOLEAN DEFAULT TRUE,
  assigned_to TEXT, -- Pastor / Deacon handling follow-up
  follow_up_status TEXT DEFAULT 'New', -- New, Contacted, Visited, Discipleship, Integrated
  follow_up_notes TEXT,
  converted_member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Services, Attendance & Cell Reports
CREATE TABLE IF NOT EXISTS public.services_Church (
  id BIGSERIAL PRIMARY KEY,
  service_name TEXT NOT NULL,
  service_type TEXT DEFAULT 'Sunday Service', -- Sunday Service, Midweek, Youth, Kesha/Vigil, Revival, Special
  service_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TEXT DEFAULT '09:00',
  preacher TEXT,
  sermon_title TEXT,
  scripture_text TEXT,
  men_count INTEGER DEFAULT 0,
  women_count INTEGER DEFAULT 0,
  youth_count INTEGER DEFAULT 0,
  children_count INTEGER DEFAULT 0,
  visitors_count INTEGER DEFAULT 0,
  salvations_count INTEGER DEFAULT 0,
  total_attendance INTEGER GENERATED ALWAYS AS (COALESCE(men_count,0) + COALESCE(women_count,0) + COALESCE(youth_count,0) + COALESCE(children_count,0) + COALESCE(visitors_count,0)) STORED,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.attendance_Church (
  id BIGSERIAL PRIMARY KEY,
  service_id BIGINT REFERENCES public.services_Church(id) ON DELETE CASCADE,
  member_id BIGINT NOT NULL REFERENCES public.members_Church(id) ON DELETE CASCADE,
  attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'Present', -- Present, Absent, Excused, Online
  check_in_method TEXT DEFAULT 'Manual', -- Manual, QR, Mobile, Biometric
  marked_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(service_id, member_id)
);

CREATE TABLE IF NOT EXISTS public.cell_attendance_Church (
  id BIGSERIAL PRIMARY KEY,
  cell_group_id BIGINT NOT NULL REFERENCES public.cell_groups_Church(id) ON DELETE CASCADE,
  meeting_date DATE NOT NULL DEFAULT CURRENT_DATE,
  topic TEXT,
  adults_count INTEGER DEFAULT 0,
  children_count INTEGER DEFAULT 0,
  visitors_count INTEGER DEFAULT 0,
  offering_amount NUMERIC(14,2) DEFAULT 0,
  testimonies_notes TEXT,
  submitted_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Volunteer Duty Roster & Sunday School
CREATE TABLE IF NOT EXISTS public.volunteers_roster_Church (
  id BIGSERIAL PRIMARY KEY,
  service_date DATE NOT NULL,
  service_name TEXT NOT NULL DEFAULT 'Sunday Main Service',
  ministry_id BIGINT REFERENCES public.ministries_Church(id) ON DELETE SET NULL,
  ministry_name TEXT,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  volunteer_name TEXT NOT NULL,
  duty_role TEXT NOT NULL, -- Worship Lead, Usher, Sound Engineer, Camera, Intercessor, Sunday School Teacher
  status TEXT DEFAULT 'Scheduled', -- Scheduled, Confirmed, Completed, Declined
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sunday_school_Church (
  id BIGSERIAL PRIMARY KEY,
  child_name TEXT NOT NULL,
  date_of_birth DATE,
  age_class TEXT DEFAULT 'Ages 6-9 (Explorers)', -- Nursery (0-3), Beginners (4-5), Explorers (6-9), Pre-Teens (10-12)
  parent_name TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  allergies_notes TEXT,
  security_tag_code TEXT,
  checked_in BOOLEAN DEFAULT FALSE,
  last_check_in TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Giving, Tithes, Offerings, Pledges & M-Pesa Integration
CREATE TABLE IF NOT EXISTS public.giving_funds_Church (
  id BIGSERIAL PRIMARY KEY,
  fund_code TEXT UNIQUE NOT NULL,
  fund_name TEXT NOT NULL,
  description TEXT,
  target_amount NUMERIC(14,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.tithes_offerings_Church (
  id BIGSERIAL PRIMARY KEY,
  receipt_number TEXT UNIQUE NOT NULL,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  donor_name TEXT NOT NULL DEFAULT 'Anonymous / Congregation',
  donor_phone TEXT,
  fund_id BIGINT REFERENCES public.giving_funds_Church(id) ON DELETE SET NULL,
  giving_type TEXT NOT NULL DEFAULT 'Tithe', -- Tithe, Offering, Thanksgiving, Missions, Building Fund, Seed, Welfare, First Fruit
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'M-Pesa', -- M-Pesa, Cash, Bank Transfer, Cheque, Card
  mpesa_code TEXT,
  reference_number TEXT,
  service_name TEXT DEFAULT 'Sunday Main Service',
  giving_date DATE NOT NULL DEFAULT CURRENT_DATE,
  recorded_by TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pledges_Church (
  id BIGSERIAL PRIMARY KEY,
  pledge_code TEXT UNIQUE NOT NULL,
  campaign_name TEXT NOT NULL,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  pledger_name TEXT NOT NULL,
  pledger_phone TEXT,
  fund_id BIGINT REFERENCES public.giving_funds_Church(id) ON DELETE SET NULL,
  pledged_amount NUMERIC(14,2) NOT NULL CHECK (pledged_amount > 0),
  paid_amount NUMERIC(14,2) DEFAULT 0,
  due_date DATE,
  status TEXT DEFAULT 'Active', -- Active, Partial, Fulfilled, Cancelled
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pledge_payments_Church (
  id BIGSERIAL PRIMARY KEY,
  pledge_id BIGINT NOT NULL REFERENCES public.pledges_Church(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT DEFAULT 'M-Pesa',
  mpesa_code TEXT,
  receipt_number TEXT,
  payment_date DATE DEFAULT CURRENT_DATE,
  recorded_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mpesa_transactions_Church (
  id BIGSERIAL PRIMARY KEY,
  checkout_request_id TEXT UNIQUE NOT NULL,
  merchant_request_id TEXT,
  phone TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL,
  account_reference TEXT DEFAULT 'CHURCH-GIVING',
  giving_type TEXT DEFAULT 'Tithe',
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  pledge_id BIGINT REFERENCES public.pledges_Church(id) ON DELETE SET NULL,
  mpesa_receipt_number TEXT,
  result_code INTEGER,
  result_desc TEXT,
  status TEXT DEFAULT 'pending', -- pending, completed, failed, cancelled
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Expenses, Welfare/Benevolence, Staff & Church Payroll
CREATE TABLE IF NOT EXISTS public.expenses_Church (
  id BIGSERIAL PRIMARY KEY,
  voucher_number TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL, -- Utilities, Ministry Support, Maintenance, Missions, Sound/Media, Stationery, Transport, Hospitality
  description TEXT NOT NULL,
  payee TEXT,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT DEFAULT 'M-Pesa',
  reference_number TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  approved_by TEXT,
  recorded_by TEXT,
  status TEXT DEFAULT 'Approved', -- Pending, Approved, Paid
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.welfare_benevolence_Church (
  id BIGSERIAL PRIMARY KEY,
  case_number TEXT UNIQUE NOT NULL,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  beneficiary_name TEXT NOT NULL,
  beneficiary_phone TEXT,
  support_type TEXT NOT NULL, -- Medical, Bereavement, School Fees, Food/Rent, Business Grant, Disaster Relief
  amount_requested NUMERIC(14,2) DEFAULT 0,
  amount_disbursed NUMERIC(14,2) DEFAULT 0,
  status TEXT DEFAULT 'Pending', -- Pending, Approved, Disbursed, Declined
  approved_by TEXT,
  disbursement_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.staff_Church (
  id BIGSERIAL PRIMARY KEY,
  staff_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role_title TEXT NOT NULL, -- Senior Pastor, Associate Pastor, Administrator, Worship Director, Caretaker, Security
  department TEXT DEFAULT 'Pastoral',
  phone TEXT,
  email TEXT,
  national_id TEXT,
  kra_pin TEXT,
  nssf_number TEXT,
  nhif_shif_number TEXT,
  bank_name TEXT,
  bank_account TEXT,
  mpesa_phone TEXT,
  basic_salary NUMERIC(14,2) DEFAULT 0,
  housing_allowance NUMERIC(14,2) DEFAULT 0,
  transport_allowance NUMERIC(14,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  hire_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payroll_Church (
  id BIGSERIAL PRIMARY KEY,
  staff_id BIGINT NOT NULL REFERENCES public.staff_Church(id) ON DELETE CASCADE,
  staff_name TEXT NOT NULL,
  pay_month TEXT NOT NULL, -- YYYY-MM
  basic_salary NUMERIC(14,2) DEFAULT 0,
  allowances NUMERIC(14,2) DEFAULT 0,
  gross_pay NUMERIC(14,2) DEFAULT 0,
  paye_tax NUMERIC(14,2) DEFAULT 0,
  nhif_shif NUMERIC(14,2) DEFAULT 0,
  nssf NUMERIC(14,2) DEFAULT 0,
  other_deductions NUMERIC(14,2) DEFAULT 0,
  net_pay NUMERIC(14,2) DEFAULT 0,
  payment_status TEXT DEFAULT 'Pending', -- Pending, Approved, Paid
  payment_date DATE,
  payment_method TEXT DEFAULT 'Bank Transfer',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(staff_id, pay_month)
);

-- 9. Pastoral Care, Prayer Requests & Sacraments
CREATE TABLE IF NOT EXISTS public.prayer_requests_Church (
  id BIGSERIAL PRIMARY KEY,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  requester_phone TEXT,
  category TEXT DEFAULT 'General', -- Healing, Family, Financial Breakthrough, Salvation, Guidance, Thanksgiving
  request_text TEXT NOT NULL,
  is_confidential BOOLEAN DEFAULT FALSE,
  is_anonymous BOOLEAN DEFAULT FALSE,
  status TEXT DEFAULT 'Praying', -- Praying, Answered, Follow-Up Needed
  assigned_pastor TEXT,
  testimony TEXT,
  pray_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.pastoral_care_Church (
  id BIGSERIAL PRIMARY KEY,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  member_name TEXT NOT NULL,
  care_type TEXT NOT NULL, -- Hospital Visit, Home Visit, Counseling, Bereavement, Premarital, Discipleship
  care_date DATE NOT NULL DEFAULT CURRENT_DATE,
  pastor_name TEXT NOT NULL,
  location TEXT,
  summary TEXT,
  follow_up_date DATE,
  is_confidential BOOLEAN DEFAULT TRUE,
  status TEXT DEFAULT 'Completed', -- Scheduled, Completed, Follow-Up
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.sacraments_Church (
  id BIGSERIAL PRIMARY KEY,
  certificate_number TEXT UNIQUE NOT NULL,
  sacrament_type TEXT NOT NULL, -- Water Baptism, Child Dedication, Holy Matrimony, Membership Confirmation
  recipient_name TEXT NOT NULL,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  secondary_name TEXT, -- Spouse name or Parent names for dedication
  ceremony_date DATE NOT NULL,
  officiating_minister TEXT NOT NULL,
  location TEXT DEFAULT 'Main Sanctuary',
  witnesses TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. Sermons, Events & Registrations
CREATE TABLE IF NOT EXISTS public.sermons_Church (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  series_name TEXT DEFAULT 'Sunday Word',
  preacher TEXT NOT NULL,
  scripture_reference TEXT,
  sermon_date DATE NOT NULL DEFAULT CURRENT_DATE,
  video_url TEXT,
  audio_url TEXT,
  notes_summary TEXT,
  duration_minutes INTEGER DEFAULT 45,
  views_count INTEGER DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.events_Church (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'Service', -- Conference, Youth Camp, Crusade, Leadership Training, Seminar, Fellowship
  start_datetime TIMESTAMPTZ NOT NULL,
  end_datetime TIMESTAMPTZ,
  location TEXT DEFAULT 'Main Sanctuary',
  description TEXT,
  organizer TEXT,
  capacity INTEGER DEFAULT 0,
  registration_required BOOLEAN DEFAULT FALSE,
  registration_fee NUMERIC(14,2) DEFAULT 0,
  banner_url TEXT,
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.event_registrations_Church (
  id BIGSERIAL PRIMARY KEY,
  event_id BIGINT NOT NULL REFERENCES public.events_Church(id) ON DELETE CASCADE,
  member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  attendee_name TEXT NOT NULL,
  attendee_phone TEXT,
  attendee_email TEXT,
  guests_count INTEGER DEFAULT 1,
  payment_status TEXT DEFAULT 'Free', -- Free, Pending, Paid
  checked_in BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Church Assets & Equipment
CREATE TABLE IF NOT EXISTS public.assets_Church (
  id BIGSERIAL PRIMARY KEY,
  asset_tag TEXT UNIQUE NOT NULL,
  asset_name TEXT NOT NULL,
  category TEXT DEFAULT 'Audio/Visual', -- Audio/Visual, Musical Instruments, Furniture, Vehicles, Land & Building, IT Equipment
  location TEXT DEFAULT 'Main Sanctuary',
  purchase_date DATE,
  purchase_cost NUMERIC(14,2) DEFAULT 0,
  current_value NUMERIC(14,2) DEFAULT 0,
  condition TEXT DEFAULT 'Good', -- Excellent, Good, Fair, Needs Repair, Retired
  custodian TEXT,
  serial_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Communication, Portal Users & Notifications
CREATE TABLE IF NOT EXISTS public.announcements_Church (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  target_audience TEXT DEFAULT 'All Members', -- All Members, Youth, Leaders, Elders, Cell Groups
  priority TEXT DEFAULT 'Normal', -- Normal, Urgent, Event
  is_pinned BOOLEAN DEFAULT FALSE,
  expires_at DATE,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.message_logs_Church (
  id BIGSERIAL PRIMARY KEY,
  channel TEXT DEFAULT 'SMS', -- SMS, WhatsApp, Email, Push
  recipient_group TEXT,
  recipient_count INTEGER DEFAULT 1,
  recipient_phone TEXT,
  message_body TEXT NOT NULL,
  status TEXT DEFAULT 'Sent',
  cost_kes NUMERIC(10,2) DEFAULT 0,
  sent_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.portal_users_Church (
  id BIGSERIAL PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  user_type TEXT NOT NULL DEFAULT 'member', -- pastor, treasurer, leader, member
  linked_member_id BIGINT REFERENCES public.members_Church(id) ON DELETE SET NULL,
  linked_staff_id BIGINT REFERENCES public.staff_Church(id) ON DELETE SET NULL,
  linked_ministry_id BIGINT REFERENCES public.ministries_Church(id) ON DELETE SET NULL,
  phone TEXT,
  email TEXT,
  push_token TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.portal_notifications_Church (
  id BIGSERIAL PRIMARY KEY,
  portal_user_id BIGINT REFERENCES public.portal_users_Church(id) ON DELETE CASCADE,
  target_role TEXT DEFAULT 'all',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  notif_type TEXT DEFAULT 'general', -- giving, event, prayer, announcement, roster
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.fellowship_messages_Church (
  id BIGSERIAL PRIMARY KEY,
  room_key TEXT NOT NULL DEFAULT 'general_church',
  sender_id BIGINT,
  sender_name TEXT NOT NULL,
  sender_role TEXT DEFAULT 'member',
  message_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_members_church_phone ON public.members_Church(phone);
CREATE INDEX IF NOT EXISTS idx_members_church_status ON public.members_Church(membership_status);
CREATE INDEX IF NOT EXISTS idx_tithes_church_date ON public.tithes_offerings_Church(giving_date DESC);
CREATE INDEX IF NOT EXISTS idx_tithes_church_member ON public.tithes_offerings_Church(member_id);
CREATE INDEX IF NOT EXISTS idx_services_church_date ON public.services_Church(service_date DESC);
CREATE INDEX IF NOT EXISTS idx_visitors_church_status ON public.visitors_Church(follow_up_status);
CREATE INDEX IF NOT EXISTS idx_prayers_church_status ON public.prayer_requests_Church(status);
CREATE INDEX IF NOT EXISTS idx_audit_church_created ON public.audit_log_Church(created_at DESC);

-- ============================================================================
-- INITIAL SEED DATA (Idempotent)
-- ============================================================================
INSERT INTO public.details_Church (id, church_name, motto, denomination, branch_name, senior_pastor, phone, email, address)
VALUES (
  1,
  'Alpha Grace Sanctuary',
  'Rooted in Christ, Serving Humanity',
  'Interdenominational',
  'Main Sanctuary - Nairobi',
  'Rev. Dr. Samuel Kamau',
  '+254 712 345 678',
  'office@alphagracechurch.org',
  'Grace Avenue, P.O. Box 4500 - 00100, Nairobi'
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.branches_Church (branch_code, branch_name, pastor_in_charge, phone, location, is_main)
VALUES
  ('HQ-01', 'Main Sanctuary (Nairobi)', 'Rev. Dr. Samuel Kamau', '+254712345678', 'Nairobi CBD / Kilimani', TRUE),
  ('BR-02', 'Kasarani Glory Chapel', 'Pst. Grace Wanjiku', '+254722111222', 'Kasarani, Nairobi', FALSE)
ON CONFLICT (branch_code) DO NOTHING;

INSERT INTO public.giving_funds_Church (fund_code, fund_name, description, target_amount)
VALUES
  ('TITHE', 'General Tithes & Offerings', 'Regular tithes, Sunday offerings, and thanksgiving seeds', 5000000),
  ('BUILD', 'Sanctuary Building Fund', 'New main sanctuary expansion and land development', 15000000),
  ('MISS', 'Missions & Evangelism', 'Outreach crusades, rural church planting, and gospel tracts', 2000000),
  ('WELF', 'Benevolence & Compassion', 'Widows, orphans, medical support, and community relief', 1000000)
ON CONFLICT (fund_code) DO NOTHING;

INSERT INTO public.ministries_Church (ministry_code, ministry_name, category, leader_name, meeting_schedule)
VALUES
  ('MIN-WORSHIP', 'Praise & Worship Team', 'Worship', 'Min. Faith Njeri', 'Thursdays 5:30 PM & Saturdays 3:00 PM'),
  ('MIN-YOUTH', 'Ignite Youth Ministry', 'Youth', 'Pst. Brian Ochieng', 'Saturdays 2:00 PM'),
  ('MIN-USHER', 'Ushering & Hospitality', 'Hospitality', 'Deacon Peter Mwangi', 'Sundays 7:00 AM Briefing'),
  ('MIN-MEDIA', 'Sound, Media & Livestream', 'Media', 'Bro. Kevin Kiprop', 'Saturdays 4:00 PM'),
  ('MIN-WOMEN', 'Daughters of Destiny (Women)', 'Women', 'Sis. Esther Mutua', '1st Saturday of Month 10:00 AM'),
  ('MIN-MEN', 'Men of Valor Fellowship', 'Men', 'Elder John Otieno', '2nd Saturday of Month 8:00 AM'),
  ('MIN-KIDS', 'Kingdom Kids (Sunday School)', 'Children', 'Tr. Mary Wambui', 'Sundays 9:00 AM')
ON CONFLICT (ministry_code) DO NOTHING;

INSERT INTO public.cell_groups_Church (cell_code, cell_name, zone, meeting_day, meeting_time, leader_name, leader_phone)
VALUES
  ('CELL-01', 'Bethlehem Home Fellowship', 'Kilimani', 'Wednesday', '6:30 PM', 'Elder John Otieno', '+254711223344'),
  ('CELL-02', 'Zion Cell Group', 'South B', 'Thursday', '6:30 PM', 'Deaconess Sarah Achieng', '+254722334455'),
  ('CELL-03', 'Shiloh Young Adults Cell', 'Westlands', 'Friday', '6:00 PM', 'Pst. Brian Ochieng', '+254733445566')
ON CONFLICT (cell_code) DO NOTHING;

-- Default Web Admin / Pastor & Staff Accounts (bcrypt 12 rounds)
-- Passwords: pastor -> Pastor@2026 | treasurer -> Treasurer@2026 | secretary -> Secretary@2026
INSERT INTO public.users_Church (username, password_hash, full_name, role, user_type, email, phone)
VALUES
  ('pastor', '$2b$12$pF5kvKLUqdSByNjGEvplT.rTXQX8fCYzXcbtChvDr.gjz9ix1nNni', 'Rev. Dr. Samuel Kamau', 'super_admin', 'pastor', 'pastor@alphagracechurch.org', '+254712345678'),
  ('treasurer', '$2b$12$dkWdQZMuKl7/L25PLkoM9.N8PsVdBeL0bM.2aA/Gk/I..tE29XMnS', 'Deaconess Martha Chebet', 'treasurer', 'staff', 'treasurer@alphagracechurch.org', '+254723456789'),
  ('secretary', '$2b$12$s1Pt43AnvGLd4VTmk0pPDeSVpD/AOvTgOIWhb5/fzKTfMmlL98a8W', 'Bro. Daniel Njoroge', 'secretary', 'staff', 'secretary@alphagracechurch.org', '+254734567890')
ON CONFLICT (username) DO NOTHING;

-- Sample Families & Members
INSERT INTO public.families_Church (family_code, family_name, head_of_family, residence, phone)
VALUES
  ('FAM-001', 'The Otieno Family', 'Elder John Otieno', 'Kilimani, Nairobi', '+254711223344'),
  ('FAM-002', 'The Wanjiku Family', 'Sis. Grace Wanjiku', 'South B, Nairobi', '+254722334455')
ON CONFLICT (family_code) DO NOTHING;

INSERT INTO public.members_Church (member_number, first_name, last_name, gender, marital_status, phone, email, residence, membership_status, membership_type, baptism_status, spiritual_gifts, cell_group_id, primary_ministry_id)
VALUES
  ('AGC-2026-001', 'John', 'Otieno', 'Male', 'Married', '+254711223344', 'john.otieno@example.com', 'Kilimani', 'Active', 'Elder', 'Baptized (Immersion)', 'Teaching, Leadership', 1, 6),
  ('AGC-2026-002', 'Faith', 'Njeri', 'Female', 'Single', '+254722556677', 'faith.njeri@example.com', 'Westlands', 'Active', 'Full Member', 'Baptized (Immersion)', 'Worship, Music', 3, 1),
  ('AGC-2026-003', 'Brian', 'Ochieng', 'Male', 'Married', '+254733445566', 'brian.ochieng@example.com', 'Kasarani', 'Active', 'Clergy', 'Baptized (Immersion)', 'Evangelism, Youth Ministry', 3, 2),
  ('AGC-2026-004', 'Mary', 'Wambui', 'Female', 'Married', '+254744556688', 'mary.wambui@example.com', 'South B', 'Active', 'Full Member', 'Baptized (Immersion)', 'Hospitality, Teaching Children', 2, 7)
ON CONFLICT (member_number) DO NOTHING;

-- Sample Mobile / Member Portal Users (Password: Member@2026 for member, Pastor@2026 for pastor, Treasurer@2026 for treasurer)
INSERT INTO public.portal_users_Church (username, password_hash, full_name, user_type, linked_member_id, phone, email)
VALUES
  ('pastor', '$2b$12$pF5kvKLUqdSByNjGEvplT.rTXQX8fCYzXcbtChvDr.gjz9ix1nNni', 'Rev. Dr. Samuel Kamau', 'pastor', NULL, '+254712345678', 'pastor@alphagracechurch.org'),
  ('treasurer', '$2b$12$dkWdQZMuKl7/L25PLkoM9.N8PsVdBeL0bM.2aA/Gk/I..tE29XMnS', 'Deaconess Martha Chebet', 'treasurer', NULL, '+254723456789', 'treasurer@alphagracechurch.org'),
  ('leader', '$2b$12$S7YJuep6TxGkHQ.9V686z.awpMSIH0dxie6CSkK3uk8gLYBTtKADi', 'Min. Faith Njeri', 'leader', 2, '+254722556677', 'faith.njeri@example.com'),
  ('member', '$2b$12$S7YJuep6TxGkHQ.9V686z.awpMSIH0dxie6CSkK3uk8gLYBTtKADi', 'Elder John Otieno', 'member', 1, '+254711223344', 'john.otieno@example.com')
ON CONFLICT (username) DO NOTHING;

-- Sample Sermons, Events, Announcements, Services & Giving
INSERT INTO public.sermons_Church (title, series_name, preacher, scripture_reference, sermon_date, video_url, notes_summary, duration_minutes, is_featured)
VALUES
  ('Walking in Unshakeable Faith', 'Faith Foundations', 'Rev. Dr. Samuel Kamau', 'Hebrews 11:1-6', CURRENT_DATE - INTERVAL '7 days', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Faith is the substance of things hoped for and the anchor for every believer in uncertain times.', 48, TRUE),
  ('The Generous Heart', 'Stewardship & Grace', 'Pst. Brian Ochieng', '2 Corinthians 9:6-11', CURRENT_DATE - INTERVAL '14 days', '', 'Biblical principles of cheerful giving, tithes, and building God''s house together.', 42, FALSE)
ON CONFLICT DO NOTHING;

INSERT INTO public.events_Church (title, category, start_datetime, location, description, organizer, capacity, registration_required)
VALUES
  ('Annual Dominion Prayer & Fasting Conference', 'Conference', NOW() + INTERVAL '10 days', 'Main Sanctuary', 'Three days of intense prayer, worship, and prophetic impartation.', 'Pastoral Office', 1200, TRUE),
  ('Youth Ignite Worship Night', 'Youth Camp', NOW() + INTERVAL '5 days', 'Youth Chapel', 'Friday night live worship, spoken word, and mentorship.', 'Ignite Youth Ministry', 350, TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO public.announcements_Church (title, message, target_audience, priority, is_pinned, created_by)
VALUES
  ('Sanctuary Expansion Thanksgiving Sunday', 'Join us this Sunday at 9:30 AM for our special Thanksgiving & Building Fund dedication service.', 'All Members', 'Urgent', TRUE, 'Rev. Dr. Samuel Kamau'),
  ('Midweek Cell Fellowships Resume', 'All home cell groups meet every Wednesday at 6:30 PM across Kilimani, South B, and Westlands.', 'All Members', 'Normal', FALSE, 'Church Office')
ON CONFLICT DO NOTHING;

INSERT INTO public.services_Church (service_name, service_type, service_date, preacher, sermon_title, scripture_text, men_count, women_count, youth_count, children_count, visitors_count, salvations_count)
VALUES
  ('Sunday Combined Celebration', 'Sunday Service', CURRENT_DATE - INTERVAL '7 days', 'Rev. Dr. Samuel Kamau', 'Walking in Unshakeable Faith', 'Hebrews 11:1-6', 142, 198, 95, 76, 18, 5),
  ('Midweek Glory Hour', 'Midweek', CURRENT_DATE - INTERVAL '3 days', 'Pst. Brian Ochieng', 'Power of Persistent Prayer', 'Luke 18:1-8', 48, 72, 34, 12, 6, 2)
ON CONFLICT DO NOTHING;

INSERT INTO public.tithes_offerings_Church (receipt_number, member_id, donor_name, donor_phone, fund_id, giving_type, amount, payment_method, mpesa_code, giving_date, recorded_by)
VALUES
  ('CH-2026-0001', 1, 'John Otieno', '+254711223344', 1, 'Tithe', 15000, 'M-Pesa', 'UB12XYZ890', CURRENT_DATE - INTERVAL '2 days', 'Deaconess Martha Chebet'),
  ('CH-2026-0002', 2, 'Faith Njeri', '+254722556677', 2, 'Building Fund', 10000, 'M-Pesa', 'UB12ABC456', CURRENT_DATE - INTERVAL '1 day', 'Deaconess Martha Chebet'),
  ('CH-2026-0003', NULL, 'Sunday Congregation Offering', NULL, 1, 'Offering', 64500, 'Cash', NULL, CURRENT_DATE - INTERVAL '7 days', 'Deaconess Martha Chebet')
ON CONFLICT (receipt_number) DO NOTHING;

INSERT INTO public.pledges_Church (pledge_code, campaign_name, member_id, pledger_name, pledger_phone, fund_id, pledged_amount, paid_amount, due_date, status)
VALUES
  ('PLG-2026-001', 'Sanctuary Building Fund 2026', 1, 'John Otieno', '+254711223344', 2, 100000, 45000, CURRENT_DATE + INTERVAL '90 days', 'Partial'),
  ('PLG-2026-002', 'Sanctuary Building Fund 2026', 2, 'Faith Njeri', '+254722556677', 2, 50000, 50000, CURRENT_DATE + INTERVAL '60 days', 'Fulfilled')
ON CONFLICT (pledge_code) DO NOTHING;

