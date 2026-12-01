# AlphaSchool Audit & AlphaChurch Architecture Guide

## Part 1 — Audit of `AlphaSchool` (`E:\Res Pos\AlphaSchool` & `apsims-mobile`)

### What Works Very Well
- **Comprehensive Domain Coverage:** 50+ Next.js 14 dashboard pages covering Academics (CBC & 8-4-4), Finance, M-Pesa/KCB, Payroll, Stores, Library, Discipline, and Portals.
- **Responsive Aesthetic:** Glassmorphic login page with Golden Crest, Pearl-White Aurora navbar, and light bright `PremiumTheme` in `apsims-mobile`.
- **Strong Auth Foundations:** `src/lib/auth.ts` uses 12-round `bcryptjs`, auto-upgrades legacy plaintext passwords, and writes to `school_audit_log`.

### Critical Findings & Gaps Identified
1. **Unsigned Rolling Session Refresh & Missing Edge Signature Check (`src/middleware.ts`):**
   - `middleware.ts` decodes `alpha_session` base64 without verifying the HMAC-SHA256 signature on the Edge.
   - During rolling refresh (line 162-169), it re-issues `alpha_session` as plain unsigned base64 (`Buffer.from(...).toString('base64')`), stripping the HMAC signature.
   - `src/lib/auth.ts` has a hardcoded fallback `SESSION_SECRET` and accepts legacy unsigned base64 tokens.
2. **Incomplete Route Role Protection (`src/middleware.ts`):**
   - `ROLE_ROUTES` guards only 8 paths (`/dashboard/settings`, `/dashboard/payroll`, `/dashboard/users`, etc.), leaving `/dashboard/fees/*`, `/dashboard/expenses`, `/dashboard/hr-payroll/payroll`, and `/dashboard/backup` unguarded by middleware role checks.
3. **Build-Time Type & Lint Suppression (`next.config.js`):**
   - `typescript: { ignoreBuildErrors: true }` and `eslint: { ignoreDuringBuilds: true }` mask type regressions during `next build`.
4. **Disabled Mobile Rate Limiting & Direct Anon Table Access (`apsims-mobile`):**
   - `apsims-mobile/src/lib/security.ts` sets `MAX_ATTEMPTS = 999999` and `LOCKOUT_MS = 0`, effectively disabling brute-force lockout on mobile.
   - `apsims-mobile/src/lib/supabase.ts` queries `school_portal_users` directly via the `anon` key without joins.
5. **Debug Route & Large Monolithic Layout:**
   - `src/app/api/debug/mpesa-tx/route.ts` performs live test inserts/deletes in production.
   - `src/app/dashboard/layout.tsx` (1,259 lines) contains duplicate navigation entries (e.g., `/dashboard/exams/detailed-analysis`).

---

## Part 2 — How `AlphaChurch` Resolves These Findings
- **Strict HMAC-SHA256 Sessions (`src/middleware.ts` & `src/lib/auth.ts`):** Edge Web Crypto verification + zero unsigned token fallback + mandatory `SESSION_SECRET` in production.
- **Full Role & API Guard Matrix:** Every `_Church` API route enforces `requireApiAuth()` + `validateCsrf()` (or signed Bearer token for mobile) + read-only auditor enforcement.
- **Clean Type Safety:** `next.config.js` does NOT ignore TypeScript or ESLint build errors; `npm run typecheck` and `npm run build` pass cleanly.
- **Mobile Security (`alpha-church-mobile`):** Encrypted `SecureStore` session, active 5-attempt / 15-minute rate-limit lockout, and authenticated `/api/church/mobile` sync instead of querying `portal_users_church` directly via `anon`.
- **Zero Collision `_Church` Database Schema:** 30+ tables suffixed `_Church` (`*_church` in PostgreSQL) coexisting safely inside the same Supabase database as `school_*`.
