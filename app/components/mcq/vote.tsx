import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { type McqVotes, voteExam } from "~/lib/mcq";
import { StarInput } from "~/routes/review-new";

export function LikeButton({ on, likes, onClick, label }: { on: boolean; likes: number; onClick: () => void; label: string }) {
  const { locale } = useLocale();
  return (
    <button type="button" aria-pressed={on} aria-label={label} onClick={onClick} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 font-bold transition-transform active:scale-95", on ? "border-primary bg-primary/10 text-primary" : "border-border-strong bg-surface/85 hover:border-primary")}>
      <Heart className={cn("size-5", on && "fill-current")} aria-hidden /><span className="tabular">{formatNumber(likes, locale)}</span>
    </button>
  );
}

/** Stars and a like for the questions of an exam, after it is handed in. */
export function McqVote({ test, v: first }: { test: string; v: McqVotes }) {
  const { t, locale } = useLocale(), x = mcqText(locale), n = (k: number) => formatNumber(k, locale), [v, setV] = useState(first);
  const send = (a: { like?: boolean; rating?: number }) => voteExam(test, a).then((r) => { setV(r); if (a.rating) toast.success(x.rated); }, () => toast.error(t.auth.genericError));
  return (
    <div className="mt-3 grid w-full max-w-md justify-items-center gap-2 border-t border-border pt-5">
      <b>{x.rateQ}</b>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <StarInput value={v.my_rating ?? 0} onChange={(rating) => send({ rating })} size={28} label={x.rateQ} />
        <LikeButton on={v.my_like} likes={v.likes} label={x.like} onClick={() => send({ like: !v.my_like })} />
      </div>
      {v.rating && <p className="text-sm text-muted">{x.ratedBy(n(v.rating), n(v.raters))}</p>}
    </div>
  );
}
