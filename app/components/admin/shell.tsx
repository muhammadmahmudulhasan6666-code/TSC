import { PageMaker } from "./page-maker";
import { Lightbulb, 
  BadgeCheck, Bell, BookOpen, Calculator, ChevronRight, CreditCard, Headphones, History, LayoutDashboard, GraduationCap, LineChart,
  Activity, Gift, HeartPulse, IdCard, Mail, Megaphone, Menu, MessageCircle, Phone, PlayCircle, Search, Settings, ShieldCheck, Star, Trophy, Users, X, Zap,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useLocale } from "~/i18n";
import { formatNumber } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { LogOutButton } from "~/components/site/account-menu";
import { Avatar } from "~/components/teachers/teacher-card";

export type Kpis = Record<string, number> & { signups_by_day?: { day: string; n: number }[]; revenue_by_service?: { service: string; bdt: number }[] };

// One shared copy of the counters for every admin page, refreshed at most once a minute.
let cache: { at: number; data: Kpis | null; p?: Promise<Kpis | null> } = { at: 0, data: null };
export function loadKpis(force = false): Promise<Kpis | null> {
  if (!force && cache.data && Date.now() - cache.at < 60_000) return Promise.resolve(cache.data);
  if (cache.p) return cache.p;
  cache.p = Promise.resolve(rpc("admin_kpis"))
    .then(({ data }) => { cache = { at: Date.now(), data: (data as Kpis) ?? null }; return cache.data; })
    .catch(() => cache.data)
    .finally(() => { cache.p = undefined; });
  return cache.p;
}
export function useKpis() {
  const [k, setK] = useState<Kpis | null>(cache.data);
  useEffect(() => {
    let live = true;
    const tick = () => loadKpis().then((d) => live && setK(d));
    tick();
    const id = setInterval(() => document.visibilityState === "visible" && loadKpis(true).then((d) => live && setK(d)), 60_000);
    return () => { live = false; clearInterval(id); };
  }, []);
  return k;
}

type Item = { to: string; label: string; icon: typeof Bell; count?: (k: Kpis) => number };

export function useAdminNav() {
  const { t, locale } = useLocale();
  const x = t.admin.sections;
  const bn = locale === "bn";
  return useMemo<{ group: string; items: Item[] }[]>(() => [
    { group: bn ? "ওভারভিউ" : "Overview", items: [
      { to: "/admin", label: bn ? "আজকের কাজ" : "Today", icon: LayoutDashboard },
      { to: "/admin/activity", label: bn ? "সব খবর" : "Activity", icon: Activity },
      { to: "/admin/analytics", label: bn ? "হিসাব ও প্রবণতা" : "Analytics", icon: LineChart },
    ] },
    { group: bn ? "মানুষ" : "People", items: [
      { to: "/admin/users", label: x.users, icon: Users },
      { to: "/admin/verification", label: bn ? "Teacher ও যাচাই" : "Teachers & review", icon: BadgeCheck, count: (k) => (k.docs_pending ?? 0) + (k.changes_pending ?? 0) + (k.media_pending ?? 0) },
      { to: "/admin/guard", label: bn ? "TSCI-র পাহারা" : "TSCI guard", icon: ShieldCheck, count: (k) => k.guard_open ?? 0 },
    ] },
    { group: bn ? "টাকা ও সেবা" : "Money & services", items: [
      { to: "/admin/payments", label: x.payments, icon: CreditCard, count: (k) => (k.payments_to_review ?? 0) + (k.refunds_due ?? 0) },
      { to: "/admin/unlocks", label: bn ? "নম্বর Unlock" : "Contact unlocks", icon: Phone },
      { to: "/admin/matches", label: x.matches, icon: Zap, count: (k) => k.matches_open ?? 0 },
      { to: "/admin/posts", label: x.posts, icon: Megaphone, count: (k) => k.posts_review ?? 0 },
      { to: "/admin/quality", label: x.quality, icon: Star, count: (k) => (k.reviews_pending ?? 0) + (k.trials_disputed ?? 0) },
      { to: "/admin/portfolios", label: "Premium Portfolio", icon: IdCard },
      { to: "/admin/referrals", label: bn ? "Referral ও ছাড়" : "Referrals & vouchers", icon: Gift },
    ] },
    { group: bn ? "যোগাযোগ" : "Contact", items: [
      { to: "/admin/messages", label: x.messages, icon: MessageCircle, count: (k) => k.messages_unread ?? 0 },
      { to: "/admin/support", label: x.support, icon: Headphones, count: (k) => k.support_open ?? 0 },
      { to: "/admin/broadcast", label: x.broadcast, icon: Bell },
      { to: "/admin/emails", label: bn ? "Email ও Push" : "E-mail & push", icon: Mail },
    ] },
    { group: bn ? "প্রোগ্রাম ও কনটেন্ট" : "Programs & content", items: [
      { to: "/admin/mathsprint", label: x.mathsprint, icon: Calculator },
      { to: "/admin/league", label: bn ? "MCQ প্রশ্ন" : "MCQ questions", icon: Trophy, count: (k) => k.quiz_pending ?? 0 },
      { to: "/admin/courses", label: bn ? "Course" : "Courses", icon: GraduationCap, count: (k) => k.courses_pending ?? 0 },
      { to: "/admin/mynotes", label: x.mynotes, icon: BookOpen, count: (k) => (k.notes_pending ?? 0) + (k.payouts_pending ?? 0) },
      { to: "/admin/knowledge", label: bn ? "জ্ঞান পিপাসা" : "Knowledge Thirst", icon: Lightbulb, count: (k) => k.thirst_open ?? 0 },
      { to: "/admin/content", label: bn ? "Community ও Material" : "Community & materials", icon: Megaphone, count: (k) => k.content_pending ?? 0 },
      { to: "/admin/tutorials", label: bn ? "Video Tutorial" : "Video tutorials", icon: PlayCircle },
    ] },
    { group: bn ? "সিস্টেম" : "System", items: [
      { to: "/admin/settings", label: x.settings, icon: Settings },
      { to: "/admin/audit", label: x.audit, icon: History },
      { to: "/admin/health", label: bn ? "System-এর অবস্থা" : "System health", icon: HeartPulse },
    ] },
  ], [bn, x]);
}

