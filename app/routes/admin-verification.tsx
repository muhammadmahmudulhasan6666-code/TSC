import { BellRing, Check, Search, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Avatar } from "~/components/teachers/teacher-card";
import { AdminPage, CsvButton, Spinner, Tabs, act, rpc, useTab } from "~/components/admin/kit";
import { ChangeReview, Checklist, DocImage, DocViewer, type Row, docState, useDocReview } from "~/components/admin/review";
import { DOC_LABEL, FIELD_LABEL } from "../../workers/core/labels";

export const meta = () => [{ title: "Teacher ও যাচাই: TSC Admin" }, { name: "robots", content: "noindex" }];

const TABS = ["teachers", "docs", "changes", "media"] as const;
type Tab = (typeof TABS)[number];
const FILTERS = ["work", "all", "nodocs", "incomplete", "verified", "unverified"] as const;
const isVerified = (r: Row) => ["verified", "active"].includes(r.status);
const KEEP: Record<(typeof FILTERS)[number], (r: Row) => boolean> = {
  work: (r) => r.work > 0, all: () => true, nodocs: (r) => r.items.nid === "no" && r.items.university_id === "no", incomplete: (r) => r.completion < 80, verified: isVerified, unverified: (r) => !isVerified(r),
};

export default function AdminVerification() {
  const { t, locale, href } = useLocale();
  const bn = locale === "bn";
  const [sp, setSp] = useSearchParams();
  const tab: Tab = TABS.includes(sp.get("tab") as Tab) ? (sp.get("tab") as Tab) : "teachers";
  const [board, setBoard] = useState<Row[] | null>(null);
  const [docs, setDocs] = useState<Row[] | null>(null);
  const [allChanges, setChanges] = useState<Row[] | null>(null);
  const [allMedia, setMedia] = useState<Row[] | null>(null);
  const [f, setF] = useTab(["pending", "approved", "rejected"] as const, "pending", "f");
  const is = (r: Row, k = f as string) => (k === "approved" ? ["approved", "partially_approved"].includes(r.status) : r.status === k);
  const changes = allChanges && allChanges.filter((r) => is(r)), media = allMedia && allMedia.filter((r) => is(r));
  const States = ({ rows }: { rows: Row[] | null }) => <Tabs value={f} onChange={setF} items={[["pending", bn ? "যাচাই বাকি" : "To review", rows?.filter((r) => is(r, "pending")).length], ["approved", "Approved", rows?.filter((r) => is(r, "approved")).length], ["rejected", bn ? "বাতিল" : "Rejected", rows?.filter((r) => is(r, "rejected")).length]]} />;
  const load = useCallback(() => {
    rpc<Row[]>("admin_teacher_board").then((r) => setBoard(r ?? []), () => setBoard([]));
    rpc<Row[]>("admin_documents").then((r) => setDocs(r ?? []), () => setDocs([]));
    rpc<Row[]>("admin_list_change_requests", { _status: "all" }).then((r) => setChanges(r ?? []), () => setChanges([]));
    rpc<Row[]>("admin_list_media", { _status: "all" }).then((r) => setMedia(r ?? []), () => setMedia([]));
  }, []);
  useEffect(load, [load]);
  const n = (v?: number) => (v ? ` (${formatNumber(v, locale)})` : "");
  return (
    <AdminPage title={bn ? "Teacher ও যাচাই" : "Teachers & review"} actions={<CsvButton name="tsc-teachers" rows={board?.map(({ items, docs_waiting, ...r }) => ({ ...r, ...items })) ?? null} />}>
      <Tabs
        value={tab}
        onChange={(v) => setSp(v === "teachers" ? {} : { tab: v }, { replace: true })}
        items={[
          ["teachers", (bn ? "সব teacher" : "All teachers") + n(board?.length)], ["docs", "NID / University ID" + n(docs?.filter((d) => d.status === "pending").length)],
          ["changes", (bn ? "নতুন তথ্য" : "New details") + n(allChanges?.filter((r) => is(r, "pending")).length)], ["media", (bn ? "ছবি ও video" : "Photos & video") + n(allMedia?.filter((r) => is(r, "pending")).length)],
        ]}
      />
      {tab === "changes" && <States rows={allChanges} />}
      {tab === "media" && <States rows={allMedia} />}
      {tab === "teachers" ? <Board rows={board} reload={load} /> : tab === "docs" ? <Docs rows={docs} reload={load} /> : tab === "changes" ? (
        !changes ? <Spinner /> : !changes.length ? <Nothing /> : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 [&>*]:min-w-0">
            {changes.map((c) => (
              <Card key={c.id}><CardBody className="grid gap-3">
                <Link to={href(`/admin/teachers/${c.person?.tsc_id}`)} className="text-lg font-bold hover:text-primary hover:underline">{c.person?.full_name} <span className="tabular text-sm text-muted">{c.person?.tsc_id}</span></Link>
                {c.status === "pending" ? <ChangeReview change={c} onDone={load} /> : (
                  <dl className="grid gap-1.5">{Object.entries(c.changes as Row).map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{FIELD_LABEL[k]?.[locale] ?? k}</dt><dd className="[overflow-wrap:anywhere]">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd></div>)}{c.admin_note && <p className="text-sm text-danger">{c.admin_note}</p>}</dl>
                )}
              </CardBody></Card>
            ))}
          </div>
        )
      ) : <Media rows={media} reload={load} done={t.admin.done} />}
    </AdminPage>
  );
}

