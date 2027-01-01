import { useState } from "react";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber, formatTaka } from "~/lib/format";

export interface Plan { code: string; price: number; days: number }
export const planMonths = (p: Plan) => Math.max(1, Math.round(p.days / 30.4));
export const planName = (p: Plan, bn: boolean) => { const m = planMonths(p), k = formatNumber(m, bn ? "bn" : "en"); return bn ? `${k} মাস` : m === 1 ? "1 month" : `${k} months`; };

/** The same service for a longer or shorter time, with what a month comes to and what a longer one really saves. */
export function Plans({ plans, value, onChange }: { plans: Plan[]; value: string; onChange: (code: string) => void }) {
  const { locale } = useLocale(), bn = locale === "bn", one = plans[0];
  return (
    <div role="radiogroup" aria-label={bn ? "কত দিনের জন্য" : "For how long"} className="grid gap-2 sm:grid-cols-2">
      {plans.map((p) => {
        const m = planMonths(p), on = p.code === value, save = planMonths(one) === 1 ? one.price * m - p.price : 0;
        return (
          <button key={p.code} type="button" role="radio" aria-checked={on} onClick={() => onChange(p.code)} className={cn("flex min-h-20 items-center justify-between gap-3 rounded-[20px] border-2 bg-surface/90 px-4 py-3 text-left", on ? "border-primary" : "border-border hover:border-primary/50")}>
            <span><b className="block text-lg">{planName(p, bn)}</b>{save > 0 && <span className="text-sm font-bold text-brand">{bn ? `${formatTaka(save, locale)} বাঁচে` : `Saves ${formatTaka(save, locale)}`}</span>}</span>
            <span className="text-right"><b className="tabular block text-2xl">{formatTaka(p.price, locale)}</b>{m > 1 && <span className="tabular text-sm text-muted">{bn ? `মাসে প্রায় ${formatTaka(Math.round(p.price / m), locale)}` : `about ${formatTaka(Math.round(p.price / m), locale)} a month`}</span>}</span>
          </button>
        );
      })}
    </div>
  );
}
export const usePlan = (plans: Plan[] | undefined) => { const [v, set] = useState(""); return [v || plans?.[0]?.code || "", set] as const; };
