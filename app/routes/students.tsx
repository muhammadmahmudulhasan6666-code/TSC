import { MapPin, School, Search, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { formatNumber } from "~/lib/format";
import { hueStyle } from "~/lib/hue";
import { classLabel, type StudentCard } from "~/lib/league";
import { Spinner, Tabs } from "~/components/admin/kit";
import { Reveal } from "~/components/fx/reveal";
import { BadgeRow } from "~/components/league/badges";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "Students | TSC" }, { name: "robots", content: "noindex" }];

export default function Students() {
  const { locale, href } = useLocale();
  const x = leagueText(locale);
  const { me } = useRequireAuth();
  const [q, setQ] = useState("");
  const [ed, setEd] = useState("all");
  const [d, setD] = useState<{ total: number; items: StudentCard[] } | null>(null);
  const [closed, setClosed] = useState(false);
  const get = (offset: number) => call<{ total: number; items: StudentCard[] }>("search_students", { _q: q, _edition: ed === "all" ? null : ed, _offset: offset });
  useEffect(() => {
    if (!me) return;
    let live = true;
    const id = setTimeout(() => get(0).then((r) => live && setD(r)).catch(() => live && setClosed(true)), q ? 250 : 0);
    return () => {
      live = false;
      clearTimeout(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, q, ed]);

  return (
    <div className="container-page grid grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl">{x.students}</h1>
        <p className="mt-2 text-muted">{x.studentsBody}</p>
      </Reveal>
      {closed ? (
        <Card tint="mint">
          <CardBody className="grid justify-items-center gap-4 py-10 text-center">
            <ShieldCheck className="size-12 text-brand" aria-hidden />
            <p className="max-w-md">{x.verifiedOnly}</p>
            <Button asChild>
              <Link to={href("/dashboard/profile")}>{x.toProfile}</Link>
            </Button>
          </CardBody>
        </Card>
      ) : (
        <>
          <label className="glass flex items-center gap-3 rounded-2xl px-4">
            <Search className="size-5 shrink-0 text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.search} aria-label={x.search} className="h-13 min-w-0 flex-1 bg-transparent text-base focus:outline-none" />
            {d && <span className="tabular text-sm font-bold text-muted">{formatNumber(d.total, locale)}</span>}
          </label>
          <Tabs value={ed} onChange={setEd} items={[["all", x.allEditions], ["3.0", "MathSprint 3.0"], ["2.0", "MathSprint 2.0"], ["1.0", "MathSprint 1.0"]]} />
          {!d ? (
            <Spinner />
          ) : d.items.length === 0 ? (
            <p className="py-12 text-center text-muted">{x.none}</p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {d.items.map((s) => (
                <Card key={s.tsc_id} tint="own" style={hueStyle(s.tsc_id)} className="lift h-full">
                  <Link to={href(`/dashboard/students/${s.tsc_id}`)} className="grid h-full content-start gap-3 p-5">
                    <span className="flex items-center gap-3">
                      <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-xl font-bold text-[var(--accent)]">{[...s.name][0]}</span>
                      <span className="min-w-0">
                        <b className="block truncate text-lg">{s.name}</b>
                        <span className="tabular text-sm text-muted">{[s.tsc_id, classLabel(s.class, locale)].filter(Boolean).join(" · ")}</span>
                      </span>
                    </span>
                    {s.school && (
                      <span className="flex items-start gap-1.5 text-sm">
                        <School className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden />
                        <span className="min-w-0 [overflow-wrap:anywhere]">{s.school}</span>
                      </span>
                    )}
                    {s.district && (
                      <span className="flex items-center gap-1.5 text-sm text-muted">
                        <MapPin className="size-4 shrink-0" aria-hidden />
                        {s.district}
                      </span>
                    )}
                    <BadgeRow badges={s.badges} max={3} />
                  </Link>
                </Card>
              ))}
            </div>
          )}
          {d && d.items.length < d.total && (
            <Button variant="secondary" className="justify-self-center" onClick={() => get(d.items.length).then((r) => setD({ total: r.total, items: [...d.items, ...r.items] }))}>
              {x.more}
            </Button>
          )}
        </>
      )}
    </div>
  );
}
