import { BookOpen, Eye, Library, Search, ShieldCheck, Sparkles, Upload, Wallet, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Route } from "./+types/mynotes";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { formatNumber } from "~/lib/format";
import { getNoteFacets, listNotes, type NoteCard as N, type NoteFacets, type NoteSort } from "~/lib/notes";
import { pageMeta } from "~/lib/seo";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { NoteCard } from "~/components/notes/note-card";
import { ShareLinks } from "~/components/site/share-links";

export type { NoteCard } from "~/lib/notes";

export async function loader() {
  const [notes, facets] = await Promise.all([listNotes({}).catch(() => [] as N[]), getNoteFacets()]);
  return { notes, facets };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "MyNotes: Topper-দের নোট কিনুন, নিজের নোট বিক্রি করুন | TSC", description: "SSC, HSC, O/A Level আর Admission-এর জন্য বাছাই করা নোট ও গাইড। কেনার আগে পাতা দেখে নিন, নিলে TSC-তে বসেই পুরোটা পড়ুন, bKash-এ সহজে কেনা।" },
    en: { title: "MyNotes: buy toppers' notes, sell your own | TSC", description: "Curated notes and guides for SSC, HSC, O/A Level and admission. Preview pages before buying, then read it all right here on TSC; pay easily with bKash." },
  });

const SORTS: NoteSort[] = ["popular", "new", "rating", "price_low", "price_high"];
const PERK_ICONS = [Eye, ShieldCheck, Library, Wallet];

