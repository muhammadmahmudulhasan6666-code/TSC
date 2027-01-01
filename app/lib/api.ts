// Public reads. They also run at build time (pre-rendering), where there is no visitor.
import { call } from "./backend";

export const publicRpc = call;
const rpc = publicRpc;

export interface HomeStats {
  verified_teachers: number;
  students: number;
  districts: number;
  institutions: number;
  subjects: number;
  top_institutions: { code: string; n: number }[];
}

/** See workers/core/trust.ts. */
export interface Trust { total: number; profile: number; identity: number; work: number; nid: boolean; university: boolean; is_new: boolean }

export interface TeacherCard {
  tsc_id: string;
  full_name: string | null;
  gender: string | null;
  photo_url: string | null;
  university_name: string | null;
  institution: string | null;
  department: string | null;
  academic_year: string | null;
  experience_years: number | null;
  subjects: string[];
  district: string | null;
  thana: string | null;
  mode: "online" | "offline" | "both" | null;
  hourly_rate_online: number | null;
  monthly_rate_inperson: number | null;
  rate_negotiable: boolean;
  is_tsc_certified: boolean;
  is_online_certified: boolean;
  is_featured: boolean;
  average_rating: number;
  total_reviews: number;
  trust_score: number;
  trust?: Trust;
  /** Paid Profile Boost is active — shown on the card so the placement is never mistaken for a ranking. */
  boosted?: boolean;
  /** Takes TSC Pro. Says nothing about quality. */
  pro?: boolean;
}

export interface TeacherProfile extends TeacherCard {
  teaching_level: string | null;
  bio_summary: string | null;
  total_students_taught: number;
  created_at: string;
  /** Set only for the teacher and admins while the profile is not public yet: its verification status. */
  preview?: string;
}

export interface TeacherFilters {
  districts: string[];
  subjects: string[];
  institutions: { code: string; name_en: string; name_bn: string }[];
}

export interface TeacherQuery {
  q?: string;
  district?: string;
  subject?: string;
  mode?: string;
  gender?: string;
  institution?: string;
  maxMonthly?: number;
  sort?: "recommended" | "rating" | "price" | "newest";
  limit?: number;
  offset?: number;
}

export const getHomeStats = () => rpc<HomeStats>("get_home_stats");
export const getTeacherFilters = () => rpc<TeacherFilters>("get_teacher_filters");
export const getPublicTeacher = (tscId: string) => rpc<TeacherProfile | null>("get_public_teacher", { _tsc_id: tscId });
export const listPublicTeacherIds = () => rpc<string[]>("list_public_teacher_ids");

export const searchTeachers = (q: TeacherQuery = {}) =>
  rpc<{ total: number; items: TeacherCard[] }>("search_teachers", {
    _q: q.q || null,
    _district: q.district || null,
    _subject: q.subject || null,
    _mode: q.mode || null,
    _gender: q.gender || null,
    _institution: q.institution || null,
    _max_monthly: q.maxMonthly ?? null,
    _sort: q.sort ?? "recommended",
    _limit: q.limit ?? 24,
    _offset: q.offset ?? 0,
  });

export interface ServicePrice {
  code: string;
  name_bn: string;
  name_en: string;
  price_bdt: number;
}

/** Active service prices (admin-editable in the DB) — pre-rendered into pages, so a price change needs a rebuild or live refresh. */
export async function getPrices(): Promise<Record<string, ServicePrice>> {
  const rows = await rpc<ServicePrice[]>("service_prices");
  return Object.fromEntries(rows.map((r) => [r.code, r]));
}
