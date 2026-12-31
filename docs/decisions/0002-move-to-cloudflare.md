# ADR 0002 — Move database and login from Supabase to Cloudflare (decided by Mahmud, 2026-12-31)

**Why:** Supabase free projects pause when idle; a paused database takes the whole site down.
**Decision:** everything on Cloudflare, in the account that already holds Mahmud's other sites (decided 2026-12-31), not the older account where the `tscmmh` Pages project, the `tscmmh.bd` zone and the first R2 buckets live: D1 for data, Workers/Pages Functions for the API and login, R2 for files (already).

## Stages
1. ✅ Data: `scripts/d1/export.mjs` converts every table (public, legacy, auth users/identities) to SQLite, compares every row, and writes D1 import files. Tested by loading them into the local D1 engine.
2. 🔄 `tsc-db` (D1, 9776d4c3-9103-45be-bdd3-2a616026c312), `tsc-public` and `tsc-private` (R2) are created and empty. Next: load the export and copy the 394 files (needs a wrangler login to that account).
3. ⬜ Login: sign-up, sign-in with the existing bcrypt `$2a$10$` hashes, sessions, password reset through Cloudflare Email Service (needs Workers Paid to mail any recipient).
4. ⬜ Port the 187 Postgres functions and 21 triggers to TypeScript, with permission checks in the API (D1 has no row-level security). Money, unlock and exam flows first.
5. ⬜ Replace the 7 cron jobs and the realtime notifications/messages; add web push notifications (VAPID keys, no paid service needed).
6. ⬜ Point beta at Cloudflare, test every flow, re-export the latest data, then retire Supabase.

Supabase stays the live backend of beta, untouched, until stage 6 passes.

Nothing on Supabase is deleted or paused until the Cloudflare copy is verified and Mahmud says yes. tscmmh.bd moves from beta only when he says so.

Domain: the zone must exist in the new account before the Pages project there can serve tscmmh.bd. Copy every DNS record first, then change the nameservers at the registrar, at cutover only.