function Chips({ label, items, value, onPick, allLabel, render }: { label: string; items: { v: string; n: number }[]; value: string; onPick: (v: string) => void; allLabel: string; render?: (v: string) => string }) {
  if (items.length === 0) return null;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted">{label}</span>
      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
        {[{ v: "", n: 0 }, ...items].map((it) => (
          <button
            key={it.v || "all"}
            type="button"
            onClick={() => onPick(it.v)}
            aria-pressed={value === it.v}
            className={cn("shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors", value === it.v ? "border-primary bg-primary text-on-primary" : "border-border-strong bg-surface/70 hover:border-primary")}
          >
            {it.v ? (render ? render(it.v) : it.v) : allLabel}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function MyNotes({ loaderData }: Route.ComponentProps) {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const [params, setParams] = useSearchParams();
  const subject = params.get("subject") ?? "";
  const cls = params.get("class") ?? "";
  const type = params.get("type") ?? "";
  const sort = (params.get("sort") as NoteSort) || "popular";
  const [q, setQ] = useState(params.get("q") ?? "");
  const [notes, setNotes] = useState<N[]>(loaderData.notes);
  const [facets, setFacets] = useState<NoteFacets>(loaderData.facets);
  const filtered = !!(q || subject || cls || type);
  const typeName = (code: string) => x.itemTypes.find((i) => i.code === code)?.[locale] ?? code;

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  useEffect(() => {
    if (facets.subjects.length === 0) getNoteFacets().then(setFacets);
  }, [facets.subjects.length]);

  useEffect(() => {
    const id = setTimeout(() => {
      listNotes({ q, subject, cls, type, sort }).then(setNotes).catch(() => {});
    }, 250);
    return () => clearTimeout(id);
  }, [q, subject, cls, type, sort, me]);

  const featured = useMemo(() => (filtered ? [] : notes.filter((n) => n.featured).slice(0, 3)), [notes, filtered]);
  const rest = useMemo(() => (featured.length ? notes.filter((n) => !featured.includes(n)) : notes), [notes, featured]);

  return (
    <div className="container-page grid grid-cols-1 gap-8 pb-24 pt-10 sm:pt-14 [&>*]:min-w-0">
      {/* Store header */}
      <section className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">
            <Sparkles className="size-4" aria-hidden />
            {x.storeKicker}
          </p>
          <h1 className="mt-4 flex items-start gap-3 text-4xl leading-tight sm:text-5xl">
            <BookOpen className="mt-1 size-10 shrink-0 text-primary" aria-hidden />
            {x.storeHeadline}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{x.notesSubtitle}</p>
          <div className="mt-5 flex flex-wrap gap-2">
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
        <ul className="grid grid-cols-2 gap-3">
          {x.perks.map((p, i) => {
            const Icon = PERK_ICONS[i];
            return (
              <li key={p} className="glass flex items-start gap-2.5 rounded-2xl p-3 text-sm">
                <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                <span>{p}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Search, filters, sort */}
      <section className="glass grid gap-3 rounded-[22px] p-4">
        <div className="flex flex-wrap gap-3">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{x.notesSearch}</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); set("q", e.target.value); }}
              placeholder={x.notesSearch}
              className="h-12 w-full rounded-full border border-border-strong bg-surface pl-12 pr-4 focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
            />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <span className="font-bold text-muted">{x.sortBy}</span>
            <select value={sort} onChange={(e) => set("sort", e.target.value === "popular" ? "" : e.target.value)} className="h-12 rounded-full border border-border-strong bg-surface px-4 focus:border-primary focus:outline-none">
              {SORTS.map((s) => (
                <option key={s} value={s}>{x.sorts[s]}</option>
              ))}
            </select>
          </label>
        </div>
        <Chips label={x.filterSubject} items={facets.subjects} value={subject} onPick={(v) => set("subject", v)} allLabel={x.all} />
        <Chips label={x.filterClass} items={facets.classes} value={cls} onPick={(v) => set("class", v)} allLabel={x.all} />
        <Chips label={x.filterType} items={facets.types} value={type} onPick={(v) => set("type", v)} allLabel={x.all} render={typeName} />
        <div className="flex items-center justify-between text-sm text-muted">
          <span>{formatNumber(notes.length, locale)} {x.results}</span>
          {filtered && (
            <button type="button" className="inline-flex items-center gap-1 font-bold text-primary hover:underline" onClick={() => { setQ(""); setParams(new URLSearchParams(), { replace: true }); }}>
              <X className="size-4" aria-hidden />
              {x.clearFilters}
            </button>
          )}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="grid gap-4">
          <h2 className="flex items-center gap-2 text-2xl"><Sparkles className="size-5 text-gold" aria-hidden />{x.featured}</h2>
          <Stagger step={0.05} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((n) => <NoteCard key={n.id} note={n} />)}
          </Stagger>
        </section>
      )}

      <section className="grid gap-4">
        {featured.length > 0 && <h2 className="text-2xl">{x.allNotes}</h2>}
        {rest.length > 0 ? (
          <Stagger step={0.04} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {rest.map((n) => <NoteCard key={n.id} note={n} />)}
          </Stagger>
        ) : (
          featured.length === 0 && (
            <Card>
              <CardBody className="grid justify-items-center gap-3 py-12 text-center">
                <BookOpen className="size-10 text-muted" aria-hidden />
                <p className="text-muted">{x.noNotes}</p>
                <Button asChild variant="secondary">
                  <Link to={me ? href("/dashboard/selling") : href("/register")}>{x.noNotesCta}</Link>
                </Button>
              </CardBody>
            </Card>
          )
        )}
      </section>

      <Card>
        <CardBody className="grid gap-3">
          <h2 className="text-2xl">{locale === "bn" ? "পুরো নোটের তাকটা share করুন" : "Share the whole shelf"}</h2>
          <p className="text-muted">{locale === "bn" ? "পরীক্ষা সামনে এমন বন্ধুর হয়তো এখান থেকেই একটা দরকার।" : "A friend with an exam coming up may need one of these."}</p>
          <ShareLinks url={`https://tscmmh.bd${href("/mynotes")}`} text={locale === "bn" ? "TSC MyNotes: SSC, HSC আর Admission-এর বাছাই করা নোট" : "TSC MyNotes: picked notes for SSC, HSC and admission"} />
        </CardBody>
      </Card>

      {/* Writers: the 70% offer, stated plainly. */}
      <Reveal>
        <Card tint="mint">
          <CardBody className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-xl">
              <h2 className="text-2xl">{x.sellCtaTitle}</h2>
              <p className="mt-1 text-muted">{x.sellCtaBody}</p>
            </div>
            <Button asChild size="lg">
              <Link to={me ? href("/dashboard/selling") : `${href("/login")}?next=${encodeURIComponent(href("/dashboard/selling"))}`}>
                <Upload aria-hidden />
                {x.sell}
              </Link>
            </Button>
          </CardBody>
        </Card>
      </Reveal>
    </div>
  );
}