function NavList({ onPick }: { onPick?: () => void }) {
  const { href } = useLocale();
  const nav = useAdminNav();
  const k = useKpis();
  const { pathname } = useLocation();
  const here = pathname.replace(/^\/en(?=\/)/, "").replace(/\/$/, "") || "/";
  return (
    <nav className="grid gap-4">
      {nav.map((g) => (
        <div key={g.group}>
          <p className="px-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-muted">{g.group}</p>
          <ul className="grid gap-0.5">
            {g.items.map(({ to, label, icon: Icon, count }) => {
              const n = k && count ? count(k) : 0;
              const active = here === to;
              return (
                <li key={to}>
                  <Link
                    to={href(to)}
                    onClick={onPick}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                      active ? "bg-primary/12 text-primary" : "text-muted hover:bg-text/5 hover:text-text",
                    )}
                  >
                    <Icon className="size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {n > 0 && <span className="tabular rounded-full bg-primary px-1.5 text-xs font-bold text-on-primary">{n > 99 ? "99+" : n}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <LogOutButton className="rounded-xl px-3 text-sm" />
    </nav>
  );
}

type Hit = { id: string; full_name: string | null; email: string | null; tsc_id: string | null; phone_number: string | null; photo_url: string | null; roles: string[] | null };

/** Ctrl/⌘ + K: jump to any admin page, or find a person by name, email, phone or TSC ID. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { href, locale } = useLocale();
  const bn = locale === "bn";
  const nav = useAdminNav();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) { setQ(""); setHits([]); setSel(0); setTimeout(() => input.current?.focus(), 10); }
  }, [open]);
  const pages = useMemo(() => {
    const all = nav.flatMap((g) => g.items);
    const s = q.trim().toLowerCase();
    return s ? all.filter((i) => i.label.toLowerCase().includes(s) || i.to.includes(s)) : all;
  }, [nav, q]);
  useEffect(() => {
    const s = q.trim();
    if (s.length < 2) { setHits([]); return; }
    const id = setTimeout(() => {
      Promise.resolve(rpc("admin_search_users", { _q: s, _limit: 6 })).then(({ data }) => setHits(((data as { items?: Hit[] })?.items ?? []).slice(0, 6))).catch(() => {});
    }, 200);
    return () => clearTimeout(id);
  }, [q]);
  const rows: { key: string; go: () => void; node: React.ReactNode }[] = [
    ...hits.map((h) => ({
      key: h.id,
      go: () => navigate(href(`/admin/users?open=${h.id}&q=${encodeURIComponent(h.tsc_id ?? h.email ?? "")}`)),
      node: (
        <>
          <Avatar name={h.full_name} url={h.photo_url} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{h.full_name || h.email}</span>
            <span className="block truncate text-xs text-muted">{[h.tsc_id, h.email, h.phone_number].filter(Boolean).join(" · ")}</span>
          </span>
          <span className="text-xs text-muted">{h.roles?.join(", ")}</span>
        </>
      ),
    })),
    ...pages.map((p) => ({
      key: p.to,
      go: () => navigate(href(p.to)),
      node: (
        <>
          <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><p.icon className="size-4" aria-hidden /></span>
          <span className="min-w-0 flex-1 truncate font-semibold">{p.label}</span>
          <ChevronRight className="size-4 text-muted" aria-hidden />
        </>
      ),
    })),
  ];
  const pick = (i: number) => { rows[i]?.go(); onClose(); };
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] grid items-start justify-items-center bg-black/50 p-4 pt-[12vh]" onClick={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-label={bn ? "দ্রুত খুঁজুন" : "Quick search"} className="w-full max-w-xl overflow-hidden rounded-[22px] border border-border bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <label className="flex items-center gap-3 border-b border-border px-4">
          <Search className="size-5 text-muted" aria-hidden />
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(rows.length - 1, s + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              else if (e.key === "Enter") pick(sel);
            }}
            placeholder={bn ? "পেজের নাম, বা কারো নাম, email, ফোন, TSC ID" : "A page, or someone's name, email, phone, TSC ID"}
            className="h-14 min-w-0 flex-1 bg-transparent focus:outline-none"
          />
          <kbd className="rounded-md border border-border px-1.5 text-xs text-muted">Esc</kbd>
        </label>
        <ul className="max-h-[55vh] overflow-y-auto p-2">
          {rows.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted">{bn ? "কিছু পাওয়া যায়নি" : "Nothing found"}</li>}
          {rows.map((r, i) => (
            <li key={r.key}>
              <button type="button" onMouseEnter={() => setSel(i)} onClick={() => pick(i)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left", i === sel && "bg-primary/10")}>
                {r.node}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Admin frame: sidebar with live counts on wide screens, a menu sheet on phones, and quick search everywhere. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const [menu, setMenu] = useState(false);
  const [palette, setPalette] = useState(false);
  const k = useKpis();
  const pending = k ? ["payments_to_review", "refunds_due", "docs_pending", "changes_pending", "media_pending", "reviews_pending", "posts_review", "matches_open", "trials_disputed", "support_open", "messages_unread", "notes_pending", "payouts_pending", "courses_pending", "guard_open", "quiz_pending"].reduce((a, key) => a + (k[key] ?? 0), 0) : 0;
  const onKey = useCallback((e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((v) => !v); }
  }, []);
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onKey]);
  const { pathname } = useLocation();
  useEffect(() => setMenu(false), [pathname]);

  return (
    <div className="container-page grid gap-6 pt-4 lg:grid-cols-[230px_minmax(0,1fr)] lg:pt-8">
      <aside className="hidden lg:block">
        <div className="sticky top-24 grid max-h-[calc(100dvh-7rem)] gap-4 overflow-y-auto pb-6 pr-1">
          <button type="button" onClick={() => setPalette(true)} className="glass flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:text-text">
            <Search className="size-4" aria-hidden />
            <span className="flex-1 text-left">{bn ? "দ্রুত খুঁজুন" : "Quick search"}</span>
            <kbd className="rounded-md border border-border px-1.5 text-[11px]">Ctrl K</kbd>
          </button>
          <NavList />
        </div>
      </aside>
      {/* Phone / tablet bar */}
      <div className="sticky top-16 z-30 -mx-4 flex items-center gap-2 border-b border-border bg-bg/90 px-4 py-2 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setMenu(true)} className="glass relative inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold" aria-label={bn ? "Admin menu" : "Admin menu"}>
          <Menu className="size-4" aria-hidden />
          {bn ? "মেনু" : "Menu"}
          {pending > 0 && <span className="tabular rounded-full bg-primary px-1.5 text-xs text-on-primary">{formatNumber(pending, locale)}</span>}
        </button>
        <button type="button" onClick={() => setPalette(true)} className="glass inline-flex h-10 flex-1 items-center gap-2 rounded-full px-4 text-sm text-muted">
          <Search className="size-4" aria-hidden />
          {bn ? "খুঁজুন" : "Search"}
        </button>
      </div>
      {menu && (
        <div className="fixed inset-0 z-[70] bg-black/50 lg:hidden" onClick={() => setMenu(false)} role="presentation">
          <div className="absolute inset-y-0 left-0 w-[82%] max-w-xs overflow-y-auto bg-surface p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="font-bold">Admin</p>
              <button type="button" onClick={() => setMenu(false)} className="grid size-9 place-items-center rounded-full hover:bg-text/5" aria-label="Close"><X className="size-5" aria-hidden /></button>
            </div>
            <NavList onPick={() => setMenu(false)} />
          </div>
        </div>
      )}
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <div className="min-w-0"><PageMaker />{children}</div>
    </div>
  );
}
