import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatTaka } from "~/lib/format";

export interface Step { id: string; from_admin: number | boolean; kind: string; body: string | null; price_bdt: number | null; created_at: string }
const KIND: Record<string, [string, string]> = {
  submitted: ["নোট পাঠিয়েছেন", "Sent the note"], again: ["ঠিক করে আবার পাঠিয়েছেন", "Sent a new version"], offer: ["দামের প্রস্তাব", "Price offer"], counter: ["নিজের দাম জানিয়েছেন", "Named a price"], accept: ["দামে রাজি", "Agreed to the price"],
  changes: ["ঠিক করতে বলা হয়েছে", "Asked for changes"], message: ["বার্তা", "Message"], live: ["Live হয়েছে", "Went live"], rejected: ["নেওয়া যায়নি", "Not accepted"], takedown: ["সরানো হয়েছে", "Taken down"], withdraw: ["নোট তুলে নিয়েছেন", "Withdrew the note"], reopen: ["আবার যাচাইয়ে এসেছে", "Opened again"],
};
/** The whole story of one note between its writer and TSC. */
export function NoteThread({ steps }: { steps: Step[] }) {
  const { locale } = useLocale();
  const i = locale === "bn" ? 0 : 1;
  if (!steps.length) return null;
  return (
    <ol className="grid gap-2">
      {steps.map((s) => (
        <li key={s.id} className={cn("grid max-w-[92%] gap-1 rounded-2xl px-3.5 py-2.5 text-sm", s.from_admin ? "justify-self-start bg-primary/8" : "justify-self-end bg-text/6")}>
          <span className="flex flex-wrap items-center gap-x-2"><b>{s.from_admin ? "TSC" : i ? "Writer" : "লেখক"}: {KIND[s.kind]?.[i] ?? s.kind}</b>{s.price_bdt !== null && <b className="tabular text-primary">{formatTaka(s.price_bdt, locale)}</b>}</span>
          {s.body && <span className="whitespace-pre-line text-base [overflow-wrap:anywhere]">{s.body}</span>}
          <span className="text-xs text-muted">{formatDate(s.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
        </li>
      ))}
    </ol>
  );
}
