import { CheckCircle2, ExternalLink, Lightbulb, ListOrdered, Sparkles, Zap } from "lucide-react";
import { Fragment } from "react";
import { curve } from "../../../workers/core/calc";
import { solveText } from "~/content/solve";
import { useLocale } from "~/i18n";
import type { Solved } from "~/lib/solve";
import { Tex } from "~/components/ui/tex";

/** Words with formulas in the line, and formulas standing alone between $$ signs. */
export function Written({ text, subject }: { text: string; subject?: string }) {
  return (
    <div className="grid grid-cols-1 gap-2.5 leading-relaxed [overflow-wrap:anywhere] [&>*]:min-w-0">
      {text.split(/\$\$([\s\S]+?)\$\$/).map((part, i) => i % 2 ? <div key={i} tabIndex={0} className="overflow-x-auto overflow-y-hidden py-1 text-center text-lg"><Tex>{`$\\displaystyle ${part.replace(/\s+/g, " ").trim()}$`}</Tex></div>
        : part.split(/\n+/).filter((l) => l.trim()).map((l, k) => { const dot = l.match(/^\s*[-*•]\s+(.*)$/); return <Fragment key={`${i}-${k}`}>{dot ? <p className="flex gap-2"><span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" /><span className="min-w-0"><Tex subject={subject}>{dot[1]}</Tex></span></p> : <p><Tex subject={subject}>{l.replace(/^#+\s*/, "")}</Tex></p>}</Fragment>; }))}
    </div>
  );
}

const W = 560, H = 300, P = 34;
/** A curve TSCI asked for, drawn from its formula. */
function Graph({ plot, label }: { plot: NonNullable<Solved["plot"]>; label: string }) {
  const lines = curve(plot.f, plot.from, plot.to), ys = lines.flat().map(([, y]) => y).sort((a, b) => a - b);
  if (ys.length < 8) return null;
  const cut = lines.length > 1 ? Math.floor(ys.length * 0.06) : 0, lo = Math.min(0, ys[cut]), hi = Math.max(0, ys[ys.length - 1 - cut]), span = hi - lo || 1, x0 = plot.from, dx = plot.to - plot.from;
  const X = (x: number) => P + ((x - x0) / dx) * (W - 2 * P), Y = (y: number) => H - P - ((Math.max(lo, Math.min(hi, y)) - lo) / span) * (H - 2 * P), nice = (v: number) => String(Math.round(v * 100) / 100);
  return (
    <figure className="rounded-[20px] bg-surface p-3 ring-1 ring-border"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: y = ${plot.f}`} className="w-full text-muted">
      {[0, 1, 2, 3, 4].map((i) => { const x = x0 + (dx * i) / 4, y = lo + (span * i) / 4; return <g key={i} fontSize="13" fill="currentColor"><line x1={X(x)} x2={X(x)} y1={P} y2={H - P} stroke="currentColor" opacity=".15" /><line x1={P} x2={W - P} y1={Y(y)} y2={Y(y)} stroke="currentColor" opacity=".15" /><text x={X(x)} y={H - 10} textAnchor="middle">{nice(x)}</text><text x={P - 5} y={Y(y) + 4} textAnchor="end">{nice(y)}</text></g>; })}
      <line x1={P} x2={W - P} y1={Y(0)} y2={Y(0)} stroke="currentColor" opacity=".7" />{x0 <= 0 && plot.to >= 0 && <line x1={X(0)} x2={X(0)} y1={P} y2={H - P} stroke="currentColor" opacity=".7" />}
      {lines.map((l, i) => <polyline key={i} points={l.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ")} fill="none" stroke="var(--primary)" strokeWidth="3" strokeLinejoin="round" />)}
    </svg><figcaption className="text-center text-sm text-muted"><Tex>{`$y = ${plot.f.replace(/\*/g, " ")}$`}</Tex></figcaption></figure>
  );
}

const LOOK = [[Lightbulb, "text-gold-text bg-gold-soft"], [ListOrdered, "text-violet bg-violet/10"], [CheckCircle2, "text-brand bg-brand-soft"], [Zap, "text-primary bg-primary/10"]] as const;
/** A solution in its parts, the answer itself first. */
export function Answer({ a, example }: { a: Pick<Solved, "text" | "subject" | "plot" | "checked" | "sources">; example?: boolean }) {
  const { locale } = useLocale(), x = solveText(locale), bits = a.text.split(/^##\s*(.+)$/m), parts = bits.slice(1).flatMap((h, i, all) => (i % 2 ? [] : [[h.trim(), all[i + 1].trim()]])), isAnswer = (h: string) => /^(উত্তর|Answer)$/.test(h), final = parts.find(([h]) => isAnswer(h));
  return (
    <div className="grid grid-cols-1 gap-4 [&>*]:min-w-0">
      {final && <section className="grid gap-2 rounded-[22px] bg-brand-soft p-5 ring-1 ring-brand/25"><h2 className="flex flex-wrap items-center gap-2 text-lg text-brand"><CheckCircle2 className="size-5" aria-hidden />{x.answer}{a.checked && <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-bold">{x.checked}</span>}</h2><div className="text-xl font-bold"><Written text={final[1]} subject={a.subject} /></div></section>}
      {!parts.length && <Written text={a.text} subject={a.subject} />}
      {parts.map(([h, body], i) => { if (isAnswer(h)) return null; const [Icon, tone] = LOOK[Math.min(i, 3)]; return <section key={h} className="rounded-[22px] bg-surface/90 p-5 ring-1 ring-border"><h2 className="mb-3 flex items-center gap-2.5 text-xl"><span className={`grid size-9 shrink-0 place-items-center rounded-full ${tone}`}><Icon className="size-5" aria-hidden /></span>{h}</h2><Written text={body} subject={a.subject} /></section>; })}
      {a.plot && <Graph plot={a.plot} label={x.graph} />}
      {!!a.sources.length && <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm"><b>{x.sources}:</b>{a.sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 text-primary underline underline-offset-2">{s.title} (Wikipedia)<ExternalLink className="size-3.5" aria-hidden /></a>)}</p>}
      {!example && <p className="flex items-start gap-2 text-sm text-muted"><Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />{x.ai}</p>}
    </div>
  );
}
