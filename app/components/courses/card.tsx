import { BadgeCheck, Clock, PlayCircle, Star } from "lucide-react";
import { Link } from "react-router";
import { SUBJECTS } from "~/data/education";
import { courseText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { type CourseCard as C, length } from "~/lib/courses";
import { formatNumber, formatTaka } from "~/lib/format";
import { coverTint } from "~/lib/notes";
import { TiltCard } from "~/components/fx/tilt-card";

export const useSubject = () => {
  const { locale } = useLocale();
  return (code: string) => SUBJECTS.find((s) => s.code === code)?.[locale] ?? code;
};

/** The course's name on its subject's colour: no picture to upload, and it is always sharp. */
export function CourseCover({ c, className, children }: { c: Pick<C, "title" | "subject" | "level">; className?: string; children?: React.ReactNode }) {
  const subject = useSubject();
  return (
    <div className={cn("relative flex aspect-video w-full flex-col justify-between overflow-hidden bg-linear-to-br p-5 text-white", coverTint(c.subject), className)}>
      <div aria-hidden className="absolute -right-10 -top-14 size-48 rounded-full border-[22px] border-white/12" />
      <p className="relative text-sm font-bold opacity-95">{subject(c.subject)} · {c.level}</p>
      <p className="relative line-clamp-3 max-w-[78%] text-xl font-bold leading-snug [text-wrap:balance] sm:text-2xl">{c.title}</p>
      {children}
    </div>
  );
}

export function CourseCard({ c }: { c: C }) {
  const { locale, href } = useLocale(), x = courseText(locale), n = (v: number) => formatNumber(v, locale);
  return (
    <TiltCard className="h-full">
      <Link to={href(`/courses/${c.code}`)} className="flex h-full flex-col">
        <CourseCover c={c} />
        <div className="grid flex-1 content-between gap-3 p-5">
          <div className="grid gap-1.5">
            <p className="flex min-w-0 items-center gap-1.5 font-bold"><span className="truncate">{c.teacher.name}</span><BadgeCheck className="size-4 shrink-0 text-brand" aria-hidden /></p>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1"><PlayCircle className="size-4" aria-hidden />{x.lessons(n(c.lessons))}</span>
              {c.seconds > 0 && <span className="inline-flex items-center gap-1"><Clock className="size-4" aria-hidden />{length(c.seconds, x.h, x.m, n)}</span>}
              {c.rating && <span className="inline-flex items-center gap-1"><Star className="size-4 fill-gold text-gold" aria-hidden />{n(c.rating)}</span>}
            </p>
          </div>
          <p className="flex items-baseline justify-between gap-2"><b className="tabular text-2xl">{c.price_bdt ? formatTaka(c.price_bdt, locale) : x.free}</b><span className="text-sm font-bold text-brand">{x.freeN(n(c.free))}</span></p>
        </div>
      </Link>
    </TiltCard>
  );
}
