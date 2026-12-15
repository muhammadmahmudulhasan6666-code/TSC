# TSC — সম্পূর্ণ Project To-do List

> শেষ আপডেট: ২০২৬-১০-১০ · ✅ = শেষ · 🔄 = চলছে · ⬜ = বাকি · 👤 = Mahmud-এর কাজ
> **২০২৬-১০-১০ নির্দেশ:** দ্রুত কিন্তু নির্ভুল; প্রতিটা অংশ functional; UI/UX 100/100; mobile responsive; পুরনো DB-র কিছুই বাদ যাবে না; শেষে domain cutover।
> কাজের ক্রম (launch-এর জন্য যা সবচেয়ে জরুরি আগে): A → B → C → D → E → F → G → H

## 🧭 Launch পর্যন্ত Master List (A–H) — আপডেট ২০২৬-১২-১৫
- **A. সাধারণ** — ✅ Floating WhatsApp · ✅ Footer · ✅ পুরনো site-এর delta sync (৩৩৬ user + সব নতুন row; cutover-এর দিন `final-sync` আবার চালানো হবে)
- **B. Student/Guardian** — ✅ Dashboard "পরের কাজ" card + stats + নোটিশ · ✅ Phone tab bar · ✅ Profile editor + ছবি + settings/password · ✅ Payment history + প্রিন্টযোগ্য receipt · ✅ Welcome-back sheet · ✅ Admin-এর সাথে বার্তা (পুরনো ১,৩১৩টা সহ)
- **C. Teacher portal** — ✅ Profile editor (নাম/university বদলালে admin approval) · ✅ Verification document upload (R2 private, পুরনো ৯৩টা সহ) · ✅ সাপ্তাহিক সময়সূচি · ✅ Teaching ছবি/video (approval) · ✅ Profile Boost (৳১০০/৳৩০০, search-এ উপরে) · ✅ Profile view count · ✅ Premium Portfolio + `/p/:slug` + course/FAQ/lead
- **D. Admin panel** — ✅ KPI + "এখন যা দেখতে হবে" · ✅ User management (খোঁজা, বিস্তারিত, suspend/মেয়াদ, role, note, voucher, reset link, বার্তা) · ✅ Verification queue + document viewer + Certified/Featured · ✅ Moderation (profile পরিবর্তন, ছবি/video) · ✅ দাম ও settings editor · ✅ Broadcast + নোটিশ বোর্ড · ✅ Inbox · ✅ Support queue · ✅ Audit log · ✅ CSV export · ✅ MathSprint, MyNotes, Content manager
- **E. Module** — ✅ MathSprint (৩.০ registration + bKash, server-চালিত exam engine, ৬০ সে/প্রশ্ন, আলাদা paper, fullscreen + ৩ strike, single device, watermark, leaderboard, badge, certificate; ১.০/২.০-এর ১০৪ registration, ৫০ প্রশ্ন, ফলাফল, ৭৮ badge) · ✅ MyNotes (কেনা, প্রতি buyer-এর watermark-সহ PDF, ৭০/৩০ ledger, payout) · ✅ Free Materials · ✅ আলাপ-সালাপ · ✅ Success Stories · ✅ Referral + Ambassador · ✅ 1-click support + জ্ঞান পিপাসা
- **F. Public পেজ** — ✅ কীভাবে কাজ করে, Pricing (live দাম), For Students/Guardians/Teachers, About, Contact, User Guide/FAQ · 🔄 Terms/Privacy/Refund খসড়া লেখা — 👤 আপনার approve বাকি · ⬜ Public student তালিকা ইচ্ছে করে বাদ (privacy)
- **G. Platform** — ✅ PWA (install + offline) · ✅ Upload/private-file/watermark API (Cloudflare Functions + R2) · ✅ Supabase advisor: কোনো error নেই, ৩৫টা index যোগ · ✅ Honeypot + rate limit · ⬜ Turnstile 👤 site key · ⬜ Cloudflare Web Analytics 👤 · ⬜ Leaked-password protection (Supabase Pro) 👤 · ⬜ Playwright + CI
- **H. Launch** — ✅ `scripts/rescue/final-sync.mjs` (sync + migration report + ২০ জনের spot check) · ✅ `scripts/cutover.mjs` (dry-run তৈরি) · ⬜ UAT 👤 · ⬜ Cutover চালানো 👤 সময় ঠিক করবেন (রাত ২–৫টা)

