import { ArrowLeft, CheckCircle2, Clock, Flag, Loader2, Send, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { startSet, submitSet, type McqSet } from "~/lib/mcq";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { SUBJECT_LOOK } from "./league";

export const meta = () => [{ title: "BoostEdly MCQ" }, { name: "robots", content: "noindex" }];

const KEEP = "tsc-mcq-";

/** One set: answer in any order, change your mind, hand in once, then every question explained. */
export default function McqPlay() {
  const { locale, href } = useLocale();
  const x = mcqText(locale), n = (v: number) => formatNumber(v, locale);
  const { subject = "" } = useParams();
  const [sp] = useSearchParams();
  const kind = sp.get("kind") ?? "daily", no = Number(sp.get("no")) || null;
  const { me } = useRequireAuth();
  const [s, setS] = useState<McqSet | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const skew = useRef(0);

  useEffect(() => {
    if (!me) return;
    setS(null); setBad(null); setLeft(null);
    startSet(subject, kind, no).then((r) => {
      skew.current = Date.parse(r.server_now) - Date.now();
      // A closed tab or a reload loses nothing.
      let old: unknown = null;
      try { old = JSON.parse(localStorage.getItem(KEEP + r.id) ?? "null"); } catch { /* ignore */ }
      setPicks(r.questions.map((_, i) => (Array.isArray(old) && typeof old[i] === "number" ? old[i] : null)));
      setS(r);
    }, (e) => setBad((e as { code?: string }).code === "TS402" ? x.needPack : (e as { code?: string }).code === "TS404" ? (kind === "wrong" ? x.wrongNone : x.none) : (e as Error).message));
  }, [me, subject, kind, no]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (i: number, v: number | null) => setPicks((p) => {
    const next = p.map((o, k) => (k === i ? v : o));
    try { localStorage.setItem(KEEP + s!.id, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });
  const hand = useCallback(async (late = false) => {
    if (!s || busy) return;
    const blank = picks.filter((p) => p === null).length;
    if (!late && blank && !window.confirm(x.submitAsk(n(blank)))) return;
    setBusy(true);
    try {
      setS(await submitSet(s.id, picks));
      try { localStorage.removeItem(KEEP + s.id); } catch { /* ignore */ }
      if (late) toast(x.timeUp);
      window.scrollTo({ top: 0 });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, [s, busy, picks, x]); // eslint-disable-line react-hooks/exhaustive-deps
  const last = useRef(hand);
  last.current = hand;
  useEffect(() => {
    if (!s?.deadline || s.status !== "open") return;
    let sent = false;
    const tick = () => {
      const ms = Date.parse(s.deadline!) - (Date.now() + skew.current);
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0 && !sent) { sent = true; void last.current(true); }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [s?.id, s?.status, s?.deadline]);

  const back = <Link to={href(`/boostedly-mcq?s=${subject}`)} className="inline-flex min-h-11 items-center gap-1.5 font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{x.back}</Link>;
  if (bad) return <div className="container-page grid min-h-[60svh] max-w-lg content-center gap-4 text-center"><p className="text-xl">{bad}</p><div>{back}</div></div>;
  if (!me || !s) return <div className="grid min-h-[60svh] place-items-center" aria-busy="true"><Loader2 className="size-8 animate-spin text-muted" aria-hidden /></div>;
  const name = leagueText(locale).subjects[s.subject]?.[1] ?? s.subject, title = `${name} · ${x.kinds[s.kind]}${s.no ? ` ${n(s.no)}` : ""}`, look = SUBJECT_LOOK[s.subject];
  const total = s.questions.length, given = picks.filter((p) => p !== null).length, done = s.status === "done";
  return (
    <div className={cn("container-page grid max-w-3xl grid-cols-1 gap-5 pb-36 pt-6 [&>*]:min-w-0", !done && "select-none")} onCopy={done ? undefined : (e) => e.preventDefault()}>
      {back}
      {done ? (
        <Card tint="gold"><CardBody className="grid justify-items-center gap-3 py-8 text-center">
          <h1 className="text-2xl">{title}</h1>
          <p className="text-muted">{x.result}</p>
          <p className="tabular text-6xl font-bold text-primary">{n(s.score!)}<span className="text-2xl text-muted"> / {n(total)}</span></p>
          <p className="flex flex-wrap justify-center gap-4 font-bold"><span className="text-brand">{n(s.correct!)} {x.right}</span><span className="text-danger">{n(s.wrong!)} {x.wrong}</span><span className="text-muted">{n(total - s.correct! - s.wrong!)} {x.left}</span></p>
          <p className="max-w-md">{s.score! >= total * 0.8 ? x.great : s.score! >= total * 0.5 ? x.good : x.keep}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2"><Button asChild><Link to={href(`/boostedly-mcq?s=${s.subject}${s.pack ? "#pack" : ""}`)}>{x.back}</Link></Button><Button variant="secondary" asChild><Link to={href("/league")}>{x.leagueCta}</Link></Button></div>
        </CardBody></Card>
      ) : <h1 className="text-3xl">{title}</h1>}
      <ol className="grid gap-4">
        {s.questions.map((q, i) => (
          <li key={q.id}>
            <Card tint={look?.tint}><CardBody className="grid gap-4">
              <div className="flex gap-3">
                <span className="tabular grid size-9 shrink-0 place-items-center rounded-full bg-[var(--chip)] font-bold text-[var(--accent)]">{n(i + 1)}</span>
                <div className="min-w-0 flex-1">
                  {(q.topic || q.year) && <p className="mb-1 text-xs font-bold text-muted">{[q.topic, q.year].filter(Boolean).join(" · ")}</p>}
                  <p className="whitespace-pre-line text-lg font-bold leading-relaxed [overflow-wrap:anywhere]">{q.q}</p>
                </div>
              </div>
              <div role="radiogroup" aria-label={`${i + 1}`} className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, k) => {
                  const mine = (done ? q.picked : picks[i]) === k, right = done && q.answer === k;
                  return (
                    <button key={k} type="button" role="radio" aria-checked={mine} disabled={done} onClick={() => choose(i, mine ? null : k)}
                      className={cn("flex min-h-12 items-center gap-3 rounded-2xl border bg-surface/85 px-4 py-2.5 text-left transition-colors", right ? "border-brand bg-brand-soft font-bold text-brand" : done && mine ? "border-danger bg-danger/10 text-danger" : mine ? "border-primary bg-primary/10 font-bold ring-1 ring-primary" : "border-border-strong", !done && "hover:border-primary")}>
                      {right ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : done && mine ? <XCircle className="size-5 shrink-0" aria-hidden /> : <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold", mine ? "border-primary bg-primary text-on-primary" : "border-border-strong text-muted")}>{"ABCDE"[k]}</span>}
                      <span className="min-w-0 [overflow-wrap:anywhere]">{o}</span>
                    </button>
                  );
                })}
              </div>
              {done && (
                <div className="grid gap-2 text-muted">
                  {q.explain && <p className="whitespace-pre-line"><b className="text-text">{x.explain}:</b> {q.explain}</p>}
                  <button type="button" onClick={() => call("mcq_report", { _question: q.id }).then(() => toast.success(x.reported)).catch(() => {})} className="inline-flex min-h-9 items-center gap-1.5 justify-self-start text-xs font-bold hover:text-text"><Flag className="size-3.5" aria-hidden />{x.report}</button>
                </div>
              )}
            </CardBody></Card>
          </li>
        ))}
      </ol>
      {!done && (
        <div className="sticky bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--tabbar-h,0px))] z-30 flex items-center gap-3 rounded-full border border-border-strong bg-surface p-2 pl-5 shadow-[var(--shadow-lift)]">
          <span className="min-w-0 flex-1 text-sm font-bold">{x.answered(n(given), n(total))}</span>
          {left !== null && <span role="timer" className={cn("tabular inline-flex items-center gap-1 font-bold", left <= 60 ? "text-danger" : "text-muted")}><Clock className="size-4" aria-hidden />{n(Math.floor(left / 60))}:{n(Math.floor((left % 60) / 10))}{n(left % 10)}</span>}
          <Button onClick={() => hand()} disabled={busy || !given}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}{x.submit}</Button>
        </div>
      )}
    </div>
  );
}
