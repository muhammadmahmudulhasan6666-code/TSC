import { CalendarPlus, CheckCircle2, Play, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { type Overview, msOverview } from "~/lib/mathsprint";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Countdown, useNow } from "./countdown";

/** The reminder a phone's own calendar gives. */
function calendar(label: string, at: string, minutes: number) {
  const f = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ""), t = Date.parse(at);
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TSC//Sprint//BN", "BEGIN:VEVENT", `UID:${f(t)}-sprint@tscmmh.bd`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(t)}`, `DTEND:${f(t + minutes * 6e4)}`, `SUMMARY:${label} | TSC`, "URL:https://tscmmh.bd/dashboard", "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", `DESCRIPTION:${label}`, "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "tsc-sprint.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** On the dashboard: the clock to the Sprint someone signed up for, and the door when it opens. Otherwise the one that takes names now. */
export function NextSprint() {
  const { locale, href } = useLocale(), bn = locale === "bn", [d, setD] = useState<Overview | null>(null), [ahead, setAhead] = useState(0), clock = useNow(1000), now = clock + ahead;
  useEffect(() => { msOverview(true).then((o) => { setD(o); if (o.now) setAhead(Date.parse(o.now) - Date.now()); }).catch(() => {}); }, []);
  if (!d || !clock) return null;
  const ends = (e: Overview["editions"][number]) => Date.parse(e.exam_at) + (e.late_start_minutes + (e.questions_per_paper * e.seconds_per_question) / 60 + 2) * 6e4;
  const list = d.editions.filter((e) => ends(e) > now).sort((a, b) => Date.parse(a.exam_at) - Date.parse(b.exam_at));
  const my = list.find((e) => d.me?.some((r) => r.edition === e.code && r.status === "registered")), open = list.find((e) => e !== my && now >= Date.parse(e.reg_opens_at) && now <= Date.parse(e.reg_closes_at)), soon = list.find((e) => now < Date.parse(e.reg_opens_at) && Date.parse(e.reg_opens_at) - now < 21 * 864e5);
  const e = my ?? open ?? soon;
  if (!e) return null;
  const start = Date.parse(e.exam_at), took = d.me?.find((r) => r.edition === e.code)?.attempt, over = took && took.status !== "in_progress", lastIn = start + e.late_start_minutes * 6e4, live = now >= start, at = formatDate(e.exam_at, locale, { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Dhaka" });
  return (
    <Card tint="gold" data-sprint={my ? (live ? "live" : "waiting") : open ? "open" : "soon"}>
      <CardBody className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="flex items-center gap-2 text-2xl"><Trophy className="size-6 text-gold-text" aria-hidden />{e.label}</h2>{e === my && <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 font-bold text-brand"><CheckCircle2 className="size-4" aria-hidden />{bn ? "নাম লেখানো আছে" : "You are in"}</span>}</div>
        {e === my ? <>
          {over ? <p className="text-lg font-bold">{bn ? "তোমার পরীক্ষা জমা হয়েছে। ফল বের হলেই জানিয়ে দেব।" : "Your paper is in. We will tell you when the results are out."}</p>
            : live && (now <= lastIn || took) ? <><p className="text-lg font-bold">{took ? (bn ? "পরীক্ষা চলছে, এখনই ফিরে যাও।" : "Your exam is running. Go back in now.") : bn ? `পরীক্ষা শুরু হয়েছে। ঢোকার সময় আর ${formatNumber(Math.max(1, Math.ceil((lastIn - now) / 6e4)), locale)} মিনিট।` : `It has started. ${Math.max(1, Math.ceil((lastIn - now) / 6e4))} minutes left to go in.`}</p><Button asChild size="lg"><Link to={href(`/mathsprint/exam/${e.code}`)}><Play aria-hidden />{bn ? "পরীক্ষায় ঢোকো" : "Enter the exam"}</Link></Button></>
            : live ? <p>{bn ? "এবার ঢোকার সময়টা পেরিয়ে গেছে। মন খারাপ কোরো না, পরের আসরে দেখা হবে।" : "The time to go in has passed. We hope to see you in the next one."}</p>
            : <><Countdown to={e.exam_at} ahead={ahead} /><p className="text-muted">{at}. {bn ? `ঢুকতে হবে ${formatNumber(e.late_start_minutes, locale)} মিনিটের মধ্যে, পরীক্ষা ${formatNumber((e.questions_per_paper * e.seconds_per_question) / 60, locale)} মিনিটের। সময় হলে এখানেই ঢোকার button আসবে।` : `Go in within ${e.late_start_minutes} minutes; the exam takes ${(e.questions_per_paper * e.seconds_per_question) / 60}. The button to enter appears here on time.`}</p>
              <div className="flex flex-wrap gap-2"><Button variant="secondary" onClick={() => calendar(e.label, e.exam_at, 25)}><CalendarPlus aria-hidden />{bn ? "Phone-এর calendar-এ রাখো" : "Add to my calendar"}</Button><Button asChild variant="secondary"><Link to={href(`/mathsprint?sprint=${e.code}`)}><Users aria-hidden />{bn ? "সহপাঠীদের ডাকো" : "Call your classmates"}</Link></Button></div></>}
        </> : <>
          <p className="text-lg">{bn ? "১০টা প্রশ্ন, ১০ মিনিট, সারা দেশের সাথে। তোমার নম্বরে নিজের স্কুল বা কলেজকে জেতাও। অংশ নেওয়া free।" : "Ten questions, ten minutes, the whole country. Win it for your school or college. Free to enter."}</p><p className="text-muted">{at}</p>
          {e === open ? <Button asChild size="lg" className="justify-self-start"><Link to={href(`/mathsprint/register/${e.code}`)}>{bn ? "নাম লেখাও" : "Sign up"}</Link></Button> : <p className="font-bold">{bn ? "Registration শুরু: " : "Registration opens: "}{formatDate(e.reg_opens_at, locale, { dateStyle: "long", timeZone: "Asia/Dhaka" })}</p>}
        </>}
      </CardBody>
    </Card>
  );
}
