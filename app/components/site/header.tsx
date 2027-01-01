import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import { LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { localizePath, stripLocale, useLocale } from "~/i18n";
import { Button } from "~/components/ui/button";
import { isAdminRole, useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { AccountMenu, LogOutButton } from "./account-menu";
import { BrandLink } from "./brand";
import { NotificationBell } from "./notifications";
import { Scrim, useOverlay } from "./overlay";
import { ThemeToggle } from "./theme";

/** Segmented "বাং | EN" switch with a sliding thumb. */
export function LanguageSwitch() {
  const { locale, t } = useLocale();
  const bare = stripLocale(useLocation().pathname);
  const options = [
    { code: "bn" as const, label: "বাং" },
    { code: "en" as const, label: "EN" },
  ];
  return (
    <div role="group" aria-label={t.nav.language} className="glass relative flex h-11 items-center rounded-full p-1">
      {options.map((o) => {
        const active = o.code === locale;
        return (
          <Link
            key={o.code}
            to={localizePath(bare, o.code)}
            hrefLang={o.code}
            aria-current={active ? "true" : undefined}
            className={cn("relative z-10 grid h-9 min-w-11 place-items-center rounded-full px-3 text-sm font-bold transition-colors", active ? "text-on-primary" : "text-muted hover:text-text")}
          >
            {active && <motion.span layoutId="lang-thumb" className="absolute inset-0 -z-10 rounded-full bg-[image:var(--grad-primary)] shadow-[var(--glow-primary)]" transition={{ type: "spring", stiffness: 380, damping: 30 }} />}
            {o.label}
          </Link>
        );
      })}
    </div>
  );
}

export function SiteHeader() {
  const { t, href, locale } = useLocale();
  const { me } = useAuth();
  const account = me
    ? { to: href(isAdminRole(me) ? "/admin" : "/dashboard"), label: isAdminRole(me) ? "Admin" : t.dash.myDashboard, Icon: LayoutDashboard }
    : { to: href("/login"), label: t.nav.login, Icon: LogIn };
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useOverlay(open, () => setOpen(false));
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 12));

  const links: [string, string][] = [
    ["/teachers", t.nav.findTeachers],
    ["/tuition-posts", t.nav.teacherNeeded],
    ["/mathsprint", "MathSprint"],
    ["/mynotes", "MyNotes"],
    ["/pricing", t.nav.pricing],
  ];
  // Extra destinations shown only in the phone menu (the footer lists them on desktop).
  const more: [string, string][] = [
    ["/courses", "TSC Course"],
    ["/mcq", "TSC MCQ"],
    ["/league", "Quiz Vault"],
    ["/champions", "Sprint Champions"],
    ["/companions", "Preparation Companion"],
    ["/smart-match", "Smart Match"],
    ["/knowledge", t.mod.knowledgeTitle],
    ["/free-materials", t.mod.materialsTitle],
    ["/alap-salap", t.mod.communityTitle],
    ["/how-it-works", t.nav.howItWorks],
    ["/support", t.mod.supportTitle],
  ];

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-surface focus:px-4 focus:py-2">
        {t.nav.skipToContent}
      </a>
      <div
        className={cn(
          "mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 rounded-full pl-3 pr-2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          scrolled ? "glass glass-strong shadow-[var(--shadow-lift)]" : "border border-transparent",
        )}
      >
        <BrandLink />
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {links.map(([to, label]) => (
            <NavLink key={to} to={href(to)} className={({ isActive }) => cn("relative rounded-full px-4 py-2 text-[0.95rem] transition-colors", isActive ? "text-text" : "text-muted hover:text-text")}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <LanguageSwitch />
          <span className="hidden sm:contents">
            <ThemeToggle />
          </span>
          <NotificationBell />
          <Button asChild size="sm" className="hidden h-11 sm:inline-flex">
            <Link to={account.to}>
              <account.Icon aria-hidden />
              {account.label}
            </Link>
          </Button>
          <AccountMenu />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={t.nav.menu}
            className="glass grid size-11 place-items-center rounded-full lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>{open && <Scrim onClose={() => setOpen(false)} className="lg:hidden" />}</AnimatePresence>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="absolute inset-x-3 top-full mt-2 max-h-[calc(100dvh-6.25rem-var(--tabbar-h,0px)-env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain rounded-[26px] border border-border-strong bg-surface p-2 shadow-[var(--shadow-lift)] sm:inset-x-4 lg:hidden"
          >
            {[...links, ...more].map(([to, label], i) => (
              <motion.div key={to} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.03 * i }}>
                <Link to={href(to)} onClick={() => setOpen(false)} className="flex h-11 items-center rounded-2xl px-4 text-base hover:bg-text/5">
                  {label}
                </Link>
              </motion.div>
            ))}
            <div className="mt-2 flex items-center justify-between rounded-2xl px-4 py-2 sm:hidden">
              <span className="text-muted">{t.nav.theme}</span>
              <ThemeToggle />
            </div>
            <Button asChild block className="mt-2 sm:hidden">
              <Link to={account.to} onClick={() => setOpen(false)}>
                <account.Icon aria-hidden />
                {account.label}
              </Link>
            </Button>
            {me && <LogOutButton className="mt-1 justify-center" onDone={() => setOpen(false)} />}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
