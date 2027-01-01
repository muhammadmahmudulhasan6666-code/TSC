import { Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatNumber } from "~/lib/format";
import type { McqHome } from "~/lib/mcq";

/** The exam day runs from 6 am to 6 am: how long until the free exams open again, by the server's clock. */
export function NextDay({ d }: { d: McqHome }) {
  const { locale } = useLocale(), bn = locale === "bn", [now, setNow] = useState(Date.now), [end] = useState(() => now + Date.parse(d.next_day) - Date.parse(d.now));
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((end - now) / 1000)), two = (v: number) => formatNumber(v, locale).padStart(2, bn ? "০" : "0");
  const used = Math.min(d.me?.used ?? 0, d.free_per_day), k = formatNumber(d.free_per_day, locale);
  return (
    <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl bg-surface/80 px-4 py-3" data-next-day>
      <Clock className="size-5 text-primary" aria-hidden />
      <span>{bn ? `আজকের free: ${k}টার মধ্যে ${formatNumber(used, locale)}টা দিয়েছ` : `Free today: ${used} of ${k} taken`}</span>
      <span className="text-muted">{bn ? "সকাল ৬টায় আবার" : "New ones at 6 am"}: <b className="tabular text-text" role="timer">{two(Math.floor(s / 3600))}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}</b></span>
    </p>
  );
}
