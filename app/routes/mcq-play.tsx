import { ArrowLeft, CheckCircle2, Clock, Flag, Loader2, Lock, Play, Send, Share2, Trophy, XCircle } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { leagueText } from "~/content/league";
import { mcqText, ordinal } from "~/content/mcq";
import { classText } from "~/content/class-exam";
import { modelText } from "~/content/model";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { buildExam, getMcq, openExam, startExam, submitExam, type McqHome, type McqPaper, topicName } from "~/lib/mcq";
import { Button } from "~/components/ui/button";
import { Solution, Tex } from "~/components/ui/tex";
import { Card, CardBody } from "~/components/ui/card";
import { VeiledExam } from "~/components/site/veil";
import { McqVote } from "~/components/mcq/vote";
import { useLearn } from "~/components/league/learn";
import { ShareCard } from "~/components/league/share-card";
import { shareLink } from "~/components/league/share";
import { Premium } from "./mcq";
import { BrandMark, examTime } from "~/components/mcq/exam-face";
import { underlined } from "~/lib/underline";
import { modelName } from "./mcq-model";
import { SUBJECT_LOOK } from "./league";

export const meta = () => [{ title: "TSC MCQ" }, { name: "robots", content: "noindex" }];

const KEEP = "tsc-mcq-";

