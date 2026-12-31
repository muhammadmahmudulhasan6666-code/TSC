# ADR 0002 — Move database and login from Supabase to Cloudflare (decided by Mahmud, 2026-12-31)

**Why:** Supabase free projects pause when idle; a paused database takes the whole site down.
**Decision:** everything on Cloudflare: D1 for data, Workers/Pages Functions for the API and login, R2 for files (already). It stays in the account that already holds the `tscmmh` Pages project, the `tscmmh.bd` zone and the R2 files. Mahmud's other account was considered and dropped the same day: its free plan has one database slot left and shares its daily limits with other live products.

## Stages
1. ✅ Data: `scripts/d1/export.mjs` converts every table (public, legacy, auth users/identities) to SQLite, compares every row, and writes D1 import files. Tested by loading them into the local D1 engine.
2. ✅ `tsc-db` created and loaded; `scripts/d1/verify-remote.mjs` compared all 148 tables / 14,703 rows with no difference (2026-12-31). Beta still writes to Supabase, so it is loaded again at the switch.
3. 🔄 Login: sign-in, sessions, sign-out done (`functions/api/auth`, tested by `scripts/d1/test-login.mjs`). bcrypt inside a Pages Function failed 30 of 120 sign-ins on the free plan, so it runs in a Durable Object (`workers/password`): 120 of 120. Left: sign-up, password reset email, connecting the site to it.
4. ⬜ Port the 187 Postgres functions and 21 triggers to TypeScript, with permission checks in the API (D1 has no row-level security). Money, unlock and exam flows first.
5. ⬜ Replace the 7 cron jobs and the realtime notifications/messages; add web push notifications (VAPID keys, no paid service needed).
6. ⬜ Point beta at Cloudflare, test every flow, re-export the latest data, then retire Supabase.

Supabase stays the live backend of beta, untouched, until stage 6 passes.

Nothing on Supabase is deleted or paused until the Cloudflare copy is verified and Mahmud says yes. tscmmh.bd moves from beta only when he says so.

Domain: the zone is already in this account, so cutover needs no nameserver change.
