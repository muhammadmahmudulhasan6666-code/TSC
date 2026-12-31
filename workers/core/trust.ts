// TSC Trust Score, 0 to 100. The only place where the rule stands.
//   Profile   40   how much of the profile is filled in
//   Identity  45   NID and University ID 45 · NID only 42 · University ID only 40 · checked by TSC without a stored document 30
//   Work      15   reviews 10 · completed trials 3 · TSC certificate 2
// So a complete profile with a checked ID starts at 80 or more, and the rest is earned. Poor reviews take points away
// (up to 20): a filled-in profile must never hide bad teaching from a guardian.
import type { Row } from "./db.ts";

export interface Trust { total: number; profile: number; identity: number; work: number; nid: boolean; university: boolean; is_new: boolean }
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(Number(n) || 0, lo), hi);

/** `docs`: the kinds of document an admin has approved. A birth certificate counts like an NID. */
export function trustOf(t: Row, docs: ReadonlySet<string>, trials = 0): Trust {
  const nid = docs.has("nid") || docs.has("birth_certificate"), university = docs.has("university_id");
  const profile = Math.round(clamp(t.profile_completion_percentage, 0, 100) * 0.4);
  const identity = nid && university ? 45 : nid ? 42 : university ? 40 : ["verified", "active"].includes(t.verification_status) ? 30 : 0;
  // One review says little: it counts fully from the fifth on. 3 stars is neutral.
  const avg = clamp(t.average_rating, 1, 5), sure = clamp(t.total_reviews / 5, 0, 1);
  const reviews = t.total_reviews > 0 ? (avg >= 3 ? ((avg - 3) / 2) * 10 : ((avg - 3) / 2) * 20) * sure : 0;
  const work = Math.round(reviews + clamp(trials, 0, 3) + (t.is_tsc_certified ? 2 : 0));
  return { total: clamp(profile + identity + work, 0, 100), profile, identity, work, nid, university, is_new: !t.total_reviews };
}
