import { BookOpen, Heart, Library, Search, ShoppingBag, Star, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/mynotes";
import { useLocale } from "~/i18n";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatNumber, formatTaka } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { supabase } from "~/lib/supabase";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { TiltCard } from "~/components/fx/tilt-card";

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
  sales_count: number;
  love_count: number;
  rating_avg: number | null;
  featured: boolean;
  seller_name: string | null;
  owned?: boolean;
}

export async function loader() {
  return { notes: await publicRpc<NoteCard[]>("list_notes", {}).catch(() => [] as NoteCard[]) };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "MyNotes — Topper-দের নোট কিনুন, নিজের নোট বিক্রি করুন | TSC", description: "SSC, HSC, O/A Level আর Admission-এর জন্য বাছাই করা নোট ও গাইড। প্রতিটা কপিতে আপনার ID-র watermark, bKash-এ সহজে কেনা।" },
    en: { title: "MyNotes — buy toppers' notes, sell your own | TSC", description: "Curated notes and guides for SSC, HSC, O/A Level and admission. Every copy watermarked to you; pay easily with bKash." },
  });

export default function MyNotes({ loaderData }: Route.ComponentProps) {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const [notes, setNotes] = useState<NoteCard[]>(loaderData.notes);
  const [q, setQ] = useState("");
  useEffect(() => {
    const id = setTimeout(() => {
      const args = { _q: q || null };
      (me ? supabase().rpc("list_notes", args).then((r) => r.data as NoteCard[]) : publicRpc<NoteCard[]>("list_notes", args)).then((r) => r && setNotes(r));
    }, 250);
    return () => clearTimeout(id);
  }, [q, me]);

  return (
    <div className="container-page grid grid-cols-1 gap-8 pb-24 pt-10 sm:pt-14 [&>*]:min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal from="blur">
          <h1 className="flex items-center gap-3 text-4xl sm:text-5xl">
            <BookOpen className="size-10 text-primary" aria-hidden />
            {x.notesTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{x.notesSubtitle}</p>
        </Reveal>
        <div className="flex flex-wrap gap-2">
          {me && (
            <Button asChild variant="secondary">
              <Link to={href("/dashboard/library")}>
                <Library aria-hidden />
                {x.library}
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link to={me ? href("/dashboard/selling") : `${href("/login")}?next=${encodeURIComponent(href("/dashboard/selling"))}`}>
              <Upload aria-hidden />
              {x.sell}
            </Link>
          </Button>
        </div>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.notesSearch} className="glass h-14 w-full rounded-full pl-12 pr-4 text-lg focus:outline-none focus:ring-4 focus:ring-primary/15" />
      </div>
      <Stagger step={0.05} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {notes.map((n) => (
          <TiltCard key={n.id} tint={n.featured ? "gold" : "violet"} intensity={5} className="h-full">
            <Link to={href(`/mynotes/${n.code}`)} className="flex h-full flex-col gap-3 p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{n.code}</span>
                {n.owned ? (
                  <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">{x.owned}</span>
                ) : (
                  <span className="tabular text-2xl font-bold">{formatTaka(n.price_bdt, locale)}</span>
                )}
              </div>
              <h2 className="text-xl leading-snug">{n.title}</h2>
              {n.description && <p className="line-clamp-2 text-sm text-muted">{n.description}</p>}
              <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                {n.subject && <span>{n.subject}</span>}
                {n.pages && (
                  <span>
                    {formatNumber(n.pages, locale)} {x.pages}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <ShoppingBag className="size-3.5" aria-hidden />
                  {formatNumber(n.sales_count, locale)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Heart className="size-3.5" aria-hidden />
                  {formatNumber(n.love_count, locale)}
                </span>
                {n.rating_avg && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="size-3.5 fill-gold text-gold" aria-hidden />
                    {formatNumber(Number(n.rating_avg), locale)}
                  </span>
                )}
              </div>
              {n.seller_name && (
                <p className="text-xs">
                  {x.by}: <b>{n.seller_name}</b>
                </p>
              )}
            </Link>
          </TiltCard>
        ))}
      </Stagger>
      {notes.length === 0 && (
        <Card>
          <CardBody className="py-12 text-center text-muted">—</CardBody>
        </Card>
      )}
    </div>
  );
}
