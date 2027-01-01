import { ArrowLeft, Flag, Link2Off, Loader2, Send, Share2, Sparkles, Target, Trash2, UserSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { OWN_SUBJECTS } from "../../workers/core/patterns";
import { leagueText } from "~/content/league";
import { solveText } from "~/content/solve";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatNumber } from "~/lib/format";
import { type Solve, askSolve, badSolve, deleteSolve, getSolve, shareSolve, sharedSolve } from "~/lib/solve";
import { privateFileUrl } from "~/lib/upload";
import { Answer, Written } from "~/components/solve/answer";
import { openShare } from "~/components/site/social";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "সমাধান | TSCI Solve" }, { name: "robots", content: "noindex" }];

const Wait = () => <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;
function Question({ text, subject, photo }: { text: string; subject: string; photo?: string | null }) {
  const { locale } = useLocale(), x = solveText(locale), names = leagueText(locale).subjects, [src, setSrc] = useState("");
  useEffect(() => { if (photo) void privateFileUrl(photo).then(setSrc, () => {}); }, [photo]);
  return <Card tint="violet"><CardBody className="grid gap-3 p-5 sm:p-7"><p className="font-bold text-primary">{names[subject]?.[1] ?? x.question}</p><h1 className="text-xl leading-relaxed sm:text-2xl"><Written text={text} subject={subject} /></h1>{src && <img src={src} alt={x.question} className="max-h-64 justify-self-start rounded-2xl object-contain" />}</CardBody></Card>;
}
/** Where to go from an answer: practise it, or sit with a person. */
function Next({ subject }: { subject: string }) {
  const { locale, href } = useLocale(), x = solveText(locale), items = [...(OWN_SUBJECTS.includes(subject) ? [[Target, x.practice, x.practiceBody, `/mcq/s/${subject}`] as const] : []), [UserSearch, x.teacher, x.teacherBody, "/teachers"] as const];
  return <div className="grid gap-3 sm:grid-cols-2 print:hidden">{items.map(([Icon, a, b, to]) => <Link key={to} to={href(to)} className="glass flex gap-3 rounded-[22px] p-5 transition-transform hover:-translate-y-1"><Icon className="mt-1 size-6 shrink-0 text-primary" aria-hidden /><span><b className="block text-lg">{a}</b><span className="text-muted">{b}</span></span></Link>)}</div>;
}

/** One solved question, and asking about a step that is not clear. */
export default function SolveOne() {
  const { t, locale, href } = useLocale(), x = solveText(locale), { me } = useRequireAuth(), { id = "" } = useParams(), go = useNavigate(), [d, setD] = useState<Solve | null>(null), [q, setQ] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { if (me) getSolve(id).then(setD, () => go(href("/solve"), { replace: true })); }, [me, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <Wait />;
  if (!d.answer) return <div className="container-page grid min-h-[60svh] max-w-lg content-center justify-items-center gap-5 text-center"><p className="text-xl">{x.out[d.status] ?? x.keep}</p><Button asChild><Link to={href("/solve")}>{x.newOne}</Link></Button></div>;
  const a = d.answer, oops = () => toast.error(t.auth.genericError);
  async function ask(e: React.FormEvent) {
    e.preventDefault(); const said = q.trim(); if (said.length < 2 || busy) return;
    setBusy(true);
    try { const r = await askSolve({ id, ask: said }); if (r.more.length > d!.more.length) setQ(""); else toast.error(x.askFail); setD(r); } catch (err) { const c = (err as { code?: string }).code; toast.error(c === "TS409" ? x.err.TS409 : x.askFail); } finally { setBusy(false); }
  }
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-6 [&>*]:min-w-0">
      <Link to={href("/solve")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{x.back}</Link>
      <Question text={a.question} subject={d.subject} photo={d.photo} />
      <Answer a={a} />
      {d.more.map((m, i) => <div key={i} className="grid gap-2"><p className="max-w-[88%] justify-self-end rounded-[20px] bg-primary px-4 py-3 text-white [overflow-wrap:anywhere]">{m.ask}</p><div className="max-w-[94%] rounded-[20px] bg-surface p-4 ring-1 ring-border"><Written text={m.text} subject={d.subject} /></div></div>)}
      {d.more_left > 0 ? <form onSubmit={ask} className="grid gap-2"><label htmlFor="ask" className="font-bold">{x.ask}</label><div className="flex gap-2"><input id="ask" value={q} onChange={(e) => setQ(e.target.value)} maxLength={400} disabled={busy} className="h-12 min-w-0 flex-1 rounded-full border border-border-strong bg-surface px-5" /><Button type="submit" size="lg" disabled={busy || q.trim().length < 2}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}<span className="max-sm:sr-only">{busy ? x.thinking : x.send}</span></Button></div><p className="text-sm text-muted">{x.askLeft(formatNumber(d.more_left, locale))}</p></form> : <p className="text-sm text-muted">{x.askNone}</p>}
      <div className="grid gap-2"><div className="flex flex-wrap gap-2">
        <Button onClick={() => void shareSolve(id).then((r) => { setD({ ...d, code: r.code }); openShare(x.shareText(a.question.replace(/[$\\]|\\?text|[{}]/g, "").slice(0, 120)), href(`/solve/s/${r.code}`)); }, oops)}><Share2 aria-hidden />{x.share}</Button>
        {d.code && <Button variant="secondary" onClick={() => void shareSolve(id, false).then(() => { setD({ ...d, code: null }); toast.success(x.unshared); }, oops)}><Link2Off aria-hidden />{x.unshare}</Button>}
        <Button variant="ghost" disabled={d.bad} onClick={() => void badSolve(id).then(() => { setD({ ...d, bad: true }); toast.success(x.badDone); }, oops)}><Flag aria-hidden />{d.bad ? x.badDone : x.bad}</Button>
        <Button variant="ghost" onClick={() => window.confirm(x.delAsk) && void deleteSolve(id).then(() => go(href("/solve"), { replace: true }), oops)}><Trash2 aria-hidden />{x.del}</Button></div><p className="text-sm text-muted">{x.shareNote}</p></div>
      <Next subject={d.subject} />
      <Button asChild variant="secondary" size="lg" className="justify-self-center"><Link to={href("/solve")}><Sparkles aria-hidden />{x.newOne}</Link></Button>
    </div>
  );
}

/** What a friend sees from a shared link. */
export function Shared() {
  const { locale, href } = useLocale(), x = solveText(locale), { code = "" } = useParams(), [d, setD] = useState<Awaited<ReturnType<typeof sharedSolve>> | undefined>(undefined);
  useEffect(() => { sharedSolve(code).then(setD, () => setD(null)); }, [code]);
  if (d === undefined) return <Wait />;
  return <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 [&>*]:min-w-0">{d ? <><p className="flex items-center gap-2 font-bold text-muted"><Sparkles className="size-5 text-primary" aria-hidden />{x.sharedBy}</p><Question text={d.question} subject={d.subject} /><Answer a={d.answer} /><Next subject={d.subject} /></> : <p className="py-16 text-center text-xl">{x.sharedGone}</p>}<Button asChild size="lg" className="justify-self-center"><Link to={href("/solve")}><Sparkles aria-hidden />{x.tryIt}</Link></Button></div>;
}
