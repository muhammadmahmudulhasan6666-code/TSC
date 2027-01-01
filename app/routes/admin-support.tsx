import { Check, ChevronDown, Mail, MessageCircle, Phone, Send, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { whatsappLink } from "~/lib/money";
import { AdminPage, CsvButton, Person, Spinner, Tabs, act, rpc, useTab } from "~/components/admin/kit";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "Support: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type S = Record<string, any>;
const TABS = ["open", "resolved", "declined", "all"] as const;
const DETAIL: Record<string, [string, string]> = { services: ["যা চান", "Wants"], needs: ["যা চান", "Wants"], answers: ["উত্তর", "Answers"], education_level: ["শ্রেণি", "Level"], exam_context: ["কোন পরীক্ষা", "Exam"], content_types: ["কী ধরনের", "Kind"], deadline: ["কবের মধ্যে", "Needed by"], length: ["কত বড়", "Length"] };
const flat = (v: unknown): string => (Array.isArray(v) ? v.map(flat).filter(Boolean).join(", ") : v && typeof v === "object" ? Object.entries(v).map(([k, x]) => `${k}: ${flat(x)}`).join(" · ") : String(v ?? ""));
const HELLO = "আসসালামু আলাইকুম,\n\n", BYE = "\n\nভালো থাকবেন।\nTSC Support";
const READY: [string, string, string][] = [
  ["Password", "আপনার TSC password নতুন করে নিন", `${HELLO}এক মিনিটেই নতুন password নিতে পারবেন:\n১. https://tscmmh.bd/forgot-password খুলুন\n২. এই email-টা লিখুন\n৩. Inbox-এ আসা link-এ চাপ দিয়ে নতুন password দিন\n\nEmail না এলে Spam folder-টা একবার দেখুন। তবুও না হলে WhatsApp-এ জানান, আমরা আছি।${BYE}`],
  ["Account নেই", "আপনার TSC account নিয়ে", `${HELLO}এই email দিয়ে TSC-তে কোনো account পাইনি। হয়তো অন্য email দিয়ে খুলেছিলেন। মনে থাকলে সেই email দিয়ে https://tscmmh.bd/forgot-password থেকে নতুন password নিন।\n\nমনে না পড়লে https://tscmmh.bd/register থেকে নতুন account খুলুন, এক মিনিট লাগে।${BYE}`],
  ["আরও তথ্য চাই", "আপনার অনুরোধ নিয়ে একটা প্রশ্ন", `${HELLO}আপনার অনুরোধ পেয়েছি। ঠিকমতো সাহায্য করতে আর একটা কথা জানা দরকার: ${BYE}`],
];

/** Everything one person asked, answered with one mail. */
function Ask({ rows, reload }: { rows: S[]; reload: () => void }) {
  const { t, locale } = useLocale();
  const x = t.admin, bn = locale === "bn", s = rows[0], ids = rows.map((r) => r.id), acc = s.account, d = rows.find((r) => r.draft)?.draft;
  const [open, setOpen] = useState(false);
  const [to, setTo] = useState<string>(d?.to_addr ?? acc?.email ?? s.email ?? "");
  const [subject, setSubject] = useState<string>(d?.subject ?? "");
  const [body, setBody] = useState<string>(d?.body ?? "");
  const [busy, setBusy] = useState(false);
  const mails = [...new Map(rows.flatMap((r) => r.mails as S[]).map((m) => [m.id, m])).values()], emails = [...new Set(rows.map((r) => r.email).filter(Boolean))], live = ["new", "in_progress"].includes(s.status);
  const set = (_status: string) => act(() => rpc("admin_update_support", { _keys: ids, _status, _note: null }), x.done).then((ok) => ok && reload());
  const send = async () => {
    if (!window.confirm(bn ? `${to} ঠিকানায় email যাবে। পাঠাবেন?` : `Send this e-mail to ${to}?`)) return;
    setBusy(true);
    const ok = await act(() => rpc("admin_support_reply", { _keys: ids, _to: to, _subject: subject, _body: body }), bn ? "Email পাঠানো হচ্ছে" : "The e-mail is on its way");
    setBusy(false);
    if (ok) reload();
  };
  const box = "w-full rounded-[14px] border border-border-strong bg-surface p-3 focus:border-primary focus:outline-none";
  return (
    <Card className={cn("min-w-0", open && "ring-2 ring-primary/40")}>
      <CardBody className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex flex-wrap gap-2"><span className="rounded-full bg-violet/10 px-2.5 py-1 text-xs font-bold text-violet">{x.supportKinds[s.kind as keyof typeof x.supportKinds]}</span><span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", s.status === "resolved" ? "bg-brand-soft text-brand" : s.status === "declined" ? "bg-danger/10 text-danger" : "bg-gold-soft text-gold")}>{x.supportStatus[s.status as keyof typeof x.supportStatus]}</span>{rows.length > 1 && <span className="rounded-full bg-text/6 px-2.5 py-1 text-xs font-bold">{bn ? `${formatNumber(rows.length, locale)} বার লিখেছেন` : `Wrote ${rows.length} times`}</span>}</span>
          <span className="text-xs text-muted">{formatDate(s.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
        </div>
        <div><b className="text-lg">{(s.subject !== "password_recovery" && s.name) || acc?.full_name || s.email || "-"}</b><p className="text-sm text-muted [overflow-wrap:anywhere]">{[...emails, s.phone, s.role].filter(Boolean).join(" · ")}</p></div>
        <p className={cn("rounded-xl px-3 py-2 text-sm", acc ? "bg-brand-soft text-brand" : "bg-gold-soft text-gold")}>{acc ? <>{bn ? "TSC account আছে: " : "Has an account: "}<Person p={acc} /></> : bn ? "এই email দিয়ে TSC-তে কোনো account নেই" : "No TSC account has this e-mail"}</p>
        {rows.slice(0, open ? 20 : 1).map((r) => (
          <div key={r.id} className="grid gap-1">
            {r.subject && <b>{r.subject === "password_recovery" ? (bn ? "Password ফেরত চান" : "Wants the password back") : r.subject.replace(/^Old site: /, "")}</b>}
            {r.message && r.message !== "{}" && r.subject !== "password_recovery" && <p className="whitespace-pre-line [overflow-wrap:anywhere]">{r.message}</p>}
            {r.details && Object.entries(r.details).filter(([, v]) => flat(v)).map(([k, v]) => <p key={k} className="text-sm [overflow-wrap:anywhere]"><span className="text-muted">{DETAIL[k]?.[bn ? 0 : 1] ?? k}:</span> {flat(v)}</p>)}
          </div>
        ))}
        {s.admin_note && <p className="rounded-xl bg-gold-soft p-2 text-sm text-gold">{s.admin_note}</p>}
        {mails.map((m) => <details key={m.id} className="rounded-2xl bg-text/5 p-3"><summary className="cursor-pointer font-bold">{m.status === "sent" ? (bn ? "উত্তর গেছে" : "Answered") : m.status === "failed" ? (bn ? "Email যায়নি" : "Mail failed") : bn ? "Email যাচ্ছে" : "Sending"}: {m.subject}</summary><p className="mt-2 whitespace-pre-line text-sm [overflow-wrap:anywhere]">{m.to_addr}{"\n"}{m.body}</p></details>)}
        {d?.hint && <p className="rounded-2xl bg-brand-soft p-3 text-brand"><b className="block">{bn ? "Claude-এর পরামর্শ" : "Claude's advice"}</b>{d.hint}</p>}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={open ? "ghost" : "primary"} aria-expanded={open} onClick={() => setOpen(!open)}><Mail aria-hidden />{bn ? (d ? "তৈরি উত্তরটা দেখুন" : "Email-এ উত্তর") : d ? "See the ready answer" : "Answer by e-mail"}<ChevronDown className={cn("transition-transform", open && "rotate-180")} aria-hidden /></Button>
          {s.phone && <><Button asChild size="sm" variant="secondary"><a href={`tel:${s.phone}`}><Phone aria-hidden />Call</a></Button><Button asChild size="sm" variant="secondary"><a href={whatsappLink(s.phone)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />WhatsApp</a></Button></>}
          {live ? <><Button size="sm" variant="secondary" onClick={() => set("resolved")}><Check aria-hidden />{x.supportStatus.resolved}</Button><Button size="sm" variant="ghost" onClick={() => set("declined")}><X aria-hidden />{x.supportStatus.declined}</Button></> : <Button size="sm" variant="ghost" onClick={() => set("in_progress")}>{bn ? "আবার খুলুন" : "Open again"}</Button>}
        </div>
        {open && (
          <div className="grid gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap gap-1.5">{READY.map(([k, a, b]) => <button key={k} type="button" onClick={() => (setSubject(a), setBody(b))} className="min-h-9 rounded-full border border-border-strong px-3 text-sm font-bold text-muted hover:border-primary hover:text-text">{k}</button>)}</div>
            <label className="grid gap-1 text-sm font-bold">{bn ? "যে ঠিকানায় যাবে" : "To"}<input type="email" value={to} onChange={(e) => setTo(e.target.value)} className={cn(box, "text-base font-normal")} /></label>
            <label className="grid gap-1 text-sm font-bold">{bn ? "বিষয়" : "Subject"}<input value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} className={cn(box, "text-base font-normal")} /></label>
            <label className="grid gap-1 text-sm font-bold">{bn ? "লেখা" : "Text"}<textarea rows={11} value={body} maxLength={4000} onChange={(e) => setBody(e.target.value)} className={cn(box, "text-base font-normal")} /></label>
            <Button className="justify-self-start" disabled={busy || !to.trim() || !subject.trim() || !body.trim()} onClick={send}><Send aria-hidden />{rows.length > 1 && live ? (bn ? `পাঠান, ${formatNumber(rows.length, locale)}টাই সমাধান` : `Send and resolve all ${rows.length}`) : bn ? "পাঠান ও সমাধান" : "Send and resolve"}</Button>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

export default function AdminSupport() {
  const { t, locale } = useLocale();
  const x = t.admin, bn = locale === "bn";
  const [tab, setTab] = useTab(TABS, "open");
  const [rows, setRows] = useState<S[] | null>(null);
  const load = useCallback(() => rpc<S[]>("admin_list_support", { _status: "all" }).then((r) => setRows(r ?? []), () => setRows([])), []);
  useEffect(() => void load(), [load]);
  const is = (s: S, k: (typeof TABS)[number]) => k === "all" || (k === "open" ? ["new", "in_progress"].includes(s.status) : s.status === k);
  const groups = useMemo(() => {
    const by = new Map<string, S[]>();
    for (const s of (rows ?? []).filter((r) => is(r, tab))) {
      const k = `${s.draft?.to_addr ?? s.account?.tsc_id ?? s.email?.toLowerCase() ?? s.phone ?? s.id}|${s.kind}|${s.status === "in_progress" ? "new" : s.status}`;
      by.set(k, [...(by.get(k) ?? []), s]);
    }
    return [...by.entries()];
  }, [rows, tab]);
  const n = (k: (typeof TABS)[number]) => rows?.filter((s) => is(s, k)).length;
  return (
    <AdminPage title={x.sections.support} actions={<CsvButton name="tsc-support" rows={rows?.map(({ account, draft: _d, mails: _m, ...s }) => ({ ...s, account: account?.tsc_id })) ?? null} />}>
      <Tabs value={tab} onChange={setTab} items={[["open", bn ? "উত্তর বাকি" : "To answer", n("open")], ["resolved", x.supportStatus.resolved, n("resolved")], ["declined", x.supportStatus.declined, n("declined")], ["all", x.all, n("all")]]} />
      {!rows ? <Spinner /> : !groups.length ? <Card><CardBody className="py-12 text-center text-muted">{x.nothing}</CardBody></Card> : (
        <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">{groups.map(([k, g]) => <Ask key={`${tab}${k}`} rows={g} reload={load} />)}</div>
      )}
    </AdminPage>
  );
}
