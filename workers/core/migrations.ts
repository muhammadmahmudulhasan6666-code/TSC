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
];
