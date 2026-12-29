import { Search } from "lucide-react";
import { useLocation } from "react-router";
import { getDict, localeFromPath, localizePath } from "~/i18n";
import { Logo } from "~/components/site/brand";

export const meta = () => [{ title: "404 — TSC" }, { name: "robots", content: "noindex" }];

/** 404 that still helps: a teacher search box and the most-used pages, so nobody hits a dead end. */
export default function NotFound() {
  const locale = localeFromPath(useLocation().pathname);
  const t = getDict(locale);
  const to = (p: string) => localizePath(p, locale);
  const links: [string, string][] = [
    [t.nav.findTeachers, "/teachers"],
    [t.nav.teacherNeeded, "/tuition-posts"],
    ["MathSprint", "/mathsprint"],
    ["MyNotes", "/mynotes"],
    [t.nav.pricing, "/pricing"],
    [t.nav.login, "/login"],
  ];
  return (
    <main id="main" className="container-page grid min-h-dvh place-items-center py-16 text-center">
      <div className="w-full max-w-md">
        <a href={to("/")} aria-label="TSC">
          <Logo size={56} className="mx-auto" />
        </a>
        <p className="tabular mt-8 text-5xl font-bold text-muted/40">404</p>
        <h1 className="mt-4 text-3xl">{t.errors.notFoundTitle}</h1>
        <p className="mt-3 text-muted">{t.errors.notFoundBody}</p>
        <form action={to("/teachers")} method="get" className="mt-8 flex gap-2" role="search">
          <label className="relative flex-1">
            <span className="sr-only">{t.errors.searchPlaceholder}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <input name="q" type="search" placeholder={t.errors.searchPlaceholder} className="h-11 w-full rounded-[10px] border border-border-strong bg-surface pl-9 pr-3 outline-none focus:border-primary" />
          </label>
          <button type="submit" className="h-11 rounded-[10px] bg-primary px-4 font-bold text-on-primary hover:bg-primary-hover">
            <Search className="size-4" aria-hidden />
            <span className="sr-only">{t.nav.findTeachers}</span>
          </button>
        </form>
        <p className="mt-8 text-sm font-bold text-muted">{t.errors.popular}</p>
        <ul className="mt-3 flex flex-wrap justify-center gap-2">
          {links.map(([label, path]) => (
            <li key={path}>
              <a href={to(path)} className="inline-flex rounded-full border border-border-strong bg-surface/70 px-3 py-1.5 text-sm font-semibold hover:border-primary hover:text-primary">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <a href={to("/")} className="mt-8 inline-flex h-11 items-center rounded-[10px] px-5 font-bold text-primary hover:underline">
          {t.errors.backHome}
        </a>
      </div>
    </main>
  );
}
