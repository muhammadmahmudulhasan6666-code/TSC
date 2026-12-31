import { CreditCard, GraduationCap, Loader2, Play, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { courseText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { type MyCourse, length } from "~/lib/courses";
import { formatNumber } from "~/lib/format";
import { CourseCover } from "~/components/courses/card";
import { Reveal } from "~/components/fx/reveal";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "My courses | TSC" }, { name: "robots", content: "noindex" }];

export default function MyCourses() {
  const { t, locale, href } = useLocale(), x = courseText(locale), n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth();
  const [list, setList] = useState<MyCourse[] | null>(null);
  useEffect(() => {
    if (me) call<MyCourse[]>("my_courses").then(setList, () => setList([]));
  }, [me]);
  const on = list?.filter((c) => c.status === "active") ?? [], took = (c: MyCourse) => x.monthBody(n(c.month.lessons), length(c.month.seconds, x.h, x.m, n));
  const report = x.report(me?.fullName ?? "TSC", on.map((c) => `${c.title}: ${c.month.lessons ? took(c) : x.monthBody(n(0), `${n(0)} ${x.m}`)}, ${x.progress(n(c.done), n(c.lessons))}`).join("\n"));
  return (
    <div className="container-page grid max-w-5xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur" className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl sm:text-4xl">{x.myTitle}</h1>
        {on.length > 0 && <Button asChild variant="secondary"><a href={`https://wa.me/?text=${encodeURIComponent(report)}`} target="_blank" rel="noopener noreferrer"><Send aria-hidden />{x.send}</a></Button>}
      </Reveal>
      {!list ? <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden /> : !list.length ? (
        <Card><CardBody className="grid justify-items-center gap-4 py-12 text-center"><GraduationCap className="size-10 text-primary" aria-hidden /><p className="text-muted">{x.myEmpty}</p><Button asChild><Link to={href("/courses")}>{x.browse}</Link></Button></CardBody></Card>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {list.map((c) => (
            <li key={c.id} className="min-w-0"><Card className="h-full">
              <CourseCover c={c} />
              <CardBody className="grid gap-3">
                {c.status === "active" ? <>
                  <div className="grid gap-1.5"><b>{x.progress(n(c.done), n(c.lessons))}</b><div className="h-2 overflow-hidden rounded-full bg-text/10"><div className="h-full rounded-full bg-brand" style={{ width: `${c.lessons ? (c.done / c.lessons) * 100 : 0}%` }} /></div></div>
                  {c.month.lessons > 0 && <p className="text-sm text-muted">{x.month}: {took(c)}</p>}
                  <Button asChild><Link to={href(`/courses/${c.code}`)}><Play aria-hidden />{c.done ? x.goOn : x.go}</Link></Button>
                </> : <Button asChild variant="secondary"><Link to={href(c.payment_request_id ? `/pay/${c.payment_request_id}` : `/courses/${c.code}`)}><CreditCard aria-hidden />{t.unlock.payNow}</Link></Button>}
              </CardBody>
            </Card></li>
          ))}
        </ul>
      )}
    </div>
  );
}
