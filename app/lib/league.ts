// Honours and student profiles: types and calls (server: workers/core/league.ts).
import { LEVELS } from "~/data/education";
import type { Locale } from "~/i18n";
import { publicRpc } from "./api";
import { call } from "./backend";

export interface Badge { code: string; ref?: string | null; n?: number; at?: string | null }
export interface SchoolRow { rank: number; name: string; place: string | null; score: number; players: number; mine: boolean }
export interface PlayerRow { rank: number; name: string | null; school: string | null; points: number; correct: number; runs: number; me: boolean }
export interface LeagueMe {
  student: boolean; school: string | null; school_sure?: boolean; points: number; rank: number | null; school_score: number; school_rank: number | null; school_players: number; gap: number | null;
  left: Record<string, number>; streak: number; played_today: boolean; solved: number;
}
export interface League {
  week: { start: string; ends_at: string };
  subjects: { code: string; questions: number }[];
  players: PlayerRow[]; schools: SchoolRow[]; total_players: number; total_schools: number;
  last_school: { name: string; score: number } | null;
  me: LeagueMe | null;
}
export interface Playing { status: "playing"; run: string; subject: string; index: number; total: number; counted: boolean; q: string; options: string[]; topic: string | null; year: string | null; seconds: number; server_now: string; deadline: string }
export interface Done {
  status: "done"; run: string; subject: string; score: number; correct: number; total: number; total_ms: number; counted: boolean; held: boolean; vs: Versus | null;
  review: { id: string; q_index: number; q: string; options: string[]; answer: number; selected: number | null; is_correct: number; points: number; explain: string | null; topic: string | null }[];
}
export interface Versus { run: string; subject: string; name: string | null; score: number; correct: number; mine: boolean }
export interface Marked { stale?: boolean; correct: boolean; answer: number; explain: string | null; points: number; question: string; done: boolean }
export interface StudentCard { tsc_id: string; name: string; class: string | null; school: string | null; district: string | null; badges: Badge[] }
export interface StudentPage extends StudentCard {
  own: boolean; curriculum: string | null; subjects: string[]; solved: number; streak: number; best_streak: number;
  mathsprint: { edition: string; label: string; tier: string; class: string | null; school: string | null; rank: number | null; score: number | null }[];
}
export interface Honours { role: "student" | "teacher"; name: string | null; tsc_id: string | null; photo_url: string | null; school: string | null; badges: Badge[]; solved: number; streak: number; best_streak: number; taught: number; hidden: boolean }
export interface Participant { name: string; school: string | null; class: string | null; tier: string; medal: string | null; me: boolean; tsc_id: string | null }

/** School against school in a Sprint (server: workers/core/sprint.ts). */
export interface Team { key: string; name: string; district: string; thana: string; level: "school" | "college"; joined: number; took: number; average: number; score: number; rank: number | null; mine?: boolean; /** The Sprint it took a place in last season. */ crown?: string }
export interface SprintBoard { label: string; results: boolean; team: number; school: Team[]; college: Team[]; mine: Team | null }
export interface Champions { team: number; editions: { code: string; label: string; day: string; school: Team[]; college: Team[] }[]; next: { code: string; label: string; subject: string; exam_at: string; reg_opens_at: string; reg_closes_at: string }[] }
export const getChampions = () => publicRpc<Champions>("champions");
export const getSprintSchools = (edition: string) => call<SprintBoard | null>("sprint_schools", { _edition: edition });
/** "3.0" is MathSprint 3.0; the other Sprints carry their name in the code: "physics-3.0". */
export const sprintName = (code: string) => {
  const m = /^(physics|chem|bio)-(.+)$/.exec(code);
  return m ? `${{ physics: "PhysicsSprint", chem: "ChemSprint", bio: "BioSprint" }[m[1]]} ${m[2]}` : `MathSprint ${code}`;
};

export const getLeague = (subject: string | null = null, kind: string | null = null) => call<League>("league_overview", { _subject: subject, _kind: kind });
export const getChallenge = (run: string) => call<Versus>("league_challenge", { _run: run });
export const startChallenge = (run: string) => call<Playing | Done>("league_challenge", { _run: run, _start: true });
export const startRun = (subject: string) => call<Playing | Done>("league_start", { _subject: subject });
export const nextQuestion = (run: string) => call<Playing | Done>("league_next", { _run: run });
export const answerQuestion = (run: string, index: number, choice: number | null) => call<Marked>("league_answer", { _run: run, _index: index, _choice: choice });

const LEVEL = new Map(Object.values(LEVELS).flat().map((l) => [l.code, l]));
export const classLabel = (code: string | null | undefined, locale: Locale) => (code ? (LEVEL.get(code)?.[locale] ?? code) : null);
