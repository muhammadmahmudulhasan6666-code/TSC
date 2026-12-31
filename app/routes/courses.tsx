import { ArrowRight, GraduationCap, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { courseText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { type CourseCard as C, listCourses } from "~/lib/courses";
import { CourseCard, useSubject } from "~/components/courses/card";
import { Reveal } from "~/components/fx/reveal";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";

export const meta = ({ location }: { location: { pathname: string } }) => {
  const x = courseText(location.pathname.startsWith("/en") ? "en" : "bn");
  return [{ title: x.metaTitle }, { name: "description", content: x.metaDesc }, { property: "og:title", content: x.metaTitle }, { property: "og:description", content: x.metaDesc }];
};

export default function Courses() {
  const { locale, href } = useLocale(), x = courseText(locale), subject = useSubject(), { me } = useAuth();
  const [all, setAll] = useState<C[] | null>(null), [q, setQ] = useState(""), [s, setS] = useState<string | undefined>();
  useEffect(() => {
    listCourses().then(setAll, () => setAll([]));
  }, []);
  const subjects = useMemo(() => [...new Set(all?.map((c) => c.subject))], [all]), w = q.trim().toLowerCase();
  const shown = all?.filter((c) => (!s || c.subject === s) && (!w || `${c.title} ${c.level} ${subject(c.subject)} ${c.subject} ${c.teacher.name} ${c.code}`.toLowerCase().includes(w))) ?? [];
  return (
    <div className="container-page grid grid-cols-1 gap-7 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur" className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <h1 className="text-4xl sm:text-5xl">{x.title}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{x.lead}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {me && <Button asChild variant="secondary"><Link to={href("/dashboard/courses")}>{x.mine}</Link></Button>}
          <Button asChild variant="secondary"><Link to={href("/dashboard/teaching")}><GraduationCap aria-hidden />{x.teach}</Link></Button>
        </div>
      </Reveal>
      {all === null ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>{[0, 1, 2].map((i) => <div key={i} className="glass h-80 animate-pulse rounded-[22px]" />)}</div>
      ) : !all.length ? (
        <Card tint="violet"><CardBody className="grid justify-items-center gap-4 py-14 text-center">
          <GraduationCap className="size-12 text-primary" aria-hidden />
          <h2 className="text-2xl">{x.first}</h2>
          <p className="max-w-md text-muted">{x.firstBody}</p>
          <Button asChild><Link to={href("/dashboard/teaching")}>{x.teach}<ArrowRight aria-hidden /></Link></Button>
        </CardBody></Card>
      ) : (
        <>
          <div className="grid gap-4">
            <label className="relative w-full max-w-xl"><span className="sr-only">{x.find}</span><Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.find} className="min-h-12 w-full rounded-full border border-border-strong bg-surface/85 pl-12 pr-4" /></label>
            {subjects.length > 1 && <Chips label={x.all} options={subjects.map((c) => ({ code: c, label: subject(c) }))} value={s} onChange={setS} />}
          </div>
          {shown.length ? <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{shown.map((c) => <li key={c.id} className="min-w-0"><CourseCard c={c} /></li>)}</ul> : <p className="py-16 text-center text-muted">{x.none}</p>}
        </>
      )}
    </div>
  );
}
