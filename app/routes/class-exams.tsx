import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { classText } from "~/content/class-exam";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { leaveTeacher, myClassExams } from "~/lib/class-exam";
import { formatNumber } from "~/lib/format";
import { ExamRow } from "~/components/mcq/exam-face";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "আমার class-এর পরীক্ষা | TSC" }, { name: "robots", content: "noindex" }];

/** A student's exams from their own teachers. */
export default function ClassExams() {
  const { t, locale, href } = useLocale(), x = classText(locale), n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth(), go = useNavigate(), [d, setD] = useState<Awaited<ReturnType<typeof myClassExams>> | null>(null), [code, setCode] = useState("");
  const load = useCallback(() => myClassExams().then(setD, () => toast.error(t.auth.genericError)), [t]);
  useEffect(() => { if (me) void load(); }, [me, load]);
  if (!d) return <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-6 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <header><h1 className="text-3xl sm:text-4xl">{x.desk}</h1><p className="mt-2 text-lg text-muted">{x.deskLead}</p></header>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = code.trim().split("/").pop()!.toUpperCase(); if (c) go(href(`/exam/${encodeURIComponent(c)}`)); }}><input value={code} onChange={(e) => setCode(e.target.value)} placeholder={x.enterCode} aria-label={x.enterCode} autoCapitalize="characters" autoComplete="off" className="h-12 min-w-0 flex-1 rounded-full border border-border-strong bg-surface px-5 font-bold tracking-wider" /><Button size="lg" type="submit">{x.go}</Button></form>
      {d.exams.length ? <ul className="grid gap-3">{d.exams.map((e) => <li key={e.id}><Link to={href(e.set ? `/mcq/play/class?r=${e.set.id}` : `/exam/${e.code}`)} className="block rounded-[22px] bg-surface/90 p-4 ring-1 ring-border hover:ring-primary"><ExamRow x={e}>{e.set?.done && <b className="tabular text-xl">{n(e.set.score!)}/{n(e.n)}</b>}</ExamRow></Link></li>)}</ul> : <Card tint="violet"><CardBody className="py-10 text-center text-muted">{x.deskNone}</CardBody></Card>}
      {!!d.teachers.length && <section className="grid gap-2"><h2 className="text-xl">{x.from}</h2><ul className="grid gap-2">{d.teachers.map((v) => <li key={v.tsc_id} className="flex items-center justify-between gap-3 rounded-2xl bg-surface/80 px-4 py-2"><b className="min-w-0 truncate">{v.brand}</b><Button size="sm" variant="ghost" onClick={() => void leaveTeacher(v.tsc_id).then(() => { toast.success(x.left); return load(); })}>{x.leave}</Button></li>)}</ul></section>}
    </div>
  );
}
