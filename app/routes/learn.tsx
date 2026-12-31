import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileText, Loader2, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { courseText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { type Course, type Lesson, getCourse, lessonUrl, openLesson, saveProgress } from "~/lib/courses";
import { formatNumber } from "~/lib/format";
import { CoursePlayer, YouTube } from "~/components/courses/player";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { LessonList } from "./course";

export const meta = () => [{ title: "Course | TSC" }, { name: "robots", content: "noindex" }];

export default function Learn() {
  const { t, locale, href } = useLocale(), x = courseText(locale), n = (v: number) => formatNumber(v, locale), { code = "" } = useParams(), [q] = useSearchParams(), { me, ready } = useAuth(), navigate = useNavigate(), id = q.get("l");
  const [c, setC] = useState<Course | null | undefined>(), [open, setOpen] = useState<(Lesson & { stamp: string }) | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (ready) getCourse(code).then(setC, () => setC(null));
  }, [code, me, ready]);
  const at = c ? Math.max(0, c.items.findIndex((l) => l.id === id)) : 0, l = c?.items[at];
  const lid = l?.id, can = !!me && !!l?.open;
  useEffect(() => {
    setOpen(null);
    if (lid && can) openLesson(lid).then(setOpen, () => toast.error(t.auth.genericError));
  }, [lid, can, t]);
  if (c === undefined) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  if (!c || !l) return <div className="container-page grid justify-items-center gap-4 py-24 text-center"><p className="text-xl">{x.notFound}</p><Button asChild><Link to={href("/courses")}>{x.browse}</Link></Button></div>;
  const prev = c.items[at - 1], next = c.items[at + 1], done = c.items.filter((v) => v.done).length, track = !!open && !c.own;
  const to = (v: Lesson) => href(`/learn/${c.code}?l=${v.id}`);
  const mark = (seconds: number, end: boolean) => {
    if (!track) return;
    saveProgress(l.id, seconds, end).catch(() => {});
    if (end && !l.done) setC({ ...c, items: c.items.map((v) => (v.id === l.id ? { ...v, done: true } : v)) });
  };
  async function pdf() {
    const w = window.open("", "_blank");
    setBusy(true);
    try {
      const r = await fetch(lessonUrl(l!.id));
      if (!r.ok) throw r;
      const u = URL.createObjectURL(await r.blob());
      if (w) w.location.href = u;
      else window.location.href = u;
      mark(0, true);
    } catch {
      w?.close();
      toast.error(t.auth.genericError);
    }
    setBusy(false);
  }
  return (
    <div className="container-page grid grid-cols-1 gap-5 pb-28 pt-5 lg:grid-cols-[1fr_360px] lg:items-start [&>*]:min-w-0">
      <div className="grid gap-4">
        <Link to={href(`/courses/${c.code}`)} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4 shrink-0" aria-hidden /><span className="line-clamp-1">{c.title}</span></Link>
        {!l.open || !me ? (
          <div className="grid aspect-video place-content-center justify-items-center gap-3 rounded-[22px] bg-linear-to-br from-slate-800 to-slate-950 p-6 text-center text-white">
            <Lock className="size-9" aria-hidden /><p>{l.open ? x.login : x.lockedBody}</p>
            <Button asChild><Link to={l.open ? `${href("/login")}?next=${encodeURIComponent(to(l))}` : href(`/courses/${c.code}`)}>{l.open ? t.nav.login : x.toCourse}</Link></Button>
          </div>
        ) : !open || open.id !== l.id ? <div className="grid aspect-video place-items-center rounded-[22px] bg-black text-white"><Loader2 className="size-9 animate-spin" aria-hidden /></div>
          : l.kind === "youtube" ? <YouTube id={open.video_id!} title={l.title} />
          : l.kind === "pdf" ? <Card tint="gold"><CardBody className="grid justify-items-center gap-3 py-12 text-center"><FileText className="size-12 text-primary" aria-hidden /><p className="text-muted">{x.pdfBody}</p><Button size="lg" onClick={pdf} disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <FileText aria-hidden />}{x.openPdf}</Button></CardBody></Card>
          : <CoursePlayer key={l.id} id={l.id} stamp={open.stamp} start={open.at} onTime={mark} onEnd={() => next?.open && navigate(to(next))} />}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0"><p className="text-sm font-bold text-primary">{l.module}</p><h1 className="text-2xl [overflow-wrap:anywhere] sm:text-3xl">{l.title}</h1></div>
          {track && (l.done ? <span className="inline-flex min-h-11 items-center gap-1.5 font-bold text-brand"><CheckCircle2 className="size-5" aria-hidden />{x.done}</span> : l.kind !== "pdf" && <Button variant="secondary" onClick={() => mark(open?.at ?? 0, true)}><Check aria-hidden />{x.markDone}</Button>)}
        </div>
        <div className="flex justify-between gap-3">
          {prev ? <Button asChild variant="ghost"><Link to={to(prev)}><ArrowLeft aria-hidden />{x.prev}</Link></Button> : <span />}
          {next ? <Button asChild variant={l.done ? "primary" : "secondary"}><Link to={to(next)}>{x.next}<ArrowRight aria-hidden /></Link></Button> : done === c.items.length && <b className="text-brand">{x.finished}</b>}
        </div>
      </div>
      <Card className="lg:sticky lg:top-24 lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto"><CardBody className="grid gap-4">
        <div className="grid gap-2"><b>{x.progress(n(done), n(c.items.length))}</b><div className="h-2 overflow-hidden rounded-full bg-text/10"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${(done / c.items.length) * 100}%` }} /></div></div>
        <LessonList items={c.items} code={c.code} now={l.id} />
      </CardBody></Card>
    </div>
  );
}
