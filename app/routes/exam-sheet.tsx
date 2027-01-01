import { ArrowLeft, Copy, Loader2, RefreshCw, Send, StopCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { classText } from "~/content/class-exam";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { type ExamSheet, closeExam, openSheet, swapQuestion } from "~/lib/class-exam";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { topicName } from "~/lib/mcq";
import { underlined } from "~/lib/underline";
import { BrandMark, examTime } from "~/components/mcq/exam-face";
import { openShare } from "~/components/site/social";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Solution, Tex } from "~/components/ui/tex";

export const meta = () => [{ title: "পরীক্ষার ফল | TSC" }, { name: "robots", content: "noindex" }];

/** One exam for its teacher: the link to send, the results, and the paper with answers. Seen here only: nothing can be copied out. */
export default function ExamSheetPage() {
  const { t, locale, href } = useLocale(), x = classText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth(), { id = "" } = useParams(), go = useNavigate();
  const [d, setD] = useState<ExamSheet | null>(null), [tab, setTab] = useState<"results" | "paper">("paper"), [busy, setBusy] = useState("");
  const load = useCallback(() => openSheet(id).then((r) => { setD(r); return r; }), [id]);
  useEffect(() => { if (me) load().then((r) => setTab(r.results.length ? "results" : "paper"), () => go(href("/dashboard/exams"), { replace: true })); }, [me, load]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;
  const path = href(`/exam/${d.code}`), done = d.results.filter((r) => r.done).length, clock = (ms: number) => `${n(Math.floor(ms / 60000))}:${n(Math.floor((ms % 60000) / 10000))}${n(Math.floor((ms % 10000) / 1000))}`;
  const act = async (key: string, f: () => Promise<unknown>) => { setBusy(key); try { await f(); } catch (e) { toast.error((e as { code?: string }).code === "TS404" ? x.swapNo : t.auth.genericError); } finally { setBusy(""); } };
  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-6 pb-28 pt-6 [&>*]:min-w-0">
      <Link to={href("/dashboard/exams")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{x.back}</Link>
      <Card tint="violet"><CardBody className="grid gap-4 p-5 sm:p-7">
        <div className="flex items-center gap-4"><BrandMark logo={d.logo} className="size-16" /><div className="min-w-0"><h1 className="text-2xl leading-snug [overflow-wrap:anywhere] sm:text-3xl">{d.title}</h1><p className="text-muted">{d.brand}</p></div></div>
        <p className="tabular text-muted">{x.state[d.state]} · {x.total(n(d.n), n(d.minutes))} · {examTime(d.opens_at, locale)} - {examTime(d.closes_at, locale)}</p>
        {d.state !== "closed" && <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-2xl bg-surface px-4 py-2">{x.codeIs} <b className="tabular text-xl tracking-widest">{d.code}</b></span>
          <Button onClick={() => openShare(x.sendText(d.brand, d.title, examTime(d.opens_at, locale), examTime(d.closes_at, locale)), path)}><Send aria-hidden />{x.send}</Button>
          <Button variant="secondary" onClick={() => void navigator.clipboard.writeText(new URL(path, location.origin).href).then(() => toast.success(x.copied))}><Copy aria-hidden />{x.copy}</Button>
          {d.state !== "ending" && <Button variant="ghost" disabled={!!busy} onClick={() => window.confirm(x.closeAsk) && void act("close", async () => { const r = await closeExam(d.id); toast.success(x.closed); if (r.gone) go(href("/dashboard/exams"), { replace: true }); else await load(); })}><StopCircle aria-hidden />{x.close}</Button>}
        </div>}
      </CardBody></Card>
      <nav className="flex gap-2">{(["results", "paper"] as const).map((k) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={cn("min-h-11 rounded-full px-5 font-bold", tab === k ? "bg-primary text-white" : "bg-text/6 text-muted hover:text-text")}>{x[k]}{k === "results" && ` (${n(d.results.length)})`}</button>)}</nav>
      {tab === "results" ? (
        <Card><CardBody className="grid gap-4">
          {!d.results.length ? <p className="py-8 text-center text-muted">{x.noResults}</p> : <>
            <p className="tabular font-bold">{x.handed}: {n(done)}/{n(d.results.length)}{d.average !== null && ` · ${x.average}: ${n(d.average)}/${n(d.n)}`}</p>
            <ol className="grid gap-2">{d.results.map((r) => (
              <li key={r.id} className="flex min-h-14 items-center gap-3 rounded-2xl bg-text/4 px-4 py-2">
                <span className={cn("tabular grid size-9 shrink-0 place-items-center rounded-full font-bold", r.rank && r.rank <= 3 ? "bg-gold/20 text-gold-text" : "text-muted")}>{r.rank ? n(r.rank) : "-"}</span>
                <span className="min-w-0 flex-1"><b className="block truncate">{r.name ?? r.tsc_id ?? x.student}</b><span className="text-sm text-muted">{r.tsc_id}{r.late && ` · ${x.late}`}</span></span>
                <span className="tabular text-right">{r.done ? <><b className="text-lg">{n(r.score!)}/{n(d.n)}</b><span className="block text-xs text-muted">{n(r.correct)} / {n(r.wrong)} · {clock(r.ms ?? 0)}</span></> : <span className="text-muted">{x.writing}</span>}</span>
              </li>))}</ol>
            <p className="text-sm text-muted">{x.privacy}</p>
          </>}
        </CardBody></Card>
      ) : (
        <div className="grid select-none grid-cols-1 gap-4" onCopy={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()}>
          {d.swaps_left > 0 && <p className="text-muted">{x.swapsLeft(n(d.swaps_left))}</p>}
          <ol className="grid grid-cols-1 gap-3">{d.questions.map((q, i) => (
            <li key={q.id}><Card><CardBody className="grid gap-3 !p-4 sm:!p-5">
              <div className="flex gap-3"><span className="tabular grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 font-bold text-primary">{n(i + 1)}</span><div className="min-w-0 flex-1"><p className="text-xs font-bold text-muted">{[names[q.subject]?.[1], topicName(q.topic, locale), topicName(q.year, locale)].filter(Boolean).join(" · ")}</p><p className="whitespace-pre-line text-lg font-bold leading-relaxed [overflow-wrap:anywhere]"><Tex subject={q.subject} lines={underlined(q.q, q.options)}>{q.q}</Tex></p></div></div>
              <ul className="grid gap-2 sm:grid-cols-2">{q.options.map((o, k) => <li key={k} className={cn("flex min-h-11 items-center gap-2 rounded-2xl border px-4 py-2 [overflow-wrap:anywhere]", k === q.answer ? "border-brand bg-brand-soft font-bold text-brand" : "border-border")}><span className="text-sm">{"ABCDE"[k]}.</span><span className="min-w-0"><Tex subject={q.subject}>{o}</Tex></span></li>)}</ul>
              <div className="flex flex-wrap items-center justify-between gap-2">{done > 0 && <span className="tabular text-sm font-bold text-muted">{x.rightOf(n(q.right), n(done))}</span>}{d.swaps_left > 0 && <Button size="sm" variant="secondary" disabled={!!busy} onClick={() => void act(q.id, async () => { await swapQuestion(d.id, q.id); await load(); })}>{busy === q.id ? <Loader2 className="animate-spin" aria-hidden /> : <RefreshCw aria-hidden />}{x.swap}</Button>}</div>
              {q.explain && <details><summary className="min-h-9 cursor-pointer font-bold text-primary">{x.explain}</summary><div className="mt-2 grid gap-2"><Solution text={q.explain} subject={q.subject} label={x.explain} /></div></details>}
            </CardBody></Card></li>))}</ol>
        </div>
      )}
    </div>
  );
}
