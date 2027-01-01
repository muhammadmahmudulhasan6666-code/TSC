import { Camera, Check, Settings2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { AdminPage, Spinner, Stats, act, rpc } from "~/components/admin/kit";
import { Written } from "~/components/solve/answer";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSCI Solve: TSC Admin" }, { name: "robots", content: "noindex" }];

interface Data { today: number; week: number; failed: number; plans: number; free: number; paid: number; all: number; seats: number; bad: { id: string; subject: string; question: string; final?: string; by: string | null; at: string }[] }

/** How much TSCI Solve is used, and the answers students called wrong. Photos and everything else stay the student's own. */
export default function AdminSolve() {
  const { locale, href } = useLocale();
  const bn = locale === "bn", say = (a: string, b: string) => (bn ? a : b), n = (v: number) => formatNumber(v, locale), names = leagueText(locale).subjects;
  const [d, setD] = useState<Data | null>(null);
  const load = useCallback(() => rpc<Data>("admin_solves").then(setD).catch(() => {}), []);
  useEffect(() => void load(), [load]);
  return (
    <AdminPage title="TSCI Solve" actions={<Button asChild size="sm" variant="secondary"><Link to={href("/admin/settings")}><Settings2 aria-hidden />{say("সীমা বদলান", "Change the limits")}</Link></Button>}>
      {!d ? <Spinner /> : (
        <>
          <Stats items={[
            [say("আজ সমাধান", "Solved today"), `${n(d.today)} / ${n(d.all)}`, d.today >= d.all],
            [say("৭ দিনে", "In 7 days"), n(d.week)],
            [say("৭ দিনে পারেনি", "Not solved, 7 days"), n(d.failed), d.failed > d.week / 4 && d.failed > 3],
            [say("Premium চালু", "Premium now"), `${n(d.plans)} / ${n(d.seats)}`, d.plans >= d.seats],
          ]} />
          <p className="max-w-2xl text-muted">{say(`এখন সীমা: free-তে দিনে ${n(d.free)}টা, Premium-এ দিনে ${n(d.paid)}টা, পুরো site-এ দিনে ${n(d.all)}টা। Cloudflare-এর free plan-এ এর বেশি নিরাপদ না।`, `Limits now: ${d.free} a day free, ${d.paid} a day with Premium, ${d.all} a day for the whole site. More than that isn't safe on Cloudflare's free plan.`)}</p>
          <h2 className="text-xl font-bold">{say("Student যেগুলোকে ভুল বলেছে", "Called wrong by students")}</h2>
          {d.bad.length === 0 ? (
            <Card><CardBody className="grid justify-items-center gap-3 py-12 text-center text-muted"><Camera className="size-10 text-brand" aria-hidden />{say("কেউ কোনো সমাধান ভুল বলে জানায়নি।", "Nobody has reported a wrong solution.")}</CardBody></Card>
          ) : (
            <ul className="grid gap-3">
              {d.bad.map((r) => (
                <li key={r.id}><Card><CardBody className="grid gap-3">
                  <p className="text-sm text-muted">{names[r.subject]?.[1] ?? say("অন্য বিষয়", "Other")} · {r.by ?? "–"} · {formatDate(r.at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
                  <div className="font-bold"><Written text={r.question} subject={r.subject} /></div>
                  {r.final && <div className="rounded-2xl bg-text/5 p-3"><p className="text-xs font-bold text-muted">{say("TSCI-র উত্তর", "TSCI's answer")}</p><Written text={r.final} subject={r.subject} /></div>}
                  <Button size="sm" variant="secondary" className="justify-self-start" onClick={() => void act(() => rpc("admin_solve_seen", { _id: r.id }), say("হয়ে গেছে", "Done")).then(() => void load())}><Check aria-hidden />{say("দেখেছি", "Seen")}</Button>
                </CardBody></Card></li>
              ))}
            </ul>
          )}
        </>
      )}
    </AdminPage>
  );
}
