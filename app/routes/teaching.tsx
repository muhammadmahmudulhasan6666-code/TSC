import { ArrowDown, ArrowUp, BadgeCheck, Eye, FileUp, GraduationCap, Loader2, Pencil, Plus, Send, Trash2, Wallet, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { teachText } from "~/content/courses";
import { SUBJECTS } from "~/data/education";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { rpc } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { findContact } from "~/lib/contact-guard";
import { type LessonKind, type TeachCourse, type TeachLesson, chapters, uploadVideo } from "~/lib/courses";
import { formatNumber, formatTaka } from "~/lib/format";
import { uploadFile } from "~/lib/upload";
import { FormError, TextField } from "~/components/auth/parts";
import { useSubject } from "~/components/courses/card";
import { Reveal } from "~/components/fx/reveal";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";

export const meta = () => [{ title: "Courses I teach | TSC" }, { name: "robots", content: "noindex" }];

const area = "w-full rounded-[14px] border border-border-strong bg-surface/80 p-3";
const TONE: Record<string, string> = { live: "bg-brand-soft text-brand", rejected: "bg-danger/10 text-danger" };
export const Badge = ({ s, children }: { s: string; children: React.ReactNode }) => <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", TONE[s] ?? "bg-gold-soft text-gold-text")}>{children}</span>;

type Draft = { id: string; title: string; about: string; goals_text: string; subject: string; level: string; price_bdt: string };
const blank: Draft = { id: "", title: "", about: "", goals_text: "", subject: "", level: "", price_bdt: "500" };

function CourseForm({ d, share, live, onDone, onClose }: { d: Draft; share: number; live: boolean; onDone: () => void; onClose: () => void }) {
  const { locale } = useLocale(), x = teachText(locale), L = useOptions(), [f, setF] = useState(d), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const price = Number(f.price_bdt), good = f.price_bdt !== "" && (price === 0 || (price >= 100 && price <= 5000));
  async function save() {
    if (!f.title.trim() || !f.about.trim() || !f.subject || !f.level.trim()) return setError(x.errFill);
    if (!good) return setError(x.errPrice);
    if (findContact(`${f.title} ${f.about} ${f.goals_text}`)) return setError(x.errContact);
    setBusy(true);
    const { error: e } = await rpc("course_save", { _p: { ...f, price_bdt: Math.round(price / 10) * 10 } });
    setBusy(false);
    if (e) return setError(e.message.includes("contact") ? x.errContact : x.err);
    toast.success(live ? x.savedWait : x.saved);
    onDone();
  }
  return (
    <Card tint="violet"><CardBody className="grid gap-5">
      <TextField label={x.name} value={f.title} placeholder={x.nameHint} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} />
      <Field label={x.subject}><Chips options={L(SUBJECTS)} value={f.subject || undefined} onChange={(v) => setF({ ...f, subject: v ?? "" })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={x.level} value={f.level} placeholder="HSC / Admission" maxLength={60} onChange={(e) => setF({ ...f, level: e.target.value })} />
        <div className="grid gap-1"><TextField label={x.price} type="number" min={0} max={5000} step={10} value={f.price_bdt} onChange={(e) => setF({ ...f, price_bdt: e.target.value })} /><p className="text-sm text-muted">{good && price > 0 ? <b className="text-brand">{x.youGet(formatTaka(Math.round((price * share) / 100), locale))}</b> : x.priceHint}</p></div>
      </div>
      <Field label={x.about}><textarea rows={5} maxLength={3000} className={area} value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
      <Field label={x.goals}><textarea rows={4} maxLength={1500} className={area} value={f.goals_text} onChange={(e) => setF({ ...f, goals_text: e.target.value })} /></Field>
      <FormError>{error}</FormError>
      <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>{x.cancel}</Button><Button className="flex-1" onClick={save} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.save}</Button></div>
    </CardBody></Card>
  );
}