function Nothing() {
  const { locale } = useLocale();
  return <Card><CardBody className="py-12 text-center text-muted">{locale === "bn" ? "এখানে কোনো কাজ বাকি নেই।" : "Nothing is waiting here."}</CardBody></Card>;
}

function Board({ rows, reload }: { rows: Row[] | null; reload: () => void }) {
  const { t, locale, href } = useLocale();
  const bn = locale === "bn";
  const [sp] = useSearchParams(), from = sp.get("f") as (typeof FILTERS)[number];
  const [f, setF] = useState<(typeof FILTERS)[number] | null>(FILTERS.includes(from) ? from : null);
  const [q, setQ] = useState("");
  const [show, setShow] = useState(40);
  const [on, setOn] = useState<string[]>([]);
  if (!rows) return <Spinner />;
  // Opens on the work; when nothing waits, on everyone.
  const now = f ?? (rows.some(KEEP.work) ? "work" : "all"), needle = q.trim().toLowerCase();
  const list = rows.filter((r) => (needle ? [r.full_name, r.tsc_id, r.email, r.phone, r.university].some((v) => String(v ?? "").toLowerCase().includes(needle)) : KEEP[now](r)));
  const name = { work: bn ? "কাজ আছে" : "Needs you", all: bn ? "সবাই" : "Everyone", nodocs: bn ? "ID দেননি" : "No ID yet", incomplete: bn ? "Profile ৮০%-এর কম" : "Under 80%", verified: "Verified", unverified: bn ? "Verified নন" : "Not verified" };
  const nudge = async (ids: string[]) => {
    if (!window.confirm(bn ? `${ids.length} জনকে জানানো হবে তাঁদের profile-এ কী কী বাকি (notification আর email)।` : `${ids.length} teachers will be told what is missing (notification and e-mail).`)) return;
    let sent = 0;
    if (await act(async () => { sent = (await rpc<{ sent: number }>("admin_nudge_teacher", { _keys: ids })).sent; }, t.admin.done)) { setOn([]); window.alert(bn ? `${formatNumber(sent, locale)} জনকে জানানো হয়েছে। গত ৩ দিনে যাঁরা জেনেছেন বা যাঁদের সব দেওয়া, তাঁদের বাদ রাখা হয়েছে।` : `${sent} teachers were told. Those told in the last 3 days, or with nothing missing, were left out.`); }
    reload();
  };
  return (
    <>
      <label className="flex h-12 items-center gap-2 rounded-full border border-border-strong bg-surface/80 px-4 focus-within:border-primary">
        <Search className="size-5 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.admin.search} className="min-w-0 flex-1 bg-transparent focus:outline-none" />
      </label>
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((k) => (
          <button key={k} type="button" aria-pressed={!needle && now === k} onClick={() => (setF(k), setQ(""), setShow(40), setOn([]))} className={cn("min-h-11 rounded-full border px-4 text-sm font-bold", !needle && now === k ? "border-primary bg-primary/10 text-primary" : "border-border-strong text-muted hover:text-text")}>
            {name[k]} <span className="tabular">{formatNumber(rows.filter(KEEP[k]).length, locale)}</span>
          </button>
        ))}
      </div>
      {list.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={on.length === list.length} onChange={() => setOn(on.length === list.length ? [] : list.map((r) => r.user_id))} className="size-5 accent-[var(--primary)]" />
            {bn ? `সবাইকে বাছুন (${formatNumber(list.length, locale)})` : `Select all (${list.length})`}
          </label>
          {on.length > 0 && <Button size="sm" onClick={() => nudge(on)}><BellRing aria-hidden />{bn ? `${formatNumber(on.length, locale)} জনকে মনে করান` : `Remind ${on.length}`}</Button>}
        </div>
      )}
      {!list.length ? <Nothing /> : (
        <ul className="grid grid-cols-1 gap-3 xl:grid-cols-2 [&>*]:min-w-0">
          {list.slice(0, show).map((r) => (
            <li key={r.user_id}>
              <Card className={cn(r.work > 0 && "ring-2 ring-gold/50")}>
                <CardBody className="grid gap-3 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <input type="checkbox" aria-label={r.full_name ?? r.tsc_id} checked={on.includes(r.user_id)} onChange={() => setOn((o) => (o.includes(r.user_id) ? o.filter((x) => x !== r.user_id) : [...o, r.user_id]))} className="mt-4 size-5 shrink-0 accent-[var(--primary)]" />
                    <Link to={href(`/admin/teachers/${r.tsc_id}`)} className="group flex min-w-0 flex-1 items-start gap-3">
                      <Avatar name={r.full_name} url={r.photo_url} size={52} />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2"><b className="text-lg group-hover:text-primary group-hover:underline">{r.full_name || r.email}</b><span className="tabular text-xs text-muted">{r.tsc_id}</span></span>
                        <span className="block truncate text-sm text-muted">{r.university || r.email}</span>
                      </span>
                    </Link>
                    <span className="grid shrink-0 justify-items-end gap-1">
                      <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", isVerified(r) ? docState("verified") : r.status === "rejected" ? docState("rejected") : r.status === "under_review" ? docState("pending") : "bg-text/6 text-muted")}>{t.account.verification[r.status as keyof typeof t.account.verification]}</span>
                      <span className="tabular text-xs font-bold text-muted">{formatNumber(r.completion, locale)}%</span>
                    </span>
                  </div>
                  {r.work > 0 && (
                    <p className="flex flex-wrap gap-2 text-sm font-bold text-gold">
                      {r.docs_waiting.length > 0 && <span>{bn ? `${formatNumber(r.docs_waiting.length, locale)}টা document` : `${r.docs_waiting.length} documents`}</span>}
                      {r.ready && <span>{bn ? "ID ঠিক আছে, Verified করা বাকি" : "ID checked, not Verified yet"}</span>}
                      {r.changes > 0 && <span>{bn ? `${formatNumber(r.changes, locale)}টা নতুন তথ্য` : `${r.changes} new details`}</span>}
                      {r.media_waiting > 0 && <span>{bn ? `${formatNumber(r.media_waiting, locale)}টা ছবি বা video` : `${r.media_waiting} photos or videos`}</span>}
                    </p>
                  )}
                  <Checklist items={r.items} />
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {list.length > show && <Button variant="secondary" className="justify-self-center" onClick={() => setShow((s) => s + 40)}>{bn ? "আরও দেখুন" : "Show more"}</Button>}
    </>
  );
}

function Docs({ rows, reload }: { rows: Row[] | null; reload: () => void }) {
  const { t, locale, href } = useLocale();
  const bn = locale === "bn";
  const [now, setF] = useTab(["pending", "verified", "rejected"] as const, "pending", "f");
  const [open, setOpen] = useState<string | null>(null);
  const [on, setOn] = useState<string[]>([]);
  const [verify, setVerify] = useState(true);
  const done = useCallback(() => (setOn([]), reload()), [reload]);
  const review = useDocReview(done);
  const list = useMemo(() => (rows ?? []).filter((d) => d.status === now), [rows, now]);
  if (!rows) return <Spinner />;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {(["pending", "verified", "rejected"] as const).map((k) => (
          <button key={k} type="button" aria-pressed={now === k} onClick={() => (setF(k), setOn([]))} className={cn("min-h-11 rounded-full border px-4 text-sm font-bold", now === k ? "border-primary bg-primary/10 text-primary" : "border-border-strong text-muted hover:text-text")}>
            {t.account.docStatus[k]} <span className="tabular">{formatNumber(rows.filter((d) => d.status === k).length, locale)}</span>
          </button>
        ))}
      </div>
      {now === "pending" && <p className="rounded-2xl bg-text/5 p-4">{bn ? "এখানে শুধু সেই document, যেগুলোতে আপনার সিদ্ধান্ত বাকি। ছবিতে চাপ দিয়ে খুলুন, পাশের নাম আর প্রতিষ্ঠানের সাথে মেলান। মিললে Approve, না মিললে কারণ লিখে ফেরত।" : "Only the documents that wait for you. Open one, compare it with the name and institution beside it, then approve it or return it with a reason."}</p>}
      {!list.length ? <Nothing /> : <>
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={on.length === list.length} onChange={() => setOn(on.length === list.length ? [] : list.map((d) => d.id))} className="size-5 accent-[var(--primary)]" />
          {bn ? `সব বাছুন (${formatNumber(list.length, locale)})` : `Select all (${list.length})`}
        </label>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 [&>*]:min-w-0">
          {list.map((d) => (
            <li key={d.id}>
              <Card className={cn(on.includes(d.id) && "ring-2 ring-primary")}>
                <button type="button" onClick={() => setOpen(d.id)} className="block w-full" aria-label={`${d.teacher.full_name}: ${DOC_LABEL[d.doc_type]?.[locale]}`}><DocImage k={d.file_key} className="aspect-[4/3] w-full" /></button>
                <CardBody className="grid gap-1 p-3 sm:p-3">
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 font-bold">
                    <input type="checkbox" checked={on.includes(d.id)} onChange={() => setOn((o) => (o.includes(d.id) ? o.filter((x) => x !== d.id) : [...o, d.id]))} className="size-5 accent-[var(--primary)]" />
                    {DOC_LABEL[d.doc_type]?.[locale] ?? d.doc_type}
                  </label>
                  <Link to={href(d.teacher.not_teacher ? `/admin/users?q=${d.teacher.tsc_id}` : `/admin/teachers/${d.teacher.tsc_id}`)} className="truncate text-sm font-bold hover:text-primary hover:underline">{d.teacher.full_name}</Link>
                  <span className="truncate text-xs text-muted">{d.teacher.tsc_id} · {formatDate(d.created_at, locale, { dateStyle: "medium" })}</span>
                  {d.teacher.user_status === "deleted" ? <b className="text-xs text-danger">{bn ? "এই account মুছে ফেলা হয়েছে" : "This account was deleted"}</b> : d.teacher.not_teacher && <b className="text-xs text-gold">{bn ? "Student account, teacher নয়" : "A student account, not a teacher"}</b>}
                  {d.rejection_reason && <span className="text-xs text-danger">{d.rejection_reason}</span>}
                </CardBody>
              </Card>
            </li>
          ))}
        </ul>
      </>}
      {on.length > 0 && (
        <div className="sticky bottom-24 z-30 flex flex-wrap items-center gap-3 rounded-[22px] border border-border-strong bg-surface p-3 shadow-[var(--shadow-lift)] lg:bottom-4">
          <b>{bn ? `${formatNumber(on.length, locale)}টা বাছা` : `${on.length} selected`}</b>
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="checkbox" checked={verify} onChange={(e) => setVerify(e.target.checked)} className="size-5 accent-[var(--primary)]" />{bn ? "Teacher-ও Verified হবেন" : "Teachers become Verified"}</label>
          <span className="ml-auto flex gap-2">
            {now !== "verified" && <Button onClick={() => window.confirm(bn ? `${on.length}টা document একসাথে approve করবেন? সবগুলো খুলে দেখেছেন তো?` : `Approve ${on.length} documents at once? Have you opened all of them?`) && review(on, true, verify)}><Check aria-hidden />Approve</Button>}
            {now !== "rejected" && <Button variant="secondary" onClick={() => review(on, false)}><X aria-hidden />{bn ? "ফেরত" : "Return"}</Button>}
          </span>
        </div>
      )}
      {open && <DocViewer docs={list} start={open} onClose={() => setOpen(null)} onDone={reload} />}
    </>
  );
}

function Media({ rows, reload, done }: { rows: Row[] | null; reload: () => void; done: string }) {
  const { locale, href } = useLocale();
  const bn = locale === "bn";
  const [on, setOn] = useState<string[]>([]);
  if (!rows) return <Spinner />;
  if (!rows.length) return <Nothing />;
  const run = (ids: string[], yes: boolean) => act(async () => { for (const id of ids) await rpc("admin_review_media", { _id: id, _approve: yes }); }, done).then(() => (setOn([]), reload()));
  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold"><input type="checkbox" checked={on.length === rows.length} onChange={() => setOn(on.length === rows.length ? [] : rows.map((m) => m.id))} className="size-5 accent-[var(--primary)]" />{bn ? `সব বাছুন (${formatNumber(rows.length, locale)})` : `Select all (${rows.length})`}</label>
        {on.length > 0 && <><Button size="sm" onClick={() => run(on, true)}><Check aria-hidden />{bn ? `${formatNumber(on.length, locale)}টা approve` : `Approve ${on.length}`}</Button><Button size="sm" variant="secondary" onClick={() => run(on, false)}><X aria-hidden />{bn ? "বাদ" : "Turn down"}</Button></>}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 [&>*]:min-w-0">
        {rows.map((m) => (
          <li key={m.id}><Card className={cn(on.includes(m.id) && "ring-2 ring-primary")}>
            {m.kind === "video" ? <video src={m.url} controls preload="metadata" className="aspect-[4/3] w-full bg-black" /> : <a href={m.url} target="_blank" rel="noreferrer"><img src={m.url} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" /></a>}
            <CardBody className="grid gap-2 p-3 sm:p-3">
              <label className="flex min-w-0 cursor-pointer items-center gap-2"><input type="checkbox" aria-label={m.teacher?.full_name} checked={on.includes(m.id)} onChange={() => setOn((o) => (o.includes(m.id) ? o.filter((x) => x !== m.id) : [...o, m.id]))} className="size-5 shrink-0 accent-[var(--primary)]" /><Link to={href(`/admin/teachers/${m.teacher?.tsc_id}`)} className="truncate text-sm font-bold hover:text-primary">{m.teacher?.full_name}</Link></label>
              {m.caption && <p className="text-xs text-muted [overflow-wrap:anywhere]">{m.caption}</p>}
              <div className="grid grid-cols-2 gap-2"><Button size="sm" aria-label="approve" onClick={() => run([m.id], true)}><Check aria-hidden /></Button><Button size="sm" variant="secondary" aria-label="reject" onClick={() => run([m.id], false)}><X aria-hidden /></Button></div>
            </CardBody>
          </Card></li>
        ))}
      </ul>
    </>
  );
}
