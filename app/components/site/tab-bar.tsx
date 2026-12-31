import { Activity, CalendarCheck, CreditCard, LayoutDashboard, Megaphone, MessageCircle, Search, UserRound, Users } from "lucide-react";
import { motion } from "motion/react";
import { useEffect } from "react";
import { NavLink, useLocation } from "react-router";
import { stripLocale, useLocale } from "~/i18n";
import { isAdminRole, useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";

/** Phone-only bottom navigation for signed-in members; reserves space via --tabbar-h (used by the WhatsApp button). */
export function TabBar() {
  const { t, href, locale } = useLocale();
  const x = t.hub.tabs;
  const { me } = useAuth();
  const show = !!me;
  useEffect(() => {
    document.documentElement.style.setProperty("--tabbar-h", show ? "68px" : "0px");
    return () => document.documentElement.style.setProperty("--tabbar-h", "0px");
  }, [show]);
  const { pathname } = useLocation();
  if (!show) return null;
  const isTeacher = me.roles.includes("teacher");
  const bn = locale === "bn";
  const inAdmin = isAdminRole(me) && (!me.tscId || stripLocale(pathname).startsWith("/admin"));
  const items = inAdmin ? [
    { to: "/admin", label: x.home, Icon: LayoutDashboard, end: true },
    { to: "/admin/users", label: "User", Icon: Users, end: false },
    { to: "/admin/payments", label: "Payment", Icon: CreditCard, end: false },
    { to: "/admin/messages", label: x.messages, Icon: MessageCircle, end: false },
    { to: "/admin/activity", label: bn ? "সব খবর" : "Activity", Icon: Activity, end: false },
  ] : [
    { to: "/dashboard", label: x.home, Icon: LayoutDashboard, end: true },
    isTeacher ? { to: "/tuition-posts", label: x.posts, Icon: Megaphone, end: false } : { to: "/teachers", label: x.find, Icon: Search, end: false },
    { to: "/dashboard/trials", label: x.trials, Icon: CalendarCheck, end: false },
    { to: "/dashboard/messages", label: x.messages, Icon: MessageCircle, end: false },
    { to: "/dashboard/profile", label: x.me, Icon: UserRound, end: false },
  ];
  return (
    <nav aria-label="App" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden print:hidden">
      <ul className="glass glass-strong mx-auto flex h-[60px] max-w-md items-stretch justify-around rounded-[22px] px-1 shadow-[var(--shadow-lift)]">
        {items.map(({ to, label, Icon, end }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={href(to)}
              end={end}
              className={({ isActive }) => cn("relative isolate flex h-full flex-col items-center justify-center gap-0.5 text-[0.7rem] font-bold", isActive ? "text-primary" : "text-muted")}
            >
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="tab-pill" className="absolute inset-x-2 inset-y-1.5 -z-10 rounded-2xl bg-primary/10" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <Icon className="size-5" aria-hidden />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export const isAppPath = (pathname: string) => /^\/(dashboard|admin|pay|trial|review)/.test(stripLocale(pathname));
