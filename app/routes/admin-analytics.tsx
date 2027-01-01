import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatNumber, formatTaka } from "~/lib/format";
import { cn } from "~/lib/cn";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Spinner, Tabs, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Analytics: TSC Admin" }, { name: "robots", content: "noindex" }];

interface A {
  days: number;
  signups: { day: string; students: number; teachers: number }[];
  revenue: { day: string; bdt: number }[];
  by_service: { service: string; bdt: number; n: number }[];
  payments: { approved: number; rejected: number; refunded: number; abandoned: number };
  funnel: { teachers: number; teachers_70: number; teachers_docs: number; teachers_verified: number };
  top_districts: { district: string; n: number }[];
  demand_subjects: { subject: string; n: number }[];
  active: number;
  notes_sold: number;
  posts: number;
}

const SERVICE: Record<string, [string, string]> = {
  contact_unlock: ["নম্বর Unlock", "Number unlock"], smart_match: ["Smart Match", "Smart Match"],
  pro_month: ["TSC Pro", "TSC Pro"], pro_6m: ["TSC Pro ৬ মাস", "TSC Pro 6 months"], pro_12m: ["TSC Pro ১২ মাস", "TSC Pro 12 months"],
  mcq_month: ["MCQ Premium ১ মাস", "MCQ Premium 1 month"], mcq_3m: ["MCQ Premium ৩ মাস", "MCQ Premium 3 months"], mcq_6m: ["MCQ Premium ৬ মাস", "MCQ Premium 6 months"], mcq_12m: ["MCQ Premium ১২ মাস", "MCQ Premium 12 months"], boost_7d: ["Boost ৭ দিন", "Boost 7 days"], boost_30d: ["Boost ৩০ দিন", "Boost 30 days"],
  mcq_full_month: ["Model Test Premium ১ মাস", "Model Test Premium 1 month"], mcq_full_3m: ["Model Test Premium ৩ মাস", "Model Test Premium 3 months"], mcq_full_6m: ["Model Test Premium ৬ মাস", "Model Test Premium 6 months"], mcq_full_12m: ["Model Test Premium ১২ মাস", "Model Test Premium 12 months"],
  solve_month: ["TSCI Solve ১ মাস", "TSCI Solve 1 month"], solve_3m: ["TSCI Solve ৩ মাস", "TSCI Solve 3 months"], solve_6m: ["TSCI Solve ৬ মাস", "TSCI Solve 6 months"], solve_12m: ["TSCI Solve ১২ মাস", "TSCI Solve 12 months"], exam_month: ["নিজের নামে পরীক্ষা", "Teacher exams"],
  companion_physics_ssc: ["Companion: Physics SSC", "Companion: Physics SSC"], companion_physics_hsc: ["Companion: Physics HSC", "Companion: Physics HSC"],
  companion_chem_ssc: ["Companion: Chemistry SSC", "Companion: Chemistry SSC"], companion_chem_hsc: ["Companion: Chemistry HSC", "Companion: Chemistry HSC"], companion_bio_ssc: ["Companion: Biology SSC", "Companion: Biology SSC"], companion_bio_hsc: ["Companion: Biology HSC", "Companion: Biology HSC"],
  portfolio_founders: ["Portfolio (Founders)", "Portfolio (founders)"], portfolio_year: ["Portfolio (১ বছর)", "Portfolio (1 year)"],
  mathsprint_junior: ["Companion: Junior", "Companion: Junior"], mathsprint_mid: ["Companion: Mid", "Companion: Mid"],
  mathsprint_senior: ["Companion: Senior", "Companion: Senior"], note_purchase: ["MyNotes বিক্রি", "MyNotes sales"],
};

function Bars({ rows, value, label, money }: { rows: { key: string; v: number; sub?: number }[]; value: string; label: (k: string) => string; money?: boolean }) {
  const { locale } = useLocale();
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <ul className="grid gap-2" aria-label={value}>
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate">{label(r.key)}</span>
          <span className="h-3 overflow-hidden rounded-full bg-text/6"><span className="block h-full rounded-full bg-[image:var(--grad-primary)]" style={{ width: `${(r.v / max) * 100}%` }} /></span>
          <span className="tabular font-bold">{money ? formatTaka(r.v, locale) : formatNumber(r.v, locale)}{r.sub != null && <span className="ml-1 font-normal text-muted">({formatNumber(r.sub, locale)})</span>}</span>
        </li>
      ))}
      {rows.length === 0 && <li className="text-sm text-muted">—</li>}
    </ul>
  );
}