---

## বিস্তারিত (আগের ধাপ-ভিত্তিক তালিকা)

## ✅ ধাপ ০ — ভিত্তি (শেষ)
- ✅ পুরনো site-এর সব data উদ্ধার: ৯৭টা table, ৩৩০ জন user (password সহ), ৩৬৭টা file
- ✅ নতুন Supabase (Singapore), GitHub repo, Cloudflare (Pages + R2 + beta.tscmmh.bd + media.tscmmh.bd)
- ✅ Design system v2: aurora + glass, motion, logo ring, orbit, magnetic, cursor, বাংলা/English, light/dark
- ✅ Database ভিত্তি: user/role/profile, PII আলাদা সুরক্ষিত table, RLS, price list, payment request, voucher
- ✅ ৩৩০ user import (একই email/password/TSC ID), Super Admin, legacy Connects → প্রথম service-এ ছাড়
- ✅ বাকি সব data: notification, audit log, আর ৯০টা table `legacy` archive-এ
- ✅ ছবি/PDF R2-তে (৩৬৭/৩৬৭), profile ছবি media.tscmmh.bd থেকে
- ✅ Login, Signup (role সহ), Password reset, Dashboard
- ✅ Home page (আসল সংখ্যা), Teacher খুঁজুন (search + filter), ৫০ জন teacher-এর profile পেজ
- ✅ SEO: title/description/OG, JSON-LD, sitemap, robots, share-ছবি (বাংলা ঠিক)

## 🔄 ধাপ ১ — টাকা আসার পথ (প্রায় শেষ)
- ✅ **bKash payment পেজ**: service বাছাই → bKash নম্বর (01609291050) + ঠিক টাকা + reference code, copy বাটন, বাংলা নির্দেশনা → sender নম্বর + TrxID (format যাচাই, একই TrxID দুবার নয়) + ঐচ্ছিক screenshot
- ✅ Voucher প্রয়োগ (প্রথম service-এ ছাড়), দাম সবসময় server ঠিক করবে
- 🔄 আমার payment-এর ইতিহাস + status (Unlock-এর জন্য হয়েছে) · প্রিন্টযোগ্য receipt বাকি
- ✅ **নম্বর Unlock (৳১০০, যে চায় সে দেয়, দুই দিক থেকেই)**: request → payment → teacher Accept/Reject → Accept হলে দুই দিকে নম্বর খুলবে; Reject বা ৭২ ঘণ্টায় সাড়া না দিলে স্বয়ংক্রিয় ফেরত; মাসে request-এর সীমা
- ✅ **Admin: payment approval queue** — filter, approve/reject (কারণ সহ), approve হলেই service চালু + notification; প্রতিটা কাজ audit log-এ
- ✅ Notification center (bell, অপঠিত সংখ্যা, realtime) — পুরনো ১,৭৪৯টা notice সহ
- ⬜ Telegram-এ admin alert (নতুন payment এলে) 👤 bot token লাগবে

