import { Check, Eye, FileText, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { teachText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { type TeachCourse, type TeachLesson, chapters, lessonUrl } from "~/lib/courses";
import { formatNumber, formatTaka } from "~/lib/format";
import { AdminPage, Spinner, Stats, Tabs, act, rpc, useTab } from "~/components/admin/kit";
import { useSubject } from "~/components/courses/card";
import { CoursePlayer, YouTube } from "~/components/courses/player";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Badge } from "./teaching";

export const meta = () => [{ title: "Course: TSC Admin" }, { name: "robots", content: "noindex" }];

type Data = { used_bytes: number; room_bytes: number; sold_bdt: number; tsc_bdt: number; courses: TeachCourse[] };
const waits = (l: TeachLesson) => l.status === "pending" || !!l.changes;
const work = (c: TeachCourse) => c.status === "pending" || !!c.changes || (["live", "closed"].includes(c.status) && c.items.some(waits));

/** Every lesson can be watched here before anyone else sees it. */
export default function AdminCourses() {
  const { locale, href } = useLocale(), x = teachText(locale), subject = useSubject(), n = (v: number) => formatNumber(v, locale), [d, setD] = useState<Data | null>(null), [tab, setTab] = useTab(["queue", "live", "all"] as const, "queue"), [see, setSee] = useState<string | null>(null);
  const load = useCallback(() => rpc<Data>("admin_courses").then(setD), []);
  useEffect(() => {
    load();
  }, [load]);
  if (!d) return <AdminPage title={x.admin}><Spinner /></AdminPage>;
  const run = (fn: string, id: string, ok: boolean) => {
    const why = ok ? null : window.prompt(x.why);
    if (ok || why?.trim()) act(() => rpc(fn, { _id: id, _ok: ok, _note: why }), x.checked).then(load);
  };
  const Pair = ({ fn, id }: { fn: string; id: string }) => <span className="flex gap-2"><Button size="sm" onClick={() => run(fn, id, true)}><Check aria-hidden />{x.yes}</Button><Button size="sm" variant="secondary" onClick={() => run(fn, id, false)}><X aria-hidden />{x.no}</Button></span>;
  const label: Record<string, string> = { title: x.name, about: x.about, goals_text: x.goals, subject: x.subject, level: x.level, price_bdt: x.price };
  const rows = d.courses.filter((c) => tab === "all" || (tab === "live" ? c.status === "live" : work(c)));
  return (
    <AdminPage title={x.admin}>
      <Stats items={[[x.sold, formatTaka(d.sold_bdt, locale)], [x.tsc, formatTaka(d.tsc_bdt, locale)], [x.used, `${n(Math.round((d.used_bytes / 2 ** 30) * 10) / 10)} / ${n(d.room_bytes / 2 ** 30)} GB`, d.used_bytes > d.room_bytes * 0.8]]} />
      <Tabs value={tab} onChange={setTab} items={[["queue", x.queue, d.courses.filter(work).length], ["live", "Live", d.courses.filter((c) => c.status === "live").length], ["all", x.all, d.courses.length]]} />
      {!rows.length && <Card><CardBody className="py-10 text-center text-muted">{x.empty}</CardBody></Card>}
      {rows.map((c) => (
        <Card key={c.id}><CardBody className="grid gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><Link to={href(`/courses/${c.code}`)} className="text-xl font-bold hover:underline">{c.title}</Link><p className="text-muted"><Link className="font-bold hover:underline" to={href(`/admin/teachers/${c.teacher.tsc_id}`)}>{c.teacher.name} ({c.teacher.tsc_id})</Link> · {subject(c.subject)} · {c.level} · {formatTaka(c.price_bdt, locale)} · {x.students} {n(c.students)}</p></div>
            <span className="flex flex-wrap items-center gap-2"><Badge s={c.status}>{x.status[c.status]}</Badge>{(c.status === "pending" || c.changes) && <Pair fn="admin_course_review" id={c.id} />}</span>
          </div>
          {c.changes && <dl className="grid gap-2 rounded-2xl bg-gold-soft p-3">{Object.entries(c.changes).map(([k, v]) => <div key={k} className="grid gap-1"><dt className="text-sm font-bold">{label[k] ?? k}</dt><dd className="whitespace-pre-line [overflow-wrap:anywhere]"><span className="text-muted line-through">{String(c[k as keyof TeachCourse] ?? "")}</span><br /><b>{String(v ?? "")}</b></dd></div>)}</dl>}
          {c.status === "pending" && <p className="whitespace-pre-line [overflow-wrap:anywhere]">{c.about}</p>}
          {chapters(c.items).map(([m, list], i) => (
            <div key={i} className="grid gap-1.5"><b>{m}</b>
              {list.map((l) => {
                const next = !!l.changes?.new_file, yt = l.changes?.video_id ?? l.video_id, on = see === l.id;
                return (
                  <div key={l.id} className="grid gap-2 rounded-2xl border border-border bg-surface/70 px-3.5 py-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">{l.title}{l.changes?.title && <> → <b>{l.changes.title}</b></>}</span>
                      {(l.changes?.free ?? l.free) && <Badge s="live">Free</Badge>}<Badge s={l.changes ? "wait" : l.status}>{l.changes ? x.waits : x.lessonStatus[l.status]}</Badge>
                      {l.kind === "pdf" ? <Button size="sm" variant="ghost" asChild><a href={lessonUrl(l.id, next)} target="_blank" rel="noreferrer"><FileText aria-hidden />PDF</a></Button> : <Button size="sm" variant="ghost" onClick={() => setSee(on ? null : l.id)}><Eye aria-hidden />{next ? x.newOne : x.watch}</Button>}
                      {c.status !== "pending" && waits(l) && <Pair fn="admin_lesson_review" id={l.id} />}
                    </div>
                    {on && <div className="max-w-2xl pb-2">{l.kind === "youtube" ? <YouTube id={yt!} title={l.title} /> : <CoursePlayer id={l.id} next={next} stamp="TSC Admin" />}</div>}
                  </div>
                );
              })}
            </div>
          ))}
        </CardBody></Card>
      ))}
    </AdminPage>
  );
}
