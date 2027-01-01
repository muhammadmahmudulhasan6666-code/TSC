import { Check, CheckCircle2, Clock, Flag, Loader2, Play, RotateCcw, SkipForward, Swords, Trophy, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { answerQuestion, getChallenge, getLeague, nextQuestion, startChallenge, startRun, type Done, type Marked, type Playing, type Versus } from "~/lib/league";
import { useLearn } from "~/components/league/learn";
import { VeiledExam } from "~/components/site/veil";
import { ShareCard } from "~/components/league/share-card";
import { shareLink } from "~/components/league/share";
import { CountUp } from "~/components/fx/count-up";
import { Button } from "~/components/ui/button";
import { Solution, Tex } from "~/components/ui/tex";
import { Card, CardBody } from "~/components/ui/card";
import { SUBJECT_LOOK } from "./league";

export const meta = () => [{ title: "Quiz Vault" }, { name: "robots", content: "noindex" }];

export default function LeaguePlay() {
  const { locale, href } = useLocale();
  const x = leagueText(locale);
  const n = (v: number) => formatNumber(v, locale);
  const { subject = "math" } = useParams();
  const vsRun = useSearchParams()[0].get("vs");
  const [vs, setVs] = useState<Versus | null>(null);
  const { me, ready } = useAuth();
  const [s, setS] = useState<Playing | Done | null>(null);
  const learn = useLearn(s?.status === "done" ? s.review.filter((r) => !r.is_correct).length : 0, s?.status === "done" ? s.review.length : 0);
  const [mark, setMark] = useState<(Marked & { pick: number | null }) | null>(null);
  const [left, setLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [school, setSchool] = useState<string | null>(null);
  const skew = useRef(0);
  const look = SUBJECT_LOOK[subject];

  useEffect(() => {
    if (me) getLeague().then((l) => setSchool(l.me?.school ?? null)).catch(() => {});
  }, [me]);
  useEffect(() => {
    if (me && vsRun) getChallenge(vsRun).then(setVs).catch(() => {});
  }, [me, vsRun]);
  const show = useCallback((r: Playing | Done) => {
    if (r.status === "playing") {
      skew.current = Date.parse(r.server_now) - Date.now();
      setLeft(Date.parse(r.deadline) - Date.parse(r.server_now));
    } else window.scrollTo({ top: 0 });
    setMark(null);
    setS(r);
  }, []);
  const go = useCallback(
    async (f: () => Promise<Playing | Done>) => {
      setBusy(true);
      try {
        show(await f());
      } catch (e) {
        const code = (e as { code?: string }).code;
        toast.error(code === "TS404" ? x.noQuestions : code === "TS429" ? x.enough : (e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [show, x],
  );
  const playing = s?.status === "playing" ? s : null;
  const answer = useCallback(
    async (pick: number | null) => {
      if (!playing || mark || busy) return;
      setBusy(true);
      try {
        const m = await answerQuestion(playing.run, playing.index, pick);
        if (m.stale) show(await nextQuestion(playing.run));
        else setMark({ ...m, pick });
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [playing, mark, busy, show],
  );
  const timeUp = useRef(answer);
  timeUp.current = answer;
  useEffect(() => {
    if (!playing || mark) return;
    let sent = false;
    const id = setInterval(() => {
      const ms = Date.parse(playing.deadline) - (Date.now() + skew.current);
      setLeft(Math.max(0, ms));
      if (ms <= 0 && !sent) {
        sent = true;
        timeUp.current(null);
      }
    }, 200);
    return () => clearInterval(id);
  }, [playing, mark]);

  // Leaving the page in the middle of a question is noted; the board wants a fair race.
  const run = playing && !mark ? playing.run : null;
  useEffect(() => {
    if (!run) return;
    const seen = () => {
      if (document.visibilityState === "hidden") call("league_away", { _run: run }).catch(() => {});
      else toast(x.stay);
    };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [run, x]);

  const name = x.subjects[subject]?.[0] ?? x.name;
  if (!me) return ready ? <VeiledExam name={name} /> : <div className="min-h-[60svh]" aria-busy="true" />;

  if (!s) {
    const Icon = look?.icon ?? Trophy;
    return (
      <div className="container-page grid min-h-[70svh] max-w-lg place-items-center py-10">
        <Card tint={look?.tint ?? "gold"} className="w-full">
          <CardBody className="grid justify-items-center gap-4 py-10 text-center">
            <span className="grid size-20 place-items-center rounded-[26px] bg-[var(--chip)] text-[var(--accent)]">
              <Icon className="size-10" aria-hidden />
            </span>
            <h1 className="text-3xl">{name}</h1>
            <p className="text-lg font-bold">{vs ? (vs.mine ? x.vsOwn : x.vsIntro(vs.name ?? x.vsFriend)) : x.ready}</p>
            {vs && !vs.mine && <p className="tabular text-primary font-bold">{x.vsBody(n(vs.score))}</p>}
            <p className="max-w-sm text-muted">{x.readyBody}</p>
            <Button size="lg" disabled={busy} onClick={() => go(() => (vs && !vs.mine ? startChallenge(vs.run) : startRun(subject)))}>
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}
              {x.start}
            </Button>
            <Link to={href("/league")} className="text-sm font-bold text-muted hover:text-text">{x.name}</Link>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (s.status === "done") {
    const text = s.score > 0 ? x.challengeText(name, n(s.score)) : x.challengeZero(name), path = href(`/league/play/${subject}?vs=${s.run}`);
    return (
      <div className="container-page grid max-w-2xl grid-cols-1 gap-6 pb-28 pt-8 [&>*]:min-w-0">
        <Card tint="gold">
          <CardBody className="grid justify-items-center gap-4 py-8 text-center">
            <Trophy className="size-14 text-gold" aria-hidden />
            <h1 className="text-3xl">{s.correct >= 8 ? x.doneGreat : x.done}</h1>
            <p className="tabular text-6xl font-bold text-primary"><CountUp value={s.score} locale={locale} /></p>
            <p className="text-muted">
              {x.points} · {n(s.correct)}/{n(s.total)} {x.correct}
            </p>
            <span className={cn("rounded-full px-3 py-1 text-sm font-bold", s.counted ? "bg-brand-soft text-brand" : "bg-text/6 text-muted")}>{s.held ? x.held : s.counted ? x.counted : x.practiceRun}</span>
            {s.vs && (
              <p className="grid gap-0.5 rounded-2xl bg-surface/70 px-5 py-3">
                <b className="text-xl text-brand">{s.score > s.vs.score ? x.vsWon : s.score < s.vs.score ? x.vsLost : x.vsTie}</b>
                <span className="tabular text-sm text-muted">{x.you} {n(s.score)} · {s.vs.name ?? x.vsFriend} {n(s.vs.score)}</span>
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <Button disabled={busy} onClick={() => go(() => startRun(subject))}>
                <RotateCcw aria-hidden />
                {x.again}
              </Button>
              <Button asChild variant="secondary">
                <Link to={href("/league#board")}>
                  <Trophy aria-hidden />
                  {x.board}
                </Link>
              </Button>
              <Button variant="secondary" onClick={() => shareLink(text, path)}>
                <Swords aria-hidden />
                {x.challenge}
              </Button>
              <ShareCard label={x.card} text={text} path={path} card={() => ({ title: `Quiz Vault · ${name}`, name: me.fullName ?? x.private, school, score: n(s.score), of: x.points, part: s.correct / s.total, line: x.cardLine(n(s.correct), n(s.total)), foot: x.cardFoot })} />
            </div>
          </CardBody>
        </Card>
        {learn.head}
        <ol className="grid gap-3">
          {s.review.map((r) => (learn.only && r.is_correct ? null :
            <li key={r.q_index} className="glass grid gap-2 rounded-2xl p-4">
              <p className="flex items-start gap-2 font-bold">
                {r.is_correct ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> : <X className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />}
                <span className="min-w-0 whitespace-pre-line [overflow-wrap:anywhere]">{r.q}</span>
              </p>
              {!r.is_correct && r.selected !== null && <p className="text-sm text-muted">{locale === "bn" ? "তুমি দিয়েছিলে" : "You chose"}: <span className="text-danger line-through">{r.options[r.selected]}</span></p>}
              <p className="text-sm">
                {x.answerIs}: <b className="text-brand">{r.options[r.answer]}</b>
              </p>
              {r.explain && <p className="whitespace-pre-line text-sm text-muted">{r.explain}</p>}
              <button type="button" onClick={() => call("league_report", { _question: r.id }).then(() => toast.success(x.reported)).catch(() => {})} className="inline-flex min-h-9 items-center gap-1.5 justify-self-start text-xs font-bold text-muted hover:text-text">
                <Flag className="size-3.5" aria-hidden />
                {x.report}
              </button>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  const secs = Math.ceil(left / 1000);
  return (
    <div onCopy={(e) => e.preventDefault()} onContextMenu={(e) => e.preventDefault()} className="container-page grid max-w-2xl select-none grid-cols-1 content-start gap-4 pb-32 pt-6 sm:pt-10 [&>*]:min-w-0">
      <div className="flex items-center justify-between gap-3">
        <span className="min-w-0 truncate font-bold">
          {name} · {n(s.index + 1)}/{n(s.total)}
        </span>
        <span className={cn("tabular inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-lg font-bold", secs <= 10 && !mark ? "bg-danger text-white" : "bg-primary/10 text-primary")} role="timer">
          <Clock className="size-4" aria-hidden />
          {n(secs)}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-text/8">
        <div className={cn("h-full rounded-full transition-[width] duration-200 ease-linear", secs <= 10 ? "bg-danger" : "bg-[image:var(--grad-primary)]")} style={{ width: `${(left / (s.seconds * 1000)) * 100}%` }} />
      </div>
      <Card tint={look?.tint}>
        <CardBody>
          {(s.topic || s.year) && <p className="mb-2 text-xs font-bold text-muted">{[s.topic, s.year].filter(Boolean).join(" · ")}</p>}
          <h1 className="whitespace-pre-line text-xl leading-relaxed [overflow-wrap:anywhere] sm:text-2xl"><Tex subject={subject}>{s.q}</Tex></h1>
        </CardBody>
      </Card>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {s.options.map((o, i) => {
          const good = mark?.answer === i, bad = mark && mark.pick === i && !good;
          return (
            <button
              key={i}
              type="button"
              disabled={busy || !!mark}
              onClick={() => answer(i)}
              className={cn(
                "flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-bold transition-all active:scale-[0.98]",
                good ? "border-brand bg-brand-soft text-brand" : bad ? "border-primary bg-primary/10 text-primary" : mark ? "border-border bg-surface/60 opacity-60" : "border-border-strong bg-surface hover:border-primary",
              )}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-text/7 text-sm">{good ? <Check className="size-4" aria-hidden /> : bad ? <X className="size-4" aria-hidden /> : "ABCDE"[i]}</span>
              <span className="min-w-0 [overflow-wrap:anywhere]"><Tex subject={subject}>{o}</Tex></span>
            </button>
          );
        })}
      </div>
      {!mark && (
        <Button variant="secondary" className="justify-self-center" disabled={busy} onClick={() => answer(null)}>
          <SkipForward aria-hidden />
          {x.skip}
        </Button>
      )}
      {mark && (
        <div className="glass glass-strong sticky bottom-3 z-20 grid max-h-[55svh] gap-3 overflow-y-auto rounded-2xl p-4 shadow-[var(--shadow-lift)]" role="status">
          <p className={cn("text-lg font-bold", mark.correct ? "text-brand" : "text-text")}>
            {mark.correct ? x.right : mark.pick === null && left <= 0 ? x.late : x.wrong}
            {mark.points !== 0 && <span className={cn("tabular ml-2 rounded-full px-2.5 py-0.5 text-base", mark.points > 0 ? "bg-brand-soft" : "bg-primary/10 text-primary")}>{mark.points > 0 ? "+" : "−"}{n(Math.abs(mark.points))}</span>}
          </p>
          <Solution text={mark.explain} subject={subject} label={locale === "bn" ? "ব্যাখ্যাসহ সমাধান" : "Worked solution"} />
          <Button block autoFocus disabled={busy} onClick={() => go(() => nextQuestion(s.run))}>
            {mark.done ? x.finish : x.next}
          </Button>
        </div>
      )}
    </div>
  );
}
