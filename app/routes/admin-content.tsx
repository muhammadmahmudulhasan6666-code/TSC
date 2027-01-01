import { Check, Pin, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, Spinner, Tabs, act, rpc, useTab } from "~/components/admin/kit";

export const meta = () => [{ title: "Content: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;

export default function AdminContent() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const m = t.mod;
  const [d, setD] = useState<R | null>(null);
  const [amb, setAmb] = useState<R[]>([]);
  const [tab, setTab] = useTab(["posts", "materials", "stories", "ambassadors"] as const, "posts");
  const [f, setF] = useTab(["pending", "approved", "rejected"] as const, "pending", "f");
  const is = (r: R, k = f as string) => (r.status === "applied" ? "pending" : r.status === "active" ? "approved" : r.status) === k;
  const load = useCallback(() => {
    rpc<R>("admin_content_queue", { _status: "all" }).then(setD);
    rpc<R[]>("admin_list_ambassadors").then((r) => setAmb(r ?? []));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const run = (fn: () => Promise<unknown>) => act(fn, x.done).then(load);

  return (
    <AdminPage title={x.sections.content}>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          ["posts", m.communityTitle, d?.posts.filter((p: R) => is(p, "pending")).length],
          ["materials", m.materialsTitle, d?.materials.filter((p: R) => is(p, "pending")).length],
          ["stories", m.storiesTitle, d?.stories.filter((p: R) => is(p, "pending")).length],
          ["ambassadors", "Ambassador", amb.filter((a) => a.status === "applied").length],
        ]}
      />
      {d && <Tabs value={f} onChange={setF} items={([["pending", "যাচাই বাকি", "To review"], ["approved", "Approved", "Approved"], ["rejected", "বাতিল", "Rejected"]] as const).map(([k, b, e]) => [k, locale === "bn" ? b : e, (tab === "ambassadors" ? amb : (d[tab] as R[])).filter((r) => is(r, k)).length])} />}
      {d && !(tab === "ambassadors" ? amb : (d[tab] as R[])).some((r) => is(r)) && <Card><CardBody className="py-10 text-center text-muted">{x.nothing}</CardBody></Card>}
      {!d ? (
        <Spinner />
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {tab === "posts" &&
            d.posts.filter((r: R) => is(r)).map((p: R) => (
              <Card key={p.id}>
                <CardBody className="grid gap-2">
                  <p className="text-sm text-muted">
                    {p.author?.full_name} ({p.author?.tsc_id}) · {m.categories[p.category as keyof typeof m.categories]} · {formatDate(p.created_at, locale, { dateStyle: "medium" })}
                  </p>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere]">{p.body}</p>
                  {p.status === "pending" && (p.found
                    ? <p className="flex gap-2 rounded-xl bg-gold-soft p-2.5 text-sm font-bold text-gold-text"><ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />TSCI: {p.found}</p>
                    : <p className="flex gap-2 text-sm text-muted"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{p.reading ? (locale === "bn" ? "TSCI এখনো পড়ছে" : "TSCI is still reading") : (locale === "bn" ? "TSCI পড়েছে, লেখায় ব্যক্তিগত তথ্য পায়নি" : "TSCI read it and found nothing private")}</p>)}
                  {p.image_url && <img src={p.image_url} alt="" className="max-h-60 rounded-xl object-contain" />}
                  <div className="flex flex-wrap gap-2">
                    {(
                      <>
                        {p.status !== "approved" && <Button size="sm" onClick={() => run(() => rpc("admin_moderate_post", { _id: p.id, _status: "approved" }))}><Check aria-hidden />{locale === "bn" ? "Approve, live করুন" : "Approve and publish"}</Button>}
                        {p.status !== "rejected" && <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_moderate_post", { _id: p.id, _status: "rejected", _reason: window.prompt(x.suspendReason) }))}><X aria-hidden />{locale === "bn" ? "বাতিল" : "Reject"}</Button>}
                      </>
                    )}
                    <Button size="sm" variant={p.pinned ? "primary" : "ghost"} onClick={() => run(() => rpc("admin_moderate_post", { _id: p.id, _status: null, _pinned: !p.pinned }))}><Pin aria-hidden />{x.pinned}</Button>
                  </div>
                </CardBody>
              </Card>
            ))}
          {tab === "materials" &&
            d.materials.filter((r: R) => is(r)).map((f: R) => (
              <Card key={f.id}>
                <CardBody className="grid gap-2">
                  <b>{f.title}</b>
                  <p className="text-sm text-muted">{f.uploader?.full_name} ({f.uploader?.tsc_id}) · {f.subject}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="secondary"><a href={f.file_url} target="_blank" rel="noreferrer">{m.open}</a></Button>
                    {f.status !== "approved" && <Button size="sm" onClick={() => run(() => rpc("admin_review_material", { _id: f.id, _approve: true }))}><Check aria-hidden />Approve</Button>}
                    {f.status !== "rejected" && <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_review_material", { _id: f.id, _approve: false, _reason: window.prompt(x.suspendReason) }))}><X aria-hidden />{locale === "bn" ? "বাতিল" : "Reject"}</Button>}
                  </div>
                </CardBody>
              </Card>
            ))}
          {tab === "stories" &&
            d.stories.filter((r: R) => is(r)).map((s: R) => (
              <Card key={s.id}>
                <CardBody className="grid gap-2">
                  <b>{s.student_name} — {s.achievement}</b>
                  <p className="text-sm text-muted">{s.institution} · {s.teacher?.full_name} ({s.teacher?.tsc_id})</p>
                  {s.story && <p className="text-sm">{s.story}</p>}
                  <div className="flex gap-2">
                    {s.status !== "approved" && <Button size="sm" onClick={() => run(() => rpc("admin_review_story", { _id: s.id, _approve: true }))}><Check aria-hidden />Approve</Button>}
                    {s.status !== "rejected" && <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_review_story", { _id: s.id, _approve: false }))}><X aria-hidden />{locale === "bn" ? "বাতিল" : "Reject"}</Button>}
                  </div>
                </CardBody>
              </Card>
            ))}
          {tab === "ambassadors" &&
            amb.filter((r) => is(r)).map((a) => (
              <Card key={a.user_id}>
                <CardBody className="grid gap-2">
                  <b>{a.person?.full_name} ({a.person?.tsc_id})</b>
                  <p className="text-sm text-muted">{a.institution} · {a.status} · referrals {a.referrals}</p>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => run(() => rpc("admin_set_ambassador", { _user: a.user_id, _status: "active" }))}><Check aria-hidden />Approve</Button>
                    <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_set_ambassador", { _user: a.user_id, _status: "rejected" }))}><X aria-hidden />{locale === "bn" ? "বাতিল" : "Reject"}</Button>
                  </div>
                </CardBody>
              </Card>
            ))}
        </div>
      )}
    </AdminPage>
  );
}
