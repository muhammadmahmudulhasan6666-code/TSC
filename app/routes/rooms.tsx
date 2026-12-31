import { ArrowLeft, ArrowRight, Flag, Loader2, MessagesSquare, Reply, Send, ShieldCheck, Trash2, X } from "lucide-react";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/rooms";
import { roomText } from "~/content/rooms";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { findContact } from "~/lib/contact-guard";
import { formatDate, formatNumber } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { Reveal } from "~/components/fx/reveal";
import { Avatar } from "~/components/teachers/teacher-card";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

interface Msg { id: string; body: string; at: string; mine: boolean; by: { name: string | null; line: string | null; photo: string | null; admin: boolean }; reply: { name: string | null; body: string } | null }
interface RoomInfo { code: string; today: number; last: string | null }

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({ path: location.pathname, bn: { title: `${roomText("bn").title} | TSC`, description: roomText("bn").lead }, en: { title: `${roomText("en").title} | TSC`, description: roomText("en").lead } });

function List() {
  const { locale, href } = useLocale(), x = roomText(locale), { me, ready } = useAuth(), [d, setD] = useState<RoomInfo[] | null>(null);
  useEffect(() => {
    if (me) call<RoomInfo[]>("room_list").then(setD, () => setD([]));
  }, [me]);
  const codes = me ? (d ?? []).map((r) => r.code) : Object.keys(x.names);
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-10 [&>*]:min-w-0">
      <Reveal from="blur"><h1 className="text-4xl sm:text-5xl">{x.title}</h1><p className="mt-3 text-lg text-muted">{x.lead}</p></Reveal>
      {!ready || (me && !d) ? <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden /> : !codes.length ? <Card tint="gold"><CardBody className="py-10 text-center">{x.verify}</CardBody></Card> : (
        <ul className="grid grid-cols-1 gap-3">
          {codes.map((code) => {
            const r = d?.find((v) => v.code === code), [name, about] = x.names[code];
            return (
              <li key={code} className="min-w-0"><Link to={me ? href(`/rooms/${code}`) : `${href("/login")}?next=${encodeURIComponent(href(`/rooms/${code}`))}`} className="block"><Card tint={code === "teachers" ? "gold" : "mint"} className="lift"><CardBody className="flex items-center gap-4 p-5">
                <span className="grid size-13 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><MessagesSquare className="size-6" aria-hidden /></span>
                <span className="min-w-0 flex-1"><b className="block text-xl">{name}</b><span className="block truncate text-muted">{r?.last ?? about}</span></span>
                <span className="shrink-0 text-sm font-bold text-[var(--accent)]">{r?.today ? x.today(formatNumber(r.today, locale)) : <ArrowRight className="size-5" aria-hidden />}</span>
              </CardBody></Card></Link></li>
            );
          })}
        </ul>
      )}
      {!me && ready && <Button asChild className="justify-self-start"><Link to={`${href("/login")}?next=${encodeURIComponent(href("/rooms"))}`}>{x.login}</Link></Button>}
      <p className="flex items-start gap-2 text-muted"><ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />{x.rules}</p>
    </div>
  );
}