function LessonForm({ course, old, onDone, onClose }: { course: TeachCourse; old: TeachLesson | null; onDone: () => void; onClose: () => void }) {
  const { locale } = useLocale(), x = teachText(locale), n = (v: number) => formatNumber(v, locale), pick = useRef<HTMLInputElement>(null), stop = useRef<AbortController | null>(null);
  const [f, setF] = useState({ module: old?.module ?? course.items.at(-1)?.module ?? "", title: old?.title ?? "", kind: (old?.kind ?? "video") as LessonKind, free: old?.free ?? !course.items.length, link: "", file_key: "", seconds: old?.seconds ?? 0 });
  const [pct, setPct] = useState<number | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  async function file(v: File) {
    setError(null);
    if (v.size > (f.kind === "pdf" ? 40 : 600) * 2 ** 20) return setError(f.kind === "pdf" ? x.pdfHint : x.errBig);
    setPct(0);
    const c = (stop.current = new AbortController());
    try {
      if (f.kind === "pdf") {
        const r = await uploadFile("note", v);
        setF((o) => ({ ...o, file_key: r.key }));
      } else {
        const r = await uploadVideo(v, setPct, c.signal);
        setF((o) => ({ ...o, file_key: r.key, seconds: r.seconds }));
      }
    } catch (e) {
      const er = e as { message?: string };
      if (!c.signal.aborted) setError(er.message?.includes("room") ? x.errRoom : x.errFile);
    }
    setPct(null);
  }
  async function save() {
    const same = old?.kind === f.kind;
    if (!f.module.trim() || !f.title.trim() || (f.kind === "youtube" ? !f.link && !same : !f.file_key && !same)) return setError(x.errFill);
    if (findContact(`${f.module} ${f.title}`)) return setError(x.errContact);
    setBusy(true);
    const { error: e } = await rpc("lesson_save", { _p: { ...f, id: old?.id ?? null, course_id: course.id, free: f.kind === "youtube" || f.free } });
    setBusy(false);
    if (e) return setError(e.message.includes("YouTube") ? x.errLink : e.message.includes("contact") ? x.errContact : x.err);
    toast.success(["live", "closed"].includes(course.status) ? x.savedWait : x.saved);
    onDone();
  }
  return (
    <div className="grid gap-4 rounded-[20px] border border-primary/30 bg-surface/85 p-4 sm:p-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={x.module} value={f.module} maxLength={100} onChange={(e) => setF({ ...f, module: e.target.value })} />
        <TextField label={x.lessonName} value={f.title} maxLength={140} onChange={(e) => setF({ ...f, title: e.target.value })} />
      </div>
      <Field label={x.kind}><Chips options={(["video", "youtube", "pdf"] as const).map((k) => ({ code: k, label: x.kinds[k] }))} value={f.kind} onChange={(v) => v && pct === null && setF({ ...f, kind: v, file_key: "", link: "" })} /></Field>
      {f.kind === "youtube" ? <div className="grid gap-1"><TextField label={x.link} value={f.link} inputMode="url" onChange={(e) => setF({ ...f, link: e.target.value })} /><p className="text-sm text-muted">{x.linkHint}</p></div> : (
        <div className="grid gap-2">
          <input ref={pick} type="file" hidden accept={f.kind === "pdf" ? "application/pdf" : "video/mp4,video/webm,video/quicktime"} onChange={(e) => { const v = e.target.files?.[0]; e.target.value = ""; if (v) file(v); }} />
          {pct !== null ? (
            <div className="grid gap-2" role="status"><div className="flex items-center justify-between gap-3"><b className="tabular">{x.uploading(n(pct))}</b><Button size="sm" variant="ghost" onClick={() => stop.current?.abort()}><X aria-hidden />{x.stop}</Button></div><div className="h-2.5 overflow-hidden rounded-full bg-text/10"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.max(3, pct)}%` }} /></div></div>
          ) : <div className="flex flex-wrap items-center gap-3"><Button variant="secondary" onClick={() => pick.current?.click()}><FileUp aria-hidden />{x.file}</Button>{(f.file_key || old?.kind === f.kind) && <b className="text-sm text-brand">{x.ready}</b>}</div>}
          <p className="text-sm text-muted">{f.kind === "pdf" ? x.pdfHint : x.fileHint}</p>
        </div>
      )}
      {f.kind !== "youtube" && <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-[var(--color-primary)]" checked={f.free} onChange={(e) => setF({ ...f, free: e.target.checked })} />{x.freeLesson}</label>}
      <FormError>{error}</FormError>
      <div className="flex gap-2"><Button variant="ghost" onClick={onClose}>{x.cancel}</Button><Button className="flex-1" onClick={save} disabled={busy || pct !== null}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.save}</Button></div>
    </div>
  );
}

function One({ c, share, reload }: { c: TeachCourse; share: number; reload: () => void }) {
  const { locale, href } = useLocale(), x = teachText(locale), subject = useSubject(), n = (v: number) => formatNumber(v, locale), [edit, setEdit] = useState(false), [form, setForm] = useState<TeachLesson | "new" | null>(null), [own, setOwn] = useState(false);
  const live = ["live", "closed"].includes(c.status), ready = c.items.length >= 3 && c.items.some((l) => l.free), canSend = ["draft", "rejected"].includes(c.status);
  const run = async (fn: string, args: Record<string, unknown>, ok?: string) => {
    const { error } = await rpc(fn, args);
    if (error) toast.error(error.message.includes("paid for") ? x.soldLesson : x.err);
    else if (ok) toast.success(ok);
    reload();
  };
  const close = () => { setForm(null); setEdit(false); };
  if (edit) return <CourseForm share={share} live={live} onClose={close} onDone={() => { close(); reload(); }} d={{ id: c.id, title: c.title, about: c.about, goals_text: c.goals_text ?? "", subject: c.subject, level: c.level, price_bdt: String(c.price_bdt), ...(c.changes as Partial<Draft>) }} />;
  return (
    <Card><CardBody className="grid gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0"><h2 className="text-2xl [overflow-wrap:anywhere]">{c.title}</h2><p className="text-muted">{subject(c.subject)} · {c.level} · {formatTaka(c.price_bdt, locale)}</p></div>
        <div className="flex flex-wrap gap-2">{c.changes && <Badge s="wait">{x.waits}</Badge>}<Badge s={c.status}>{x.status[c.status]}</Badge></div>
      </div>
      {c.note && <p className="rounded-2xl bg-danger/8 p-3"><b>{x.noteFrom}: </b>{c.note}</p>}
      {live && <dl className="grid grid-cols-3 gap-2 text-center">{([[x.students, n(c.students)], [x.earned, formatTaka(c.earned, locale)], [x.waiting, formatTaka(c.waiting, locale)]] as const).map(([k, v]) => <div key={k} className="rounded-2xl bg-text/5 p-3"><dd className="tabular text-xl font-bold">{v}</dd><dt className="text-xs text-muted">{k}</dt></div>)}</dl>}
      <div className="flex flex-wrap gap-2">
        {c.status !== "pending" && <Button size="sm" variant="secondary" onClick={() => setEdit(true)}><Pencil aria-hidden />{x.edit}</Button>}
        <Button size="sm" variant="ghost" asChild><Link to={href(`/courses/${c.code}`)}><Eye aria-hidden />{x.view}</Link></Button>
        {live && <Button size="sm" variant="ghost" onClick={() => run("course_submit", { _id: c.id, _close: c.status === "live" }, x.saved)}>{c.status === "live" ? x.close : x.reopen}</Button>}
      </div>
      <div className="grid gap-4">
        <h3 className="text-lg font-bold">{x.lessons} ({n(c.items.length)})</h3>
        {chapters(c.items).map(([m, list], i) => (
          <div key={i} className="grid gap-1.5"><p className="font-bold text-primary">{m}</p>
            {list.map((l) => form !== null && form !== "new" && form.id === l.id ? <LessonForm key={l.id} course={c} old={l} onClose={close} onDone={() => { close(); reload(); }} /> : (
              <div key={l.id} className="grid gap-1 rounded-2xl border border-border bg-surface/70 px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">{l.title}</span>
                  {l.free && <Badge s="live">Free</Badge>}{live && <Badge s={l.changes ? "wait" : l.status}>{l.changes ? x.waits : x.lessonStatus[l.status]}</Badge>}
                  <span className="flex">
                    {([[ArrowUp, x.up, () => run("lesson_move", { _id: l.id, _up: true })], [ArrowDown, x.down, () => run("lesson_move", { _id: l.id, _up: false })], [Pencil, x.lessonName, () => setForm(l)], [Trash2, x.remove, () => window.confirm(x.removeAsk) && run("lesson_remove", { _id: l.id })]] as const).map(([Icon, label, go]) => <button key={label} type="button" aria-label={`${label}: ${l.title}`} onClick={go} className="grid size-11 place-items-center rounded-xl text-muted hover:bg-text/5 hover:text-text"><Icon className="size-4" aria-hidden /></button>)}
                  </span>
                </div>
                {l.note && <p className="text-sm text-danger">{l.note}</p>}
              </div>
            ))}
          </div>
        ))}
        {form === "new" ? <LessonForm course={c} old={null} onClose={close} onDone={() => { close(); reload(); }} /> : <Button variant="secondary" className="justify-self-start" onClick={() => setForm("new")}><Plus aria-hidden />{x.addLesson}</Button>}
      </div>
      {canSend && (
        <div className="grid gap-3 border-t border-border pt-5">
          {!ready ? <p className="text-muted">{x.need}</p> : <label className="flex items-start gap-3 font-medium"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" checked={own} onChange={(e) => setOwn(e.target.checked)} />{x.own}</label>}
          <Button disabled={!ready || !own} onClick={() => run("course_submit", { _id: c.id, _own: true }, x.sent)}><Send aria-hidden />{x.submit}</Button>
        </div>
      )}
    </CardBody></Card>
  );
}

export default function Teaching() {
  const { locale, href } = useLocale(), x = teachText(locale), n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth();
  const [d, setD] = useState<{ verified: boolean; share_pct: number; courses: TeachCourse[] } | null>(null), [add, setAdd] = useState(false);
  const load = useCallback(() => rpc("teach_courses").then(({ data }) => data && setD(data as typeof d)), []);
  useEffect(() => {
    if (me) load();
  }, [me, load]);
  if (!d) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur" className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl sm:text-4xl">{x.title}</h1><p className="mt-2 text-lg text-muted">{x.lead(n(d.share_pct))}</p></div>
        {d.courses.length > 0 && <Button asChild variant="secondary"><Link to={href("/dashboard/selling")}><Wallet aria-hidden />{x.payouts}</Link></Button>}
      </Reveal>
      {!d.verified ? <Card tint="gold"><CardBody className="grid justify-items-center gap-4 py-12 text-center"><BadgeCheck className="size-10 text-primary" aria-hidden /><p>{x.verifyFirst}</p><Button asChild><Link to={href("/dashboard/profile")}>{x.verify}</Link></Button></CardBody></Card> : <>
        {!d.courses.length && !add && <Card tint="mint"><CardBody className="grid gap-4"><GraduationCap className="size-10 text-primary" aria-hidden /><ol className="grid gap-3 sm:grid-cols-3">{x.how.map((h, i) => <li key={h} className="flex gap-3"><b className="tabular text-2xl text-primary">{n(i + 1)}</b><span className="pt-1">{h}</span></li>)}</ol></CardBody></Card>}
        {add ? <CourseForm d={blank} share={d.share_pct} live={false} onClose={() => setAdd(false)} onDone={() => { setAdd(false); load(); }} /> : <Button className="justify-self-start" onClick={() => setAdd(true)}><Plus aria-hidden />{x.add}</Button>}
        {d.courses.map((c) => <One key={c.id} c={c} share={d.share_pct} reload={load} />)}
      </>}
    </div>
  );
}
