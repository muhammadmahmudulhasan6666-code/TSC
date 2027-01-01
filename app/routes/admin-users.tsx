import { Ban, Check, Download, Gift, KeyRound, Loader2, MessageCircle, Rocket, RotateCcw, Search, Send, Sparkles, StickyNote, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate, formatTaka } from "~/lib/format";
import { privateFileUrl } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Avatar } from "~/components/teachers/teacher-card";
import { AdminPage, downloadCsv, Spinner, Tabs, act, rpc } from "~/components/admin/kit";
import { AccessTools, Activity, EditUser } from "~/components/admin/user-tools";
import { DISTRICTS } from "~/data/geo";
import { auth } from "~/lib/backend";
import { useAuth } from "~/lib/auth";

export const meta = () => [{ title: "Users: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type U = Record<string, any>;
const ROLES = ["student", "teacher", "admin", "super_admin"] as const;

function Detail({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const { t, locale, href } = useLocale();
  const x = t.admin;
  const { me } = useAuth();
  const [d, setD] = useState<U | null>(null);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(() => rpc<U>("admin_user_detail", { _user: id }).then(setD), [id]);
  useEffect(() => {
    load();
  }, [load]);
  const done = async (fn: () => Promise<unknown>) => (await act(fn, x.done)) && (load(), onChanged());
  if (!d) return <Spinner />;
  const prof = d.teacher ?? d.student ?? {};
  const priv = d.teacher_private ?? d.student_private ?? {};
  const status = d.account?.user_status ?? "active";

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <aside className="glass glass-strong h-full w-full max-w-xl overflow-y-auto p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start gap-4">
          <Avatar name={prof.full_name ?? null} url={prof.profile_photo_url ?? null} size={64} />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-2xl">{prof.full_name || d.auth?.email}</h2>
            <p className="text-sm text-muted [overflow-wrap:anywhere]">
              {[prof.tsc_id, d.auth?.email, d.account?.phone_number].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-1 text-xs text-muted">
              {x.joined}: {formatDate(d.auth?.created_at, locale, { dateStyle: "medium" })} · {x.lastSeen}:{" "}
              {d.auth?.last_sign_in_at ? formatDate(d.auth.last_sign_in_at, locale, { dateStyle: "medium" }) : x.never}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="close" className="grid size-10 place-items-center rounded-full hover:bg-text/8">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <EditUser id={id} d={d} onSaved={() => (load(), onChanged())} />
          <AccessTools id={id} phone={d.account?.phone_number ?? null} isSuper={!!me?.roles.includes("super_admin")} />
          {prof.tsc_id?.startsWith("T") && (
            <Button asChild size="sm" variant="secondary">
              <Link to={href(`/admin/teachers/${prof.tsc_id}`)}>
                {locale === "bn" ? "সব তথ্য ও document" : "Full file"}
              </Link>
            </Button>
          )}
          {d.teacher &&
            ([["boost_7d", 7], ["boost_30d", 30]] as const).map(([plan, days]) => (
              <Button
                key={plan}
                size="sm"
                variant="secondary"
                onClick={() => {
                  const v = window.prompt(locale === "bn" ? `${days} দিনের Boost। হাতে কত টাকা পেয়েছেন? উপহার হলে 0 লিখুন।` : `${days}-day boost. How much did they pay you directly? Write 0 for a gift.`, "0");
                  if (v !== null && Number(v) >= 0) done(() => rpc("admin_give_boost", { _user: id, _plan: plan, _paid: Number(v) }));
                }}
              >
                <Rocket aria-hidden />
                Boost {days}{locale === "bn" ? " দিন" : " days"}
              </Button>
            ))}
          <Button size="sm" variant="secondary" onClick={() => done(() => auth.sendReset(d.auth.email, "bn").then((r) => r.error && Promise.reject(r.error)))}>
            <KeyRound aria-hidden />
            {x.resetLink}
          </Button>
          {status === "active" ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const reason = window.prompt(x.suspendReason);
                if (!reason) return;
                const days = Number(window.prompt(x.suspendDays) || 0);
                done(() => rpc("admin_set_user_status", { _user: id, _status: "suspended", _reason: reason, _until: days > 0 ? new Date(Date.now() + days * 864e5).toISOString() : null }));
              }}
            >
              <Ban aria-hidden />
              {x.suspend}
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => done(() => rpc("admin_set_user_status", { _user: id, _status: "active" }))}>
              <RotateCcw aria-hidden />
              {x.reactivate}
            </Button>
          )}
          {status !== "deleted" && (
            <Button size="sm" variant="ghost" onClick={() => window.confirm(x.confirm) && done(() => rpc("admin_set_user_status", { _user: id, _status: "deleted", _reason: "admin" }))}>
              <Trash2 aria-hidden />
              {x.softDelete}
            </Button>
          )}
        </div>
        {status !== "active" && (
          <p className="mt-3 rounded-2xl bg-danger/10 p-3 text-sm text-danger">
            {x.statuses[status as keyof typeof x.statuses]} — {d.account?.suspension_reason}
            {d.account?.suspended_until && ` (→ ${formatDate(d.account.suspended_until, locale, { dateStyle: "medium" })})`}
          </p>
        )}

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.role}</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {ROLES.map((r) => {
            const has = d.roles.includes(r);
            return (
              <button
                key={r}
                type="button"
                onClick={() => window.confirm(`${has ? x.removeRole : x.grantRole}: ${r}?`) && done(() => rpc("admin_set_role", { _user: id, _role: r, _grant: !has }))}
                className={cn("rounded-full border px-3 py-1.5 text-sm font-bold", has ? "border-primary bg-primary/10 text-primary" : "border-border-strong text-muted")}
              >
                {has ? <Check className="mr-1 inline size-4" aria-hidden /> : "+ "}
                {t.dash.role[r]}
              </button>
            );
          })}
        </div>

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.detail}</h3>
        <dl className="mt-2 grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 text-sm">
          {Object.entries({ ...prof, ...priv })
            .filter(([k, v]) => v !== null && v !== "" && !["id", "user_id", "profile_photo_url", "profile_photo_key", "created_at"].includes(k) && !(Array.isArray(v) && !v.length))
            .map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="truncate text-muted">{k}</dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]">{Array.isArray(v) ? v.join(", ") : typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
              </div>
            ))}
        </dl>

        {d.documents.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.docs}</h3>
            <ul className="mt-2 grid gap-2">
              {d.documents.map((doc: U) => (
                <li key={doc.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface/70 px-3 py-2 text-sm">
                  <span>
                    {doc.doc_type} · {doc.status}
                  </span>
                  <Button size="sm" variant="ghost" onClick={() => privateFileUrl(doc.file_key).then((u) => window.open(u, "_blank"))}>
                    {t.account.view}
                  </Button>
                </li>
              ))}
            </ul>
          </>
        )}

        {d.payments.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{t.admin.sections.payments}</h3>
            <ul className="mt-2 grid gap-1.5 text-sm">
              {d.payments.map((p: U) => (
                <li key={p.id} className="flex justify-between gap-2 rounded-xl bg-surface/70 px-3 py-2">
                  <span>
                    {p.service_code} · {p.status}
                  </span>
                  <span className="tabular">{formatTaka(p.amount_bdt, locale)}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <Activity id={id} />

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.voucher}</h3>
        <Button
          size="sm"
          variant="secondary"
          className="mt-2"
          onClick={() => {
            const n = Number(window.prompt(x.voucherAmount, "50"));
            if (n > 0) done(() => rpc("admin_grant_voucher", { _user: id, _amount: Math.round(n), _reason: "admin_gift" }));
          }}
        >
          <Gift aria-hidden />
          {x.voucher}
        </Button>

        {d.teacher && (
          <>
            <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">Premium Portfolio</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => {
                const m = Number(window.prompt(locale === "bn" ? "কত মাসের জন্য চালু করবেন?" : "Turn on for how many months?", "12"));
                if (m > 0) done(() => rpc("admin_set_portfolio", { _user: id, _enabled: true, _months: Math.round(m) }));
              }}>
                <Sparkles aria-hidden />
                {locale === "bn" ? "চালু / মেয়াদ বাড়ান" : "Turn on / extend"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => window.confirm(locale === "bn" ? "Portfolio বন্ধ করবেন?" : "Turn the portfolio off?") && done(() => rpc("admin_set_portfolio", { _user: id, _enabled: false, _months: 0 }))}>
                {locale === "bn" ? "বন্ধ করুন" : "Turn off"}
              </Button>
            </div>
          </>
        )}

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.message}</h3>
        <div className="mt-2 flex gap-2">
          <input value={msg} onChange={(e) => setMsg(e.target.value)} className="h-11 min-w-0 flex-1 rounded-[14px] border border-border-strong bg-surface/80 px-3" />
          <Button size="sm" disabled={!msg.trim()} onClick={() => done(() => rpc("send_message", { _body: msg, _to: id })).then(() => setMsg(""))}>
            <MessageCircle aria-hidden />
          </Button>
        </div>

        <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.note}</h3>
        <div className="mt-2 flex gap-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} className="h-11 min-w-0 flex-1 rounded-[14px] border border-border-strong bg-surface/80 px-3" />
          <Button size="sm" variant="secondary" disabled={!note.trim()} onClick={() => done(() => rpc("admin_add_user_note", { _user: id, _note: note })).then(() => setNote(""))}>
            <StickyNote aria-hidden />
          </Button>
        </div>
        <ul className="mt-2 grid gap-1.5 text-sm">
          {d.notes.map((n: U) => (
            <li key={n.id} className="rounded-xl bg-surface/70 px-3 py-2">
              {n.note}
              <span className="block text-xs text-muted">
                {n.admin?.full_name ?? ""} · {formatDate(n.created_at, locale, { dateStyle: "medium" })}
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export default function AdminUsers() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [role, setRole] = useState<string>(params.get("role") ?? "all");
  const [data, setData] = useState<{ total: number; items: U[] } | null>(null);
  const [limit, setLimit] = useState(50);
  const [open, setOpen] = useState<string | null>(params.get("open"));
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ _verification: "", _status: "", _district: "", _seen: "", _sort: "" });
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState("");
  const bn = locale === "bn";
  const args = { _q: q || null, _role: role === "all" ? null : role, ...f };

  const load = useCallback(() => {
    setBusy(true);
    rpc<{ total: number; items: U[] }>("admin_search_users", { ...args, _limit: limit })
      .then(setData)
      .finally(() => setBusy(false));
  }, [q, role, limit, f]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => setPicked([]), [q, role, f]);
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  return (
    <AdminPage title={x.sections.users} actions={
        <Button size="sm" variant="secondary" onClick={() => rpc<{ items: U[] }>("admin_search_users", { ...args, _limit: 5000 }).then((r) => downloadCsv("tsc-users", r.items))}>
          <Download aria-hidden />
          {bn ? `CSV (${data?.total ?? 0} জন)` : `CSV (${data?.total ?? 0})`}
        </Button>
      }>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.search} className="h-12 w-full rounded-full border border-border-strong bg-surface/80 pl-12 pr-4 focus:border-primary focus:outline-none" />
      </div>
      <Tabs value={role} onChange={setRole} items={[["all", x.all], ...ROLES.map((r) => [r, t.dash.role[r]] as [string, string])]} />
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["_verification", bn ? "সব verification" : "Any verification", ["verified", "under_review", "pending", "rejected"].map((k) => [k, t.account.verification[k as keyof typeof t.account.verification]])],
            ["_status", bn ? "সব account" : "Any account", Object.entries(x.statuses)],
            ["_seen", bn ? "সব সময়ের" : "Any activity", [["30d", bn ? "৩০ দিনে এসেছেন" : "Seen in 30 days"], ["away", bn ? "৩০ দিন আসেননি" : "Away 30+ days"], ["never", bn ? "এখনো ঢোকেননি" : "Never signed in"]]],
            ["_district", bn ? "সব জেলা" : "Any district", DISTRICTS.map((d) => [d.en, bn ? d.bn : d.en])],
            ["_sort", bn ? "নতুন আগে" : "Newest first", [["oldest", bn ? "পুরনো আগে" : "Oldest first"], ["seen", bn ? "শেষ দেখা" : "Last seen"], ["name", bn ? "নাম" : "Name"]]],
          ] as [keyof typeof f, string, string[][]][]
        ).map(([k, any, opts]) => (
          <select key={k} aria-label={any} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} className={cn("h-10 max-w-[11rem] rounded-full border bg-surface/80 px-3 text-sm font-semibold", f[k] ? "border-primary text-primary" : "border-border-strong text-muted")}>
            <option value="">{any}</option>
            {opts.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        ))}
      </div>
      {picked.length > 0 && (
        <div className="glass glass-strong sticky top-20 z-20 flex flex-wrap items-center gap-2 rounded-2xl p-3">
          <b className="text-sm">{bn ? `${picked.length} জন বাছাই` : `${picked.length} selected`}</b>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={bn ? "সবাইকে একসাথে বার্তা" : "Message them all"} className="h-10 min-w-0 flex-1 basis-40 rounded-full border border-border-strong bg-surface/80 px-4 text-sm" />
          <Button size="sm" disabled={!text.trim() || busy} onClick={async () => {
            if (!window.confirm(bn ? `${picked.length} জনকে এই বার্তা পাঠাবেন?` : `Send this to ${picked.length} people?`)) return;
            setBusy(true);
            const ok = await act(async () => { for (const id of picked) await rpc("send_message", { _body: text, _to: id }); }, x.done);
            setBusy(false);
            if (ok) setText(""), setPicked([]);
          }}>
            <Send aria-hidden />
            {bn ? "পাঠান" : "Send"}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setPicked([])}>
            <X aria-hidden />
          </Button>
        </div>
      )}
      {!data ? (
        <Spinner />
      ) : (
        <>
          <p className="text-sm text-muted">
            <button type="button" className="mr-3 min-h-10 font-bold text-primary" onClick={() => setPicked(picked.length ? [] : data.items.map((u) => u.id))}>{picked.length ? (bn ? "বাছাই বাতিল" : "Clear") : bn ? "সবাইকে বাছুন" : "Select all shown"}</button>
            {data.total} {busy && <Loader2 className="inline size-4 animate-spin" aria-hidden />}
          </p>
          <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
            {data.items.map((u) => (
              <Card key={u.id} className="flex min-w-0 items-center">
                <label className="grid shrink-0 cursor-pointer place-items-center self-stretch pl-4 pr-1">
                  <input type="checkbox" aria-label={u.full_name || u.email} checked={picked.includes(u.id)} onChange={() => setPicked((p) => (p.includes(u.id) ? p.filter((i) => i !== u.id) : [...p, u.id]))} className="size-5 accent-[var(--color-primary)]" />
                </label>
                <button type="button" onClick={() => setOpen(u.id)} className="flex w-full min-w-0 items-center gap-3 p-3 text-left">
                  <Avatar name={u.full_name} url={u.photo_url} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{u.full_name || u.email}</span>
                    <span className="block truncate text-xs text-muted">{[u.tsc_id, u.email, u.phone_number].filter(Boolean).join(" · ")}</span>
                  </span>
                  <span className="grid shrink-0 justify-items-end gap-1 text-xs">
                    <span className="font-bold">{(u.roles ?? []).map((r: string) => t.dash.role[r as keyof typeof t.dash.role]).join(", ")}</span>
                    {u.user_status !== "active" ? (
                      <span className="rounded-full bg-danger/10 px-2 font-bold text-danger">{x.statuses[u.user_status as keyof typeof x.statuses]}</span>
                    ) : u.verification_status ? (
                      <span className="text-muted">{t.account.verification[u.verification_status as keyof typeof t.account.verification]}</span>
                    ) : (
                      <span className="text-muted">{formatDate(u.created_at, locale, { dateStyle: "medium" })}</span>
                    )}
                  </span>
                </button>
              </Card>
            ))}
          </div>
          {data.items.length < data.total && (
            <Button variant="secondary" className="justify-self-center" onClick={() => setLimit((l) => l + 50)}>
              {x.loadMore}
            </Button>
          )}
        </>
      )}
      {open && <Detail id={open} onClose={() => setOpen(null)} onChanged={load} />}
    </AdminPage>
  );
}
