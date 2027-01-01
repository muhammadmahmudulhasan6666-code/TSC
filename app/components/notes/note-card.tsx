import { CheckCircle2, ShoppingBag, Star } from "lucide-react";
import { Link } from "react-router";
import { MyNotesLogo } from "~/components/site/brand";
import { useLocale } from "~/i18n";
import { formatNumber, formatTaka } from "~/lib/format";
import { coverTint, type NoteCard as N } from "~/lib/notes";
import { cn } from "~/lib/cn";
import { TiltCard } from "~/components/fx/tilt-card";

/** Cover: the seller's image when there is one, otherwise a clean typographic cover (subject + class). */
export function NoteCover({ note, className }: { note: Pick<N, "cover_url" | "subject" | "class_level" | "code" | "item_type">; className?: string }) {
  if (note.cover_url) return <img src={note.cover_url} alt="" loading="lazy" decoding="async" className={cn("aspect-[4/3] w-full object-cover", className)} />;
  return (
    <div className={cn("relative grid aspect-[4/3] w-full place-items-center overflow-hidden bg-linear-to-br text-white", coverTint(note.subject ?? note.code), className)}>
      <div aria-hidden className="absolute inset-0 opacity-20 [background-image:repeating-linear-gradient(0deg,transparent_0_22px,rgb(255_255_255/0.5)_22px_23px)]" />
      <div className="relative px-4 text-center">
        <MyNotesLogo size={44} className="mx-auto" />
        <p className="mt-2 text-xl font-bold leading-tight">{note.subject ?? "MyNotes"}</p>
        {note.class_level && <p className="mt-0.5 text-sm opacity-90">{note.class_level}</p>}
      </div>
    </div>
  );
}

export function NoteCard({ note: n }: { note: N }) {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  return (
    <TiltCard tint={n.featured ? "gold" : undefined} className="h-full">
      <Link to={href(`/mynotes/${n.code}`)} className="flex h-full flex-col">
        <div className="relative">
          <NoteCover note={n} />
          <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-bold text-white">{n.code}</span>
          {n.owned && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-white">
              <CheckCircle2 className="size-3.5" aria-hidden />
              {x.owned}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="line-clamp-2 text-lg leading-snug">{n.title}</h3>
          {n.seller_name && <p className="truncate text-sm text-muted">{x.by} {n.seller_name}</p>}
          <div className="mt-auto flex items-end justify-between gap-2 pt-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              {n.rating_avg ? (
                <span className="inline-flex items-center gap-1 font-bold text-text">
                  <Star className="size-3.5 fill-gold text-gold" aria-hidden />
                  {formatNumber(Number(n.rating_avg), locale)}
                </span>
              ) : null}
              {n.pages ? <span>{formatNumber(n.pages, locale)} {x.pages}</span> : null}
              <span className="inline-flex items-center gap-1">
                <ShoppingBag className="size-3.5" aria-hidden />
                {formatNumber(n.sales_count, locale)}
              </span>
            </div>
            {!n.owned && <span className="tabular shrink-0 text-xl font-bold text-primary">{n.price_bdt ? formatTaka(n.price_bdt, locale) : "Free"}</span>}
          </div>
        </div>
      </Link>
    </TiltCard>
  );
}