## 🔄 ধাপ ২ — Student / Guardian flow
- ✅ **Tuition Post** (free): পুরো option-ভিত্তিক form — curriculum (বাংলা/English version, English medium Edexcel/Cambridge, মাদ্রাসা), class (Play–HSC 2nd year, O/A Level), subject, mode, এলাকা, দিন/সময়, budget, teacher-এর পছন্দ (gender, university, অভিজ্ঞতা)
- ✅ **Contact detector**: বাংলা/English সংখ্যা, "শূন্য এক নয়", ভাঙা নম্বর, email, @handle, link ধরবে — client + server দুই জায়গায়; flagged হলে admin review (Tuition Post, Smart Match-এ চালু; বাকি free-text জায়গায় পরে)
- ✅ Teacher-দের Hand Raise + guardian-এর কাছে তালিকা; এলাকার teacher-দের email/notification alert
- ✅ **Smart Match (৳২৫০)**: পুরনো form-এর সব criteria (লক্ষ্য, trial topic, budget, এলাকা, learning style, teacher-এর গুণ, দিন/সময়) → admin একজন dedicated teacher দেবে, না মিললে আরেকজন (সর্বোচ্চ ২); কিছু দিতে না পারলে ফেরত · landing পেজ (SEO), ৬ ধাপের form, আমার match, teacher view, admin queue + "মানানসই teacher" suggestion
- ✅ Trial booking lifecycle (free, শুধু যুক্ত হওয়া জোড়ার মধ্যে): request → accept → class-এর পর দুই পক্ষকে "ক্লাস হয়েছে?" → সম্পন্ন/no-show/অভিযোগ; ৭২ ঘণ্টায় auto-complete → review চাওয়া
- ✅ Review ও rating (admin approval, শুধু যুক্ত হওয়া student/guardian দিতে পারবেন), তারপর Trust Score দেখা যাবে; profile-এ review + Google rating (JSON-LD)
- ✅ "Tuition match হয়েছে?" outcome প্রশ্ন (দুই পক্ষ, অমিল হলে admin) — পুরনো site-এর outcome, saved আর unlock-ও আনা হয়েছে
- ✅ Saved teacher, compare (৩ জন পর্যন্ত)
- ⬜ Student dashboard: একটাই "পরের কাজ" card + shortcut; phone-এ নিচে tab bar
- ⬜ Profile editor, settings, help/FAQ; প্রথম login-এ "Welcome back" sheet (ছবি/তথ্য re-upload দরকার হলে)

## ⬜ ধাপ ৩ — Teacher portal
- ⬜ Profile editor (subject, level, rate, mode, এলাকা, bio); sensitive পরিবর্তন admin approval-এ
- ⬜ Verification: NID/University ID upload (R2 private, signed link), status; ১০৫ জন pending-এর জন্য সহজ flow
- ⬜ Incoming request: Unlock/Trial accept-reject, সময়সূচী (weekly availability + বন্ধের দিন)
- ⬜ Students, Performance (রেটিং, সম্পন্ন class, monthly chart)
- ⬜ **Profile Boost** (৳১০০/৭ দিন, ৳৩০০/৩০ দিন) — search-এ উপরে, মেয়াদ শেষে auto বন্ধ
- ⬜ Teaching-style ছবি ও video intro (admin approval)
- ⬜ **Premium Portfolio** (৳১,০০০ founders → ৳১,৫০০/বছর): editor (auto-save, live preview), Brand Studio, course, FAQ (JSON-LD), video, student result, `/p/:slug`, analytics, lead form + CSV
- ⬜ Teacher dashboard: একটাই "পরের কাজ" card, phone tab bar

## ⬜ ধাপ ৪ — Admin panel (পুরনো TSC-র সব option + আরও)
- ⬜ Dashboard KPI (user, verification বাকি, payment বাকি, আয়, active user)
- ⬜ User management: খোঁজা, বিস্তারিত, suspend (কারণ + মেয়াদ, auto-unsuspend), delete, role, নোট, "Send reset link"
- ⬜ Verification queue: document zoom viewer, approve/reject (কারণ), TSC Certified/Featured
- ⬜ Profile change approval
- 🔄 Payment, Unlock, Smart Match, Booking, Dispute পরিচালনা (Payment ✅, Smart Match ✅)
- 🔄 Tuition Post ও content moderation (Tuition Post review/note clean/take down ✅, Review approval ✅, Trial/Outcome অমিল ✅) (review, ছবি, video, community)
- ⬜ Service ও দাম editor, platform settings (bKash, announcement bar, maintenance mode)
- ⬜ Broadcast: message/email composer (audience filter, বাংলা/English, preview, schedule, duplicate আটকানো, delivery log)
- ⬜ Gift/referral/voucher/campaign engine
- ⬜ MyNotes admin, MathSprint manager, Free Materials/Tutorial CMS, community moderation
- ⬜ Audit log, analytics, প্রতিটা table-এ CSV export, keyboard shortcut

