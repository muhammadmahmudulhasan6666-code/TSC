import { Printer, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { champText } from "~/content/champions";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { type SprintBoard, getSprintSchools } from "~/lib/league";
import { openShare } from "~/components/site/social";
import { Button } from "~/components/ui/button";

export const meta = () => [{ title: "অভিনন্দনপত্র | TSC Sprint" }, { name: "robots", content: "noindex" }];

/** A letter to the head of a winning school or college, to print or pass on. Only real winners have one. */
export default function SprintLetter() {
  const { t, locale } = useLocale(), x = champText(locale), { edition = "", level = "", key = "" } = useParams(), [b, setB] = useState<SprintBoard | null | undefined>(undefined);
  useEffect(() => { getSprintSchools(edition).then(setB).catch(() => setB(null)); }, [edition]);
  if (b === undefined) return <div className="min-h-[60svh]" aria-busy="true" />;
  const lv = level === "college" ? "college" : "school", s = b?.results ? b[lv].find((v) => v.key === key && v.rank && v.rank <= 3) : undefined, n = (v: number) => formatNumber(v, locale);
  if (!b || !s) return <p className="container-page py-24 text-center text-muted">{x.emptyEdition}</p>;
  return (
    <div className="container-page grid max-w-3xl gap-5 pb-24 pt-8 print:p-0">
      <div className="flex flex-wrap justify-end gap-2 print:hidden"><Button variant="secondary" onClick={() => openShare(`${s.name}: ${b.label}`, location.pathname)}><Share2 aria-hidden />{x.invite}</Button><Button onClick={() => window.print()}><Printer aria-hidden />{t.hub.print}</Button></div>
      <article className="grid gap-6 rounded-[18px] border-[3px] border-[#c9a227] bg-[#fffaf3] p-7 text-lg leading-loose text-[#1d1b18] shadow-2xl sm:p-14 print:shadow-none">
        <header className="flex items-center gap-4 border-b border-[#c9a227]/60 pb-5"><img src="/brand/tsc-logo-192.webp" alt="TSC" className="size-16 rounded-2xl" /><div><b className="block text-2xl leading-tight">TSC</b><span className="text-base">Trust, Success, Care · tscmmh.bd</span></div></header>
        <p className="text-right text-base">{formatDate(new Date().toISOString(), locale, { dateStyle: "long", timeZone: "Asia/Dhaka" })}</p>
        <h1 className="text-center text-3xl">{x.letterTitle}</h1>
        <p><b>{x.letterTo[lv]}</b><br />{s.name}<br />{[s.thana, s.district].filter(Boolean).join(", ")}</p>
        {x.letterBody(b.label, n(s.took), [x.first, x.second, x.third][s.rank! - 1], n(s.average)).map((p) => <p key={p}>{p}</p>)}
        <p className="mt-4">{x.letterSign},<br /><b>Muhammad Mahmudul Hasan</b><br />Founder, TSC</p>
      </article>
    </div>
  );
}
