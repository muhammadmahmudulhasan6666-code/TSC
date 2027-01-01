// One school, many spellings: "Comilla Zilla School", "cumilla jila schl" and "কুমিল্লা জিলা স্কুল" are the same place.
// A name becomes sounds (consonants only, Bangla and English alike), ordinary words like school or govt are set apart,
// and only the rest decides which school it is.
import { SCHOOLS } from "./schools-data.ts";

export type Kind = "s" | "c" | "b" | "m" | "t";
export interface Place { id: string; name: string; kind: Kind; district: string; thana: string }
/** own: the sounds that name the school; plain: ordinary words; at: the sounds of its district and upazila. */
interface Sounds { own: string[]; plain: string[]; joined: string; raw: string }
interface Entry extends Place, Sounds { at: string[] }

const BN: Record<string, string> = {
  ক: "k", খ: "k", গ: "g", ঘ: "g", ঙ: "n", "ং": "n", চ: "c", ছ: "c", জ: "j", ঝ: "j", য: "j", ট: "t", ঠ: "t", ত: "t", থ: "t", "ৎ": "t", ড: "d", ঢ: "d", দ: "d", ধ: "d", ণ: "n", ন: "n", ঞ: "n",
  প: "p", ফ: "p", ব: "b", ভ: "b", ম: "m", র: "r", "ৃ": "r", ড়: "r", ঢ়: "r", ল: "l", শ: "s", ষ: "s", স: "s",
};
/** Ordinary words in every spelling people use, and what they all mean. */
const PLAIN: [RegExp, string][] = [
  [/^(schools?|schol|schl|schllo|schoool|skul|scool|sch|bidd?[ay]*l[ao]y[ao]?|vidd?[ay]*l[ao]y[ao]?|স্কুল|ইস্কুল|স্কুলের|বিদ্যালয়|বিদ্যালয়|বিদ্যাপীঠ)$/, "school"],
  [/^(college|collage|collge|colleg|coll?ege|clg|coll|কলেজ|মহাবিদ্যালয়|মহাবিদ্যালয়)$/, "college"],
  [/^(madrasa|madrasah|madrasha|madrasaha|madrassa|madrassah|madrash|মাদ্রাসা|মাদরাসা|মাদ্রাসাহ)$/, "madrasah"],
  [/^(gov|govt|goverment|government|govment|gvt|সরকারি|সরকারী|গভঃ|গভর্নমেন্ট)$/, "govt"],
  [/^(high|heigh|hgh|secondary|secondery|হাই|উচ্চ|মাধ্যমিক)$/, "high"],
  [/^(highschool|হাইস্কুল)$/, "high school"],
  [/^(higher|হায়ার|হায়ার|উচ্চমাধ্যমিক)$/, "higher"],
  [/^(girls?|balika|mohila|mahila|women|womens|বালিকা|গার্লস|গার্লস্|মহিলা)$/, "girls"],
  [/^(boys?|balok|balak|বালক|বয়েজ|বয়েজ)$/, "boys"],
  [/^(junior|jr|নিম্ন|জুনিয়র|জুনিয়র)$/, "junior"],
  [/^(primary|prathomik|প্রাথমিক|প্রাইমারি)$/, "primary"],
  [/^(institution|institute|inst|ইনস্টিটিউশন|ইনস্টিটিউট|ইনষ্টিটিউট)$/, "institute"],
  [/^(the|and|of|o|at|n|এন্ড|অ্যান্ড|এণ্ড|ও|এবং)$/, ""],
  [/^(dakhil|alim|fazil|kamil|দাখিল|আলিম|ফাজিল|কামিল)$/, "level"],
  [/^(multilateral|bilateral|pvt|private|ltd|non|বহুমুখী|বহুমুখি|bahumukhi|mukhi|m\.?l)$/, ""],
  [/^(sadar|sador|district|upazila|upazilla|thana|সদর|উপজেলা|থানা)$/, ""],
];
/** Places that changed their spelling, by sound. */
const SAME: Record<string, string> = { ctgn: "ctgrm", bgr: "bgr", ksr: "jsr", jsr: "jsr", ctg: "ctgrm" };
const SHORT: Record<string, string> = { zilla: "jl", zila: "jl", jilla: "jl", jila: "jl", jela: "jl", জিলা: "jl", জেলা: "jl", জিলার: "jl", saint: "st", সেন্ট: "st", chittagong: "ctgrm", chittagang: "ctgrm", jessore: "jsr", cadet: "kdt", adarsha: "adrs", adarsa: "adrs", ideal: "adl", collegiate: "klgt", collegeate: "klgt", collageate: "klgt", collegiat: "klgt", "কলেজিয়েট": "klgt", "কলেজিয়েট": "klgt" };
/** Bangla names of English letters: "আর আর এসি" is R R A C. */
const LETTER: Record<string, string> = { আর: "r", এ: "a", বি: "b", সি: "c", ডি: "d", ই: "e", এফ: "f", জি: "g", এইচ: "h", আই: "i", জে: "j", কে: "k", এল: "l", এম: "m", এন: "n", পি: "p", এস: "s", টি: "t", ইউ: "u", ভি: "v", ডব্লিউ: "w", এসি: "ac" };
const LONG: Record<string, string> = { cuet: "chittagong engineering university", kuet: "khulna engineering university", ruet: "rajshahi engineering university", চুয়েট: "chittagong engineering university", কুয়েট: "khulna engineering university" };

