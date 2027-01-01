import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { localeFromPath, localizePath } from "~/i18n";
import { auth, rpc, type SessionUser } from "./backend";

export type Role = "student" | "teacher" | "admin" | "super_admin";

export interface Me {
  userId: string;
  email: string;
  roles: Role[];
  primaryRole: Role;
  fullName: string | null;
  tscId: string | null;
  photoUrl: string | null;
  /** Account came over from the old (Lovable) TSC. */
  isLegacy: boolean;
}

// Every account created before the import is a migrated one.
const IMPORT_CUTOFF = Date.parse("2026-10-01T12:00:00Z");

interface AuthState {
  ready: boolean; // false until the stored session has been read
  me: Me | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

/** When they logged out: a private page still on screen just then leads home, not to the login page. */
let left = 0;
const AuthContext = createContext<AuthState>({ ready: false, me: null, refresh: async () => {}, signOut: async () => {} });

const rank: Record<Role, number> = { super_admin: 4, admin: 3, teacher: 2, student: 1 };

function toMe(u: SessionUser): Me {
  const roles = (u.roles as Role[]).sort((a, b) => rank[b] - rank[a]);
  return {
    userId: u.id,
    email: u.email,
    roles,
    primaryRole: roles[0] ?? "student",
    fullName: u.full_name,
    tscId: u.tsc_id,
    photoUrl: u.photo_url,
    isLegacy: Date.parse(u.created_at) < IMPORT_CUTOFF,
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
    const u = await auth.me().catch(() => null);
    setMe(u && toMe(u));
    setReady(true);
    // A visitor who arrived through /r/:code gets linked to their inviter right after signing up.
    if (u) import("~/routes/referral-redirect").then(({ claimStoredReferral }) => claimStoredReferral(rpc));
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const signOut = useCallback(async () => {
    // Dropping this device's notifications must never hold up the log-out itself.
    await Promise.race([import("./push").then((p) => p.pushOff()).catch(() => {}), new Promise((r) => setTimeout(r, 4e3))]);
    await auth.logout();
    left = Date.now();
    setMe(null);
  }, []);
  return <AuthContext.Provider value={{ ready, me, refresh, signOut }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Maps sign-in errors to a dictionary key. */
export function authErrorKey(err: { code?: string; message?: string; status?: number } | null) {
  const code = err?.code ?? "";
  const msg = (err?.message ?? "").toLowerCase();
  if (code === "account_suspended") return "suspended" as const;
  if (code === "link_expired") return "linkExpiredBody" as const;
  if (code === "signup_closed") return "signupClosed" as const;
  if (code === "offline") return "offline" as const;
  if (code === "invalid_credentials" || msg.includes("invalid login")) return "invalidCredentials" as const;
  if (code === "user_already_exists" || code === "email_exists" || msg.includes("already registered")) return "emailTaken" as const;
  if (code === "weak_password" || msg.includes("password should")) return "weakPassword" as const;
  if (err?.status === 429 || code.includes("rate_limit")) return "rateLimited" as const;
  return "genericError" as const;
}

/** 0–4 strength score: length, character variety. */
export function passwordStrength(pw: string): number {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/i.test(pw) && /\d/.test(pw)) score++;
  if (/[^a-z0-9]/i.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) score++;
  return Math.min(4, pw.length < 8 ? Math.min(score, 1) : score);
}

/** For app pages: once the session is known, send logged-out visitors to log in and back here afterwards. */
export function useRequireAuth() {
  const auth = useAuth();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (auth.ready && !auth.me) {
      const locale = localeFromPath(pathname);
      navigate(Date.now() - left < 3e3 ? localizePath("/", locale) : `${localizePath("/login", locale)}?next=${encodeURIComponent(pathname + search)}`, { replace: true });
    }
  }, [auth.ready, auth.me, navigate, pathname, search]);
  return auth;
}

export const isAdminRole = (me: Me | null) => !!me?.roles.some((r) => r === "admin" || r === "super_admin");
