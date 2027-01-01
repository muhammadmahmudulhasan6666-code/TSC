import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatNumber } from "~/lib/format";
import { sprintName } from "~/lib/league";
import { fmtMs, msReview, type MsReview, type MsReviewDone } from "~/lib/mathsprint";
import { privateFileUrl } from "~/lib/upload";
import { useLearn } from "~/components/league/learn";
import { ShareCard } from "~/components/league/share-card";
import { Card, CardBody } from "~/components/ui/card";

function Question({ q, kept }: { q: MsReviewDone["questions"][number]; kept: boolean }) {
  const { locale } = useLocale(), bn = locale === "bn";
  const [src, setSrc] = useState(q.image_url);
  useEffect(() => {
    if (!q.image_url && q.image_key) privateFileUrl(q.image_key).then(setSrc).catch(() => {});
  }, [q]);
  return (
    <li className="glass grid gap-3 rounded-[22px] p-4">
      <p className="flex items-center gap-2 font-bold">{kept && (q.correct ? <CheckCircle2 className="size-5 text-brand" aria-hidden /> : <XCircle className="size-5 text-danger" aria-hidden />)}{bn ? "প্রশ্ন" : "Question"} {formatNumber(q.index + 1, locale)}</p>
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-border">{src ? <img src={src} alt="" loading="lazy" className="w-full" /> : <div className="grid h-40 place-items-center"><Loader2 className="size-6 animate-spin text-primary" aria-hidden /></div>}</div>
      <p className="flex flex-wrap gap-2 font-bold">
        {kept && !q.correct && <span className="rounded-full bg-danger/10 px-4 py-2 text-danger">{bn ? "তোমার উত্তর" : "Your answer"}: {q.selected ?? (bn ? "দাওনি" : "none")}</span>}
        {q.answer && <span className="rounded-full bg-brand-soft px-4 py-2 text-brand">{bn ? "সঠিক উত্তর" : "Right answer"}: {q.answer}</span>}
      </p>
    </li>
  );
}

/** After the results are out: marks, place, a card to share, and every missed question with its right answer. */
export function MathSprintReview({ attempt, fallback }: { attempt: string; fallback: React.ReactNode }) {
  const { t, locale, href } = useLocale(), x = t.ms, bn = locale === "bn", n = (v: number) => formatNumber(v, locale);
  const [r, setR] = useState<MsReview | null>(null);
  useEffect(() => void msReview(attempt).then(setR).catch(() => setR({ published: false })), [attempt]);
  const done = r?.published ? r : null, miss = done?.kept ? done.questions.filter((q) => !q.correct).length : 0, learn = useLearn(miss, done?.questions.length ?? 0);
  if (!r) return <div className="grid min-h-[50svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  if (!done) return fallback;
  const name = done.label || sprintName(done.edition), line = done.rank ? (bn ? `${n(done.players)} জনের মধ্যে ${n(done.rank)}তম` : `Place ${done.rank} of ${done.players}`) : `${n(done.score)}/${n(done.total)}`;
  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-6 pb-28 pt-8 [&>*]:min-w-0">
      <Card tint="gold">
        <CardBody className="grid justify-items-center gap-3 py-8 text-center">
          <h1 className="text-3xl">{name}</h1>
          <p className="tabular text-6xl font-bold text-primary">{n(done.score)}<span className="text-2xl text-muted"> / {n(done.total)}</span></p>
          <p className="text-lg font-bold">{line}</p>
          <p className="tabular text-sm text-muted">{x.time}: {fmtMs(done.total_ms)}</p>
          <ShareCard label={bn ? "Result card" : "Result card"} path={href("/mathsprint")} text={bn ? `${name}-এ আমি পেয়েছি ${n(done.score)}/${n(done.total)}। পরের Sprint-এ তুমিও নামো, তোমার স্কুল-কলেজকে জেতাও!` : `I scored ${done.score}/${done.total} in ${name}. Join the next Sprint and win it for your school!`}
            card={() => ({ title: name, name: done.name ?? "TSC Student", school: done.school, score: n(done.score), of: `/ ${n(done.total)}`, part: done.score / done.total, line, facts: [[n(done.score), bn ? "সঠিক" : "right", "good"], [n(done.total - done.score), bn ? "ভুল বা ফাঁকা" : "missed", "bad"], [fmtMs(done.total_ms), bn ? "সময়" : "time", "plain"]], foot: bn ? "তুমি কততম হবে?" : "Where will you stand?", url: "tscmmh.bd/mathsprint" })} />
        </CardBody>
      </Card>
      {done.kept ? learn.head : <div className="grid gap-2"><h2 className="text-2xl">{bn ? "সব প্রশ্ন ও সঠিক উত্তর" : "Every question and its answer"}</h2><p className="text-muted">{bn ? "এই পরীক্ষাটা পুরনো site-এ হয়েছিল। তুমি কোনটা দাগিয়েছিলে সেটা সেখানে রাখা হয়নি, তবে সঠিক উত্তরগুলো এখানে আছে।" : "This exam ran on the old site, which did not keep what you chose. The right answers are all here."}</p></div>}
      <ol className="grid gap-4">{done.questions.map((q) => (learn.only && q.correct ? null : <Question key={q.index} q={q} kept={done.kept} />))}</ol>
    </div>
  );
}