export function sound(word: string): string {
  const w = word.toLowerCase();
  if (SHORT[w]) return SHORT[w];
  let s = "";
  if (/[\u0980-\u09FF]/.test(w)) {
    const t = w.normalize("NFC").replace(/্য/g, "").replace(/ড়/g, "ড়").replace(/ঢ়/g, "ঢ়").replace(/য়/g, "").replace(/ক্ষ/g, "ক").replace(/[ঙং]গ?/g, "ন").replace(/ঞ্চ/g, "নচ");
    if (/^[অ-ঔ]/.test(t)) s = "a";
    for (const ch of t) s += BN[ch] ?? "";
  } else {
    let t = w.replace(/[^a-z0-9]/g, "").replace(/ksh/g, "k").replace(/ph/g, "p").replace(/c?ch+/g, "C").replace(/sh/g, "s").replace(/([kgtdbjcp])h/g, "$1").replace(/ck/g, "k").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/C/g, "c")
      .replace(/q/g, "k").replace(/x/g, "ks").replace(/z/g, "j").replace(/f/g, "p").replace(/v/g, "b").replace(/n[gj]?g/g, "n").replace(/ng?/g, "n");
    if (/^[aeiouy]/.test(t)) s = "a";
    s += t.replace(/[aeiouywh]/g, "");
  }
  s = s.replace(/(.)\1+/g, "$1");
  return SAME[s] ?? s;
}

