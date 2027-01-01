import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LayoutDashboard, Loader2, LogOut, MessageCircle, ShieldCheck, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { isAdminRole, useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { lightPhoto } from "~/lib/hue";

/** Log out, the same everywhere: home first, so no half-empty private page flashes by. */
export function LogOutButton({ className, onDone }: { className?: string; onDone?: () => void }) {
  const { t, href, locale } = useLocale();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  async function out() {
    setBusy(true);
    try {
      await navigate(href("/"));
      await signOut();
      toast.success(locale === "bn" ? "Log out হয়েছে। আবার দেখা হবে!" : "You are logged out. See you soon!");
      onDone?.();
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" onClick={out} disabled={busy} className={cn("flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-left font-bold text-primary hover:bg-primary/8 disabled:opacity-60", className)}>
      {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <LogOut className="size-5" aria-hidden />}
      {t.account.signOut}
    </button>
  );
}

/** The photo in the top bar on wide screens: who is signed in, the main pages, and the way out. */
export function AccountMenu() {
  const { t, href } = useLocale();
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false), key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("keydown", key);
    return () => (removeEventListener("pointerdown", away), removeEventListener("keydown", key));
  }, [open]);
  if (!me) return null;
  const admin = isAdminRole(me), items = [
    admin && { to: "/admin", icon: ShieldCheck, label: "Admin" },
    (!admin || me.tscId) && { to: "/dashboard", icon: LayoutDashboard, label: t.dash.myDashboard },
    { to: "/dashboard/profile", icon: UserRound, label: t.hub.tabs.me },
    !admin && { to: "/dashboard/messages", icon: MessageCircle, label: t.hub.tabs.messages },
  ].filter(Boolean) as { to: string; icon: typeof LogOut; label: string }[];
  return (
    <div ref={box} className="relative hidden lg:block">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="menu" aria-label={me.fullName ?? me.email} className="glass flex h-11 items-center gap-1 rounded-full pl-1 pr-2">
        <span className="grid size-9 place-items-center overflow-hidden rounded-full bg-[image:var(--grad-primary)] font-bold text-white">
          {me.photoUrl ? <img src={lightPhoto(me.photoUrl)} alt="" className="size-full object-cover" /> : (me.fullName ?? me.email).slice(0, 1).toUpperCase()}
        </span>
        <ChevronDown className={cn("size-4 text-muted transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.16 }} className="absolute right-0 top-full mt-2 w-72 rounded-[22px] border border-border-strong bg-surface p-2 shadow-[var(--shadow-lift)]">
            <div className="border-b border-border px-4 pb-3 pt-2">
              <p className="truncate font-bold">{me.fullName ?? me.email}</p>
              <p className="truncate text-sm text-muted">{[me.tscId, me.email].filter(Boolean).join(" · ")}</p>
            </div>
            <nav className="grid py-1">
              {items.map(({ to, icon: Icon, label }) => (
                <Link key={to} to={href(to)} className="flex min-h-11 items-center gap-3 rounded-2xl px-4 font-bold hover:bg-text/6"><Icon className="size-5 text-muted" aria-hidden />{label}</Link>
              ))}
            </nav>
            <div className="border-t border-border pt-1"><LogOutButton /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
