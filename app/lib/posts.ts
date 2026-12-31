// Tuition posts API. The public board works without login; everything else needs one.
import { call, rpc } from "./backend";

export type PostStatus = "pending_review" | "open" | "filled" | "closed" | "rejected" | "expired";

export interface TuitionPost {
  id: string;
  code: string;
  curriculum: string;
  board: string | null;
  level: string;
  group_stream: string | null;
  subjects: string[];
  student_gender: string | null;
  mode: "online" | "offline" | "both";
  district: string | null;
  thana: string | null;
  days: string[];
  time_slot: string | null;
  days_per_week: number | null;
  budget_min: number | null;
  budget_max: number | null;
  negotiable: boolean;
  teacher_gender: "any" | "male" | "female";
  preferred_institutions: string[];
  min_experience: number | null;
  note: string | null;
  hand_raise_count: number;
  created_at: string;
  author_tsc_id: string | null;
  i_raised: boolean;
}

export interface MyPost {
  id: string;
  code: string;
  status: PostStatus;
  level: string;
  curriculum: string;
  subjects: string[];
  mode: string;
  district: string | null;
  thana: string | null;
  budget_min: number | null;
  budget_max: number | null;
  negotiable: boolean;
  hand_raise_count: number;
  created_at: string;
  expires_at: string;
  moderation_reason: string | null;
  interested: { tsc_id: string; full_name: string | null; photo_url: string | null; line: string | null; raised_at: string }[];
}

export interface NewPost {
  curriculum: string;
  board?: string;
  level: string;
  group_stream?: string;
  subjects: string[];
  student_gender?: string;
  mode: "online" | "offline" | "both";
  district?: string;
  thana?: string;
  days: string[];
  time_slot?: string;
  days_per_week?: number;
  budget_min?: number;
  budget_max?: number;
  negotiable: boolean;
  teacher_gender: "any" | "male" | "female";
  preferred_institutions: string[];
  min_experience?: number;
  note?: string;
}

/** For a signed-in teacher `i_raised` is filled in. */
export async function listTuitionPosts(f: { district?: string; subject?: string; curriculum?: string; limit?: number; offset?: number } = {}) {
  const args = { _district: f.district || null, _subject: f.subject || null, _curriculum: f.curriculum || null, _mode: null, _limit: f.limit ?? 24, _offset: f.offset ?? 0 };
  return call<{ total: number; items: TuitionPost[] }>("list_tuition_posts", args);
}

export const createTuitionPost = (p: NewPost) => call<{ id: string; code: string; status: PostStatus; flagged: string | null }>("create_tuition_post", { _p: p });
export const raiseHand = (postId: string) => call<number>("raise_hand", { _post: postId });
export const myTuitionPosts = () => call<MyPost[]>("my_tuition_posts");
export const closeTuitionPost = (postId: string, filled: boolean) => call<void>("close_tuition_post", { _post: postId, _filled: filled });

export interface AdminPost {
  id: string;
  code: string;
  status: PostStatus;
  curriculum: string;
  level: string;
  subjects: string[];
  mode: string;
  district: string | null;
  thana: string | null;
  budget_min: number | null;
  budget_max: number | null;
  note: string | null;
  moderation_reason: string | null;
  hand_raise_count: number;
  created_at: string;
  expires_at: string;
  email: string;
  author: { tsc_id?: string; full_name?: string | null };
}

export const adminListPosts = (status: string) => call<AdminPost[] | null>("admin_list_posts", { _status: status });
export const adminModeratePost = (id: string, approve: boolean, reason?: string) => call<void>("admin_moderate_post", { _post: id, _approve: approve, _reason: reason ?? null });
export const adminSetPostNote = (id: string, note: string) => call<void>("admin_set_post_note", { _post: id, _note: note });
export const adminRemovePost = (id: string, reason: string) => call<void>("admin_remove_post", { _post: id, _reason: reason });
