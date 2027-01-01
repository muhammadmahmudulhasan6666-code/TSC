import { Clock, GraduationCap } from "lucide-react";
import { classText } from "~/content/class-exam";
import { useLocale } from "~/i18n";
import type { ExamFace } from "~/lib/class-exam";
import { cn } from "~/lib/cn";
import { formatDate } from "~/lib/format";
import { publicMediaUrl } from "~/lib/upload";

export const BrandMark = ({ logo, className }: { logo: string | null; className?: string }) =>
  logo ? <img src={publicMediaUrl(logo)} alt="" className={cn("size-14 shrink-0 rounded-2xl bg-white object-contain p-1 ring-1 ring-border", className)} /> : <span className={cn("grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary", className)}><GraduationCap className="size-7" aria-hidden /></span>;
export const examTime = (at: string, l: "bn" | "en") => formatDate(at, l, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });

const TONE: Record<ExamFace["state"], string> = { soon: "bg-gold-soft text-gold-text", open: "bg-brand-soft text-brand", ending: "bg-gold-soft text-gold-text", closed: "bg-text/6 text-muted" };
/** One exam in a list: whose it is, when, and whether it is open. */
export function ExamRow({ x, children }: { x: ExamFace; children?: React.ReactNode }) {
  const { locale } = useLocale(), t = classText(locale);
  return (
    <span className="flex flex-wrap items-center gap-4">
      <BrandMark logo={x.logo} />
      <span className="min-w-0 flex-1 basis-48"><b className="block text-lg leading-snug [overflow-wrap:anywhere]">{x.title}</b><span className="block text-sm text-muted [overflow-wrap:anywhere]">{x.brand}</span><span className="tabular flex items-center gap-1 text-sm text-muted"><Clock className="size-3.5 shrink-0" aria-hidden />{examTime(x.opens_at, locale)} - {examTime(x.closes_at, locale)}</span></span>
      <span className={cn("rounded-full px-3 py-1 text-sm font-bold", TONE[x.state])}>{t.state[x.state]}</span>
      {children}
    </span>
  );
}
