// Full model tests: the shape of a real admission paper, filled anew for every student from the checked questions.
import { type Row } from "./db.ts";
import { type ModelAsk, PATTERNS, type Parts, wrongShape } from "./patterns.ts";
import { type Ctx, fail, int, isAdmin, str } from "./util.ts";

/** More than anyone can sit in a day; a program copying the store would ask for more. */
const DAY_MAX = 600;
/** In these subjects an easy question is a school one, and comes only when the others run out. */
const SCHOOL = new Set(["math", "physics", "chemistry", "biology"]);
/** Topic → the ids of its proper questions and of its easy ones: ours and those of real papers. The practice sets that came with TSC MCQ stay in their own exams. */
type Pool = Record<string, [string[], string[]]>;
export const poolOf = (c: Ctx, subject: string) =>
  c.db.keep<Pool>(`mcq_pool_${subject}`, "quiz_questions", "", () => {
    const by: Pool = {};
    for (const q of c.db.all("SELECT id, topic, level FROM quiz_questions WHERE subject = ? AND review = 'ok' AND (is_active OR year IS NOT NULL) AND q NOT LIKE 'According to the passage%'", subject)) (by[q.topic ?? ""] ??= [[], []])[q.level === "E" && SCHOOL.has(subject) ? 1 : 0].push(q.id);
    return by;
  });

/** How many questions each subject can give: a paper is offered where three different ones could be made. */
export const stock = (c: Ctx, subjects: string[]): Parts => Object.fromEntries(subjects.map((s) => [s, Object.values(poolOf(c, s)).reduce((n, [a, b]) => n + a.length + b.length, 0)]));
export const ROOM = 3;

/** n questions of a subject: those not met before first, and as many topics as there are. */
export function deal(cards: Pool, n: number, seen: Set<string>, random = Math.random): string[] {
  const mixed = <T>(list: T[]) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const out: string[] = [], topics = mixed(Object.values(cards));
  for (const [old, easy] of [[false, 0], [false, 1], [true, 0], [true, 1]] as const) {
    const left = topics.map((t) => mixed(t[easy].filter((id) => seen.has(id) === old))).filter((l) => l.length);
    while (out.length < n && left.length) for (let i = 0; i < left.length && out.length < n; ) { out.push(left[i].pop()!); if (left[i].length) i++; else left.splice(i, 1); }
    if (out.length >= n) break;
  }
  return out;
}

export interface Shape { pattern: string; parts: [subject: string, n: number, mark: number][] }
/** The paper a student asked for, or the reason it cannot be made. */
export function modelPaper(c: Ctx, v: any, seen: Set<string>): { paper: string[]; shape: Shape; minutes: number; neg: number } {
  const ask: ModelAsk = { pattern: str(v?.pattern) ?? "", parts: {}, minutes: int(v?.minutes) ?? 0 };
  for (const [s, n] of Object.entries(v?.parts ?? {})) if (n) ask.parts[s] = Number(n);
  const bad = wrongShape(ask);
  if (bad) fail(`not like a real exam: ${bad}`, "TS426");
  const p = PATTERNS.find((x) => x.code === ask.pattern), have = stock(c, Object.keys(ask.parts));
  if (Object.entries(ask.parts).some(([s, n]) => have[s] < n * ROOM)) fail("not enough questions yet", "TS404");
  const order = Object.entries(ask.parts);
  return { paper: order.flatMap(([s, n]) => deal(poolOf(c, s), n, seen)), shape: { pattern: ask.pattern, parts: order.map(([s, n]) => [s, n, p?.mark?.[s] ?? 1]) }, minutes: ask.minutes, neg: p?.neg ?? 0.25 };
}
/** Marks of every question of such a paper, in order. */
export const marksOf = (r: Row): number[] => { const s = shapeOf(r); return s ? s.parts.flatMap(([, n, m]) => Array<number>(n).fill(m)) : []; };
export const shapeOf = (r: Row): Shape | null => (r.shape ? (typeof r.shape === "string" ? JSON.parse(r.shape) : r.shape) : null);
export function roomToday(c: Ctx, day: string, n: number) {
  if (!isAdmin(c) && (c.db.val<number>("SELECT coalesce(sum(json_array_length(paper)), 0) FROM mcq_sets WHERE user_id = ? AND day = ? AND shape IS NOT NULL", c.uid, day) ?? 0) + n > DAY_MAX) fail("enough for one day", "TS427");
}
