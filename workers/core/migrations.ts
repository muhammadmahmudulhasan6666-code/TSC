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
];
