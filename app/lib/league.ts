// TSC League, honours and student profiles: types and calls (server: workers/core/league.ts).
import { LEVELS } from "~/data/education";
import type { Locale } from "~/i18n";
import { call } from "./backend";

export interface Badge { code: string; ref?: string | null; n?: number; at?: string | null }
export interface SchoolRow { rank: number; name: string; points: number; players: number; mine: boolean }
export interface PlayerRow { rank: number; name: string | null; school: string | null; points: number; correct: number; runs: number; me: boolean }
export interface LeagueMe {
  student: boolean; school: string | null; points: number; rank: number | null; school_points: number; school_rank: number | null; school_players: number; gap: number | null;
  left: Record<string, number>; streak: number; played_today: boolean; solved: number;
}
export interface League {
  week: { start: string; ends_at: string };
  subjects: { code: string; questions: number }[];
  players: PlayerRow[]; schools: SchoolRow[]; total_players: number; total_schools: number;
  last_school: { name: string; points: number } | null;
  me: LeagueMe | null;
}
export interface Playing { status: "playing"; run: string; subject: string; index: number; total: number; counted: boolean; q: string; options: string[]; topic: string | null; year: string | null; seconds: number; server_now: string; deadline: string }
export interface Done {
  status: "done"; run: string; subject: string; score: number; correct: number; total: number; total_ms: number; counted: boolean;
  review: { id: string; q_index: number; q: string; options: string[]; answer: number; selected: number | null; is_correct: number; points: number; explain: string | null; topic: string | null }[];
}
export interface Marked { stale?: boolean; correct: boolean; answer: number; explain: string | null; points: number; question: string; done: boolean }
export interface StudentCard { tsc_id: string; name: string; class: string | null; school: string | null; district: string | null; badges: Badge[] }
export interface StudentPage extends StudentCard {
  own: boolean; curriculum: string | null; subjects: string[]; solved: number; streak: number; best_streak: number;
  mathsprint: { edition: string; label: string; tier: string; class: string | null; school: string | null; rank: number | null; score: number | null }[];
}
export interface Honours { role: "student" | "teacher"; name: string | null; tsc_id: string | null; photo_url: string | null; school: string | null; badges: Badge[]; solved: number; streak: number; best_streak: number; taught: number; hidden: boolean }
export interface Participant { name: string; school: string | null; class: string | null; tier: string; medal: string | null; me: boolean; tsc_id: string | null }

export const getLeague = (subject: string | null = null) => call<League>("league_overview", { _subject: subject });
export const startRun = (subject: string) => call<Playing | Done>("league_start", { _subject: subject });
export const nextQuestion = (run: string) => call<Playing | Done>("league_next", { _run: run });
export const answerQuestion = (run: string, index: number, choice: number | null) => call<Marked>("league_answer", { _run: run, _index: index, _choice: choice });

const LEVEL = new Map(Object.values(LEVELS).flat().map((l) => [l.code, l]));
export const classLabel = (code: string | null | undefined, locale: Locale) => (code ? (LEVEL.get(code)?.[locale] ?? code) : null);
