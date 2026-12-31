// Recorded courses: types and calls (server: workers/core/courses.ts).
import { call } from "./backend";

export type LessonKind = "video" | "youtube" | "pdf";
export interface CourseCard {
  id: string; code: string; title: string; subject: string; level: string; price_bdt: number; rating: number | null; reviews: number; students: number; lessons: number; seconds: number; free: number;
  teacher: { name: string | null; tsc_id: string; photo_url: string | null; university: string | null };
}
export interface Lesson { id: string; module: string; title: string; kind: LessonKind; seconds: number | null; free: boolean; open: boolean; video_id: string | null; done: boolean; at: number }
export interface Course extends CourseCard {
  about: string; goals: string[]; status: string; own: boolean; back_days: number; items: Lesson[];
  buy: { id: string; status: string; payment_request_id: string | null; can_refund: boolean; paid_at: string | null } | null;
  comments: { name: string; rating: number; comment: string | null; mine: boolean }[];
}
export interface MyCourse extends CourseCard { status: string; payment_request_id: string | null; done: number; month: { lessons: number; seconds: number } }
export interface TeachLesson extends Omit<Lesson, "done" | "at"> { status: string; note: string | null; changes: Partial<Lesson> & { new_file?: boolean } | null }
export interface TeachCourse extends CourseCard { about: string; goals_text: string | null; status: string; note: string | null; changes: Record<string, string | number | null> | null; waiting: number; earned: number; items: TeachLesson[] }

export const listCourses = (a: { q?: string; subject?: string; teacher?: string } = {}) => call<CourseCard[]>("list_courses", { _q: a.q ?? null, _subject: a.subject ?? null, _teacher: a.teacher ?? null });
export const getCourse = (code: string) => call<Course | null>("get_course", { _code: code });
export const openLesson = (id: string) => call<Lesson & { stamp: string }>("course_open", { _lesson: id });
export const lessonUrl = (id: string, next = false) => `/api/lesson?id=${id}${next ? "&next=1" : ""}`;
export const saveProgress = (id: string, seconds: number, done = false) => call<boolean>("course_progress", { _lesson: id, _seconds: Math.floor(seconds), _done: done });

/** Lessons under their chapter, in the teacher's order. */
export function chapters<T extends { module: string }>(items: T[]): [string, T[]][] {
  const out: [string, T[]][] = [];
  for (const l of items) out.at(-1)?.[0] === l.module ? out.at(-1)![1].push(l) : out.push([l.module, [l]]);
  return out;
}
export function length(seconds: number, h: string, m: string, n: (v: number) => string) {
  const min = Math.max(1, Math.round(seconds / 60));
  return min < 60 ? `${n(min)} ${m}` : `${n(Math.floor(min / 60))} ${h}${min % 60 ? ` ${n(min % 60)} ${m}` : ""}`;
}

const videoSeconds = (file: File) =>
  new Promise<number>((done) => {
    const v = document.createElement("video"), url = URL.createObjectURL(file), end = (n: number) => (URL.revokeObjectURL(url), done(n));
    v.preload = "metadata";
    v.onloadedmetadata = () => end(Number.isFinite(v.duration) ? Math.round(v.duration) : 0);
    v.onerror = () => end(0);
    v.src = url;
  });

/** Sends a video in parts; a part that fails is tried again, so a weak connection does not start over. */
export async function uploadVideo(file: File, onPart: (pct: number) => void, signal: AbortSignal): Promise<{ key: string; seconds: number }> {
  const bad = async (r: Response) => Object.assign(new Error("upload"), await r.json().catch(() => ({})), { status: r.status }), seconds = await videoSeconds(file);
  const s = await fetch(`/api/video?size=${file.size}&type=${encodeURIComponent(file.type || "video/mp4")}`, { method: "POST", signal });
  if (!s.ok) throw await bad(s);
  const { key, id, part } = (await s.json()) as { key: string; id: string; part: number }, at = `/api/video?key=${encodeURIComponent(key)}&id=${encodeURIComponent(id)}`, parts: string[] = [];
  try {
    for (let i = 0; i * part < file.size; i++) {
      for (let tries = 0; ; tries++) {
        const r = await fetch(`${at}&part=${i + 1}`, { method: "PUT", body: file.slice(i * part, (i + 1) * part), signal }).catch((e) => { if (signal.aborted) throw e; return null; });
        if (r?.ok) { parts.push(((await r.json()) as { etag: string }).etag); break; }
        if (tries >= 4 || (r && r.status < 500)) throw r ? await bad(r) : new Error("offline");
        await new Promise((ok) => setTimeout(ok, 1500 * 2 ** tries));
      }
      onPart(Math.min(99, Math.round((((i + 1) * part) / file.size) * 100)));
    }
    const r = await fetch(`${at}&done=1`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ parts }), signal });
    if (!r.ok) throw await bad(r);
  } catch (e) {
    fetch(`${at}&stop=1`, { method: "POST" }).catch(() => {});
    throw e;
  }
  return { key, seconds };
}
