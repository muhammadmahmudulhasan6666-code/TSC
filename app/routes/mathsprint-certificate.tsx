import { Printer, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { openShare } from "~/components/site/social";
import { useLocale } from "~/i18n";
import { levelLabel } from "~/data/education";
import { formatDate, formatNumber } from "~/lib/format";
import { msCertificate } from "~/lib/mathsprint";
import { Button } from "~/components/ui/button";

export const meta = () => [{ title: "MathSprint certificate | TSC" }];

export default function Certificate() {
  const { t, locale } = useLocale();
  const x = t.ms;
  const { id = "" } = useParams();
  const [c, setC] = useState<Record<string, string | number | null> | null | undefined>(undefined);
  useEffect(() => {
    msCertificate(id).then(setC).catch(() => setC(null));
  }, [id]);

  if (c === undefined) return <div className="min-h-[60svh]" aria-busy="true" />;
  if (c === null) return <p className="container-page py-24 text-center text-muted">{x.noResults}</p>;
  const top = typeof c.rank === "number" && c.rank <= 3;
  const badge = c.badge ? x.badges[c.badge as keyof typeof x.badges] : null;

  return (
    <div className="container-page grid max-w-4xl gap-5 pb-24 pt-8 print:p-0">
      <div className="flex flex-wrap justify-end gap-2 print:hidden">
        <Button
          variant="secondary"
          onClick={() => {
            openShare(document.title, location.href);
          }}
        >
          <Share2 aria-hidden />
          {x.certVerify}
        </Button>
        <Button onClick={() => window.print()}>
          <Printer aria-hidden />
          {t.hub.print}
        </Button>
      </div>
      <article className="relative aspect-[1.414] w-full overflow-hidden rounded-[18px] bg-[#fffaf3] p-[5%] text-[#1d1b18] shadow-2xl print:rounded-none print:shadow-none">
        <div className="absolute inset-[2.5%] rounded-[12px] border-[3px] border-[#c9a227]" aria-hidden />
        <div className="absolute inset-[3.5%] rounded-[10px] border border-[#c9a227]/60" aria-hidden />
        <div className="relative grid h-full place-items-center text-center">
          <div className="grid justify-items-center gap-[2.2cqw] [container-type:inline-size]">
            <img src="/brand/tsc-logo-192.webp" alt="" className="h-[9cqw] w-[9cqw] rounded-[2cqw]" />
            <p className="text-[2cqw] font-bold uppercase tracking-[0.3em] text-[#8a6d12]">TSC Sprint</p>
            <h1 className="font-serif text-[5cqw] leading-none">{top ? x.certAchievement : x.certTitle}</h1>
            <p className="text-[2cqw] text-black/60">This is to certify that</p>
            <p className="font-serif text-[6cqw] font-bold leading-tight">{c.name}</p>
            <p className="text-[1.8cqw] text-black/70">
              {[c.class ? levelLabel(String(c.class), locale) : null, c.institution, c.tsc_id ? `TSC ID: ${c.tsc_id}` : null].filter(Boolean).join(" · ")}
            </p>
            <p className="text-[2cqw]">
              {x.certBody} <b>{c.edition}</b> ({String(c.tier).toUpperCase()})
            </p>
            <p className="text-[2.6cqw] font-bold">
              {x.yourScore}: {formatNumber(Number(c.score), locale)}/{formatNumber(Number(c.total), locale)}
              {c.rank ? ` · ${x.rank} ${formatNumber(Number(c.rank), locale)}` : ""} {badge && ` · ${badge}`}
            </p>
            <div className="mt-[2cqw] flex w-full items-end justify-between gap-[4cqw] px-[6cqw] text-[1.5cqw]">
              <span>{formatDate(String(c.exam_at), locale, { dateStyle: "long" })}</span>
              <span className="tabular text-black/50">tscmmh.bd/mathsprint/certificate/{String(c.id).slice(0, 8)}</span>
              <span className="border-t border-black/50 pt-1">Muhammad Mahmudul Hasan · Founder, TSC</span>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
