import { BadgeCheck, Check, Eye, Star, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { privateFileUrl } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Avatar } from "~/components/teachers/teacher-card";
import { AdminPage, CsvButton, Spinner, Tabs, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Verification — TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type T = Record<string, any>;
const TABS = ["under_review", "pending", "verified", "rejected", "all"] as const;

/** Inline document viewer: images zoom on click, PDFs open in a new tab. */
function DocThumb({ doc }: { doc: T }) {
  const { t } = useLocale();
  const [url, setUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);
  const isPdf = /\.pdf$/i.test(doc.file_key);
  return (
    <div className="grid gap-1">
      {url && !isPdf ? (
        <button type="button" onClick={() => setZoom(true)} className="overflow-hidden rounded-xl">
          <img src={url} alt={doc.doc_type} className="aspect-[4/3] w-full object-cover" />
        </button>
      ) : (
        <Button
          size="sm"
          variant="secondary"
          onClick={() =>
            privateFileUrl(doc.file_key).then((u) => {
              if (isPdf) window.open(u, "_blank");
              else setUrl(u);
            })
          }
        >
          <Eye aria-hidden />
          {doc.doc_type}
        </Button>
      )}
      <span className={cn("text-xs font-bold", doc.status === "verified" ? "text-brand" : doc.status === "rejected" ? "text-danger" : "text-gold")}>
        {t.account.docStatus[doc.status as keyof typeof t.account.docStatus]}
      </span>
      {zoom && url && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-black/80 p-4" onClick={() => setZoom(false)}>
          <img src={url} alt="" className="max-h-full max-w-full rounded-xl object-contain" />
        </div>
      )}
    </div>
  );
}

export default function AdminVerification() {
  const { t, href, locale } = useLocale();
  const x = t.admin;
  const [tab, setTab] = useState<(typeof TABS)[number]>("under_review");
  const [rows, setRows] = useState<T[] | null>(null);
  const [q, setQ] = useState("");
  const [docsOnly, setDocsOnly] = useState(true);
  const bn = locale === "bn";
  const load = useCallback(() => {
    setRows(null);
    rpc<T[]>("admin_list_verification", { _status: tab }).then((r) => setRows(r ?? []));
  }, [tab]);
  useEffect(() => {
    load();
  }, [load]);
  const set = (u: string, args: Record<string, unknown>) => act(() => rpc("admin_set_teacher_status", { _user: u, ...args }), x.done).then((ok) => ok && load());

  // Most "pending" teachers never sent anything; by default show only the ones there is something to check.
  const needle = q.trim().toLowerCase();
  const shown = (rows ?? []).filter(
    (r) =>
      (!docsOnly || (tab !== "pending" && tab !== "all") || (r.documents?.length ?? 0) > 0) &&
      (!needle || [r.full_name, r.email, r.tsc_id, r.phone_number, r.university_name].some((v) => String(v ?? "").toLowerCase().includes(needle))),
  );

  return (
    <AdminPage title={x.sections.verification} actions={<CsvButton name="tsc-teachers" rows={rows} />}>
      <Tabs value={tab} onChange={setTab} items={TABS.map((k) => [k, k === "all" ? x.all : t.account.verification[k as keyof typeof t.account.verification]] as [typeof k, string])} />
      <div className="flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.search} className="h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-surface/80 px-4 focus:border-primary focus:outline-none" />
        {(tab === "pending" || tab === "all") && (<label className="glass inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold">
          <input type="checkbox" checked={docsOnly} onChange={(e) => setDocsOnly(e.target.checked)} className="size-4 accent-[var(--color-primary)]" />
          {bn ? "শুধু যাঁরা document দিয়েছেন" : "Only those who sent documents"}
        </label>)}
        {rows && <span className="text-sm text-muted">{bn ? `মোট ${rows.length}, দেখাচ্ছে ${shown.length}` : `${shown.length} of ${rows.length}`}</span>}
      </div>
      {!rows ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center text-muted">{x.nothing}</CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {shown.map((r) => (
            <Card key={r.user_id} className="min-w-0">
              <CardBody className="grid gap-3">
                <div className="flex items-start gap-3">
                  <Avatar name={r.full_name} url={r.profile_photo_url} size={56} />
                  <div className="min-w-0 flex-1">
                    <Link to={href(`/teachers/${r.tsc_id}`)} target="_blank" className="block truncate text-lg font-bold hover:underline">
                      {r.full_name || r.email}
                    </Link>
                    <p className="truncate text-sm text-muted">{[r.tsc_id, r.university_name, r.department, r.academic_year].filter(Boolean).join(" · ")}</p>
                    <p className="truncate text-xs text-muted">
                      {[r.email, r.phone_number, r.district].filter(Boolean).join(" · ")} · {r.profile_completion_percentage}%
                    </p>
                  </div>
                </div>
                {(r.subjects_offered ?? []).length > 0 && <p className="text-sm">{r.subjects_offered.join(", ")}</p>}
                {r.documents.length ? (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {r.documents.map((d: T) => (
                      <DocThumb key={d.id} doc={d} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">{x.noDocs}</p>
                )}
                <p className="text-xs text-muted">{formatDate(r.updated_at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
                <div className="grid grid-cols-2 gap-2">
                  {r.verification_status !== "verified" && (
                    <Button onClick={() => set(r.user_id, { _status: "verified" })}>
                      <Check aria-hidden />
                      {x.approveTeacher}
                    </Button>
                  )}
                  {r.verification_status !== "rejected" && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        const reason = window.prompt(x.suspendReason);
                        if (reason) set(r.user_id, { _status: "rejected", _reason: reason });
                      }}
                    >
                      <X aria-hidden />
                      {x.rejectTeacher}
                    </Button>
                  )}
                  <Button size="sm" variant={r.is_tsc_certified ? "primary" : "ghost"} onClick={() => set(r.user_id, { _status: null, _certified: !r.is_tsc_certified })}>
                    <BadgeCheck aria-hidden />
                    {x.certified}
                  </Button>
                  <Button size="sm" variant={r.is_featured ? "primary" : "ghost"} onClick={() => set(r.user_id, { _status: null, _featured: !r.is_featured })}>
                    <Star aria-hidden />
                    {x.featured}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </AdminPage>
  );
}
