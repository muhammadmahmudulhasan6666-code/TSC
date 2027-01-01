import { BadgeCheck, BookOpen, Calculator, CreditCard, FileText, Gift, GraduationCap, Headphones, IdCard, Image, type LucideIcon, Megaphone, MessageCircle, MessagesSquare, Phone, ShieldCheck, Sparkles, Star, Trophy, UserCog, UserRoundCheck, Wallet, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { onLive } from "~/lib/backend";
import { rpc } from "./kit";

export interface Part { state: string; n: number; tone: "wait" | "ok" | "no" | "idle" }
export type BoardData = Record<string, Part[]>;

export function useBoard(): BoardData | null {
  const [b, setB] = useState<BoardData | null>(null);
  useEffect(() => {
    const load = () => void rpc<BoardData>("admin_board").then(setB, () => {});
    load();
    return onLive("notifications", load);
  }, []);
  return b;
}

const STATE: Record<string, [string, string]> = {
  pending: ["যাচাই বাকি", "To review"], approved: ["Approved", "Approved"], rejected: ["বাতিল", "Rejected"], refund_due: ["ফেরত দিতে হবে", "To refund"], refunded: ["ফেরত দেওয়া", "Refunded"], under_review: ["আপনার দেখা বাকি", "To review"], verified: ["Verified", "Verified"],
  pending_teacher: ["উত্তরের অপেক্ষা", "Awaiting answer"], accepted: ["হয়েছে", "Accepted"], open: ["খোলা", "Open"], done: ["হয়ে গেছে", "Done"], all: ["মোট", "All"], pending_review: ["যাচাই বাকি", "To review"], expired: ["শেষ", "Ended"], disputed: ["সমস্যা", "Problems"], completed: ["শেষ হয়েছে", "Completed"], cancelled: ["বন্ধ", "Cancelled"],
  review: ["যাচাই বাকি", "To review"], writer: ["লেখকের কাছে", "With the writer"], live: ["Live", "Live"], closed: ["বন্ধ", "Closed"], requested: ["পাঠানো বাকি", "To send"], paid: ["পাঠানো হয়েছে", "Paid"], differs: ["দেখা দরকার", "Needs a look"], checking: ["Engine দেখছে", "Engine checking"], off: ["বন্ধ", "Off"],
  resolved: ["সমাধান", "Resolved"], declined: ["বাতিল", "Declined"], unread: ["পড়া বাকি", "Unread"], registered: ["Registered", "Registered"], waiting: ["টাকা বাকি", "Awaiting payment"],
};
/** Words that fit one feature better than the general ones. */
const OWN: Record<string, [string, string]> = { "knowledge.new": ["নতুন অনুরোধ", "New requests"], "knowledge.working": ["বানানো বাকি", "To be written"], "knowledge.ready": ["Student দেখছে", "With the student"], "knowledge.paid": ["বিক্রি হয়েছে", "Sold"], "teachers.pending": ["Verified নন", "Not verified"], "teachers.under_review": ["Verified করা বাকি", "Ready to verify"], "trials.accepted": ["চলছে", "Running"], "posts.open": ["চালু", "Open"], "support.open": ["উত্তর বাকি", "To answer"], "matches.open": ["Teacher খোঁজা বাকি", "To match"], "unlocks.rejected": ["হয়নি", "Not opened"] };

type Feature = { key: string; icon: LucideIcon; bn: string; en: string; to: (state: string) => string };
const tab = (path: string) => (s: string) => `${path}?tab=${s}`;
const sub = (path: string, t: string) => (s: string) => `${path}?tab=${t}&f=${s}`;
const FEATURES: { bn: string; en: string; items: Feature[] }[] = [
  { bn: "টাকা ও সেবা", en: "Money & services", items: [
    { key: "payments", icon: CreditCard, bn: "Payment", en: "Payments", to: tab("/admin/payments") },
    { key: "unlocks", icon: Phone, bn: "নম্বর Unlock", en: "Contact unlocks", to: tab("/admin/unlocks") },
    { key: "matches", icon: Zap, bn: "Smart Match", en: "Smart Match", to: tab("/admin/matches") },
    { key: "posts", icon: Megaphone, bn: "Tuition Post", en: "Tuition posts", to: tab("/admin/posts") },
    { key: "portfolio", icon: IdCard, bn: "Premium Portfolio", en: "Premium Portfolio", to: () => "/admin/portfolios" },
  ] },
  { bn: "মানুষ ও যাচাই", en: "People & review", items: [
    { key: "teachers", icon: BadgeCheck, bn: "Teacher", en: "Teachers", to: (s) => `/admin/verification?tab=teachers&f=${{ under_review: "work", verified: "verified" }[s] ?? "unverified"}` },
    { key: "docs", icon: ShieldCheck, bn: "NID / University ID", en: "NID / University ID", to: (s) => `/admin/verification?tab=docs&f=${s === "approved" ? "verified" : s}` },
    { key: "changes", icon: UserCog, bn: "Profile-এর নতুন তথ্য", en: "Profile changes", to: sub("/admin/verification", "changes") },
    { key: "media", icon: Image, bn: "ছবি ও video", en: "Photos & video", to: sub("/admin/verification", "media") },
    { key: "reviews", icon: Star, bn: "Review", en: "Reviews", to: sub("/admin/quality", "reviews") },
    { key: "trials", icon: UserRoundCheck, bn: "Trial ক্লাস", en: "Trials", to: sub("/admin/quality", "trials") },
    { key: "guard", icon: ShieldCheck, bn: "TSCI-র পাহারা", en: "TSCI guard", to: () => "/admin/guard" },
  ] },
  { bn: "পড়াশোনা", en: "Learning", items: [
    { key: "notes", icon: BookOpen, bn: "MyNotes", en: "MyNotes", to: tab("/admin/mynotes") },
    { key: "payouts", icon: Wallet, bn: "লেখকের টাকা", en: "Writer payouts", to: () => "/admin/mynotes?tab=payouts" },
    { key: "quiz", icon: Trophy, bn: "Quiz Vault", en: "Quiz Vault", to: (s) => `/admin/league?tab=${s === "live" || s === "off" ? "questions" : "review"}` },
    { key: "sprint", icon: Calculator, bn: "Sprint", en: "Sprint", to: () => "/admin/mathsprint" },
    { key: "courses", icon: GraduationCap, bn: "Course", en: "Courses", to: (s) => `/admin/courses?tab=${s === "pending" ? "queue" : s}` },
    { key: "knowledge", icon: FileText, bn: "জ্ঞান পিপাসা", en: "Knowledge Thirst", to: tab("/admin/knowledge") },
    { key: "materials", icon: FileText, bn: "Free Material", en: "Free materials", to: sub("/admin/content", "materials") },
  ] },
  { bn: "কথাবার্তা ও community", en: "Talk & community", items: [
    { key: "support", icon: Headphones, bn: "Support", en: "Support", to: tab("/admin/support") },
    { key: "messages", icon: MessageCircle, bn: "বার্তা", en: "Messages", to: () => "/admin/messages" },
    { key: "community", icon: MessagesSquare, bn: "আলাপ-সালাপ", en: "Community", to: sub("/admin/content", "posts") },
    { key: "stories", icon: Sparkles, bn: "সাফল্যের গল্প", en: "Success stories", to: sub("/admin/content", "stories") },
    { key: "ambassadors", icon: Gift, bn: "Ambassador", en: "Ambassadors", to: sub("/admin/content", "ambassadors") },
  ] },
];
const TONE: Record<Part["tone"], string> = { wait: "bg-primary text-on-primary", ok: "bg-brand-soft text-brand", no: "bg-danger/10 text-danger", idle: "bg-text/6 text-muted" };

export function useWaiting(b: BoardData | null) {
  const { locale } = useLocale();
  const i = locale === "bn" ? "bn" : "en";
  return b && FEATURES.flatMap((g) => g.items.flatMap((f) => (b[f.key] ?? []).filter((p) => p.tone === "wait" && p.n > 0).map((p) => ({ key: `${f.key}.${p.state}`, icon: f.icon, label: f[i], state: (OWN[`${f.key}.${p.state}`] ?? STATE[p.state] ?? [p.state, p.state])[i === "bn" ? 0 : 1], n: p.n, to: f.to(p.state) }))));
}

/** Every feature on one screen: how many wait, how many passed, how many not. Each number opens exactly that list. */
export function Board({ data }: { data: BoardData | null }) {
  const { locale, href } = useLocale();
  const i = locale === "bn" ? 0 : 1;
  if (!data) return <div className="h-96 animate-pulse rounded-[22px] bg-text/6" />;
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
      {FEATURES.map((g) => (
        <section key={g.en} className="glass min-w-0 rounded-[22px] p-4 sm:p-5">
          <h3 className="text-lg">{i ? g.en : g.bn}</h3>
          <ul className="mt-2 divide-y divide-border">
            {g.items.map((f) => (
              <li key={f.key} className="grid gap-2 py-3 sm:grid-cols-[11rem_1fr] sm:items-center">
                <Link to={href(f.to(data[f.key]?.[0]?.state ?? "all"))} className="flex min-w-0 items-center gap-2.5 font-bold hover:text-primary"><f.icon className="size-5 shrink-0 text-primary" aria-hidden />{i ? f.en : f.bn}</Link>
                <span className="flex flex-wrap gap-1.5">
                  {(data[f.key] ?? []).map((p) => (
                    <Link key={p.state} to={href(f.to(p.state))} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold hover:brightness-95", p.n ? TONE[p.tone] : "text-muted ring-1 ring-border")}>
                      {(OWN[`${f.key}.${p.state}`] ?? STATE[p.state] ?? [p.state, p.state])[i]}<b className="tabular">{formatNumber(p.n, locale)}</b>
                    </Link>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
