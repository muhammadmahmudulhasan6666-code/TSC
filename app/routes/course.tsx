import { ArrowLeft, BadgeCheck, Check, CheckCircle2, Clock, CreditCard, FileText, Loader2, Lock, Play, PlayCircle, RotateCcw, Star, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { courseText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { rpc } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { type Course, type Lesson, chapters, getCourse, length } from "~/lib/courses";
import { formatNumber, formatTaka } from "~/lib/format";
import { CourseCover } from "~/components/courses/card";
import { Reveal } from "~/components/fx/reveal";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { StarInput } from "./review-new";

export const meta = () => [{ title: "Course | TSC" }];

/** The chapters of a course; an open lesson leads to the player. */
export function LessonList({ items, code, now }: { items: Lesson[]; code: string; now?: string }) {
  const { locale, href } = useLocale(), x = courseText(locale), n = (v: number) => formatNumber(v, locale);
  return (
    <div className="grid gap-5">
      {chapters(items).map(([title, list], i) => (
        <section key={i}>
          <h3 className="mb-2 font-bold">{title}</h3>
          <ul className="grid gap-1.5">
            {list.map((l) => {
              const Icon = l.done ? CheckCircle2 : !l.open ? Lock : l.kind === "pdf" ? FileText : PlayCircle;
              const inner = (
                <>
                  <Icon className={cn("size-5 shrink-0", l.done ? "text-brand" : l.open ? "text-primary" : "text-muted")} aria-label={l.done ? x.done : l.open ? undefined : x.locked} />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{l.title}</span>
                  {l.free && !l.done && <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">{x.free}</span>}
                  {l.seconds ? <span className="tabular shrink-0 text-sm text-muted">{length(l.seconds, x.h, x.m, n)}</span> : null}
                </>
              ), base = "flex min-h-12 items-center gap-3 rounded-2xl border px-3.5 py-2";
              return (
                <li key={l.id}>
                  {l.open ? <Link to={href(`/learn/${code}?l=${l.id}`)} aria-current={now === l.id ? "true" : undefined} className={cn(base, now === l.id ? "border-primary bg-primary/8 font-bold" : "border-border bg-surface/70 hover:border-primary/50")}>{inner}</Link>
                    : <div className={cn(base, "border-border bg-surface/40 text-muted")}>{inner}</div>}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function CoursePage() {
  const { t, locale, href } = useLocale(), x = courseText(locale), n = (v: number) => formatNumber(v, locale), { code = "" } = useParams(), { me } = useAuth(), navigate = useNavigate();
  const [c, setC] = useState<Course | null | undefined>(), [busy, setBusy] = useState(false), [stars, setStars] = useState(0), [say, setSay] = useState("");
  const load = useCallback(() => getCourse(code).then(setC, () => setC(null)), [code]);
  useEffect(() => {
    load();
  }, [load, me]);
  useEffect(() => {
    if (c) document.title = `${c.title} | TSC`;
  }, [c]);
  if (c === undefined) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  if (c === null) return <div className="container-page grid justify-items-center gap-4 py-24 text-center"><p className="text-xl">{x.notFound}</p><Button asChild><Link to={href("/courses")}>{x.browse}</Link></Button></div>;
  const active = c.buy?.status === "active" || c.own, next = c.items.find((l) => l.open && !l.done) ?? c.items.find((l) => l.open), sample = c.items.find((l) => l.free), began = c.items.some((l) => l.done || l.at > 0);

  async function buy() {
    if (!me) return navigate(`${href("/login")}?next=${encodeURIComponent(href(`/courses/${code}`))}`);
    setBusy(true);
    const { data, error } = await rpc("course_buy", { _id: c!.id });
    setBusy(false);
    if (error) return toast.error(t.auth.genericError);
    const r = data as { payment_request_id?: string };
    if (r.payment_request_id) navigate(href(`/pay/${r.payment_request_id}`));
    else load();
  }
  async function giveBack() {
    if (!window.confirm(x.refundAsk)) return;
    const { error } = await rpc("course_refund", { _id: c!.buy!.id });
    if (error) toast.error(t.auth.genericError);
    else toast.success(x.refunded);
    load();
  }
  async function rate() {
    const { error } = await rpc("course_review", { _id: c!.id, _rating: stars, _comment: say });
    if (error) return toast.error(error.code === "TS422" ? t.account.errContact : t.auth.genericError);
    toast.success(x.thanks);
    setStars(0);
    load();
  }
  const cta = active ? next && <Button asChild size="lg" block><Link to={href(`/learn/${c.code}?l=${next.id}`)}><Play aria-hidden />{began ? x.goOn : x.go}</Link></Button>
    : c.buy?.status === "payment_review" ? <p className="rounded-2xl bg-gold-soft p-3 text-center font-bold text-gold-text">{x.review}</p>
    : <Button size="lg" block onClick={buy} disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <CreditCard aria-hidden />}{c.buy?.status === "awaiting_payment" ? x.pay : c.price_bdt ? x.buy(formatTaka(c.price_bdt, locale)) : x.join}</Button>;

  return (
    <div className="container-page grid grid-cols-1 gap-6 pb-28 pt-6 sm:pt-8 [&>*]:min-w-0">
      <Link to={href("/courses")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{x.browse}</Link>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start [&>*]:min-w-0">
        <div className="contents lg:grid lg:gap-6">
          <Reveal from="blur" className="grid gap-3">
            <h1 className="text-3xl leading-tight [overflow-wrap:anywhere] sm:text-5xl">{c.title}</h1>
            <p className="flex flex-wrap gap-x-4 gap-y-1.5 text-muted">
              <Link to={href(`/teachers/${c.teacher.tsc_id}`)} className="inline-flex items-center gap-1.5 font-bold text-text hover:text-primary">{c.teacher.name}<BadgeCheck className="size-4 text-brand" aria-hidden /></Link>
              <span className="inline-flex items-center gap-1.5"><PlayCircle className="size-4" aria-hidden />{x.lessons(n(c.lessons))}</span>
              {c.seconds > 0 && <span className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden />{length(c.seconds, x.h, x.m, n)}</span>}
              {c.students > 0 && <span className="inline-flex items-center gap-1.5"><Users className="size-4" aria-hidden />{x.students(n(c.students))}</span>}
              {c.rating && <span className="inline-flex items-center gap-1.5"><Star className="size-4 fill-gold text-gold" aria-hidden />{n(c.rating)} ({n(c.reviews)})</span>}
            </p>
          </Reveal>
          <div className="order-3 grid gap-6 lg:order-none">
            {c.goals.length > 0 && <Card tint="mint"><CardBody className="grid gap-3"><h2 className="text-2xl">{x.learn}</h2><ul className="grid gap-2 sm:grid-cols-2">{c.goals.map((g) => <li key={g} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden />{g}</li>)}</ul></CardBody></Card>}
            <section className="grid gap-3"><h2 className="text-2xl">{x.content}</h2><LessonList items={c.items} code={c.code} /></section>
            <section className="grid gap-3"><h2 className="text-2xl">{x.about}</h2><p className="whitespace-pre-line text-lg leading-relaxed [overflow-wrap:anywhere]">{c.about}</p></section>
            {(c.comments.length > 0 || c.buy?.status === "active") && (
              <section className="grid gap-3">
                <h2 className="text-2xl">{x.reviews}</h2>
                {c.buy?.status === "active" && !c.comments.some((r) => r.mine) && (
                  <Card><CardBody className="grid gap-3">
                    <b>{x.rate}</b>
                    <StarInput value={stars} onChange={setStars} label={x.rate} />
                    {stars > 0 && <><textarea rows={3} maxLength={600} value={say} onChange={(e) => setSay(e.target.value)} placeholder={x.comment} aria-label={x.comment} className="w-full rounded-[14px] border border-border-strong bg-surface/80 p-3" /><Button className="justify-self-start" onClick={rate}>{x.rateSend}</Button></>}
                  </CardBody></Card>
                )}
                {c.comments.map((r, i) => <Card key={i}><CardBody className="grid gap-1"><p className="flex items-center gap-2 font-bold">{r.name}<span className="inline-flex items-center gap-1 text-sm"><Star className="size-4 fill-gold text-gold" aria-hidden />{n(r.rating)}</span></p>{r.comment && <p>{r.comment}</p>}</CardBody></Card>)}
              </section>
            )}
          </div>
        </div>
        <Card tint="violet" className="order-2 lg:sticky lg:top-24">
          <CourseCover c={c}>{sample && !active && <Link to={href(`/learn/${c.code}?l=${sample.id}`)} aria-label={x.watchFree} className="absolute inset-0 grid place-items-end p-5 bg-black/0 transition-colors hover:bg-black/15"><span className="mt-16 grid size-16 place-items-center rounded-full bg-white text-primary shadow-lg"><Play className="size-7 fill-current" aria-hidden /></span></Link>}</CourseCover>
          <CardBody className="grid gap-4">
            {!active && <p className="tabular text-4xl font-bold">{c.price_bdt ? formatTaka(c.price_bdt, locale) : x.free}</p>}
            {cta}
            {!active && sample && <Button asChild variant="secondary" block><Link to={href(`/learn/${c.code}?l=${sample.id}`)}><PlayCircle aria-hidden />{x.watchFree}</Link></Button>}
            <ul className="grid gap-2 text-sm">{x.promise.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{p}</li>)}</ul>
            {c.price_bdt > 0 && !c.own && (!active || c.buy?.can_refund) && <p className="text-sm text-muted">{x.back(n(c.back_days))}</p>}
            {c.buy?.can_refund && <Button variant="ghost" size="sm" onClick={giveBack}><RotateCcw aria-hidden />{x.refund}</Button>}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
