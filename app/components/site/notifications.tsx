import { Scrim, useOverlay } from "./overlay";
import { AnimatePresence, motion } from "motion/react";
import { Bell, BellOff, BellRing, BookOpen, CalendarCheck, CreditCard, KeyRound, Megaphone, MessageCircle, Trophy, UserRound, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber } from "~/lib/format";
import { cn } from "~/lib/cn";
import { onLive, rpc } from "~/lib/backend";
import { type PushState, pushOff, pushOn, pushState } from "~/lib/push";
import { toast } from "sonner";

export interface Note {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  /** Our own page this is about. */
  link: string;
}

const ICONS: [RegExp, typeof Bell][] = [
  [/payment|refund|payout/, CreditCard], [/verification|profile|moderation|users/, UserRound], [/message|support/, MessageCircle], [/unlock|request/, KeyRound],
  [/trial/, CalendarCheck], [/post/, Megaphone], [/match(es)?$/, Zap], [/note|librar|selling|material|content/, BookOpen], [/mathsprint|league|honours/, Trophy],
];
export function NoteIcon({ link }: { link: string }) {
  const Icon = ICONS.find(([re]) => re.test(link))?.[1] ?? Bell;
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
      <Icon className="size-[1.1rem]" aria-hidden />
    </span>
  );
}

/** Bell with unread count; live over the site's own socket; glass dropdown with the latest 20. */
export function NotificationBell() {
  const { t, locale, href } = useLocale();
  const { me } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Note[]>([]);
  const [unread, setUnread] = useState(0);
  const [push, setPush] = useState<PushState>("unsupported");
  const box = useRef<HTMLDivElement>(null);
  useOverlay(open, () => setOpen(false), 640);

  useEffect(() => {
    if (open) pushState().then(setPush).catch(() => {});
  }, [open]);
  async function togglePush() {
    try {
      const now = push === "on" ? await pushOff() : await pushOn();
      setPush(now);
      if (now !== "denied") toast.success(now === "on" ? t.notif.pushDone : t.notif.pushStopped);
    } catch {
      toast.error(t.auth.genericError);
    }
  }

  const load = useCallback(async () => {
    if (!me) return;
    const { data } = await rpc("my_notifications");
    const d = data as { items: Note[]; unread: number } | null;
    if (!d) return;
    setItems(d.items);
    setUnread(d.unread);
    const nav = navigator as Navigator & { setAppBadge?: (n: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
    (d.unread ? nav.setAppBadge?.(d.unread) : nav.clearAppBadge?.())?.catch(() => {});
  }, [me]);

  useEffect(() => {
    if (!me) return;
    load();
    return onLive("notifications", load);
  }, [me, load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  async function markAll() {
    if (!me) return;
    await rpc("mark_notifications_read");
    load();
  }

  if (!me) return null;
  return (
    <div ref={box} className="relative">
      <AnimatePresence>{open && <Scrim onClose={() => setOpen(false)} className="sm:hidden" />}</AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={t.notif.title}
        aria-expanded={open}
        className="glass relative grid size-11 place-items-center rounded-full transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span className="tabular absolute -right-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.7rem] font-bold leading-5 text-white shadow-[var(--glow-primary)]">
            {formatNumber(Math.min(unread, 99), locale)}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="fixed inset-x-3 top-[84px] z-50 max-h-[70svh] overflow-hidden rounded-[22px] border border-border-strong bg-surface shadow-[var(--shadow-lift)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+10px)] sm:w-[380px]"
          >
            <div className="relative flex items-center justify-between border-b border-border px-4 py-3">
              <p className="font-bold">{t.notif.title}</p>
              {unread > 0 && (
                <button type="button" onClick={markAll} className="text-sm font-bold text-primary hover:underline">
                  {t.notif.markAll}
                </button>
              )}
            </div>
            <ul className="relative max-h-[calc(70svh-176px)] overflow-y-auto overscroll-contain">
              {items.length === 0 && <li className="px-4 py-10 text-center text-muted">{t.notif.empty}</li>}
              {items.map((n) => (
                <li key={n.id} className={cn("border-b border-border last:border-0", !n.is_read && "bg-primary/5")}>
                  <Link to={href(n.link)} className="flex gap-3 px-4 py-3 hover:bg-text/4" onClick={() => { setOpen(false); if (!n.is_read) rpc("mark_notifications_read", { _id: n.id }).then(load); }}>
                  <NoteIcon link={n.link} />
                  <span className="min-w-0 flex-1">
                  <span className="flex items-start gap-2 font-bold">
                    {!n.is_read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-hidden />}
                    <span className="min-w-0 break-words">{n.title}</span>
                  </span>
                  <span className="mt-0.5 block break-words text-sm text-muted">{n.message}</span>
                  <span className="mt-1 block text-xs text-muted/80">{formatDate(n.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
                  </span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link to={href("/dashboard/notifications")} onClick={() => setOpen(false)} className="relative block border-t border-border px-4 py-3 text-center text-sm font-bold text-primary hover:underline">
              {locale === "bn" ? "সব notification ও settings" : "All notifications & settings"}
            </Link>
            {push !== "unsupported" && (
              <div className="relative border-t border-border p-3">
                {push === "denied" || push === "iphone" ? (
                  <p className="text-sm text-muted">{push === "denied" ? t.notif.pushDenied : t.notif.pushIphone}</p>
                ) : (
                  <button type="button" onClick={togglePush} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary/10 px-3 font-bold text-primary">
                    {push === "on" ? <BellOff className="size-4" aria-hidden /> : <BellRing className="size-4" aria-hidden />}
                    {push === "on" ? t.notif.pushOff : t.notif.pushOn}
                  </button>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
