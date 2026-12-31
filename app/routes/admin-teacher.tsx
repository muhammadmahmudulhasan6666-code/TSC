import { ArrowLeft, BadgeCheck, BellRing, Check, ExternalLink, Phone, RotateCcw, Star, UserCog, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { DAYS } from "~/data/education";
import { Avatar } from "~/components/teachers/teacher-card";
import { AdminPage, Spinner, act, rpc } from "~/components/admin/kit";
import { ChangeReview, Checklist, DocImage, DocViewer, type Row, Value, docState, useDocReview } from "~/components/admin/review";
import { DOC_LABEL, FIELD_LABEL } from "../../workers/core/labels";

export const meta = () => [{ title: "Teacher: TSC Admin" }, { name: "robots", content: "noindex" }];

function Box({ id, title, aside, children, hot }: { id?: string; title: string; aside?: React.ReactNode; children: React.ReactNode; hot?: boolean }) {
  return <section id={id} className="scroll-mt-24"><Card className={cn(hot && "ring-2 ring-gold/60")}><CardBody className="grid gap-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl">{title}</h2>{aside}</div>{children}</CardBody></Card></section>;
}

/** Everything about one teacher: what waits for a decision first, then all details and the history. */
export default function AdminTeacher() {
  const { t, locale, href } = useLocale();
  const bn = locale === "bn", x = t.admin;
  const { tscId = "" } = useParams();
  const [d, setD] = useState<Row | null | undefined>(undefined);
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => { rpc<Row>("admin_teacher_file", { _tsc_id: tscId }).then(setD, () => setD(null)); }, [tscId]);
  useEffect(load, [load]);
  const review = useDocReview(load);
  const back = <Link to={href("/admin/verification")} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{bn ? "সব teacher" : "All teachers"}</Link>;
  if (!d) return <AdminPage title="Teacher">{back}{d === undefined ? <Spinner /> : <p className="text-muted">{bn ? "এই ID-তে কোনো teacher নেই।" : "No teacher has this ID."}</p>}</AdminPage>;
  const p = d.teacher as Row, ok = ["verified", "active"].includes(p.verification_status);
  const set = (args: Row) => act(() => rpc("admin_set_teacher_status", { _user: p.user_id, _status: null, ...args }), x.done).then((y) => y && load());
  const person = { full_name: p.full_name, tsc_id: p.tsc_id, university: [p.university_name, p.department].filter(Boolean).join(", "), phone: p.phone_number, status: p.verification_status };
  const docs = (d.documents as Row[]).map((y) => ({ ...y, teacher: person })) as Row[], wait = docs.filter((y) => y.status === "pending");
  const media = d.media as Row[];
  const jump = (k: string) => document.getElementById(["nid", "university_id"].includes(k) ? "docs" : k === "media" ? "media" : k === "availability" ? "time" : "details")?.scrollIntoView({ behavior: "smooth" });
  const nudge = () => act(async () => { if (!(await rpc<{ sent: number }>("admin_nudge_teacher", { _keys: [p.user_id] })).sent) throw new Error(bn ? "বাকি কিছু নেই, অথবা গত ৩ দিনের মধ্যে জানানো হয়েছে।" : "Nothing is missing, or it was sent in the last 3 days."); }, bn ? "Teacher-কে জানানো হয়েছে" : "The teacher was told").then((y) => y && load());
  const day = (n: number) => DAYS.find((y) => ({ sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 })[y.code as "sun"] === n)?.[locale];
  return (
    <AdminPage title={p.full_name || p.email} hideTitle>
      {back}
      <Card tint="rose"><CardBody className="grid gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={p.full_name} url={p.profile_photo_url} size={88} />
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl [overflow-wrap:anywhere]">{p.full_name || p.email}</h1>
            <p className="text-muted [overflow-wrap:anywhere]">{[p.tsc_id, p.email].join(" · ")}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className={cn("rounded-full px-3 py-1 text-sm font-bold", docState(ok ? "verified" : p.verification_status === "rejected" ? "rejected" : "pending"))}>{t.account.verification[p.verification_status as keyof typeof t.account.verification]}</span>
              <span className="tabular text-sm font-bold text-muted">Profile {formatNumber(p.profile_completion_percentage, locale)}% · Trust {formatNumber(d.trust?.total ?? 0, locale)}</span>
              {p.phone_number && <a href={`tel:${p.phone_number}`} className="tabular inline-flex min-h-9 items-center gap-1 text-sm font-bold text-primary"><Phone className="size-4" aria-hidden />{p.phone_number}</a>}
            </div>
          </div>
        </div>
        <Checklist items={d.items} onPick={jump} />
        <div className="flex flex-wrap gap-2">
          {ok ? <Button size="sm" variant="secondary" onClick={() => window.confirm(bn ? "Verified তুলে নিলে profile আর কেউ দেখতে পাবেন না।" : "Without Verified the profile is hidden from everyone.") && set({ _status: "pending" })}><RotateCcw aria-hidden />{bn ? "Verified তুলে নিন" : "Remove Verified"}</Button>
            : <Button size="sm" onClick={() => set({ _status: "verified" })}><Check aria-hidden />{bn ? "Verified করুন" : "Make Verified"}</Button>}
          <Button size="sm" variant={p.is_tsc_certified ? "primary" : "secondary"} aria-pressed={!!p.is_tsc_certified} onClick={() => set({ _certified: !p.is_tsc_certified })}><BadgeCheck aria-hidden />{x.certified}</Button>
          <Button size="sm" variant={p.is_featured ? "primary" : "secondary"} aria-pressed={!!p.is_featured} onClick={() => set({ _featured: !p.is_featured })}><Star aria-hidden />{x.featured}</Button>
          <Button size="sm" variant="secondary" onClick={nudge}><BellRing aria-hidden />{bn ? "কী বাকি, মনে করান" : "Remind what is missing"}</Button>
          <Button size="sm" variant="secondary" asChild><Link to={href(`/teachers/${p.tsc_id}`)}><ExternalLink aria-hidden />{bn ? "সবাই যেমন দেখেন" : "As others see it"}</Link></Button>
          <Button size="sm" variant="secondary" asChild><Link to={href(`/admin/users?open=${p.user_id}`)}><UserCog aria-hidden />{bn ? "Account-এর কাজ" : "Account tools"}</Link></Button>
        </div>
      </CardBody></Card>

      {d.change && <Box title={bn ? "নতুন তথ্য, আপনার অপেক্ষায়" : "New details waiting for you"} hot><ChangeReview key={d.change.id + d.change.created_at} change={d.change} onDone={load} /></Box>}

      <Box id="docs" title="NID / University ID" hot={wait.length > 0} aside={wait.length > 1 && <span className="flex gap-2"><Button size="sm" onClick={() => review(wait.map((y) => y.id), true)}><Check aria-hidden />{bn ? "সব approve" : "Approve all"}</Button></span>}>
        {!docs.length ? <p className="text-muted">{x.noDocs}</p> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 [&>*]:min-w-0">
            {docs.map((y) => (
              <li key={y.id} className="grid content-start gap-2 rounded-2xl bg-surface/70 p-2">
                <button type="button" onClick={() => setOpen(y.id)} aria-label={DOC_LABEL[y.doc_type]?.[locale]} className="overflow-hidden rounded-xl"><DocImage k={y.file_key} className="aspect-[4/3] w-full" /></button>
                <div className="flex flex-wrap items-center justify-between gap-1 text-sm"><b>{DOC_LABEL[y.doc_type]?.[locale]}</b><span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", docState(y.status))}>{t.account.docStatus[y.status as keyof typeof t.account.docStatus]}</span></div>
                <span className="text-xs text-muted">{formatDate(y.created_at, locale, { dateStyle: "medium" })}</span>
                {y.rejection_reason && <span className="text-xs text-danger">{y.rejection_reason}</span>}
                {y.status === "pending" && <div className="grid grid-cols-2 gap-2"><Button size="sm" aria-label="approve" onClick={() => review([y.id], true)}><Check aria-hidden /></Button><Button size="sm" variant="secondary" aria-label="return" onClick={() => review([y.id], false)}><X aria-hidden /></Button></div>}
              </li>
            ))}
          </ul>
        )}
      </Box>

      <Box id="details" title={bn ? "Profile-এর সব তথ্য" : "All profile details"}>
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          {Object.keys(FIELD_LABEL).filter((k) => k !== "profile_photo_key").map((k) => <div key={k} className={cn("min-w-0", k === "bio_summary" && "sm:col-span-2")}><dt className="text-sm text-muted">{FIELD_LABEL[k][locale]}</dt><dd className="font-bold [overflow-wrap:anywhere]"><Value field={k} value={p[k]} /></dd></div>)}
          <div><dt className="text-sm text-muted">{t.account.dob}</dt><dd className="font-bold"><Value field="dob" value={d.private?.date_of_birth} /></dd></div>
          <div><dt className="text-sm text-muted">{t.account.address}</dt><dd className="font-bold [overflow-wrap:anywhere]"><Value field="address" value={d.private?.preferred_address} /></dd></div>
          <div><dt className="text-sm text-muted">{x.joined}</dt><dd className="font-bold">{formatDate(p.created_at, locale, { dateStyle: "medium" })}</dd></div>
        </dl>
      </Box>

      <Box id="media" title={t.account.media} hot={media.some((m) => m.status === "pending")}>
        {!media.length ? <p className="text-muted">{bn ? "এখনো কোনো ছবি বা video দেননি।" : "No photo or video yet."}</p> : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 [&>*]:min-w-0">
            {media.map((m) => <li key={m.id} className="grid content-start gap-2 rounded-2xl bg-surface/70 p-2">
              {m.kind === "video" ? <video src={m.url} controls preload="metadata" className="aspect-[4/3] w-full rounded-xl bg-black" /> : <a href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt={m.caption ?? ""} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" /></a>}
              <span className={cn("w-fit rounded-full px-2 py-0.5 text-xs font-bold", docState(m.status === "approved" ? "verified" : m.status))}>{t.account.mediaStatus[m.status as keyof typeof t.account.mediaStatus]}</span>
              <div className="grid grid-cols-2 gap-2">
                {m.status !== "approved" && <Button size="sm" aria-label="approve" onClick={() => act(() => rpc("admin_review_media", { _id: m.id, _approve: true }), x.done).then(load)}><Check aria-hidden /></Button>}
                {m.status !== "rejected" && <Button size="sm" variant="secondary" aria-label="reject" onClick={() => act(() => rpc("admin_review_media", { _id: m.id, _approve: false }), x.done).then(load)}><X aria-hidden /></Button>}
              </div>
            </li>)}
          </ul>
        )}
      </Box>

      <Box id="time" title={t.account.availability}>
        {!d.availability.length ? <p className="text-muted">{bn ? "এখনো সময় দেননি।" : "No schedule yet."}</p> : <ul className="flex flex-wrap gap-2">{d.availability.map((a: Row, i: number) => <li key={i} className="tabular rounded-full border border-border-strong bg-surface/70 px-3 py-1.5 text-sm">{day(a.day_of_week)} · {a.start_time.slice(0, 5)}-{a.end_time.slice(0, 5)}</li>)}</ul>}
      </Box>

      <Box title={bn ? "কবে কী বদলেছে" : "What changed, and when"}>
        {!d.history.length ? <p className="text-muted">{bn ? "এই ইতিহাস রাখা এখন থেকে শুরু হলো। পরের বদলগুলো এখানে আসবে।" : "This history starts now. Later changes will show here."}</p> : (
          <ol className="grid gap-4">
            {d.history.map((h: Row) => <li key={h.id} className="rounded-2xl bg-surface/70 p-3">
              <p className="text-sm text-muted">{formatDate(h.created_at, locale, { dateStyle: "medium", timeStyle: "short" })} · {h.by ? (bn ? "admin approve করেছেন" : "approved by an admin") : bn ? "teacher নিজে, verified হওয়ার আগে" : "by the teacher, before being verified"}</p>
              <ul className="mt-2 grid gap-2">{Object.entries(h.changes as Row).map(([k, v]) => <li key={k} className="grid gap-1 text-sm sm:grid-cols-[9rem_1fr_1fr] sm:gap-3 [&>*]:min-w-0 [&>*]:[overflow-wrap:anywhere]"><b>{FIELD_LABEL[k]?.[locale] ?? k}</b><span className="text-muted"><Value field={k} value={v.from} /></span><span className="font-bold text-brand"><Value field={k} value={v.to} /></span></li>)}</ul>
            </li>)}
          </ol>
        )}
      </Box>
      {open && <DocViewer docs={docs} start={open} onClose={() => setOpen(null)} onDone={load} />}
    </AdminPage>
  );
}
