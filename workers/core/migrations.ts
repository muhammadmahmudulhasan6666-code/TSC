// Schema changes after the generated base schema, applied once each, in order. Append only; never edit an applied entry.
export const MIGRATIONS: string[][] = [
  [
    "CREATE TABLE _seq (name TEXT PRIMARY KEY, value INTEGER NOT NULL)",
    "CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)",
    "CREATE INDEX sessions_user_idx ON sessions (user_id)",
    "CREATE TABLE login_failures (key TEXT NOT NULL, at TEXT NOT NULL)",
    "CREATE INDEX login_failures_idx ON login_failures (key, at)",
    "CREATE TABLE password_resets (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)",
    "CREATE TABLE push_subscriptions (endpoint TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at TEXT NOT NULL)",
    "CREATE INDEX push_user_idx ON push_subscriptions (user_id)",
    "CREATE UNIQUE INDEX IF NOT EXISTS auth_users_email_idx ON auth_users (lower(email))",
  ],
  [
    "CREATE TABLE notification_prefs (user_id TEXT PRIMARY KEY REFERENCES auth_users (id) ON DELETE CASCADE, email_on INTEGER NOT NULL, push_on INTEGER NOT NULL, token TEXT NOT NULL UNIQUE)",
    "CREATE TABLE email_outbox (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, notification_id TEXT, to_addr TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, link TEXT NOT NULL, class INTEGER NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL, mail_id TEXT, error TEXT, created_at TEXT NOT NULL, send_after TEXT NOT NULL, sent_at TEXT)",
    "CREATE INDEX email_due_idx ON email_outbox (status, send_after)",
    "CREATE INDEX email_sent_idx ON email_outbox (sent_at)",
    "CREATE INDEX email_user_idx ON email_outbox (user_id)",
    "CREATE TABLE tutorials (id TEXT PRIMARY KEY, audience TEXT NOT NULL, title_bn TEXT NOT NULL, title_en TEXT NOT NULL, video_id TEXT NOT NULL, sort_order INTEGER NOT NULL, is_active INTEGER NOT NULL, created_at TEXT NOT NULL)",
  ],
  [
    "CREATE TABLE quiz_questions (id TEXT PRIMARY KEY, subject TEXT NOT NULL, topic TEXT, q TEXT NOT NULL, options TEXT NOT NULL, answer INTEGER NOT NULL, explain TEXT, level TEXT, year TEXT, is_active INTEGER NOT NULL DEFAULT 1, reports INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)",
    "CREATE INDEX quiz_questions_idx ON quiz_questions (subject, is_active)",
    "CREATE TABLE quiz_runs (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, subject TEXT NOT NULL, paper TEXT NOT NULL, idx INTEGER NOT NULL, served_at TEXT, status TEXT NOT NULL, score INTEGER NOT NULL, correct INTEGER NOT NULL, total_ms INTEGER NOT NULL, counted INTEGER NOT NULL, day TEXT NOT NULL, week TEXT NOT NULL, school_key TEXT, started_at TEXT NOT NULL, finished_at TEXT)",
    "CREATE INDEX quiz_runs_week_idx ON quiz_runs (week, subject)",
    "CREATE INDEX quiz_runs_user_idx ON quiz_runs (user_id, day)",
    "CREATE INDEX quiz_runs_school_idx ON quiz_runs (school_key)",
    "CREATE TABLE quiz_answers (run_id TEXT NOT NULL REFERENCES quiz_runs (id) ON DELETE CASCADE, q_index INTEGER NOT NULL, question_id TEXT NOT NULL, selected INTEGER, is_correct INTEGER NOT NULL, ms INTEGER NOT NULL, points INTEGER NOT NULL, PRIMARY KEY (run_id, q_index))",
    "CREATE INDEX quiz_answers_question_idx ON quiz_answers (question_id)",
    "CREATE TABLE quiz_reports (question_id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, created_at TEXT NOT NULL, PRIMARY KEY (question_id, user_id))",
    "CREATE TABLE quiz_weeks (week TEXT PRIMARY KEY, closed_at TEXT NOT NULL)",
    "CREATE TABLE school_names (key TEXT PRIMARY KEY, name TEXT NOT NULL, merged_into TEXT, created_at TEXT NOT NULL)",
    "CREATE TABLE user_badges (user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, code TEXT NOT NULL, ref TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY (user_id, code, ref))",
    "CREATE TABLE student_privacy (user_id TEXT PRIMARY KEY REFERENCES auth_users (id) ON DELETE CASCADE, hidden INTEGER NOT NULL)",
  ],
  [
    // Mahmud, 1 January 2027: nobody ever paid for Connects, they were gifts. All of their balances and records go.
    "DELETE FROM vouchers WHERE reason = 'legacy_connects' AND redeemed_at IS NULL AND id NOT IN (SELECT voucher_id FROM payment_requests WHERE voucher_id IS NOT NULL)",
    "DELETE FROM legacy_payments WHERE amount_connects > 0",
    "DELETE FROM notifications WHERE type IN ('gift_request', 'gift_connects', 'gift_approved', 'gift_rejected') OR (type IN ('payment_completed', 'match_confirmation') AND (message LIKE '%Connect%' OR title LIKE '%Connect%'))",
    "ALTER TABLE quiz_questions ADD COLUMN review TEXT NOT NULL DEFAULT 'ok'",
    // Questions without an exam year came out of a guide book: off until they are replaced by our own.
    "UPDATE quiz_questions SET is_active = 0, review = 'hold' WHERE subject = 'math' AND year IS NULL",
    "ALTER TABLE quiz_runs ADD COLUMN away INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE quiz_runs ADD COLUMN flag TEXT",
    "ALTER TABLE quiz_runs ADD COLUMN vs TEXT",
    "CREATE TABLE guard_marks (source TEXT PRIMARY KEY, at TEXT NOT NULL)",
    "CREATE TABLE guard_flags (id TEXT PRIMARY KEY, source TEXT NOT NULL, ref TEXT NOT NULL, user_id TEXT REFERENCES auth_users (id) ON DELETE CASCADE, kind TEXT NOT NULL, high INTEGER NOT NULL, why TEXT NOT NULL, excerpt TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE (source, ref))",
    "CREATE INDEX guard_open_idx ON guard_flags (status, created_at)",
  ],
  [
    "CREATE TABLE profile_log (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, by_user TEXT, changes TEXT NOT NULL, created_at TEXT NOT NULL)",
    "CREATE INDEX profile_log_user_idx ON profile_log (user_id, created_at)",
    "CREATE TABLE mcq_tests (id TEXT PRIMARY KEY, subject TEXT NOT NULL, topic TEXT NOT NULL, kind TEXT NOT NULL, no INTEGER NOT NULL, paper TEXT NOT NULL, minutes INTEGER NOT NULL, mark REAL NOT NULL, neg REAL NOT NULL, active INTEGER NOT NULL, created_at TEXT NOT NULL)",
    "CREATE TABLE mcq_sets (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, test_id TEXT, subject TEXT NOT NULL, day TEXT NOT NULL, paper TEXT NOT NULL, minutes INTEGER NOT NULL, mark REAL NOT NULL, neg REAL NOT NULL, first INTEGER NOT NULL, picked TEXT, marks TEXT, status TEXT NOT NULL, score REAL, correct INTEGER NOT NULL, wrong INTEGER NOT NULL, ms INTEGER, ranked INTEGER NOT NULL, started_at TEXT NOT NULL, finished_at TEXT)",
    "CREATE INDEX mcq_sets_user_idx ON mcq_sets (user_id, started_at)",
    "CREATE INDEX mcq_sets_test_idx ON mcq_sets (test_id, score)",
    "CREATE TABLE mcq_plans (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, payment_request_id TEXT, status TEXT NOT NULL, starts_at TEXT, ends_at TEXT, created_at TEXT NOT NULL)",
    "CREATE INDEX mcq_plans_user_idx ON mcq_plans (user_id)",
    // Mahmud, 1 January 2027: ৳100 a month, every subject, no limit.
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('mcq_month', 'student', 'TSC MCQ Premium (৩০ দিন)', 'TSC MCQ Premium (30 days)', 100, 30, 1, 60, '2027-01-01T00:00:00.000Z')",
    // Alap-Salap texts the model has not read yet; until then nobody else sees them.
    "CREATE TABLE talk_queue (ref TEXT PRIMARY KEY, source TEXT NOT NULL, tries INTEGER NOT NULL, created_at TEXT NOT NULL)",
    // What takers thought of an exam: one like and one rating each.
    "CREATE TABLE mcq_votes (test_id TEXT NOT NULL, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, liked INTEGER NOT NULL, rating INTEGER, created_at TEXT NOT NULL, PRIMARY KEY (test_id, user_id))",
    "CREATE TABLE courses (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, teacher_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, title TEXT NOT NULL, about TEXT NOT NULL, goals_text TEXT, subject TEXT NOT NULL, level TEXT NOT NULL, price_bdt INTEGER NOT NULL, status TEXT NOT NULL, note TEXT, changes TEXT, sales INTEGER NOT NULL, rating REAL, created_at TEXT NOT NULL, live_at TEXT)",
    "CREATE TABLE course_lessons (id TEXT PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE, module TEXT NOT NULL, title TEXT NOT NULL, sort INTEGER NOT NULL, kind TEXT NOT NULL, file_key TEXT, video_id TEXT, seconds INTEGER, free INTEGER NOT NULL, status TEXT NOT NULL, note TEXT, changes TEXT, created_at TEXT NOT NULL)",
    "CREATE INDEX course_lessons_idx ON course_lessons (course_id, sort)",
    "CREATE TABLE course_buys (id TEXT PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses (id), buyer_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, price_bdt INTEGER NOT NULL, share_pct INTEGER NOT NULL, teacher_bdt INTEGER NOT NULL, payment_request_id TEXT, status TEXT NOT NULL, paid_at TEXT, share_at TEXT, created_at TEXT NOT NULL, UNIQUE (course_id, buyer_id))",
    "CREATE INDEX course_buys_buyer_idx ON course_buys (buyer_id)",
    "CREATE TABLE course_seen (user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, lesson_id TEXT NOT NULL REFERENCES course_lessons (id) ON DELETE CASCADE, seconds INTEGER NOT NULL, done INTEGER NOT NULL, at TEXT NOT NULL, PRIMARY KEY (user_id, lesson_id))",
    "CREATE TABLE course_reviews (course_id TEXT NOT NULL REFERENCES courses (id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, rating INTEGER NOT NULL, comment TEXT, created_at TEXT NOT NULL, PRIMARY KEY (course_id, user_id))",
    // The price of a course is its teacher's; this row only names the service on receipts.
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('course', 'student', 'TSC Course', 'TSC Course', 0, NULL, 0, 61, '2027-01-01T00:00:00.000Z')",
  ],
  [
    // Schools as real places (schools.ts). NULL = not looked at yet, '' = the written name could be more than one school.
    "ALTER TABLE school_names ADD COLUMN district TEXT",
    "ALTER TABLE school_names ADD COLUMN thana TEXT",
    "ALTER TABLE school_names ADD COLUMN kind TEXT",
    "ALTER TABLE school_names ADD COLUMN by_user TEXT",
    "ALTER TABLE student_profiles ADD COLUMN school_key TEXT",
    "ALTER TABLE ms_registrations ADD COLUMN school_key TEXT",
    "ALTER TABLE quiz_runs ADD COLUMN level TEXT",
    // The Sprint family: MathSprint, PhysicsSprint, ChemSprint, BioSprint.
    "ALTER TABLE ms_editions ADD COLUMN subject TEXT NOT NULL DEFAULT 'math'",
  ],
  [
    "CREATE TABLE teacher_pro (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, status TEXT NOT NULL, payment_request_id TEXT, starts_at TEXT, ends_at TEXT, boost_used INTEGER NOT NULL, told INTEGER NOT NULL, created_at TEXT NOT NULL)",
    "CREATE INDEX teacher_pro_idx ON teacher_pro (teacher_id, status)",
    // When the teachers without Pro hear of a post; NULL = everybody has been told.
    "ALTER TABLE tuition_posts ADD COLUMN news_at TEXT",
    // Mahmud, 1 January 2027: ৳200 a month, the first month free.
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('pro_month', 'teacher', 'TSC Pro (৩০ দিন)', 'TSC Pro (30 days)', 200, 30, 1, 35, '2027-01-01T00:00:00.000Z')",
  ],
  [
    // Dates fixed with Mahmud, 1 January 2027: MathSprint before Ramadan, the science Sprints after HSC.
    "UPDATE ms_editions SET reg_opens_at = '2027-01-07T18:00:00.000Z', reg_closes_at = '2027-01-30T17:59:59.000Z', exam_at = '2027-02-06T04:00:00.000Z' WHERE code = '3.0'",
    `INSERT OR IGNORE INTO ms_editions (code, label, reg_opens_at, reg_closes_at, exam_at, late_start_minutes, seconds_per_question, questions_per_paper, tiers, prizes, companion_keys, is_published, results_published, created_at, subject) VALUES ('physics-1.0', 'PhysicsSprint 1.0', '2027-06-25T18:00:00.000Z', '2027-07-17T17:59:59.000Z', '2027-07-24T04:00:00.000Z', 10, 60, 10, '{"mid":{"bn":"SSC (৯ম–১০ম)","en":"SSC (Class 9–10)"},"senior":{"bn":"HSC ও ভর্তি (একাদশ থেকে)","en":"HSC and admission (Class 11 up)"}}', '{}', '{}', 1, 0, '2027-01-01T00:00:00.000Z', 'physics')`,
    `INSERT OR IGNORE INTO ms_editions (code, label, reg_opens_at, reg_closes_at, exam_at, late_start_minutes, seconds_per_question, questions_per_paper, tiers, prizes, companion_keys, is_published, results_published, created_at, subject) VALUES ('chem-1.0', 'ChemSprint 1.0', '2027-07-16T18:00:00.000Z', '2027-08-07T17:59:59.000Z', '2027-08-14T04:00:00.000Z', 10, 60, 10, '{"mid":{"bn":"SSC (৯ম–১০ম)","en":"SSC (Class 9–10)"},"senior":{"bn":"HSC ও ভর্তি (একাদশ থেকে)","en":"HSC and admission (Class 11 up)"}}', '{}', '{}', 1, 0, '2027-01-01T00:00:00.000Z', 'chemistry')`,
    `INSERT OR IGNORE INTO ms_editions (code, label, reg_opens_at, reg_closes_at, exam_at, late_start_minutes, seconds_per_question, questions_per_paper, tiers, prizes, companion_keys, is_published, results_published, created_at, subject) VALUES ('bio-1.0', 'BioSprint 1.0', '2027-08-06T18:00:00.000Z', '2027-08-28T17:59:59.000Z', '2027-09-04T04:00:00.000Z', 10, 60, 10, '{"mid":{"bn":"SSC (৯ম–১০ম)","en":"SSC (Class 9–10)"},"senior":{"bn":"HSC ও ভর্তি (একাদশ থেকে)","en":"HSC and admission (Class 11 up)"}}', '{}', '{}', 1, 0, '2027-01-01T00:00:00.000Z', 'biology')`,
  ],
  [
    // Preparation Companions (companions.ts), sold apart from the registration.
    "CREATE TABLE companion_buys (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, book TEXT NOT NULL, status TEXT NOT NULL, payment_request_id TEXT, created_at TEXT NOT NULL, UNIQUE (user_id, book))",
  ],
  [
    // The Companions of the three science Sprints.
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('companion_physics_ssc', 'student', 'Physics SSC Preparation Companion', 'Physics SSC Preparation Companion', 120, NULL, 1, 80, '2027-01-01T06:00:00.000Z'), ('companion_physics_hsc', 'student', 'Physics HSC Preparation Companion', 'Physics HSC Preparation Companion', 150, NULL, 1, 81, '2027-01-01T06:00:00.000Z'), ('companion_chem_ssc', 'student', 'Chemistry SSC Preparation Companion', 'Chemistry SSC Preparation Companion', 120, NULL, 1, 82, '2027-01-01T06:00:00.000Z'), ('companion_chem_hsc', 'student', 'Chemistry HSC Preparation Companion', 'Chemistry HSC Preparation Companion', 150, NULL, 1, 83, '2027-01-01T06:00:00.000Z'), ('companion_bio_ssc', 'student', 'Biology SSC Preparation Companion', 'Biology SSC Preparation Companion', 120, NULL, 1, 84, '2027-01-01T06:00:00.000Z'), ('companion_bio_hsc', 'student', 'Biology HSC Preparation Companion', 'Biology HSC Preparation Companion', 150, NULL, 1, 85, '2027-01-01T06:00:00.000Z')",
  ],
  [
    // Quiz Vault: what the checking engine said (check.ts). ok · again (second look) · differs (held back).
    "ALTER TABLE quiz_questions ADD COLUMN checked TEXT",
    "ALTER TABLE quiz_questions ADD COLUMN check_pick INTEGER",
    // MyNotes: whose turn it is, TSC's or the writer's price, an edited version in waiting, marks, and the writer's yes to the agreement (notes.ts).
    "ALTER TABLE notes ADD COLUMN stage TEXT",
    "ALTER TABLE notes ADD COLUMN offer_bdt INTEGER",
    "ALTER TABLE notes ADD COLUMN next TEXT",
    "ALTER TABLE notes ADD COLUMN quality TEXT",
    "ALTER TABLE notes ADD COLUMN terms_at TEXT",
    "CREATE TABLE note_thread (id TEXT PRIMARY KEY, note_id TEXT NOT NULL REFERENCES notes (id) ON DELETE CASCADE, user_id TEXT REFERENCES auth_users (id) ON DELETE SET NULL, from_admin INTEGER NOT NULL, kind TEXT NOT NULL, body TEXT, price_bdt INTEGER, created_at TEXT NOT NULL)",
    "CREATE INDEX note_thread_note ON note_thread (note_id, created_at)",
    "CREATE TABLE note_advice (note_id TEXT PRIMARY KEY REFERENCES notes (id) ON DELETE CASCADE, step TEXT NOT NULL, price_bdt INTEGER, body TEXT, quality TEXT, why TEXT)",
    "CREATE TABLE support_mails (id TEXT PRIMARY KEY, requests TEXT NOT NULL, admin_id TEXT REFERENCES auth_users (id) ON DELETE SET NULL, to_addr TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL, attempts INTEGER NOT NULL, error TEXT, created_at TEXT NOT NULL, tried_at TEXT, sent_at TEXT)",
    "CREATE TABLE support_drafts (support_id TEXT PRIMARY KEY REFERENCES support_requests (id) ON DELETE CASCADE, to_addr TEXT, subject TEXT NOT NULL, body TEXT NOT NULL, hint TEXT)",
    // The files of the notes that came over from the old site without one.
    "UPDATE notes SET full_key = 'mynotes-full/full/7fc52933-681b-4167-bb78-6ff60aec73e5.pdf' WHERE id = '7fc52933-681b-4167-bb78-6ff60aec73e5' AND full_key IS NULL",
    "UPDATE notes SET full_key = 'mynotes-full/full/a11b9b39-0d9c-4d80-b3d6-3a91868c4325.pdf' WHERE id = 'a11b9b39-0d9c-4d80-b3d6-3a91868c4325' AND full_key IS NULL",
    "UPDATE notes SET full_key = 'mynotes-full/full/91f4d9c2-74f8-4ffd-885f-70d1e86d7ad2.pdf' WHERE id = '91f4d9c2-74f8-4ffd-885f-70d1e86d7ad2' AND full_key IS NULL",
    "UPDATE notes SET full_key = 'mynotes-full/full/a1790ad0-912b-4b0a-9227-e4997aceb29a.pdf' WHERE id = 'a1790ad0-912b-4b0a-9227-e4997aceb29a' AND full_key IS NULL",
    "UPDATE notes SET full_key = 'mynotes-full/full/227c308a-28c6-411e-bc95-b1591b2fd003.pdf' WHERE id = '227c308a-28c6-411e-bc95-b1591b2fd003' AND full_key IS NULL",
    "UPDATE notes SET full_key = 'mynotes-full/full/7d8f3cb6-a841-4d29-87a2-cb45d054d5e1.pdf' WHERE id = '7d8f3cb6-a841-4d29-87a2-cb45d054d5e1' AND full_key IS NULL",
    "UPDATE notes SET full_key = 'mynotes-full/full/3fb87bbf-aa74-4b3b-8b3e-97d39d4be8c3.pdf' WHERE id = '3fb87bbf-aa74-4b3b-8b3e-97d39d4be8c3' AND full_key IS NULL",
  ],
  [
    // The checking engine finds its work here instead of reading every question.
    "CREATE INDEX quiz_pending ON quiz_questions (created_at, id) WHERE review = 'pending'",
    "CREATE INDEX quiz_checked ON quiz_questions (checked, subject) WHERE checked IS NOT NULL",
  ],
  [
    // Signed-in devices by name, and the second step of an admin's login.
    "ALTER TABLE sessions ADD COLUMN device TEXT",
    "CREATE TABLE two_step (user_id TEXT PRIMARY KEY REFERENCES auth_users (id) ON DELETE CASCADE, created_at TEXT NOT NULL)",
    "CREATE TABLE login_codes (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, code_hash TEXT NOT NULL, purpose TEXT NOT NULL, device TEXT NOT NULL, tries INTEGER NOT NULL, expires_at TEXT NOT NULL)",
  ],
  [
    // জ্ঞান পিপাসা: a note written on request and published in MyNotes. `house` marks TSC's own notes: no writer's share.
    "CREATE TABLE note_requests (id TEXT PRIMARY KEY, no INTEGER NOT NULL UNIQUE, code TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, topic TEXT NOT NULL, kinds TEXT NOT NULL, level TEXT, subject TEXT, exam TEXT, need_by TEXT, size TEXT, details TEXT, photo_key TEXT, phone TEXT NOT NULL, agreed_at TEXT NOT NULL, status TEXT NOT NULL CHECK (status IN ('new', 'working', 'published', 'declined', 'dropped')), due_on TEXT, reason TEXT, note_id TEXT REFERENCES notes (id) ON DELETE SET NULL, published_at TEXT, link_sent_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
    "CREATE INDEX note_requests_user ON note_requests (user_id, no)",
    "ALTER TABLE notes ADD COLUMN house INTEGER NOT NULL DEFAULT 0",
    // The in-site reader: where the shuffled pages of a paid PDF are.
    "CREATE TABLE reader_docs (src TEXT PRIMARY KEY, key TEXT NOT NULL, seed TEXT NOT NULL, pages TEXT NOT NULL, made_at TEXT NOT NULL)",
    // Answers counted from big tables, so that no visitor makes the server read thousands of rows (Db.keep).
    "CREATE TABLE kept (name TEXT PRIMARY KEY, tbl TEXT NOT NULL, v TEXT NOT NULL)",
  ],
  [
    // Mahmud's prices of 1 January 2027, chosen one by one: counted from the cost of each service, always ending in 0.
    "UPDATE service_prices SET updated_at = '2027-01-01T18:00:00.000Z', price_bdt = CASE code WHEN 'contact_unlock' THEN 90 WHEN 'smart_match' THEN 280 WHEN 'boost_7d' THEN 70 WHEN 'boost_30d' THEN 240 WHEN 'pro_month' THEN 160 WHEN 'mcq_month' THEN 90 WHEN 'portfolio_founders' THEN 960 WHEN 'portfolio_year' THEN 1440 WHEN 'mathsprint_junior' THEN 80 WHEN 'mathsprint_mid' THEN 100 WHEN 'mathsprint_senior' THEN 120 WHEN 'companion_physics_ssc' THEN 100 WHEN 'companion_chem_ssc' THEN 100 WHEN 'companion_bio_ssc' THEN 100 WHEN 'companion_physics_hsc' THEN 120 WHEN 'companion_chem_hsc' THEN 120 WHEN 'companion_bio_hsc' THEN 120 ELSE price_bdt END",
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('mcq_3m', 'student', 'TSC MCQ Premium (৩ মাস)', 'TSC MCQ Premium (3 months)', 240, 90, 1, 61, '2027-01-01T18:00:00.000Z'), ('mcq_6m', 'student', 'TSC MCQ Premium (৬ মাস)', 'TSC MCQ Premium (6 months)', 440, 180, 1, 62, '2027-01-01T18:00:00.000Z'), ('mcq_12m', 'student', 'TSC MCQ Premium (১২ মাস)', 'TSC MCQ Premium (12 months)', 790, 365, 1, 63, '2027-01-01T18:00:00.000Z'), ('pro_6m', 'teacher', 'TSC Pro (৬ মাস)', 'TSC Pro (6 months)', 840, 180, 1, 36, '2027-01-01T18:00:00.000Z'), ('pro_12m', 'teacher', 'TSC Pro (১২ মাস)', 'TSC Pro (12 months)', 1440, 365, 1, 37, '2027-01-01T18:00:00.000Z')",
    // A note TSC makes digital for its writer: another share, and the writer's own file is kept beside the new one.
    "ALTER TABLE notes ADD COLUMN digital INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE notes ADD COLUMN raw_key TEXT",
    "UPDATE platform_settings SET value = json_set(value, '$.digital_share_pct', 60) WHERE key = 'mynotes'",
  ],
  [
    // Full model tests: the shape of a paper (its exam, and the questions and marks of each subject), and the plan they come with.
    "ALTER TABLE mcq_sets ADD COLUMN shape TEXT",
    "ALTER TABLE mcq_plans ADD COLUMN model INTEGER NOT NULL DEFAULT 0",
    // Not on sale until Mahmud has said yes to these prices: is_active is 0.
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('mcq_full_month', 'student', 'TSC MCQ Premium + Model Test (১ মাস)', 'TSC MCQ Premium + Model Test (1 month)', 130, 30, 0, 64, '2027-01-02T00:00:00.000Z'), ('mcq_full_3m', 'student', 'TSC MCQ Premium + Model Test (৩ মাস)', 'TSC MCQ Premium + Model Test (3 months)', 350, 90, 0, 65, '2027-01-02T00:00:00.000Z'), ('mcq_full_6m', 'student', 'TSC MCQ Premium + Model Test (৬ মাস)', 'TSC MCQ Premium + Model Test (6 months)', 640, 180, 0, 66, '2027-01-02T00:00:00.000Z'), ('mcq_full_12m', 'student', 'TSC MCQ Premium + Model Test (১২ মাস)', 'TSC MCQ Premium + Model Test (12 months)', 1150, 365, 0, 67, '2027-01-02T00:00:00.000Z')",
  ],
  [
    // Exams under a teacher's own name: the plan, the exams, and who sits with which teacher.
    "CREATE TABLE exam_plans (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, payment_request_id TEXT, status TEXT NOT NULL, starts_at TEXT, ends_at TEXT, created_at TEXT NOT NULL)",
    "CREATE INDEX exam_plans_teacher_idx ON exam_plans (teacher_id, status)",
    "CREATE TABLE class_exams (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, teacher_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, title TEXT NOT NULL, brand TEXT NOT NULL, logo_key TEXT, parts TEXT NOT NULL, level TEXT NOT NULL, paper TEXT NOT NULL, minutes INTEGER NOT NULL, neg REAL NOT NULL, opens_at TEXT NOT NULL, closes_at TEXT NOT NULL, swaps INTEGER NOT NULL DEFAULT 0, shut INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)",
    "CREATE INDEX class_exams_teacher_idx ON class_exams (teacher_id, created_at)",
    "CREATE TABLE class_members (teacher_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, joined_at TEXT NOT NULL, PRIMARY KEY (teacher_id, user_id))",
    "CREATE INDEX class_members_user_idx ON class_members (user_id)",
    "ALTER TABLE mcq_sets ADD COLUMN class_id TEXT",
    "CREATE UNIQUE INDEX mcq_sets_class_idx ON mcq_sets (class_id, user_id) WHERE class_id IS NOT NULL",
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('exam_month', 'teacher', 'নিজের নামে পরীক্ষা (১ মাস)', 'Exams under your own name (1 month)', 240, 30, 1, 68, '2027-01-02T00:00:00.000Z')",
  ],
  [
    // Mahmud's yes of 2 Jan 2027 to 130, 350, 640 and 1,150 for Premium with Model Tests.
    "UPDATE service_prices SET is_active = 1 WHERE code IN ('mcq_full_month', 'mcq_full_3m', 'mcq_full_6m', 'mcq_full_12m')",
    // TSCI Solve: questions solved for a student, and its plan. Not on sale until he has said yes to these prices too.
    "CREATE TABLE solve_plans (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, payment_request_id TEXT, status TEXT NOT NULL, starts_at TEXT, ends_at TEXT, created_at TEXT NOT NULL)",
    "CREATE INDEX solve_plans_user_idx ON solve_plans (user_id, status)",
    "CREATE TABLE solves (id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users (id) ON DELETE CASCADE, day TEXT NOT NULL, lang TEXT NOT NULL, subject TEXT NOT NULL, question TEXT NOT NULL, photo_key TEXT, answer TEXT, more TEXT NOT NULL, status TEXT NOT NULL, code TEXT, bad INTEGER NOT NULL DEFAULT 0, started_at TEXT NOT NULL, finished_at TEXT)",
    "CREATE INDEX solves_user_idx ON solves (user_id, started_at)",
    "CREATE INDEX solves_day_idx ON solves (day, status)",
    "CREATE UNIQUE INDEX solves_code_idx ON solves (code) WHERE code IS NOT NULL",
    "INSERT OR IGNORE INTO service_prices (code, audience, name_bn, name_en, price_bdt, duration_days, is_active, sort_order, updated_at) VALUES ('solve_month', 'student', 'TSCI Solve Premium (১ মাস)', 'TSCI Solve Premium (1 month)', 120, 30, 0, 70, '2027-01-02T00:00:00.000Z'), ('solve_3m', 'student', 'TSCI Solve Premium (৩ মাস)', 'TSCI Solve Premium (3 months)', 330, 90, 0, 71, '2027-01-02T00:00:00.000Z'), ('solve_6m', 'student', 'TSCI Solve Premium (৬ মাস)', 'TSCI Solve Premium (6 months)', 600, 180, 0, 72, '2027-01-02T00:00:00.000Z'), ('solve_12m', 'student', 'TSCI Solve Premium (১২ মাস)', 'TSCI Solve Premium (12 months)', 1080, 365, 0, 73, '2027-01-02T00:00:00.000Z')",
    // Which terms a buyer agreed to, and when.
    "ALTER TABLE payment_requests ADD COLUMN terms_at TEXT",
    "ALTER TABLE payment_requests ADD COLUMN terms_version TEXT",
    // How far the examinees of a Sprint have been reminded: day, then hour.
    "ALTER TABLE ms_editions ADD COLUMN reminded TEXT",
    // All four Sprints of a season carry one number (Mahmud, 2 Jan 2027). Nobody has signed up for these three yet.
    "UPDATE ms_editions SET code = 'physics-3.0', label = 'PhysicsSprint 3.0' WHERE code = 'physics-1.0' AND NOT EXISTS (SELECT 1 FROM ms_registrations WHERE edition = 'physics-1.0')",
    "UPDATE ms_editions SET code = 'chem-3.0', label = 'ChemSprint 3.0' WHERE code = 'chem-1.0' AND NOT EXISTS (SELECT 1 FROM ms_registrations WHERE edition = 'chem-1.0')",
    "UPDATE ms_editions SET code = 'bio-3.0', label = 'BioSprint 3.0' WHERE code = 'bio-1.0' AND NOT EXISTS (SELECT 1 FROM ms_registrations WHERE edition = 'bio-1.0')",
    "CREATE INDEX mcq_sets_day_idx ON mcq_sets (day, status)",
  ],
];
