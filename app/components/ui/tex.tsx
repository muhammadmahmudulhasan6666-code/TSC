import { Fragment, useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { mathParts, solution } from "~/lib/math";

type Draw = (tex: string) => string | null;
let draw: Draw | null = null, loading: Promise<Draw> | null = null;
const load = () => (loading ??= import("~/lib/katex").then((m) => (draw = m.toHtml)));

/** Text of a question with its formulas set in LaTeX. Until the typesetter is there, and for anything it cannot set, the plain text shows. */
export function Tex({ children, subject, lines }: { children: string | null | undefined; subject?: string | null; /** Stretches drawn underlined (lib/underline). */ lines?: [number, number][] }) {
  const parts = mathParts(children ?? "", subject), need = parts.some((p) => "tex" in p);
  const [, again] = useState(0);
  useEffect(() => { if (need && !draw) void load().then(() => again((n) => n + 1), () => { loading = null; }); }, [need]);
  if (lines?.length && children) return <>{lines.map(([a, b], i) => <Fragment key={a}>{children.slice(i ? lines[i - 1][1] : 0, a)}<u className="underline decoration-2 underline-offset-4">{children.slice(a, b)}</u></Fragment>)}{children.slice(lines.at(-1)![1])}</>;
  return (
    <>
      {parts.map((p, i) => {
        if ("text" in p) return <Fragment key={i}>{p.text}</Fragment>;
        const html = draw?.(p.tex);
        return html ? <span key={i} className="tex" dangerouslySetInnerHTML={{ __html: html }} /> : <Fragment key={i}>{p.raw}</Fragment>;
      })}
    </>
  );
}

/** The worked answer, and the shortcut in a box of its own. */
export function Solution({ text, subject, label }: { text: string | null | undefined; subject?: string | null; label: string }) {
  const { steps, trick } = solution(text);
  return (
    <>
      {steps && <div className="rounded-2xl bg-brand-soft/60 p-4 text-text"><b className="mb-1 block text-brand">{label}</b><p className="whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]"><Tex subject={subject}>{steps}</Tex></p></div>}
      {trick && <div className="rounded-2xl bg-gold-soft p-4 text-text"><b className="mb-1 flex items-center gap-1.5 text-gold-text"><Zap className="size-4" aria-hidden />MMH Trick</b><p className="whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]"><Tex subject={subject}>{trick}</Tex></p></div>}
    </>
  );
}
