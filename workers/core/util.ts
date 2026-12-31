// Helpers shared by every function: errors, input cleaning, the contact detector, dates.
import { plainText } from "./plain.ts";
import { queueMail } from "./outbox.ts";
import type { Db, Row } from "./db.ts";

export interface Ctx {
  db: Db;
  uid: string | null;
}
export class Fail extends Error {
  code: string;
  constructor(message: string, code = "P0001") {
    super(message);
    this.code = code;
  }
}
export const fail = (message: string, code?: string): never => {
  throw new Fail(message, code);
};

/** nullif(trim(x), '') */
export const nt = (v: any): string | null => (v === null || v === undefined ? null : String(v).trim() || null);
/** nullif(x, '') */
export const ne = (v: any): any => (v === null || v === undefined || v === "" ? null : v);
export const str = (v: any): string | null => (v === null || v === undefined ? null : String(v));
export const left = (v: any, n: number): string | null => (v === null || v === undefined ? null : [...String(v)].slice(0, n).join(""));
export const num = (v: any): number | null => {
  if (ne(v) === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : fail("invalid number", "22P02");
};
export const int = (v: any): number | null => {
  const n = num(v);
  return n === null || Number.isInteger(n) ? n : fail("invalid integer", "22P02");
};
export const bool = (v: any): boolean | null => (v === null || v === undefined || v === "" ? null : v === true || v === "true");
export const list = (v: any): string[] => (Array.isArray(v) ? v.map(String) : []);
export const digits = (v: any) => String(v ?? "").replace(/[^0-9]/g, "");
export const BD_PHONE = /^(88)?01[3-9][0-9]{8}$/;
export const words = (...v: any[]) => v.filter((x) => x !== null && x !== undefined).join(" ");
export const round = (n: number, d = 0) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d;
export const code6 = (n = 6) => crypto.randomUUID().replace(/-/g, "").slice(0, n).toUpperCase();
export const MEDIA = "https://media.tscmmh.bd/";
export const V = ["verified", "active"];
export const VSQL = "verification_status IN ('verified', 'active')";
export const reason = (r: any) => (r === null || r === undefined ? "" : `কারণ: ${r}। `);
export const RETRY = "TrxID আর নম্বর আবার মিলিয়ে দেখে নতুন করে জমা দিন।";

export const ago = (c: Ctx, ms: number) => new Date(Date.parse(c.db.now) - ms).toISOString();
export const later = (c: Ctx, ms: number) => ago(c, -ms);
export const H = 36e5, DAY = 864e5;
export const ts = (v: any): string | null => {
  if (ne(v) === null) return null;
  const d = new Date(v);
  return Number.isNaN(+d) ? fail("invalid date", "22007") : d.toISOString();
};
/** Calendar date in Dhaka (UTC+6, no daylight saving). */
export const dhakaDay = (iso: string) => new Date(Date.parse(iso) + 6 * H).toISOString().slice(0, 10);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayMon = (iso: string) => {
  const d = new Date(Date.parse(iso) + 6 * H);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MON[d.getUTCMonth()]}`;
};
export const dayTime = (iso: string) => {
  const d = new Date(Date.parse(iso) + 6 * H), h = d.getUTCHours();
  return `${dayMon(iso)}, ${String(h % 12 || 12).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const addMonths = (iso: string, m: number) => {
  const d = new Date(iso), day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + m);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString();
};

// ── Contact detector: phone numbers (also written in words), e-mails, links, handles, messenger names ──
const B = "(?<![\\p{L}\\p{M}\\p{N}_])", E = "(?![\\p{L}\\p{M}\\p{N}_])";
const re = (s: string, f = "iu") => new RegExp(s.replace(/<<(.*?)>>/g, (_, x) => `${B}(?:${x})${E}`), f);
const EMAIL = re("[^\\s@]+@[^\\s@]+\\.[a-z]{2,}|<<at\\s*the\\s*rate>>|\\(at\\)|\\[at\\]");
const LINK = re("https?://|www\\.|<<[a-z0-9\\-]+\\.(?:com|net|org|bd|me|io|xyz|info)>>");
const HANDLE = re("(?:^|\\s)@[a-z0-9_.]{3,}");
const PLATFORM = re(
  "whats\\s*app|watsapp|<<wa\\.me>>|<<imo>>|telegram|<<tg>>|messenger|viber|facebook|<<fb>>|fb\\.com|instagram|<<insta>>|gmail|yahoo|hotmail|outlook|হোয়াটস|হোয়াটস|ইমু|টেলিগ্রাম|মেসেঞ্জার|ফেসবুক|ইনস্টা|জিমেইল|ইমেইল|ইমেল",
);
const NUMS = [
  "শূন্য|শুন্য|জিরো|zero|<<nil>>|<<oh>>", "এক|ওয়ান|ওয়ান|<<one>>", "দুই|দুয়|দুয়|টু|<<two>>", "তিন|থ্রি|<<three>>", "চার|ফোর|<<four>>", "পাঁচ|পাচ|ফাইভ|<<five>>",
  "ছয়|ছয়|সিক্স|<<six>>", "সাত|সেভেন|<<seven>>", "আট|এইট|<<eight>>", "নয়|নয়|নাইন|<<nine>>",
].map((s) => re(s, "giu"));
export function findContact(raw: any): string | null {
  let s = String(raw ?? "");
  if (!s) return null;
  if (EMAIL.test(s)) return "email";
  if (LINK.test(s)) return "link";
  if (HANDLE.test(s)) return "handle";
  if (PLATFORM.test(s)) return "platform";
  s = s.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x9e6));
  NUMS.forEach((r, i) => (s = s.replace(r, String(i))));
  s = s.replace(/(\d)[\s.\-_/\\|,:;()+*'"`~]+(?=\d)/g, "$1");
  return /\d{7,}/.test(s) ? "phone" : null;
}
export const noContact = (...v: any[]) => {
  if (v.some((x) => findContact(x))) fail("contact details are not allowed", "TS422");
};

// ── People and permissions ──
export const hasRole = (c: Ctx, user: string | null, role: string) => !!user && c.db.has("user_roles", { user_id: user, role });
export const isAdmin = (c: Ctx) => !!c.uid && c.db.has("user_roles", { user_id: c.uid, role: ["admin", "super_admin"] });
export const mustAdmin = (c: Ctx) => void (isAdmin(c) || fail("admin only"));
export const mustLogin = (c: Ctx): string => c.uid ?? fail("login required", "TS401");
export const verifiedTeacher = (c: Ctx, user: string | null) => !!user && c.db.has("teacher_profiles", { user_id: user, verification_status: V });
export const teacherId = (c: Ctx, tsc: any, verified = false): string | null =>
  c.db.val(`SELECT user_id FROM teacher_profiles WHERE tsc_id = upper(?) ${verified ? `AND ${VSQL}` : ""}`, str(tsc));
export const tscIdOf = (c: Ctx, user: string | null): string | null =>
  user && (c.db.val("SELECT tsc_id FROM student_profiles WHERE user_id = ?", user) ?? c.db.val("SELECT tsc_id FROM teacher_profiles WHERE user_id = ?", user));

/** What other people may see about someone: never a phone number or e-mail. */
export function card(c: Ctx, user: string | null | undefined): Row {
  if (!user) return {};
  const t = c.db.one("SELECT tsc_id, full_name, profile_photo_url, university_name, department, district, thana, subjects_offered FROM teacher_profiles WHERE user_id = ?", user);
  if (t)
    return { kind: "teacher", tsc_id: t.tsc_id, full_name: t.full_name, photo_url: t.profile_photo_url, line: [nt(t.university_name), t.department].filter((x) => x !== null).join(" · "), district: t.district, thana: t.thana, subjects: t.subjects_offered };
  const s = c.db.one("SELECT tsc_id, full_name, profile_photo_url, current_class, curriculum, institution_name, district, thana, subjects FROM student_profiles WHERE user_id = ?", user);
  if (!s) return {};
  return { kind: "student", tsc_id: s.tsc_id, full_name: s.full_name, photo_url: s.profile_photo_url, line: [s.current_class, s.curriculum, nt(s.institution_name)].filter((x) => x !== null).join(" · "), district: s.district, thana: s.thana, subjects: s.subjects };
}
export const phoneOf = (c: Ctx, user: string | null) =>
  user && (ne(c.db.val("SELECT guardian_phone FROM student_private WHERE user_id = ?", user)) ?? ne(c.db.val("SELECT phone_number FROM user_profiles WHERE user_id = ?", user)));
export const connected = (c: Ctx, student: string | null, teacher: string | null) =>
  c.db.has("contact_unlocks", ["status = 'accepted' AND ((requester_id = ?1 AND target_id = ?2) OR (requester_id = ?2 AND target_id = ?1))", student, teacher]) ||
  c.db.has("smart_match_requests", ["requester_id = ? AND status IN ('proposed', 'completed') AND coalesce(teacher_2, teacher_1) = ?", student, teacher]);

export const notify = (c: Ctx, user: string, type: string, title: string, message: string, metadata: Row = {}) =>
  void queueMail(c, c.db.insert("notifications", { user_id: user, type, title: plainText(title), message: plainText(message), metadata })!);
export const audit = (c: Ctx, action: string, table: string | null, target: string | null, details: Row = {}) => {
  mustAdmin(c);
  c.db.insert("admin_audit_log", { admin_user_id: c.uid, action_type: action, target_table: table, target_id: target, action_details: details });
};
export const setting = (c: Ctx, key: string): any => c.db.one("SELECT value FROM platform_settings WHERE key = ?", key)?.value ?? null;
/** Newest first; ties keep the order given. */
export const desc = (rows: Row[], k: string) => rows.sort((a, b) => (a[k] === b[k] ? 0 : a[k] === null ? -1 : b[k] === null ? 1 : a[k] < b[k] ? 1 : -1));