/** One exam: answer in any order, each answer final, hand in once; then marks, place, the board and every question explained. */
export default function McqPlay() {
  const { locale, href } = useLocale();
  const x = mcqText(locale), m = modelText(locale), cx = classText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale);
  const { test = "" } = useParams(), go = useNavigate(), where = useLocation();
  const [sp, setSp] = useSearchParams();
  const result = sp.get("r");
  const { me, ready } = useAuth();
  const [s, setS] = useState<McqPaper | null>(null);
  const [home, setHome] = useState<McqHome | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const [picks, setPicks] = useState<(number | null)[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const skew = useRef(0);
  const learn = useLearn(s?.status === "done" ? s.questions.filter((q) => q.picked !== q.answer).length : 0, s?.questions.length ?? 0);

  const take = (r: McqPaper) => {
    skew.current = Date.parse(r.server_now) - Date.now();
    // A closed tab or a reload loses nothing.
    let old: unknown = null;
    try { old = JSON.parse(localStorage.getItem(KEEP + r.id) ?? "null"); } catch { /* ignore */ }
    setPicks(r.questions.map((_, i) => (Array.isArray(old) && typeof old[i] === "number" ? old[i] : null)));
    setLeft(null);
    setS(r);
  };
  const no = (e: unknown) => {
    const code = (e as { code?: string }).code ?? "";
    if (code === "TS429") return void go(href(`/mcq/premium?want=${test}`), { replace: true, state: where.state }); // the free ones of today are taken
    if (code === "TS425") return void toast(x.slow, { duration: 9000 });
    setBad(code);
  };
  useEffect(() => {
    if (!me) return;
    setS(null); setBad(null);
    getMcq().then(setHome).catch(() => {});
    if (result) openExam(result).then(take, no);
  }, [me, test, result]);
  const begin = () => {
    setBusy(true);
    const lv = sp.get("level");
    (test === "build" && sp.get("n") ? buildExam({ subject: sp.get("subject"), level: lv, n: Number(sp.get("n")) }) : startExam(test)).then(take, no).finally(() => setBusy(false));
  };
  // An answer once given stays.
  const choose = (i: number, v: number) => setPicks((p) => {
    if (p[i] !== null) return p;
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
      const r = await submitExam(s.id, picks);
      setS(r);
      try { localStorage.removeItem(KEEP + s.id); } catch { /* ignore */ }
      setSp({ r: r.id }, { replace: true });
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
    if (!s || s.status !== "open") return;
    let sent = false;
    const tick = () => {
      const ms = Date.parse(s.deadline) - (Date.now() + skew.current);
      setLeft(Math.max(0, Math.ceil(ms / 1000)));
      if (ms <= 0 && !sent) { sent = true; void last.current(true); }
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [s?.id, s?.status, s?.deadline]);

  const back = <Link to={href(test === "model" ? "/mcq/model" : test === "class" ? "/dashboard/class" : s && s.test ? `/mcq/s/${s.subject}` : "/mcq")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{test === "class" ? cx.desk : test === "model" ? "Model Test" : s?.test ? names[s.subject]?.[1] : x.back}</Link>;
  if (!me) return ready ? <VeiledExam name={(where.state as { name?: string } | null)?.name} /> : <div className="min-h-[60svh]" aria-busy="true" />;
  if (bad !== null) {
    const stop = bad === "TS402";
    return (
      <div className="container-page grid min-h-[60svh] max-w-2xl grid-cols-1 content-center gap-6 py-10">
        <div className="text-center"><h1 className="text-3xl">{bad === "TS402" ? x.needPrem : test === "wrong" ? x.wrongNone : x.gone}</h1></div>
        {stop && !!home?.plans.length && <Premium plans={home.plans} modelPlans={home.model_plans} me={home.me} />}
        <div className="flex flex-wrap items-center justify-center gap-3">{back}{stop && <Button variant="secondary" asChild><Link to={href("/league")}><Trophy aria-hidden />{x.vault}</Link></Button>}</div>
      </div>
    );
  }
  if (!s) {
    if (result) return <div className="grid min-h-[60svh] place-items-center" aria-busy="true"><Loader2 className="size-8 animate-spin text-muted" aria-hidden /></div>;
    return (
      <div className="container-page grid min-h-[70svh] max-w-lg place-items-center py-10">
        <Card tint="violet" className="w-full"><CardBody className="grid justify-items-center gap-4 py-10 text-center">
          <span className="grid size-20 place-items-center rounded-[26px] bg-[var(--chip)] text-[var(--accent)]"><Clock className="size-10" aria-hidden /></span>
          <h1 className="text-3xl">{x.ready}</h1>
          <ul className="grid gap-2 text-left text-muted">{x.rules.map((r) => <li key={r} className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-brand" aria-hidden />{r}</li>)}</ul>
          <Button size="lg" onClick={begin} disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}{x.begin}</Button>
          {home?.me && <p className="text-sm font-bold text-primary">{home.me.premium ? x.unlimited : x.todayLeft(n(Math.min(home.me.used, home.free_per_day)), n(home.free_per_day))}</p>}
          <Link to={href("/mcq")} className="text-sm font-bold text-muted hover:text-text">{x.back}</Link>
        </CardBody></Card>
      </div>
    );
  }
  const title = s.cls ? s.cls.title : s.shape ? modelName(s.shape.pattern, locale === "bn") : `${s.topic && s.topic !== "মিশ্র" && s.topic !== "Model Test" ? topicName(s.topic, locale) : `${names[s.subject]?.[1] ?? ""}${s.topic ? ` ${s.topic}` : ""}`}${s.no ? ` ${n(s.no)}` : ""}`.trim() || x.wrongBook, look = SUBJECT_LOOK[s.subject];
  const total = s.n ?? s.questions.length, given = picks.filter((p) => p !== null).length, done = s.status === "done", full = s.full, heads = new Map((s.shape?.parts ?? []).map(([sub, k], j, all) => [all.slice(0, j).reduce((a, [, c]) => a + c, 0), { sub, k }] as const)), marks = done ? `${n(s.score!)}/${n(full)}` : "";
  const path = href(`/mcq/play/${s.test}`), clock = (ms: number) => `${n(Math.floor(ms / 60000))}:${n(Math.floor((ms % 60000) / 10000))}${n(Math.floor((ms % 10000) / 1000))}`;
  return (
    <div className={cn("container-page grid max-w-3xl grid-cols-1 gap-5 pb-36 pt-6 [&>*]:min-w-0", !done && "select-none")} onCopy={done ? undefined : (e) => e.preventDefault()}>
      {back}
      {done ? (
        <>
          <Card tint="gold"><CardBody className="grid justify-items-center gap-3 py-8 text-center">
            {s.cls && <><BrandMark logo={s.cls.logo} /><p className="-mb-2 font-bold text-primary">{s.cls.brand}</p></>}<h1 className="text-2xl">{title}</h1>
            <div className="flex flex-wrap items-end justify-center gap-x-12 gap-y-4">
              <div><p className="text-muted">{x.result}</p><p className="tabular text-6xl font-bold text-primary">{n(s.score!)}<span className="text-2xl text-muted"> / {n(full)}</span></p></div>
              {s.rank && <div><p className="text-muted">{x.rank}</p><p className="tabular text-6xl font-bold text-gold-text">{ordinal(s.rank, locale, n(s.rank))}</p><p className="text-sm text-muted">{x.among(n(s.players!))}</p></div>}
            </div>
            <p className="flex flex-wrap justify-center gap-4 font-bold"><span className="text-brand">{n(s.correct!)} {x.right}</span><span className="text-danger">{n(s.wrong!)} {x.wrong}</span><span className="text-muted">{n(total - s.correct! - s.wrong!)} {x.left}</span><span className="tabular inline-flex items-center gap-1 text-muted"><Clock className="size-4" aria-hidden />{clock(s.ms!)}</span></p>
            {!s.cls && <p className="max-w-md">{s.rank === 1 && s.players === 1 ? x.firstEver : s.late ? x.unranked : s.test && !s.first ? x.again : s.score! >= full * 0.8 ? x.great : s.score! >= full * 0.5 ? x.good : x.keep}</p>}
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <ShareCard label={x.card} text={x.shareText(title, marks)} path={s.test ? path : href(s.shape ? "/mcq/model" : "/mcq")} card={() => ({ title: "TSC MCQ", name: me.fullName ?? x.hidden, school: title, score: n(s.score!), of: `/ ${n(full)}`, part: s.score! / full, facts: [[n(s.correct!), x.right, "good"], [n(s.wrong!), x.wrong, "bad"], [clock(s.ms!), locale === "bn" ? "সময়" : "time", "plain"]], line: s.rank ? `${x.rank}: ${ordinal(s.rank, locale, n(s.rank))} (${x.among(n(s.players!))})` : `${n(s.correct!)}/${n(total)} ${x.right}`, foot: x.foot, url: "tscmmh.bd/mcq" })} />
              {s.test && <Button variant="secondary" onClick={() => shareLink(x.inviteText(title), path)}><Share2 aria-hidden />{x.invite}</Button>}
              <Button variant="secondary" asChild><Link to={href(s.cls ? "/dashboard/class" : s.shape ? "/mcq/model" : s.test ? `/mcq/s/${s.subject}` : "/mcq")}>{s.cls ? cx.desk : s.shape ? m.again : x.nextOne}</Link></Button>
            </div>
            {s.test && s.votes && <McqVote test={s.test} v={s.votes} />}
          </CardBody></Card>
          {s.cls?.hidden && <Card tint="mint"><CardBody className="text-center"><b className="block text-xl">{cx.wait}</b><p>{cx.waitBody(examTime(s.cls.closes_at!, locale))}</p></CardBody></Card>}
          {s.sheet && (
            <Card><CardBody className="grid gap-4">
              <h2 className="text-xl">{m.sheet}</h2>
              <div className="overflow-x-auto"><table className="tabular w-full text-center"><thead><tr className="border-b border-border text-sm text-muted">{[m.subject, m.right, m.wrong, m.left, m.score].map((h, i) => <th key={h} className={cn("p-2", !i && "text-left")}>{h}</th>)}</tr></thead>
                <tbody>{s.sheet.map((r) => <tr key={r.subject} className="border-b border-border last:border-0"><th className="p-2 text-left">{names[r.subject]?.[1] ?? r.subject}</th><td className="p-2 text-brand">{n(r.right)}</td><td className="p-2 text-danger">{n(r.wrong)}</td><td className="p-2 text-muted">{n(r.n - r.right - r.wrong)}</td><td className="p-2 font-bold">{n(r.score)}/{n(r.n * r.mark)}</td></tr>)}</tbody></table></div>
              {s.sheet.length > 1 && s.score! < full && <p className="rounded-2xl bg-gold-soft p-3 font-bold">{m.weakest(((w) => names[w.subject]?.[1] ?? w.subject)([...s.sheet].sort((a, b) => b.n * b.mark - b.score - (a.n * a.mark - a.score))[0]))}</p>}
            </CardBody></Card>
          )}
          {!!s.board?.length && (
            <Card><CardBody className="grid gap-3">
              <h2 className="flex items-center gap-2 text-xl"><Trophy className="size-5 text-gold" aria-hidden />{x.board}</h2>
              <ol className="grid gap-2">{s.board.map((b) => (
                <li key={b.rank} className={cn("flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2", b.me ? "bg-primary/10 font-bold ring-1 ring-primary" : "bg-text/4")}>
                  <span className={cn("tabular grid size-8 shrink-0 place-items-center rounded-full font-bold", b.rank <= 3 ? "bg-gold/20 text-gold-text" : "text-muted")}>{n(b.rank)}</span>
                  <span className="min-w-0 flex-1"><b className="block truncate">{b.name ?? x.hidden}{b.me && ` (${x.you})`}</b>{b.school && <span className="block truncate text-xs font-normal text-muted">{b.school}</span>}</span>
                  <span className="tabular text-right"><b>{n(b.score)}</b><span className="block text-xs font-normal text-muted">{clock(b.ms)}</span></span>
                </li>
              ))}</ol>
            </CardBody></Card>
          )}
          {!s.cls?.hidden && learn.head}
        </>
      ) : <div className="flex items-center gap-4">{s.cls && <BrandMark logo={s.cls.logo} />}<div className="min-w-0">{s.cls && <p className="font-bold text-primary">{s.cls.brand}</p>}<h1 className="text-3xl [overflow-wrap:anywhere]">{title}</h1></div></div>}
      {heads.size > 1 && <nav aria-label={m.jump} className="flex gap-2 overflow-x-auto pb-1">{[...heads].map(([i, h]) => <a key={h.sub} href={`#s-${h.sub}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border-strong bg-surface/90 px-4 font-bold hover:border-primary">{names[h.sub]?.[1] ?? h.sub}<span className="tabular text-sm text-muted">{done ? n(h.k) : `${n(picks.slice(i, i + h.k).filter((p) => p !== null).length)}/${n(h.k)}`}</span></a>)}</nav>}
      <ol className="grid gap-4">
        {s.questions.map((q, i) => (done && learn.only && q.picked === q.answer ? null :
          <li key={q.id}>
            {heads.has(i) && <h2 id={`s-${heads.get(i)!.sub}`} className="scroll-mt-28 pb-3 pt-4 text-2xl">{names[heads.get(i)!.sub]?.[1] ?? heads.get(i)!.sub}</h2>}
            <Card tint={(look ?? SUBJECT_LOOK[q.subject])?.tint}><CardBody className="grid gap-4">
              <div className="flex gap-3">
                <span className="tabular grid size-9 shrink-0 place-items-center rounded-full bg-[var(--chip)] font-bold text-[var(--accent)]">{n(i + 1)}</span>
                <div className="min-w-0 flex-1">
                  {(q.topic || q.year) && <p className="mb-1 text-xs font-bold text-muted">{[q.topic, topicName(q.year, locale)].filter(Boolean).join(" · ")}</p>}
                  <p className="whitespace-pre-line text-lg font-bold leading-relaxed [overflow-wrap:anywhere]"><Tex subject={q.subject} lines={underlined(q.q, q.options)}>{q.q}</Tex></p>
                </div>
              </div>
              <div role="radiogroup" aria-label={`${i + 1}`} className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, k) => {
                  const mine = (done ? q.picked : picks[i]) === k, right = done && q.answer === k;
                  return (
                    <button key={k} type="button" role="radio" aria-checked={mine} disabled={done || picks[i] !== null} onClick={() => choose(i, k)}
                      className={cn("flex min-h-12 items-center gap-3 rounded-2xl border bg-surface/85 px-4 py-2.5 text-left transition-colors", right ? "border-brand bg-brand-soft font-bold text-brand" : done && mine ? "border-danger bg-danger/10 text-danger" : mine ? "border-primary bg-primary/10 font-bold ring-1 ring-primary" : "border-border-strong", !done && picks[i] === null && "hover:border-primary", !done && picks[i] !== null && !mine && "opacity-55")}>
                      {right ? <CheckCircle2 className="size-5 shrink-0" aria-hidden /> : done && mine ? <XCircle className="size-5 shrink-0" aria-hidden /> : <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold", mine ? "border-primary bg-primary text-on-primary" : "border-border-strong text-muted")}>{"ABCDE"[k]}</span>}
                      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]"><Tex subject={q.subject}>{o}</Tex></span>{!done && mine && <Lock className="size-4 shrink-0 text-primary" aria-label={x.locked} />}
                    </button>
                  );
                })}
              </div>
              {done && (
                <div className="grid gap-2 text-muted">
                  <p className="font-bold text-brand">{x.correct}: {"ABCDE"[q.answer!]}. <Tex subject={q.subject}>{q.options[q.answer!]}</Tex></p>
                  <Solution text={q.explain} subject={q.subject} label={x.explain} />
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
          <Button onClick={() => hand()} disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}{x.submit}</Button>
        </div>
      )}
    </div>
  );
}
