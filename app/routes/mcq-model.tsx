import { ArrowLeft, Clock, Loader2, MessageCircle, Minus, Play, Plus, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { type ModelAsk, OWN_SUBJECTS, PATTERNS, totalOf, usual, wrongShape } from "../../workers/core/patterns";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { modelText } from "~/content/model";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { type McqHome, type McqModels, getMcq, getModels, startModel } from "~/lib/mcq";
import { adminWhatsApp, usePublicSettings } from "~/lib/settings";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Premium } from "./mcq";

export const meta = ({ location }: { location: { pathname: string } }) => { const x = modelText(location.pathname.startsWith("/en") ? "en" : "bn"); return [{ title: x.metaTitle }, { name: "description", content: x.metaDesc }]; };
export const modelName = (code: string, bn: boolean) => { const p = PATTERNS.find((q) => q.code === code); return p ? (bn ? p.bn : p.en) : modelText(bn ? "bn" : "en").own; };
/** Three different papers must be possible (workers/core/model.ts, ROOM). */
const ROOM = 3;

export default function McqModel() {
  const { locale, href } = useLocale(), bn = locale === "bn", x = modelText(locale), y = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me } = useAuth(), go = useNavigate(), { contact } = usePublicSettings();
  const [d, setD] = useState<McqModels | null>(null), [home, setHome] = useState<McqHome | null>(null), [busy, setBusy] = useState(false);
  const [v, setV] = useState<ModelAsk>(() => ({ pattern: PATTERNS[0].code, parts: usual(PATTERNS[0]), minutes: PATTERNS[0].minutes }));
  useEffect(() => { getModels().then(setD).catch(() => {}); getMcq().then(setHome).catch(() => {}); }, [me]);
  const p = PATTERNS.find((q) => q.code === v.pattern), name = (s: string) => names[s]?.[1] ?? s;
  const thin = (parts: Record<string, number>) => Object.keys(parts).filter((s) => d && parts[s] * ROOM > (d.stock[s] ?? 0));
  const choose = (code: string) => { const q = PATTERNS.find((r) => r.code === code); setV(q ? { pattern: code, parts: usual(q, q.pick?.from.filter((s) => !d || (d.stock[s] ?? 0) >= q.pick!.n * ROOM)), minutes: q.minutes } : { pattern: "own", parts: { physics: 10, math: 10 }, minutes: 20 }); };
  const set = (s: string, k: number) => setV((c) => { const parts = { ...c.parts }; if (k <= 0 && (c.pattern === "own" || p?.pick?.from.includes(s))) delete parts[s]; else parts[s] = Math.max(1, Math.min(100, k)); return { ...c, parts }; });
  // A shape is ready when every subject can give three different papers.
  const ready = (q: (typeof PATTERNS)[number]) => !thin(q.must).length && (!q.pick || q.pick.from.filter((s) => !d || (d.stock[s] ?? 0) >= q.pick!.n * ROOM).length >= q.pick.k);
  useEffect(() => { if (d && p && !ready(p)) choose(PATTERNS.find(ready)?.code ?? "own"); }, [d]); // eslint-disable-line react-hooks/exhaustive-deps
  const bad = wrongShape(v), short = thin(v.parts), total = totalOf(v.parts), full = Object.entries(v.parts).reduce((a, [s, k]) => a + k * (p?.mark?.[s] ?? 1), 0), open = d?.mine.find((m) => m.open);
  const list = p ? [...Object.keys(p.must), ...Object.keys(v.parts).filter((s) => !(s in p.must))] : Object.keys(v.parts), others = (p ? (p.pick?.from ?? []) : OWN_SUBJECTS).filter((s) => !(s in v.parts) && (!d || d.stock[s] > 0));
  async function start() {
    if (!me) return go(href(`/login?next=${encodeURIComponent(href("/mcq/model"))}`));
    setBusy(true);
    try { go(href(`/mcq/play/model?r=${(await startModel(v)).id}`)); }
    catch (e) { const code = (e as { code?: string }).code; toast.error(code === "TS427" ? x.enough : code === "TS425" ? y.slow : (e as Error).message, { duration: 8000 }); setBusy(false); }
  }
  const step = "grid size-11 shrink-0 place-items-center rounded-full border border-border-strong bg-surface hover:border-primary disabled:opacity-40";
  return (
    <div className="container-page grid max-w-5xl grid-cols-1 gap-8 pb-28 pt-6 [&>*]:min-w-0">
      <Link to={href("/mcq")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{y.back}</Link>
      <div className="grid gap-3"><h1 className="text-4xl leading-tight [text-wrap:balance] sm:text-5xl">{x.title}</h1><p className="max-w-2xl text-lg text-muted">{x.lead}</p></div>
      {open && <Link to={href(`/mcq/play/model?r=${open.id}`)} className="flex min-h-16 items-center gap-3 rounded-[22px] bg-primary px-5 font-bold text-white"><Clock className="size-6" aria-hidden />{x.resume}: {modelName(open.pattern, bn)}</Link>}
      <section className="grid gap-4">
        <h2 className="text-2xl">{x.pick}</h2>
        <div role="radiogroup" aria-label={x.pick} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[...PATTERNS.map((q) => { const wait = !ready(q); return { code: q.code, title: bn ? q.bn : q.en, line: wait ? x.soon : `${x.q(n(totalOf(usual(q))))} · ${x.min(n(q.minutes))}`, wait }; }), { code: "own", title: x.own, line: x.ownBody, wait: false }].map((q) => (
            <button key={q.code} type="button" role="radio" aria-checked={v.pattern === q.code} disabled={q.wait} onClick={() => choose(q.code)} className={cn("min-h-20 rounded-[22px] border-2 bg-surface/90 p-4 text-left disabled:opacity-55", v.pattern === q.code ? "border-primary" : "border-border hover:border-primary/50")}><b className="block text-lg">{q.title}</b><span className="tabular text-sm text-muted">{q.line}</span></button>
          ))}
        </div>
      </section>
      <Card tint="violet"><CardBody className="grid gap-5 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl">{x.shape}</h2>{p && <Button size="sm" variant="ghost" onClick={() => choose(p.code)}><RotateCcw aria-hidden />{x.reset}</Button>}</div>
        {p && (bn ? p.noteBn : p.noteEn) && <p className="rounded-2xl bg-gold-soft p-3">{bn ? p.noteBn : p.noteEn}</p>}
        {p?.pick && <p className="text-muted">{x.choose(n(p.pick.k))}: {p.pick.from.map(name).join(", ")}. {p.pick.need && x.need(p.pick.need.map(name).join(bn ? " বা " : " or "))}</p>}
        <ul className="grid gap-3 md:grid-cols-2">
          {list.map((s) => (
            <li key={s} className="flex items-center gap-2 rounded-[18px] bg-surface/90 p-3">
              <span className="min-w-0 flex-1"><b className="block truncate">{name(s)}</b>{p?.mark && <span className="text-xs text-muted">{x.each(n(p.mark[s] ?? 1))}</span>}</span>
              <button type="button" className={step} onClick={() => set(s, (v.parts[s] ?? 0) - 1)} disabled={!!p && s in p.must && (v.parts[s] ?? 0) <= 1} aria-label={`${name(s)}: ${x.less}`}><Minus className="size-4" aria-hidden /></button>
              <input type="number" inputMode="numeric" min={1} max={100} value={v.parts[s] ?? ""} onChange={(e) => e.target.value && set(s, Math.round(Number(e.target.value)))} aria-label={`${name(s)}: ${y.count}`} className="tabular h-11 w-14 rounded-[14px] border border-border-strong bg-surface text-center text-lg font-bold" />
              <button type="button" className={step} onClick={() => set(s, (v.parts[s] ?? 0) + 1)} aria-label={`${name(s)}: ${x.more}`}><Plus className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ul>
        {!!others.length && <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-muted">{x.add}:</span>{others.map((s) => <button key={s} type="button" onClick={() => set(s, p?.pick?.n ?? 10)} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border-strong bg-surface/85 px-4 font-bold hover:border-primary"><Plus className="size-4" aria-hidden />{name(s)}</button>)}</div>}
        <label className="flex items-center gap-3"><Clock className="size-5 text-primary" aria-hidden /><b>{x.time}</b><input type="number" inputMode="numeric" min={5} max={200} value={v.minutes || ""} onChange={(e) => setV({ ...v, minutes: Math.round(Number(e.target.value)) })} className="tabular h-11 w-20 rounded-[14px] border border-border-strong bg-surface text-center text-lg font-bold" /></label>
        <p className="tabular text-lg font-bold" aria-live="polite">{x.sum(n(total), n(v.minutes), n(full))}<span className="block text-sm font-normal text-muted">{x.cut}</span></p>
        {bad ? (
          <div className="grid gap-3 rounded-[20px] bg-danger/10 p-4" role="alert">
            <p className="font-bold text-danger">{x.bad[bad]}</p>
            <div><b>{x.tell}</b><p className="text-sm text-muted">{x.tellBody}</p></div>
            {contact?.whatsapp && <Button variant="secondary" className="justify-self-start" asChild><a target="_blank" rel="noreferrer" href={adminWhatsApp(contact.whatsapp, x.tellText(modelName(v.pattern, bn), Object.entries(v.parts).map(([s, k]) => `${name(s)}: ${n(k)}`).join("\n"), n(v.minutes)))}><MessageCircle aria-hidden />{x.tellCta}</a></Button>}
          </div>
        ) : short.length ? <p className="rounded-[20px] bg-gold-soft p-4 font-bold">{x.stock(short.map(name).join(", "))}</p>
          : (!me || d?.may) && !open ? <div className="grid gap-2"><Button size="lg" className="justify-self-start" onClick={start} disabled={busy || !d}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}{me ? x.start : x.login}</Button><p className="text-sm text-muted">{x.startNote}</p></div> : null}
      </CardBody></Card>
      {d && !d.may && (d.plans.length && home ? <Premium plans={[]} modelPlans={d.plans} me={home.me} /> : me && <div className="grid justify-items-start gap-3 rounded-[28px] bg-gold-soft p-6"><h2 className="text-2xl">{x.locked}</h2><p>{x.lockedBody}</p><Button variant="secondary" asChild><Link to={href("/mcq#find")}>{x.mcq}</Link></Button></div>)}
      {me && d && (
        <section className="grid gap-3"><h2 className="text-2xl">{x.mine}</h2>
          {d.mine.length ? <ul className="grid gap-2">{d.mine.map((m) => <li key={m.id}><Link to={href(`/mcq/play/model?r=${m.id}`)} className="flex min-h-16 flex-wrap items-center justify-between gap-x-4 rounded-[20px] bg-surface/90 px-5 py-3 ring-1 ring-border hover:ring-primary"><span><b className="block">{modelName(m.pattern, bn)}</b><span className="text-sm text-muted">{formatDate(m.day, locale, { dateStyle: "medium" })} · {x.q(n(m.n))}</span></span><b className="tabular text-xl">{m.score === null ? x.running : `${n(m.score)}/${n(m.full)}`}</b></Link></li>)}</ul> : <p className="text-muted">{x.none}</p>}
        </section>
      )}
      <p className="text-sm text-muted">{x.source}</p>
    </div>
  );
}