const ENGLISH_DIGITS = (s: string) => s.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
const words = (name: string) => {
  const w = /^[A-Za-z &.,-]+$/.test(name) ? name.toLowerCase().split(/[ &.,-]+/).filter(Boolean) : ENGLISH_DIGITS(name.normalize("NFC").toLowerCase())
    .replace(/['’`‘](s\b)?/g, "$1").replace(/highschool/g, "high school").replace(/([\u0980-\u09FF])হাইস্কুল/g, "$1 হাই স্কুল")
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(" ").filter(Boolean).flatMap((x) => LONG[x]?.split(" ") ?? [x]);
  const two = w.filter((x) => LETTER[x]).length > 1, out: string[] = [];
  let run = false;
  for (const x of w) {
    const l = /^[a-z]$/.test(x) ? x : two ? LETTER[x] : undefined;
    // "H.M.P" and "H M P" are one short name.
    if (l && run) out[out.length - 1] += l;
    else out.push(l ?? x);
    run = !!l;
  }
  return out;
};

/** What one word is, remembered: the whole list has only some thirty thousand different words. */
const known = new Map<string, { plain?: string[]; own?: string }>();
function word(w: string) {
  let k = known.get(w);
  if (!k) {
    const p = PLAIN.find(([r]) => r.test(w));
    // Initials have no vowels to drop: "HMP" stays as it is.
    k = p ? { plain: p[1].split(" ").filter(Boolean) } : { own: /^[bcdfghjklmnpqrstvwxz]{1,5}$/.test(w) || /^\d+$/.test(w) ? w : sound(w) };
    known.set(w, k);
  }
  return k;
}
export function sounds(name: string): Sounds {
  const own: string[] = [], plain: string[] = [];
  let raw = "";
  for (const w of words(name)) {
    const k = word(w);
    if (k.plain) {
      for (const x of k.plain) if (!plain.includes(x)) plain.push(x);
    } else {
      raw += w;
      if (k.own) own.push(k.own);
    }
  }
  return { own, plain, joined: own.join(""), raw };
}

let list: Entry[] | null = null, byId: Map<string, Entry>;
/** Read once, the first time somebody looks for a school. */
function all(): Entry[] {
  if (list) return list;
  list = [];
  byId = new Map();
  let district = "", thana = "", at: string[] = [];
  for (const l of SCHOOLS.split("\n")) {
    if (l[0] === "#") district = l.slice(1);
    else if (l[0] === "@") {
      thana = l.slice(1);
      at = [...new Set([...sounds(district).own, ...sounds(thana).own])];
    } else {
      const m = /^(\d+)([a-z])(.+)$/.exec(l)!;
      const e: Entry = { id: `e${m[1]}`, name: m[3], kind: m[2] as Kind, district, thana, at, ...sounds(m[3]) };
      list.push(e);
      byId.set(e.id, e);
    }
  }
  return list;
}
const place = (e: Entry): Place => ({ id: e.id, name: e.name, kind: e.kind, district: e.district, thana: e.thana });
export const schoolCount = () => all().length;
export const schoolById = (id: string): Place | null => (all(), byId.has(id) ? place(byId.get(id)!) : null);
/** A school somebody added by hand, ready to be compared like the listed ones. */
export const entryOf = (p: Place): Entry => ({ ...p, at: [...new Set([...sounds(p.district).own, ...sounds(p.thana).own])], ...sounds(p.name) });

/** One letter more, less or different. */
function near(a: string, b: string): boolean {
  if (a === b) return true;
  const d = a.length - b.length;
  if (d > 1 || d < -1 || Math.min(a.length, b.length) < 3) return false;
  let i = 0, j = 0, off = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) (i++, j++);
    else if (++off > 1) return false;
    else if (d > 0) i++;
    else if (d < 0) j++;
    else (i++, j++);
  }
  return off + (a.length - i) + (b.length - j) <= 1;
}
const fit = (s: string, e: Sounds, last: boolean): number => {
  let best = 0;
  for (const t of e.own) {
    if (t === s) return 1;
    if (last && t.startsWith(s)) best = Math.max(best, 0.9);
    else if (near(s, t)) best = Math.max(best, 0.75);
  }
  return best || (s.length >= 3 && e.joined.includes(s) ? 0.8 : 0);
};
const clash = (a: string[], b: string[]) => (a.includes("girls") && b.includes("boys")) || (a.includes("boys") && b.includes("girls"));

/** Suggestions while somebody types, best first. District only lifts a school: people study away from home too. */
export function searchSchools(q: string, district: string | null, extra: Entry[] = [], limit = 12): Place[] {
  const s = sounds(q), n = s.own.length, typing = !/\s$/.test(q);
  if (!n && !s.plain.length) return [];
  if (!n && !district) return [];
  const out: [number, Entry][] = [];
  for (const e of [...extra, ...all()]) {
    if (!n && e.district !== district) continue;
    let sum = 0, ok = true;
    for (let i = 0; i < n && ok; i++) {
      const last = typing && i === n - 1;
      let f = fit(s.own[i], e, last);
      if (e.at.includes(s.own[i])) f = Math.max(f + 0.1, 0.9);
      else if (!f && last && s.own[i].length > 1 && e.at.some((t) => t.startsWith(s.own[i]))) f = 0.7;
      sum += f;
      ok = f > 0;
    }
    if (!ok || clash(s.plain, e.plain)) continue;
    const shared = s.plain.filter((p) => e.plain.includes(p)).length;
    const score = (n ? (sum / n) * 10 : 5) + shared * 0.8 - (s.plain.length - shared) * 0.5 + (e.district === district ? 2.5 : 0) - Math.max(0, e.own.length - n) * 0.45 - e.plain.length * 0.05 + (s.raw === e.raw ? 1 : 0);
    out.push([score, e]);
  }
  out.sort((a, b) => b[0] - a[0] || a[1].name.length - b[1].name.length);
  return out.filter(([v]) => v > out[0][0] - 4).slice(0, limit).map(([, e]) => place(e));
}