## ⬜ ধাপ ৫ — Module
- ⬜ **MathSprint 3.0**: edition setting (Reg ১ মার্চ–১০ এপ্রিল, Exam ১৭ এপ্রিল ২০২৭ সকাল ১০টা), registration + payment (Junior ৳১০০ · Mid ৳১২০ · Senior ৳১৫০ = Preparation Companion), companion PDF পৌঁছানো, প্রশ্ন bank (docx import), exam engine (প্রতি প্রশ্নে ৬০ সেকেন্ড, একেকজনের আলাদা প্রশ্ন, fullscreen, tab-switch strike, watermark, single device), auto-grade, rank analysis, certificate, leaderboard, top-১০ live verification, admin live monitor 👤 prize অঙ্ক + প্রশ্ন সেট
- ⬜ MathSprint 1.0/2.0-এর পুরনো registration, badge, ফলাফল নতুন ব্যবস্থায় আনা
- ⬜ **MyNotes + Marketplace**: জমা, review/digitalize, প্রতিটা buyer-এর নাম + TSC ID watermark, bKash কেনা, library, review, seller ৭০% / TSC ৩০%, payout
- ⬜ Free Materials, Tutorials, Teaching Styles
- ⬜ আলাপ-সালাপ community (post, comment, love, category, moderation)
- ⬜ Ambassador ও referral, 1-click support, জ্ঞান পিপাসা (custom note request)
- ⬜ Success stories (অনুমতি নিয়ে), Portfolio Showcase

## ⬜ ধাপ ৬ — Public পেজ
- ⬜ কীভাবে কাজ করে, Pricing (halal নীতি সহ), For Students / Teachers / Guardians
- ⬜ About, Contact (form + bot সুরক্ষা), User Guide/FAQ
- ⬜ Terms, Privacy, Refund policy 👤 লেখা approve
- ✅ Tuition Board (public তালিকা, contact ছাড়া)

## ⬜ ধাপ ৭ — Platform ও মান
- ⬜ WhatsApp help বাটন, PWA (install করা যাবে)
- ⬜ Cloudflare Turnstile (signup/login/contact/MathSprint-এ bot আটকানো)
- ⬜ Media Worker: private file-এর signed link, notes watermark
- ⬜ Email: Resend (বেশি email-এর জন্য) 👤 ঐচ্ছিক
- ⬜ Google login 👤 Google Cloud OAuth client
- ⬜ Meta Pixel + Conversions API 👤 Pixel ID; Google Search Console 👤 access
- ⬜ Cloudflare Web Analytics
- ⬜ Speed: Lighthouse ≥ ৯০, ছবি AVIF/WebP, ধীর 4G-তে দ্রুত
- ⬜ Accessibility পরীক্ষা
- ⬜ Automated test (Playwright): signup, login, reset, payment, unlock, MathSprint; GitHub-এ CI
- ⬜ Supabase advisor পরিষ্কার, rate limit; Supabase Pro (daily backup) 👤 সিদ্ধান্ত

## ⬜ ধাপ ৮ — Launch
- ⬜ শেষ data sync: ১ অক্টোবরের backup-এর পর পুরনো site-এ যারা নতুন signup/কাজ করেছে, তাদেরও আনা
- ⬜ Migration report (সংখ্যা মিলানো, ২০ জন user-এর তথ্য মিলিয়ে দেখা) 👤 ৫ জন নিজে দেখবেন
- ⬜ আপনার সাথে সম্পূর্ণ পরীক্ষা (UAT)
- ⬜ Cutover: tscmmh.bd + www → নতুন site (রাত ২–৫টা), robots খোলা, sitemap Google-এ জমা, Facebook debugger 👤 সময় ঠিক করবেন
- ⬜ User-দের announcement + email
- ⬜ Lovable ৭ দিন read-only রেখে তারপর মুছে ফেলা 👤
- ⬜ Domain renew (ফেব্রুয়ারি ২০২৭, Cyberison) 👤

---

### 👤 আপনার কাছে এখন পর্যন্ত যা যা লাগবে
1. Telegram bot token (admin alert) — ধাপ ১
2. MathSprint 3.0-এর prize অঙ্ক ও প্রশ্ন সেট — ধাপ ৫
3. Google OAuth client, Meta Pixel ID, Search Console access — ধাপ ৭
4. Terms/Privacy/Refund লেখা approve — ধাপ ৬
5. Cutover-এর তারিখ ও সময় — ধাপ ৮
