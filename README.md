# AlphaChurch — Super Church Management System (Web + Mobile APK)

Built on the **AlphaSchool** architecture (Next.js 14 · TypeScript · TailwindCSS · Supabase PostgreSQL · Expo React Native APK), hardened against the security and maintainability gaps identified in the AlphaSchool audit.

---

## 1. Database Setup (Same Supabase DB as AlphaSchool, `_Church` Extension)

All church tables use the `_Church` suffix (stored as lowercase `*_church` in PostgreSQL) so they coexist cleanly in the same Supabase database alongside `school_*` tables with zero naming collisions.

Run these two SQL files in your Supabase SQL Editor (in order):
1. `supabase/migrations/001_alpha_church_schema.sql` — Creates 30+ `_Church` tables + indexes + initial seed data
2. `supabase/migrations/002_alpha_church_rls.sql` — Enables hardened Row-Level Security (service_role API access + minimal read-only public tables)

### Default Seed Logins (Change Passwords Immediately After First Login)
- **Web Clergy/Staff Portal (`/`):**
  - `pastor` / `Pastor@2026` (`super_admin`)
  - `treasurer` / `Treasurer@2026` (`treasurer`)
  - `secretary` / `Secretary@2026` (`secretary`)
- **Member Web Portal (`/portal/login`) & Mobile APK:**
  - `pastor` / `Pastor@2026` (`pastor`)
  - `treasurer` / `Treasurer@2026` (`treasurer`)
  - `leader` / `Member@2026` (`leader`)
  - `member` / `Member@2026` (`member`)

---

## 2. Running the Web App

```bash
cp .env.local.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SESSION_SECRET
npm install
npm run dev   # http://localhost:3004
```

---

## 3. Building the Android APK (`alpha-church-mobile`)

### Option A: Local Release APK (with Android SDK + Java)
```bash
cd alpha-church-mobile
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
# APK output: android/app/build/outputs/apk/release/app-release.apk
```

### Option B: Cloud APK via EAS Build
```bash
cd alpha-church-mobile
eas build --platform android --profile preview
```
