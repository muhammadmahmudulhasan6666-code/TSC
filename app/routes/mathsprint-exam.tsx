import { AlertTriangle, Award, CheckCircle2, Loader2, Maximize } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { sprintName } from "~/lib/league";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatNumber } from "~/lib/format";
import { deviceId, fmtMs, msAnswer, msStart, msState, msStrike, type ExamState } from "~/lib/mathsprint";
import { privateFileUrl } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { MathSprintReview } from "~/components/mathsprint-review";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "Sprint exam | TSC" }, { name: "robots", content: "noindex" }];

const LETTERS = ["A", "B", "C", "D", "E"];

export default function MathSprintExam() {
  const { t, href, locale } = useLocale();
  const x = t.ms;
  const { me } = useRequireAuth();
  const { edition = "" } = useParams();
  const [s, setS] = useState<ExamState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [img, setImg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fs, setFs] = useState(false);
  const [left, setLeft] = useState(0);
  const offset = useRef(0); // server − client clock
  const attempt = s?.attempt_id;
  const live = s?.status === "in_progress";

  const apply = useCallback((n: ExamState) => {
    if (n.server_now) offset.current = Date.parse(n.server_now) - Date.now();
    setS(n);
  }, []);

  // Start / resume.
  useEffect(() => {
    if (!me) return;
    msStart(edition, deviceId())
      .then(apply)
      .catch((e: { code?: string }) => setError(e.code === "TS409" ? x.otherDevice : e.code === "TS423" ? x.notStarted : e.code === "TS403" ? x.loginFirst : t.auth.genericError));
  }, [me, edition, apply, x, t.auth.genericError]);

  // Load the question image (private questions come through the access-checked file API).
  useEffect(() => {
    setImg(null);
    if (!live) return;
    if (s?.image_key) privateFileUrl(s.image_key).then(setImg).catch(() => setImg(null));
    else setImg(s?.image_url ?? null);
  }, [live, s?.index, s?.image_key, s?.image_url]);

  // Countdown; on expiry ask the server for the next state.
  useEffect(() => {
    if (!live || !s?.deadline) return;
    const tick = () => {
      const ms = Date.parse(s.deadline!) - (Date.now() + offset.current);
      setLeft(Math.max(0, ms));
      if (ms < -1500 && attempt) msState(attempt).then(apply).catch(() => {});
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [live, s?.deadline, attempt, apply]);

  // Anti-cheat: tab switches and leaving fullscreen are strikes; copy/right-click are blocked and logged.
  useEffect(() => {
    if (!live || !attempt) return;
    const strike = (kind: string) =>
      msStrike(attempt, kind).then((n) => {
        apply(n);
        if (kind === "tab" || kind === "fullscreen") toast.error(x.strikeWarn);
      });
    const vis = () => document.visibilityState === "hidden" && strike("tab");
    const fsChange = () => {
      const on = !!document.fullscreenElement;
      setFs(on);
      if (!on) strike("fullscreen");
    };
    const block = (e: Event) => {
      e.preventDefault();
      msStrike(attempt, e.type);
    };
    document.addEventListener("visibilitychange", vis);
    document.addEventListener("fullscreenchange", fsChange);
    document.addEventListener("copy", block);
    document.addEventListener("contextmenu", block);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      document.removeEventListener("fullscreenchange", fsChange);
      document.removeEventListener("copy", block);
      document.removeEventListener("contextmenu", block);
    };
  }, [live, attempt, apply, x.strikeWarn]);

  async function choose(letter: string) {
    if (!s || !attempt || busy) return;
    setBusy(true);
    try {
      apply(await msAnswer(attempt, s.index!, letter));
    } finally {
      setBusy(false);
    }
  }

  const enterFs = () => document.documentElement.requestFullscreen?.().then(() => setFs(true)).catch(() => setFs(true));

  if (error) {
    return (
      <div className="container-page grid min-h-[60svh] max-w-lg place-items-center">
        <Card className="w-full">
          <CardBody className="grid justify-items-center gap-4 py-10 text-center">
            <AlertTriangle className="size-10 text-gold" aria-hidden />
            <p className="text-lg font-bold">{error}</p>
            <Button asChild variant="secondary">
              <Link to={href("/mathsprint")}>{sprintName(edition)}</Link>
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }
  if (!s) {
    return (
      <div className="grid min-h-[60svh] place-items-center text-primary">
        <Loader2 className="size-8 animate-spin" aria-hidden />
      </div>
    );
  }
  if (!live) {
    return <MathSprintReview attempt={s.attempt_id} fallback={(
      <div className="container-page grid min-h-[60svh] max-w-lg place-items-center">
        <Card tint="mint" className="w-full">
          <CardBody className="grid justify-items-center gap-4 py-10 text-center">
            <CheckCircle2 className="size-12 text-brand" aria-hidden />
            <h1 className="text-3xl">{x.doneTitle}</h1>
            <p className="text-muted">{x.doneBody}</p>
            <p className="tabular text-sm text-muted">
              {x.time}: {fmtMs(s.total_ms ?? 0)}
            </p>
            <Button asChild>
              <Link to={href("/mathsprint")}>
                <Award aria-hidden />
                {sprintName(edition)}
              </Link>
            </Button>
          </CardBody>
        </Card>
      </div>
    )} />;
  }

  const secs = Math.ceil(left / 1000);
  const pct = s.seconds ? (left / (s.seconds * 1000)) * 100 : 0;
  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-bg select-none" onCopy={(e) => e.preventDefault()}>
      <div className="mx-auto grid max-w-3xl gap-4 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-bold">
            {x.question} {formatNumber((s.index ?? 0) + 1, locale)}
            {x.of}
            {formatNumber(s.total, locale)}
          </span>
          <span className={cn("tabular rounded-full px-4 py-1.5 text-xl font-bold", secs <= 10 ? "bg-danger text-white" : "bg-primary/10 text-primary")} aria-live="polite">
            {formatNumber(secs, locale)}s
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-text/8">
          <div className={cn("h-full rounded-full transition-[width] duration-200 ease-linear", secs <= 10 ? "bg-danger" : "bg-[image:var(--grad-primary)]")} style={{ width: `${pct}%` }} />
        </div>
        {!!s.strikes && (
          <p className="rounded-2xl bg-danger/10 p-3 text-sm font-bold text-danger">
            {x.strikes}: {formatNumber(s.strikes, locale)}/৩ — {x.strikeWarn}
          </p>
        )}
        {!fs && (
          <div className="grid gap-2 rounded-2xl bg-gold-soft p-3 text-gold">
            <p className="text-sm font-bold">{x.fullscreenNeeded}</p>
            <Button size="sm" variant="secondary" className="justify-self-start" onClick={enterFs}>
              <Maximize aria-hidden />
              {x.fullscreen}
            </Button>
          </div>
        )}
        <div className="relative overflow-hidden rounded-[22px] bg-white ring-1 ring-border">
          {img ? <img src={img} alt={`${x.question} ${(s.index ?? 0) + 1}`} className="pointer-events-none w-full" draggable={false} /> : <div className="grid h-64 place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>}
          {/* Watermark: the candidate's TSC ID across the question, so leaked screenshots are traceable. */}
          <div className="pointer-events-none absolute inset-0 grid -rotate-12 grid-cols-3 place-items-center text-sm font-bold text-black/10" aria-hidden>
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i}>{me?.tscId ?? me?.email}</span>
            ))}
          </div>
        </div>
        <p className="text-sm font-bold text-muted">{x.choose}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {LETTERS.slice(0, s.num_options ?? 4).map((l) => (
            <button
              key={l}
              type="button"
              disabled={busy}
              onClick={() => choose(l)}
              className="grid min-h-16 place-items-center rounded-2xl border-2 border-border-strong bg-surface text-2xl font-bold transition-all hover:border-primary hover:bg-primary/5 active:scale-95 disabled:opacity-60"
            >
              {l}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
