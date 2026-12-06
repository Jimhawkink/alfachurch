-- ============================================================================
-- ALPHA CHURCH MANAGEMENT SYSTEM (ACMS) — MIGRATION 005
-- Treasury Accounts, M-Pesa Paybills, Buy Goods Tills, Petty Cash & Reconciliation
-- Idempotent & safe to run on live Supabase _Church databases
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.accounts_Church (
  id BIGSERIAL PRIMARY KEY,
  account_code TEXT UNIQUE NOT NULL,
  account_name TEXT NOT NULL,
  account_type TEXT NOT NULL DEFAULT 'Bank' CHECK (account_type IN ('Bank', 'M-Pesa Paybill', 'M-Pesa Till', 'Petty Cash', 'Mobile Wallet', 'Reserve')),
  provider_name TEXT, -- e.g. Safaricom M-Pesa, KCB Bank, Equity Bank, Sanctuary Vault
  account_number TEXT, -- Bank Account # or Paybill / Till #
  paybill_or_till TEXT, -- Shortcode / Buy Goods Till / Paybill
  account_reference_format TEXT, -- e.g. TITHE#NAME or OFFERING
  opening_balance NUMERIC(14,2) DEFAULT 0,
  currency TEXT DEFAULT 'KES',
  worship_tradition TEXT NOT NULL DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday')),
  is_active BOOLEAN DEFAULT TRUE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Extend mpesa_transactions_Church for Paybill C2B / Buy Goods Till / STK tracking
ALTER TABLE public.mpesa_transactions_Church
  ADD COLUMN IF NOT EXISTS channel_type TEXT DEFAULT 'STK Push', -- STK Push, Paybill C2B, Buy Goods Till
  ADD COLUMN IF NOT EXISTS short_code TEXT,
  ADD COLUMN IF NOT EXISTS donor_name TEXT,
  ADD COLUMN IF NOT EXISTS account_id BIGINT REFERENCES public.accounts_Church(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS posted_to_ledger BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS worship_tradition TEXT DEFAULT 'sabbath' CHECK (worship_tradition IN ('sabbath', 'sunday'));

-- Optional source/destination account links on stewardship & voucher tables
ALTER TABLE public.tithes_offerings_Church
  ADD COLUMN IF NOT EXISTS account_id BIGINT REFERENCES public.accounts_Church(id) ON DELETE SET NULL;

ALTER TABLE public.expenses_Church
  ADD COLUMN IF NOT EXISTS account_id BIGINT REFERENCES public.accounts_Church(id) ON DELETE SET NULL;

ALTER TABLE public.pledge_payments_Church
  ADD COLUMN IF NOT EXISTS account_id BIGINT REFERENCES public.accounts_Church(id) ON DELETE SET NULL;

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_accounts_church_type ON public.accounts_Church(account_type, worship_tradition);
CREATE INDEX IF NOT EXISTS idx_mpesa_church_status ON public.mpesa_transactions_Church(status, created_at DESC);

-- Seed Default Sanctuary Treasury Accounts (Idempotent)
INSERT INTO public.accounts_Church (account_code, account_name, account_type, provider_name, account_number, paybill_or_till, account_reference_format, opening_balance, worship_tradition, notes)
VALUES
  ('ACC-PAYBILL', 'Sanctuary M-Pesa Paybill (522522)', 'M-Pesa Paybill', 'Safaricom M-Pesa / KCB', '522522', '522522', 'TITHE / OFFERING / BUILD', 0, 'sabbath', 'Primary Paybill collection account synced with C2B & STK Push'),
  ('ACC-TILL', 'Sanctuary Buy Goods Till', 'M-Pesa Till', 'Safaricom Lipa Na M-Pesa', '8844220', '8844220', 'Direct Till Tap', 0, 'sabbath', 'Fast sanctuary QR / Till tap offerings during worship'),
  ('ACC-BANK', 'Sanctuary Main Operating Bank', 'Bank', 'KCB Bank Kenya', '1280449201', 'KCB Kilimani Branch', 'EFT / RTGS / Cheque', 0, 'sabbath', 'Primary sanctuary treasury bank account for payroll & major vouchers'),
  ('ACC-CASH', 'Sanctuary Petty Cash Safe', 'Petty Cash', 'Treasurer Vault', 'VAULT-01', 'Cash Desk', 'Cash Voucher Slip', 0, 'sabbath', 'Physical envelope offerings & urgent petty cash float')
ON CONFLICT (account_code) DO NOTHING;

-- RLS Policies matching 002 pattern
ALTER TABLE public.accounts_Church ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'accounts_church' AND policyname = 'service_role_full_accounts_church'
  ) THEN
    CREATE POLICY "service_role_full_accounts_church" ON public.accounts_Church FOR ALL TO service_role USING (true) WITH CHECK (true);
  END IF;
END $$;