function Talk({ room }: { room: string }) {
  const { locale, href } = useLocale(), x = roomText(locale), { me, ready } = useAuth();
  const [list, setList] = useState<Msg[] | null>(null), [more, setMore] = useState(false), [muted, setMuted] = useState<string | null>(null), [text, setText] = useState(""), [to, setTo] = useState<Msg | null>(null), [busy, setBusy] = useState(false), [pick, setPick] = useState<string | null>(null), [no, setNo] = useState(false);
  const box = useRef<HTMLDivElement>(null), input = useRef<HTMLTextAreaElement>(null), low = useRef(true);
  const down = () => requestAnimationFrame(() => box.current?.scrollTo({ top: box.current.scrollHeight }));
  const load = useCallback(async () => {
    const r = await call<{ items: Msg[]; more: boolean; muted_until: string | null }>("room_read", { _room: room });
    setMuted(r.muted_until);
    // Messages scrolled back to stay; the latest sixty are taken fresh, so a removed one goes.
    setList((o) => { const first = r.items[0]?.at, old = first ? (o ?? []).filter((m) => m.at < first) : []; if (!old.length) setMore(r.more); return [...old, ...r.items]; });
    if (low.current) down();
  }, [room]);
  useEffect(() => {
    if (!me) return;
    setList(null); low.current = true;
    load().catch(() => setNo(true));
    // Only while the page is on screen.
    const t = setInterval(() => document.visibilityState === "visible" && load().catch(() => {}), 8000);
    return () => clearInterval(t);
  }, [me, load]);
  async function older() {
    const el = box.current!, h = el.scrollHeight, r = await call<{ items: Msg[]; more: boolean }>("room_read", { _room: room, _before: list![0].at }).catch(() => null);
    if (!r) return;
    setMore(r.more); setList((o) => [...r.items, ...(o ?? [])]);
    requestAnimationFrame(() => (el.scrollTop = el.scrollHeight - h));
  }
  async function send(e?: FormEvent) {
    e?.preventDefault();
    const body = text.trim();
    if (!body || busy) return;
    if (findContact(body)) return toast.error(x.err.contact);
    setBusy(true);
    try {
      const m = await call<Msg>("room_send", { _room: room, _body: body, _reply: to?.id ?? null });
      setList((o) => [...(o ?? []), m]); setText(""); setTo(null); down();
    } catch (er) {
      const m = (er as Error).message;
      toast.error(/contact/.test(m) ? x.err.contact : /rude/.test(m) ? x.err.rude : /secret/.test(m) ? x.err.secret : /too fast/.test(m) ? x.err.fast : /muted/.test(m) ? x.err.muted : x.err.any);
    }
    setBusy(false);
  }
  const run = (fn: string, id: string, ok: string) => call(fn, { _id: id }).then(() => { toast.success(ok); setPick(null); return load(); }, () => toast.error(x.err.any));
  const name = x.names[room]?.[0];
  if (!name || no || (ready && !me)) return <List />;
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 pb-4 pt-4">
      <Card className="overflow-hidden"><div className="relative flex h-[calc(100dvh-13.5rem)] min-h-[420px] flex-col sm:h-[calc(100dvh-9rem)]">
        <header className="flex items-center gap-3 border-b border-border p-3 sm:p-4">
          <Link to={href("/rooms")} aria-label={x.title} className="grid size-11 place-items-center rounded-full hover:bg-text/8"><ArrowLeft className="size-5" aria-hidden /></Link>
          <h1 className="min-w-0 flex-1 truncate text-xl">{name}</h1>
        </header>
        <div ref={box} onScroll={(e) => { const el = e.currentTarget; low.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto overscroll-contain p-3 sm:p-5">
          {!list ? <Loader2 className="m-auto size-8 animate-spin text-primary" aria-hidden /> : !list.length ? <p className="m-auto text-center text-lg text-muted">{x.empty}</p> : <>
            {more && <Button size="sm" variant="ghost" className="self-center" onClick={older}>{x.older}</Button>}
            {list.map((m, i) => {
              const same = list[i - 1] && !m.mine && list[i - 1].by.name === m.by.name && list[i - 1].by.line === m.by.line && !list[i - 1].mine;
              return (
                <div key={m.id} className={cn("flex max-w-[88%] gap-2", m.mine ? "self-end" : "self-start")}>
                  {!m.mine && <span className="w-9 shrink-0">{!same && <Avatar name={m.by.name} url={m.by.photo} size={36} />}</span>}
                  <div className="min-w-0">
                    {!m.mine && !same && <p className="mb-0.5 truncate text-sm"><b>{m.by.admin ? `TSC ${x.admin}` : m.by.name ?? x.hidden}</b>{m.by.line && <span className="text-muted"> · {m.by.line}</span>}</p>}
                    <button type="button" aria-expanded={pick === m.id} onClick={() => setPick(pick === m.id ? null : m.id)} className={cn("block w-full rounded-[18px] px-4 py-2.5 text-left", m.mine ? "bg-primary text-white" : "bg-text/6")}>
                      {m.reply && <span className={cn("mb-1.5 block truncate border-l-2 pl-2 text-sm", m.mine ? "border-white/70" : "border-primary text-muted")}><b>{m.reply.name ?? x.hidden}</b>: {m.reply.body}</span>}
                      <span className="block whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">{m.body}</span>
                      <span className={cn("tabular block text-right text-[11px]", m.mine ? "text-white/85" : "text-muted")}>{formatDate(m.at, locale, { hour: "numeric", minute: "2-digit", ...(m.at.slice(0, 10) === new Date().toISOString().slice(0, 10) ? {} : { day: "numeric", month: "short" }) })}</span>
                    </button>
                    {pick === m.id && <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setTo(m); setPick(null); input.current?.focus(); }}><Reply aria-hidden />{x.reply}</Button>
                      {m.mine ? <Button size="sm" variant="ghost" onClick={() => run("room_remove", m.id, x.removed)}><Trash2 aria-hidden />{x.remove}</Button> : <Button size="sm" variant="ghost" onClick={() => run("room_report", m.id, x.reported)}><Flag aria-hidden />{x.report}</Button>}
                    </div>}
                  </div>
                </div>
              );
            })}
          </>}
        </div>
        {muted ? <p className="border-t border-border p-4 text-center text-muted">{x.mutedTill(formatDate(muted, locale, { day: "numeric", month: "long" }))}</p> : (
          <form onSubmit={send} className="border-t border-border p-3">
            {to && <p className="mb-2 flex items-center gap-2 rounded-xl bg-primary/8 px-3 py-1.5 text-sm"><Reply className="size-4 shrink-0 text-primary" aria-hidden /><span className="min-w-0 flex-1 truncate"><b>{to.mine ? me?.fullName : to.by.name ?? x.hidden}</b>: {to.body}</span><button type="button" aria-label={x.cancel} onClick={() => setTo(null)} className="grid size-8 place-items-center"><X className="size-4" aria-hidden /></button></p>}
            <div className="flex items-end gap-2">
              <textarea ref={input} rows={1} value={text} maxLength={600} aria-label={x.write} placeholder={x.write} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && innerWidth >= 640 && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} className="max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-[24px] border border-border-strong bg-surface px-4 py-3 [field-sizing:content] focus:border-primary focus:outline-none" />
              <button type="submit" disabled={busy || !text.trim()} aria-label={x.send} className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white disabled:opacity-45"><Send className="size-5" aria-hidden /></button>
            </div>
          </form>
        )}
      </div></Card>
    </div>
  );
}

export default function Rooms() {
  const { room } = useParams();
  return room ? <Talk key={room} room={room} /> : <List />;
}
