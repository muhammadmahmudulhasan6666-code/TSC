import { BookOpen, Calculator, CalendarCheck, ChevronRight, CreditCard, FileCheck2, Headphones, Megaphone, MessageCircle, MessagesSquare, Phone, Star, UserPlus, Zap } from "lucide-react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { Card } from "~/components/ui/card";
import { Person, type Who } from "~/components/admin/kit";

export interface Ev { id: string; kind: string; at: string; detail: string | null; status: string; page: string; person: Who }
export const KINDS: [kind: string, icon: typeof Star, bn: string, en: string][] = [
  ["signup", UserPlus, "নতুন user", "Sign-ups"], ["payment", CreditCard, "Payment", "Payments"], ["unlock", Phone, "নম্বর Unlock", "Unlocks"], ["match", Zap, "Smart Match", "Smart Match"],
  ["post", Megaphone, "Tuition Post", "Tuition posts"], ["trial", CalendarCheck, "Trial", "Trials"], ["review", Star, "Review", "Reviews"], ["document", FileCheck2, "Document", "Documents"], ["message", MessageCircle, "বার্তা", "Messages"],
  ["support", Headphones, "Support", "Support"], ["note", BookOpen, "MyNotes", "MyNotes"], ["community", MessagesSquare, "আলাপ-সালাপ", "Community"], ["mathsprint", Calculator, "MathSprint", "MathSprint"],
];

export function ActivityList({ rows }: { rows: Ev[] }) {
  const { locale, href } = useLocale();
  const bn = locale === "bn";
  return (
    <Card>
      <ul className="divide-y divide-border">
        {rows.map((r) => {
          const [, Icon, b, e] = KINDS.find((x) => x[0] === r.kind)!;
          return (
            <li key={r.kind + r.id} className="flex items-start gap-3 p-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p><Person p={r.person} /></p>
                <p className="text-sm [overflow-wrap:anywhere]"><b>{bn ? b : e}</b>{r.detail ? ` · ${r.detail}` : ""}</p>
                <p className="text-xs text-muted">{formatDate(r.at, locale, { dateStyle: "medium", timeStyle: "short" })} · {r.status.replace(/_/g, " ")}</p>
              </div>
              <Link to={href(`/admin/${r.page}`)} aria-label={bn ? "পাতাটা খুলুন" : "Open page"} className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-text/8 hover:text-primary"><ChevronRight className="size-5" aria-hidden /></Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
