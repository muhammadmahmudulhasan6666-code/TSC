import { GraduationCap, PartyPopper } from "lucide-react";
import { useState } from "react";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";

/** Heading over the answers of a finished exam: the mistakes first, all of them one tap away. */
export function useLearn(miss: number, total: number) {
  const { locale } = useLocale(), bn = locale === "bn", n = (v: number) => formatNumber(v, locale);
  const [all, setAll] = useState(false), only = miss > 0 && !all;
  const tab = (on: boolean) => cn("min-h-11 rounded-full px-4 font-bold transition-colors", on ? "bg-primary text-on-primary" : "bg-text/6 text-muted hover:text-text");
  const head = (
    <div className="mt-2 grid gap-3">
      <h2 className="flex items-center gap-2 text-2xl">
        {miss ? <GraduationCap className="size-6 text-primary" aria-hidden /> : <PartyPopper className="size-6 text-gold" aria-hidden />}
        {miss ? (bn ? "এবার ভুলগুলো শিখে নাও" : "Now learn from the misses") : bn ? "একটাও ভুল নেই, দারুণ!" : "Not a single miss, brilliant!"}
      </h2>
      {miss > 0 && (
        <>
          <p className="text-muted">{bn ? "২ মিনিট দাও, সঠিক উত্তরগুলো দেখে নাও। পরের পরীক্ষায় এই নম্বরগুলো তোমার।" : "Give it two minutes and go through the right answers. Next time these marks are yours."}</p>
          <div className="flex gap-2" role="group"><button type="button" aria-pressed={only} className={tab(only)} onClick={() => setAll(false)}>{bn ? `ভুল ও ফাঁকা (${n(miss)})` : `Missed (${n(miss)})`}</button><button type="button" aria-pressed={!only} className={tab(!only)} onClick={() => setAll(true)}>{bn ? `সব প্রশ্ন (${n(total)})` : `All (${n(total)})`}</button></div>
        </>
      )}
    </div>
  );
  return { only, head };
}
