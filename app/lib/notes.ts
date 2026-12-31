import { publicRpc } from "./api";
import { supabase } from "./supabase";

export interface NoteCard {
  id: string;
  code: string;
  title: string;
  description: string | null;
  item_type: string;
  subject: string | null;
  class_level: string | null;
  pages: number | null;
  price_bdt: number;
  preview_url: string | null;
  cover_url?: string | null;
  sales_count: number;
  love_count: number;
  rating_avg: number | null;
  featured: boolean;
  seller_name: string | null;
  seller_tsc_id?: string | null;
  owned?: boolean;
}

export type NoteSort = "popular" | "new" | "rating" | "price_low" | "price_high";
export interface NoteQuery { q?: string; subject?: string; cls?: string; type?: string; seller?: string; sort?: NoteSort }
export interface Facet { v: string; n: number }
export interface NoteFacets { subjects: Facet[]; classes: Facet[]; types: Facet[] }

/** Lists live notes; logged-in calls go through the user's session so "owned" is filled in. */
export async function listNotes(query: NoteQuery, signedIn: boolean): Promise<NoteCard[]> {
  const args = {
    _q: query.q || null, _subject: query.subject || null, _class: query.cls || null,
    _type: query.type || null, _seller: query.seller || null, _sort: query.sort || "popular",
  };
  const call = async (a: Record<string, unknown>): Promise<NoteCard[]> => {
    if (!signedIn) return publicRpc<NoteCard[]>("list_notes", a);
    const r = await supabase().rpc("list_notes", a);
    if (r.error) throw r.error;
    return r.data as NoteCard[];
  };
  // Until the 2026-12-30 migration is applied, the older list_notes(_q, _subject) is what exists.
  return call(args).catch(() => call({ _q: args._q, _subject: args._subject }));
}

export const getNoteFacets = () => publicRpc<NoteFacets>("note_facets").catch(() => ({ subjects: [], classes: [], types: [] }) as NoteFacets);

/** Typographic cover colours, picked from the subject so the same subject always looks the same. */
const TINTS = ["from-rose-500/80 to-rose-700/90", "from-emerald-500/80 to-emerald-700/90", "from-amber-500/80 to-amber-700/90", "from-violet-500/80 to-violet-700/90", "from-sky-500/80 to-sky-700/90"];
export function coverTint(seed: string | null | undefined) {
  let h = 0;
  for (const c of seed ?? "") h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return TINTS[h % TINTS.length];
}
