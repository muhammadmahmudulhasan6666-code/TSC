import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { type RoleKey, benefitText } from "~/content/benefits";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { Reveal } from "~/components/fx/reveal";
import { Button } from "~/components/ui/button";

/** Everything TSC gives, by who is asking; what is free says so. */
export function Benefits() {
  const { locale, href } = useLocale(), x = benefitText(locale), [role, setRole] = useState<RoleKey>("student"), r = x.roles[role];
  return (
    <section className="container-page py-16 sm:py-24">
      <Reveal from="blur" className="mb-7 grid gap-5 sm:flex sm:items-end sm:justify-between">
        <div><h2 className="text-3xl sm:text-4xl">{x.title}</h2><p className="mt-3 text-lg text-muted">{x.body}</p></div>
        <div role="tablist" className="glass flex gap-1 rounded-full p-1.5">
          {(Object.keys(x.roles) as RoleKey[]).map((k) => <button key={k} type="button" role="tab" aria-selected={role === k} onClick={() => setRole(k)} className={cn("relative min-h-11 flex-1 rounded-full px-5 font-bold transition-colors", role === k ? "bg-primary text-white" : "text-muted hover:text-text")}>{x.roles[k].tab}</button>)}
        </div>
      </Reveal>
      <ul key={role} role="tabpanel" className="grid grid-cols-1 overflow-hidden rounded-[28px] border border-border bg-surface/80 sm:grid-cols-2">
        {r.items.map(([title, body, to, free], i) => (
          <li key={title} className={cn("rise min-w-0 border-border [&:not(:first-child)]:max-sm:border-t sm:odd:border-r sm:[&:nth-child(n+3)]:border-t")} style={{ "--d": `${i * 0.05}s` } as React.CSSProperties}>
            <Link to={href(to)} className="group flex h-full items-start gap-4 p-5 hover:bg-primary/5 sm:p-7">
              <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><b className="text-xl">{title}</b><span className={cn("rounded-full px-2.5 py-0.5 text-xs font-bold", free ? "bg-brand-soft text-brand" : "bg-gold-soft text-gold-text")}>{free ? x.free : x.paid}</span></span><span className="mt-1.5 block text-muted">{body}</span></span>
              <ArrowUpRight className="mt-1 size-5 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-7 flex justify-center"><Button asChild size="lg"><Link to={href(r.to)}>{r.cta}<ArrowRight aria-hidden /></Link></Button></div>
    </section>
  );
}