/** Columns over time; stacked when two series are given. */
function Columns({ rows, a, b, money }: { rows: { day: string; a: number; b?: number }[]; a: string; b?: string; money?: boolean }) {
  const { locale } = useLocale();
  const max = Math.max(1, ...rows.map((r) => r.a + (r.b ?? 0)));
  return (
    <div>
      <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={a}>
        {rows.map((r) => (
          <div key={r.day} className="flex flex-1 flex-col justify-end" title={`${r.day}: ${money ? formatTaka(r.a, locale) : r.a}${r.b != null ? ` + ${r.b}` : ""}`}>
            {r.b != null && <div className="rounded-t-sm bg-brand" style={{ height: `${(r.b / max) * 9}rem` }} />}
            <div className={cn("bg-[image:var(--grad-primary)]", r.b ? "" : "rounded-t-sm")} style={{ height: `${(r.a / max) * 9}rem` }} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" />{a}</span>
        {b && <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-brand" />{b}</span>}
      </div>
    </div>
  );
}

export default function AdminAnalytics() {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const [days, setDays] = useState<"7" | "30" | "90" | "365">("30");
  const [a, setA] = useState<A | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setA(null);
    rpc<A>("admin_analytics", { _days: Number(days) }).then(setA).catch(() => setFailed(true));
  }, [days]);
  const sum = (xs: number[]) => xs.reduce((s, v) => s + v, 0);
  const f = a?.funnel;
  const pct = (n: number) => (f?.teachers ? Math.round((n / f.teachers) * 100) : 0);

  return (
    <AdminPage title={bn ? "হিসাব ও প্রবণতা" : "Analytics"} actions={<CsvButton name="tsc-revenue" rows={a?.by_service ?? null} />}>
      <Tabs value={days} onChange={setDays} items={[["7", bn ? "৭ দিন" : "7 days"], ["30", bn ? "৩০ দিন" : "30 days"], ["90", bn ? "৯০ দিন" : "90 days"], ["365", bn ? "১ বছর" : "1 year"]]} />
      {failed && <p className="text-muted">{bn ? "Analytics এখনো চালু হয়নি। নতুন database update চালানোর পর এখানে হিসাব দেখা যাবে।" : "Analytics isn't switched on yet; it appears once the new database update runs."}</p>}
      {!a && !failed && <Spinner />}
      {a && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {([
              [bn ? "আয়" : "Revenue", formatTaka(sum(a.revenue.map((r) => r.bdt)), locale)],
              [bn ? "নতুন user" : "New users", formatNumber(sum(a.signups.map((s) => s.students + s.teachers)), locale)],
              [bn ? "Active user" : "Active users", formatNumber(a.active, locale)],
              [bn ? "নতুন Tuition Post" : "New tuition posts", formatNumber(a.posts, locale)],
            ] as const).map(([k, v]) => (
              <div key={k} className="glass rounded-[22px] p-4">
                <dd className="tabular text-2xl font-bold">{v}</dd>
                <dt className="mt-1 text-sm text-muted">{k}</dt>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card><CardBody className="grid gap-3"><h2 className="text-lg">{bn ? "প্রতিদিন নতুন signup" : "Signups per day"}</h2>
              <Columns rows={a.signups.map((s) => ({ day: s.day, a: s.students, b: s.teachers }))} a={bn ? "Student" : "Students"} b={bn ? "Teacher" : "Teachers"} />
            </CardBody></Card>
            <Card><CardBody className="grid gap-3"><h2 className="text-lg">{bn ? "প্রতিদিনের আয়" : "Revenue per day"}</h2>
              <Columns rows={a.revenue.map((r) => ({ day: r.day, a: r.bdt }))} a={bn ? "অনুমোদিত payment" : "Approved payments"} money />
            </CardBody></Card>
            <Card><CardBody className="grid gap-3"><h2 className="text-lg">{bn ? "কোন সেবা থেকে আয়" : "Revenue by service"}</h2>
              <Bars rows={a.by_service.map((s) => ({ key: s.service, v: s.bdt, sub: s.n }))} value="service" label={(k) => SERVICE[k]?.[bn ? 0 : 1] ?? k} money />
            </CardBody></Card>
            <Card><CardBody className="grid gap-3"><h2 className="text-lg">{bn ? "Teacher-রা কোন ধাপে আটকে আছেন" : "Where teachers get stuck"}</h2>
              {f && <Bars rows={[
                { key: "all", v: f.teachers }, { key: "70", v: f.teachers_70, sub: pct(f.teachers_70) },
                { key: "docs", v: f.teachers_docs, sub: pct(f.teachers_docs) }, { key: "ok", v: f.teachers_verified, sub: pct(f.teachers_verified) },
              ]} value="funnel" label={(k) => ({ all: bn ? "Signup করেছেন" : "Signed up", "70": bn ? "Profile ৭০%+" : "Profile 70%+", docs: bn ? "Document দিয়েছেন" : "Sent documents", ok: bn ? "Verified" : "Verified" })[k] ?? k} />}
              <p className="text-xs text-muted">{bn ? "বন্ধনীতে মোট teacher-এর শতকরা হার।" : "Brackets: percent of all teachers."}</p>
            </CardBody></Card>
            <Card><CardBody className="grid gap-3"><h2 className="text-lg">{bn ? "কোন বিষয়ের teacher বেশি চাওয়া হচ্ছে" : "Most requested subjects"}</h2>
              <Bars rows={a.demand_subjects.map((s) => ({ key: s.subject, v: s.n }))} value="subjects" label={(k) => k} />
            </CardBody></Card>
            <Card><CardBody className="grid gap-3"><h2 className="text-lg">{bn ? "কোন জেলায় teacher বেশি" : "Teachers by district"}</h2>
              <Bars rows={a.top_districts.map((s) => ({ key: s.district, v: s.n }))} value="districts" label={(k) => k} />
            </CardBody></Card>
          </div>
          <Card><CardBody className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
            <span>{bn ? "অনুমোদিত payment" : "Approved"}: <b className="tabular">{formatNumber(a.payments.approved, locale)}</b></span>
            <span>{bn ? "বাতিল" : "Rejected"}: <b className="tabular">{formatNumber(a.payments.rejected, locale)}</b></span>
            <span>{bn ? "ফেরত" : "Refunded"}: <b className="tabular">{formatNumber(a.payments.refunded, locale)}</b></span>
            <span>{bn ? "শুরু করে শেষ করেননি" : "Started, not finished"}: <b className="tabular">{formatNumber(a.payments.abandoned, locale)}</b></span>
            <span>{bn ? "MyNotes বিক্রি" : "Notes sold"}: <b className="tabular">{formatNumber(a.notes_sold, locale)}</b></span>
          </CardBody></Card>
        </>
      )}
    </AdminPage>
  );
}
