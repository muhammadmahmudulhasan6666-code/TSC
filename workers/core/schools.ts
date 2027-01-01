// Which school a student belongs to. Listed schools are "e<EIIN>"; a school somebody added is "n:<district>:<upazila>:<sounds>".
// Everybody of one school must end up under one key, whatever they typed: see schools-match.ts.
import type { Row } from "./db.ts";
import { type Kind, type Place, entryOf, kindOf, newSchoolId, resolveSchool, schoolById, schoolCount, searchSchools } from "./schools-match.ts";
import { type Ctx, ago, DAY, audit, fail, findContact, left, mustAdmin, mustLogin, nt, str } from "./util.ts";

export const isCollege = (name: unknown) => /college|collage|কলেজ|university|বিশ্ববিদ্যালয়|বিশ্ববিদ্যালয়|polytechnic|পলিটেকনিক/i.test(String(name ?? ""));
/** The plain spelling key, for names nobody has tied to a place yet: "Govt. Model High Schl." = "govt model high school". */
export function schoolKey(name: unknown): string | null {
  const s = String(name ?? "").toLowerCase().normalize("NFKC").replace(/['’`]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(" ")
    .map((w) => (/^(gov|govt|goverment|government|govt)$/.test(w) ? "govt" : /^(collage|college|clg|colleg|coll)$/.test(w) ? "college" : /^(school|schol|schl|schllo|skul|scool)$/.test(w) ? "school" : /^(madrasa|madrasah|madrasha)$/.test(w) ? "madrasah" : w))
    .filter((w) => !["the", "and", "of"].includes(w)).join(" ");
  return s.length >= 3 && /\p{L}{2}/u.test(s) ? s.slice(0, 120) : null;
}

const PLACES_NEW = 5; // schools one person may add in a day
const added = (c: Ctx) =>
  c.db.all("SELECT key, name, district, thana, kind FROM school_names WHERE key LIKE 'n:%' AND merged_into IS NULL").map((r) => entryOf({ id: r.key, name: r.name, district: r.district ?? "", thana: r.thana ?? "", kind: (r.kind ?? "s") as Kind }));
const rootOf = (c: Ctx, key: string): string => (c.db.get("school_names", { key })?.merged_into as string | null) ?? key;
/** The school's row; a listed school gets one the first time somebody from it turns up. */
function rowOf(c: Ctx, key: string): Row | null {
  const p = key.startsWith("e") ? schoolById(key) : null;
  return c.db.get("school_names", { key }) ?? (p && c.db.insert("school_names", { key, name: p.name, merged_into: null, created_at: c.db.now, district: p.district, thana: p.thana, kind: p.kind, by_user: null }));
}
const asPlace = (r: Row): Place => ({ id: r.key, name: r.name, kind: (r.kind ?? "s") as Kind, district: r.district ?? "", thana: r.thana ?? "" });

/**
 * From a form: a picked id, a new school with its place, or only a name. Returns what to store with the person:
 * the key ('' = we could not tell, ask again) and the name.
 */
export function pickSchool(c: Ctx, p: { id?: unknown; name?: unknown; district?: unknown; thana?: unknown; add?: unknown }, home: string | null = null): { school_key: string | null; institution_name: string | null } {
  const id = str(p.id), name = left(nt(p.name), 120);
  if (id) {
    const r = rowOf(c, rootOf(c, id)) ?? fail("unknown school", "TS404");
    return { school_key: r.key, institution_name: r.name };
  }
  if (!name) return { school_key: null, institution_name: null };
  if (findContact(name)) fail("school name needed", "TS422");
  const district = str(p.district), thana = str(p.thana);
  const known = resolveSchool(name, district ?? home, added(c));
  if (known) {
    const r = rowOf(c, known.id)!;
    return { school_key: r.key, institution_name: r.name };
  }
  if (!p.add) return { school_key: "", institution_name: name };
  if (!district || !thana || district.length > 40 || thana.length > 60) fail("where is the school?", "TS422");
  const key = newSchoolId(name, district!, thana!) ?? fail("school name needed", "TS422"), root = rootOf(c, key);
  if (!c.db.has("school_names", { key })) {
    if (c.uid && c.db.count("school_names", ["by_user = ? AND created_at > ?", c.uid, ago(c, DAY)]) >= PLACES_NEW) fail("enough for today", "TS429");
    c.db.insert("school_names", { key, name, merged_into: null, created_at: c.db.now, district, thana, kind: kindOf(name), by_user: c.uid });
  }
  return { school_key: root, institution_name: c.db.get("school_names", { key: root })!.name };
}

/** The school of a student or a registration, ready for the boards. Names not tied to a place count by their spelling. */
export function schoolOf(c: Ctx, who: { school_key?: unknown; institution_name?: unknown } | null): (Place & { key: string }) | null {
  const own = str(who?.school_key);
  if (own) {
    const r = rowOf(c, rootOf(c, own));
    if (r) return { ...asPlace(r), key: r.key };
  }
  const key = schoolKey(who?.institution_name);
  if (!key) return null;
  const root = rootOf(c, key);
  const r = rowOf(c, root) ?? c.db.insert("school_names", { key, name: left(nt(who!.institution_name), 120), merged_into: null, created_at: c.db.now, district: null, thana: null, kind: null, by_user: null })!;
  return { ...asPlace(r), kind: (r.kind ?? kindOf(r.name)) as Kind, key: r.key };
}

/** A "school & college" plays in both: its students up to class 10 for the school, the rest for the college. */
export const levelOf = (s: { kind: Kind; name: string }, cls: unknown): "school" | "college" =>
  s.kind === "c" || (s.kind !== "s" && /^(hsc|as_level|a2_level|alim|diploma|adm_|university)/.test(String(cls ?? ""))) ? "college" : s.kind === "t" && isCollege(s.name) && !cls ? "college" : "school";

/** Every quarter hour: ties older profiles and registrations to the list, a few at a time. Their own words stay as written. */
export function schoolTick(c: Ctx) {
  const D = c.db;
  const todo = [
    ...D.all("SELECT 'student_profiles' AS t, id, institution_name, district FROM student_profiles WHERE school_key IS NULL AND institution_name IS NOT NULL LIMIT 12"),
    ...D.all("SELECT 'ms_registrations' AS t, r.id, r.institution_name, s.district, CASE WHEN s.institution_name = r.institution_name THEN s.school_key END AS same FROM ms_registrations r LEFT JOIN student_profiles s ON s.user_id = r.user_id WHERE r.school_key IS NULL AND r.institution_name IS NOT NULL LIMIT 12"),
  ];
  if (!todo.length) return;
  const extra = added(c);
  for (const r of todo) D.update(r.t, { school_key: r.same || (resolveSchool(r.institution_name, r.district, extra)?.id ?? "") }, { id: r.id });
}

export const schools: Record<string, (c: Ctx, a: any) => any> = {
  /** Suggestions while typing, in Bangla or English. */
  school_search(c, a) {
    mustLogin(c);
    const q = left(nt(a._q), 120) ?? "";
    return q.length < 2 ? [] : searchSchools(q + (/\s$/.test(String(a._q)) ? " " : ""), str(a._district), added(c));
  },
  school_total: () => Math.floor(schoolCount() / 100) * 100,
  /** Names added by people, newest first, each with the listed schools it may be. */
  admin_schools(c) {
    mustAdmin(c);
    return c.db.all(
      `SELECT n.key, n.name, n.district, n.thana, n.created_at, (SELECT count(*) FROM student_profiles s WHERE s.school_key = n.key) AS students FROM school_names n WHERE n.key LIKE 'n:%' AND n.merged_into IS NULL ORDER BY n.created_at DESC LIMIT 100`,
    ).map((r) => ({ ...r, like: searchSchools(r.name, r.district, [], 3) }));
  },
  admin_school_rename(c, a) {
    mustAdmin(c);
    const name = left(nt(a._name), 120) ?? fail("name needed", "TS422"), key = str(a._key);
    if (!key || !c.db.update("school_names", { name }, { key }).length) fail("unknown school", "TS404");
    audit(c, "school_renamed", "school_names", null, { key, name });
    return true;
  },
  /** Two spellings of one school become one, with all their points. */
  admin_school_merge(c, a) {
    mustAdmin(c);
    const D = c.db, from = str(a._from), to = str(a._to);
    if (!from || !to || from === to || !D.has("school_names", { key: from }) || rowOf(c, to)?.merged_into !== null) fail("pick two schools", "TS422");
    D.update("school_names", { merged_into: to }, ["key = ? OR merged_into = ?", from, from]);
    for (const t of ["quiz_runs", "student_profiles", "ms_registrations"]) D.update(t, { school_key: to }, { school_key: from });
    audit(c, "school_merged", "school_names", null, { from, to });
    return true;
  },
};
