# TSC rebuild — STATUS

_Last updated: 2027-01-01_

## Branch `next`, waiting for deploy (nothing of this is live yet)
- **TSC MCQ**: only exams of exactly ten questions are shown (1,239); 3 free a day (number in Admin > Settings), Premium ৳100 for 30 days. Likes and 1 to 5 stars per exam, exam diary at `/dashboard/mcq`.
- **Recorded courses**: teacher studio, admin review, player with moving TSC ID. Bought once, kept for life, no refund (Mahmud, 1 January 2027); the page says so before paying, and the teacher's 70% is added at once.
- **Alap-Salap**: every text is read before it opens (`workers/core/talk.ts`). A clean comment opens in seconds; private details, or no answer from the model, wait for an admin in TSCI guard. Posts always wait for an admin, with what TSCI found beside them. Chat rooms were dropped (Mahmud, 1 January 2027).
- **Home**: free exams banner, benefits by role. **TSCI logo**: `app/components/site/tsci-mark.tsx`, drawn, animated, follows the theme.
- **Login and blur**: every free feature needs a login; visitors get a blurred stand-in and the server sends them no file address (`veil.tsx`).
- **Question ocean**: 22,538 questions in all, 2,958 exams, in sections by source. 1,299 come from 48 printed SSC/HSC board papers; 208 from Mahmud's own kidney question bank (31 of its 239 were left out as wrong, outdated or unclear). Files stay outside git; loader `scripts/core/ocean.mjs`.
- **Custom notes and the reader**: requests at `/knowledge`, reading only inside the site (`workers/core/reader.ts`).
- **Tests**: `scripts/test/journeys*.mjs`, 202 checks each on phone and desktop, all pass; 178 unit tests.
- **MyNotes logo**: TSC logo left, MyNotes logo right, QR to tscmmh.bd/mynotes at the foot of every note page (`workers/core/note-frame.ts`). Previews made before this are remade when an admin opens the panel.
- **Open datasets**: BEnQA has no licence file and its paper is non-commercial; bangla-mmlu states no licence. Neither is used in TSC.
- Deploy order: backup of main, core, test site, checks, live; then rebuild `mcq-import.json` on the fresh backup and send with `ops add`.
- Not built yet: live courses.

## Done
**Phase 0 — data rescue**: full read-only dump of the old DB (97 tables, 9,674 rows, functions/policies/triggers), `auth.users` with all 330 bcrypt hashes, 367/367 storage files (361 MB) — all on Mahmud's PC, never committed.

**Phase 1 — foundation**
- App: React Router 8 (SPA + pre-rendered public pages), Tailwind 4, bn at `/`, en at `/en`, typed dictionaries (missing key = build error).
- Design system v2 (approved "100/100"): aurora + glass, motion (reveal/tilt/count-up/smooth scroll), hero with logo edge-ring, crisp logo/favicons from the 1024 px master.
- Cloudflare (account of Mahmudulhasan2002177@gmail.com, same as the tscmmh.bd zone): Pages project `tscmmh` → **https://beta.tscmmh.bd**; R2 buckets `tsc-public` (→ media.tscmmh.bd) and `tsc-private`.
- Database (new project `ijfjncsdkhnqpjdgjupo`, Singapore) — migrations 0100–0400:
  identity/roles, student & teacher profiles, PII split into `*_private` tables, portfolios, settings, notifications,
  audit log, price list, server-priced bKash payment requests, vouchers; RLS everywhere, column-level update locks,
  helpers in a non-exposed `private` schema. Advisors: performance clean; security only intentional RPC notices.
- **Users imported**: 330 auth users (same UUIDs, emails, passwords), 155 students, 174 teachers, TSC IDs unchanged,
  sequences continue at S167 / T177. `mahmudulhasan2002177@gmail.com` = super_admin. 28 legacy-Connect vouchers (৳2,100).
- Decisions: `docs/decisions/0001-pricing-and-money.md` (halal, free student core, flat taka, contact unlock ৳100,
  Smart Match ৳300, MathSprint companion pricing + anti-cheat).

## Done (Phase 2–3 start)
- Auth: login (old passwords work), signup with role, forgot/reset (implicit flow, any device), dashboard; Super Admin verified by Mahmud.
- All old data in: 330 users + profiles; notifications (1,749) and audit log (348) in public; 90 other tables (6,425 rows) archived in `legacy` (not API-exposed) for module migrations; 367/367 files in R2, 47 profile photos on media.tscmmh.bd.
- Public API (SECURITY DEFINER, PII-free): `get_home_stats`, `get_teacher_filters`, `search_teachers`, `get_public_teacher`, `list_public_teacher_ids`; institution normaliser (CUET/BUET/DU…).
- Pages: real home (live numbers, campuses, teacher cards, steps, ecosystem, teacher band), Find Teachers (search + 6 filters in the URL, load more), teacher profile pages (pre-rendered for all 50 verified teachers, Person JSON-LD).
- SEO: per-page title/description/canonical/OG/Twitter, Organization JSON-LD, sitemap.xml (104 URLs, hreflang), robots (beta = noindex, production = indexable), clean 1200×630 OG image.

## Next
1. Auth screens: login (old password works), Google, signup with role, reset flow (§9A), first-login welcome.
2. Import the remaining tables (bookings, unlocks, notes, MathSprint, community, notifications, messages…).
3. Media: R2 buckets + `media` Worker; upload the rescued files.
4. Public pages (Phase 3) with SEO: sitemap, OG/meta, JSON-LD, Search Console.

## Decisions since
- Email: Supabase built-in email for now (as on MMH), Resend later if volume needs it.
- bKash receiver 01609291050 (personal) — in `platform_settings.bkash_receiver`.
- Legacy-Connects vouchers = discount on the user's **first** paid service only.

## Open
- Old leaked Resend keys in Drive (`Docs_And_Scripts/Integrate UddoktaPay payment Gateway.txt`) — revoke in Resend even if Resend isn't used now.