const level = (e: { kind: Kind }) => (e.kind === "b" ? "sc" : e.kind);
/** What the written name itself says: a school, a college, both, or nothing clear. */
const says = (s: Sounds): string => (s.plain.includes("madrasah") ? "m" : `${s.plain.includes("school") || s.plain.includes("high") ? "s" : ""}${s.plain.includes("college") ? "c" : ""}`);

const COMMON = new Set(["ngr", "gnj", "pr", "st", "jl"]);
/** The one school this text surely means, or null when two could be meant. Never guesses: a wrong school is worse than none. */
export function resolveSchool(name: string, district: string | null, extra: Entry[] = []): Place | null {
  const s = sounds(name), say = says(s);
  if (!s.own.length || s.joined.length < 2 || (/university|বিশ্ববিদ্যাল/i.test(name) && !say)) return null;
  const same = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 4 && near(a, b));
  const hits: [number, Entry][] = [];
  for (const e of [...extra, ...all()]) {
    let sum = 0, named = 0, loose = false;
    for (const t of s.own) {
      const f = e.own.includes(t) ? 1 : e.own.some((u) => same(t, u)) ? 0.8 : t.length >= 3 && e.joined.includes(t) ? 0.85 : 0;
      if (f) named++;
      if (f && f < 1) loose = true;
      const v = f || (e.at.includes(t) ? 0.75 : 0);
      if (!v) {
        named = -1;
        break;
      }
      sum += v;
    }
    // A spelling that only comes close needs its district, or two more words that agree.
    if (named < 1 || (loose && e.district !== district && s.own.length < 3)) continue;
    // What the list adds may only be the place, e.g. "Naogaon Zilla School, Naogaon".
    if (e.own.some((t) => !(t.length >= 2 && s.joined.includes(t)) && !s.own.some((u) => same(t, u)) && (COMMON.has(t) || !e.at.includes(t)))) continue;
    if (["girls", "primary", "boys"].some((k) => s.plain.includes(k) !== e.plain.includes(k))) continue;
    const l = level(e);
    if (say === "m" ? l !== "m" : l === "m") continue;
    if (say && say !== "m" && l !== "t" && !(say === "sc" ? l === "sc" || district || s.raw === e.raw : l.includes(say))) continue;
    const both = new Set([...s.plain, ...e.plain]), shared = s.plain.filter((p) => e.plain.includes(p)).length;
    hits.push([sum / s.own.length + (both.size ? (shared / both.size) * 0.2 : 0) + (s.raw === e.raw ? 0.15 : 0), e]);
  }
  const here = district ? hits.filter(([, e]) => e.district === district) : [];
  const pool = (here.length ? here : hits).sort((a, b) => b[0] - a[0]);
  if (!pool.length || (pool[1] && pool[0][0] - pool[1][0] < 0.07)) return null;
  return here.length || (pool[0][0] >= 0.95 && (pool.length === 1 || s.raw.length >= 5)) ? place(pool[0][1]) : null;
}

/** The id of a school that is not in the list: same place and same sounds give the same id, however it is spelled. */
export function newSchoolId(name: string, district: string, thana: string): string | null {
  const s = sounds(name), d = sounds(district).joined, t = sounds(thana).joined;
  const own = s.own.length ? s.own : words(name).map(sound).filter(Boolean);
  return own.length && own.join("").length >= 2 ? `n:${d}:${t}:${own.join("-")}${says(s) === "m" ? ":m" : ""}${s.plain.includes("girls") ? ":g" : ""}`.slice(0, 120) : null;
}
export const kindOf = (name: string): Kind => (({ m: "m", s: "s", c: "c", sc: "b" }) as Record<string, Kind>)[says(sounds(name))] ?? "s";
