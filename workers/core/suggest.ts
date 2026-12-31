// Who fits a Smart Match request, and why. Plain rules on checked facts, so an admin can see the reason for every point.
import type { Row } from "./db.ts";
import { publicTeachers } from "./teachers.ts";
import { type Ctx, fail, isAdmin } from "./util.ts";

/** What a teacher's own level list must say to cover the level a family asked for (codes: app/data/education.ts). */
export function levelRule(level: string): RegExp | null {
  const n = Number(level.match(/^class_(\d+)$/)?.[1]);
  if (n) return n <= 5 ? /primary/i : n <= 8 ? /junior secondary/i : /(^|, ?)secondary/i;
  if (/^(play|nursery|kg|em_playgroup|em_primary|ebtedayee)$/.test(level)) return /primary/i;
  if (/^(em_lower_secondary|madrasah_6_8)$/.test(level)) return /junior secondary/i;
  if (/^(hsc_|alim)/.test(level)) return /higher secondary/i;
  if (level === "dakhil") return /(^|, ?)secondary/i;
  if (level === "o_level") return /o[\s-]?level|igcse/i;
  if (/^a[s2]_level$/.test(level)) return /a[\s-]?level/i;
  if (/med/.test(level)) return /medical/i;
  if (/eng/.test(level)) return /engineering/i;
  if (/uni|varsity|adm|hon/.test(level)) return /varsity|university/i;
  return null;
}
/** "Finance" also covers the old site's "Finance & Banking"; "Mathematics" must not count for "Higher Mathematics". */
export const teaches = (code: string, subjects: string[]) =>
  code === "All subjects" ? subjects.length >= 4 : subjects.some((s) => s.split(",").some((x) => x.trim().toLowerCase().startsWith(code.toLowerCase())));

export const suggest = {
  admin_match_suggestions(c: Ctx, a: any) {
    if (!isAdmin(c)) fail("admins only", "TS403");
    const m = c.db.get("smart_match_requests", { id: String(a._match ?? "") }) ?? fail("match not found", "TS404");
    const used = new Set([m.teacher_1, m.teacher_2].filter(Boolean).map((id: string) => c.db.val("SELECT tsc_id FROM teacher_profiles WHERE user_id = ?", id)));
    const busy = new Map(c.db.all("SELECT t.tsc_id, count(*) AS n FROM smart_match_requests s JOIN teacher_profiles t ON t.user_id = coalesce(s.teacher_2, s.teacher_1) WHERE s.status = 'proposed' GROUP BY 1").map((r) => [r.tsc_id, r.n]));
    const slots = new Map<string, Set<number>>();
    for (const r of c.db.all("SELECT t.tsc_id, v.day_of_week AS d FROM teacher_availability v JOIN teacher_profiles t ON t.user_id = v.teacher_id")) slots.set(r.tsc_id, (slots.get(r.tsc_id) ?? new Set()).add(r.d));
    const level = levelRule(m.level), online = m.mode === "online";
    return publicTeachers(c)
      .filter((t) => !used.has(t.tsc_id) && (m.teacher_gender === "any" || !m.teacher_gender || !t.gender || t.gender === m.teacher_gender))
      .map((t) => {
        const why: string[] = [], check: string[] = [];
        let score = 0;
        const hit = m.subjects.filter((s: string) => teaches(s, t.subjects));
        score += m.subjects.length ? (30 * hit.length) / m.subjects.length : 15;
        if (hit.length) why.push(hit.length === m.subjects.length ? "সব subject পড়ান" : `${hit.length}/${m.subjects.length} subject পড়ান`);
        else check.push("Subject মেলেনি");
        if (!level) score += 6;
        else if (level.test(t.teaching_level ?? "")) (score += 12), why.push("এই class পড়ান");
        else check.push(t.teaching_level ? "এই class profile-এ নেই" : "কোন class পড়ান লেখা নেই");
        if (online) t.mode === "offline" ? check.push("Online-এ পড়ান না") : ((score += 22), why.push("Online-এ পড়ান"));
        else if (t.district && t.district === m.district) t.thana && t.thana === m.thana ? ((score += 22), why.push("একই থানা")) : ((score += 14), why.push("একই জেলা"));
        else check.push("এলাকা আলাদা");
        const rate = t.monthly_rate_inperson && Number(t.monthly_rate_inperson);
        if (!rate || !m.budget_max) score += 5, rate || check.push("বেতন আলোচনা করতে হবে");
        else if (rate <= m.budget_max) (score += 10), why.push("Budget-এর মধ্যে");
        else check.push("বেতন budget-এর বেশি");
        if (m.preferred_institutions.length && t.institution && m.preferred_institutions.some((i: string) => i.toLowerCase() === t.institution.toLowerCase())) (score += 8), why.push(`পছন্দের ${t.institution}`);
        else if (!m.preferred_institutions.length) score += 4;
        if (m.min_experience && (t.experience_years ?? 0) >= m.min_experience) (score += 4), why.push(`${t.experience_years} বছরের অভিজ্ঞতা`);
        else if (!m.min_experience) score += 2;
        if (slots.has(t.tsc_id)) (score += 4), why.push("সময় দেওয়া আছে");
        score += t.trust_score / 10;
        if (busy.get(t.tsc_id)) (score -= 4), check.push("হাতে আরেকটা match আছে");
        return { tsc_id: t.tsc_id, full_name: t.full_name, photo_url: t.photo_url, institution: t.institution ?? t.university_name, district: t.district, trust_score: t.trust_score, score: Math.max(0, Math.min(100, Math.round(score))), why, check } as Row;
      })
      .sort((x, y) => y.score - x.score || y.trust_score - x.trust_score)
      .slice(0, 6);
  },
};
