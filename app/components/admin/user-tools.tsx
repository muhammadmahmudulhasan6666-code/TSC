import { Link2, Loader2, LogOut, Pencil, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DISTRICTS } from "~/data/geo";
import { SUBJECTS } from "~/data/education";
import { useLocale } from "~/i18n";
import { auth } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatDate } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { act, rpc } from "./kit";

/* eslint-disable @typescript-eslint/no-explicit-any */
type U = Record<string, any>;
type Field = [key: string, bn: string, en: string, kind?: "number" | "area" | "district" | "subjects" | "gender"];

const COMMON: Field[] = [
  ["full_name", "পুরো নাম", "Full name"],
  ["phone", "মোবাইল নম্বর", "Mobile number"],
  ["email", "Email", "Email"],
  ["gender", "লিঙ্গ", "Gender", "gender"],
  ["district", "জেলা", "District", "district"],
  ["thana", "থানা", "Thana"],
];
const TEACHER: Field[] = [
  ["university_name", "University", "University"],
  ["department", "Department", "Department"],
  ["academic_year", "বর্ষ", "Academic year"],
  ["monthly_rate_inperson", "মাসিক বেতন (৳)", "Monthly rate (৳)", "number"],
  ["hourly_rate_online", "Online, প্রতি ঘণ্টা (৳)", "Online, per hour (৳)", "number"],
  ["subjects_offered", "যেসব বিষয় পড়ান", "Subjects taught", "subjects"],
];
const STUDENT: Field[] = [
  ["institution_name", "স্কুল / কলেজ", "School / college"],
  ["monthly_budget_min", "Budget শুরু (৳)", "Budget from (৳)", "number"],
  ["monthly_budget_max", "Budget সর্বোচ্চ (৳)", "Budget up to (৳)", "number"],
  ["guardian_name", "অভিভাবকের নাম", "Guardian's name"],
  ["guardian_phone", "অভিভাবকের নম্বর", "Guardian's number"],
  ["subjects", "যেসব বিষয় দরকার", "Subjects needed", "subjects"],
];
const LAST: Field[] = [["bio_summary", "পরিচিতি", "Introduction", "area"]];
const box = "min-h-11 w-full min-w-0 rounded-[14px] border border-border-strong bg-surface/80 px-3 py-2 focus:border-primary focus:outline-none";

/** Edit any part of an account. Sends only what changed; the old values stay in the audit log. */
export function EditUser({ id, d, onSaved }: { id: string; d: U; onSaved: () => void }) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState<U>({});
  const now: U = { ...d.student_private, ...d.teacher_private, ...(d.teacher ?? d.student), phone: d.account?.phone_number, email: d.auth?.email };
  const fields = [...COMMON, ...(d.teacher ? TEACHER : []), ...(d.student && !d.teacher ? STUDENT : []), ...LAST];
  const val = (k: string) => (k in v ? v[k] : now[k]) ?? "";
  if (!open)
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        <Pencil aria-hidden />
        {bn ? "তথ্য বদলান" : "Edit details"}
      </Button>
    );
  const save = async () => {
    setBusy(true);
    const ok = await act(() => rpc("admin_edit_user", { _user: id, _p: v }), bn ? "বদলানো হয়েছে" : "Saved");
    setBusy(false);
    if (ok) {
      setV({});
      setOpen(false);
      onSaved();
    }
  };
  return (
    <form
      className="mt-2 grid w-full grid-cols-1 gap-3 rounded-2xl border border-primary/25 bg-surface/60 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {fields.map(([k, b, en, kind]) => (
        <label key={k} className={cn("grid min-w-0 gap-1 text-sm", (kind === "area" || kind === "subjects") && "sm:col-span-2")}>
          <span className={cn("font-bold", k in v && "text-primary")}>{bn ? b : en}</span>
          {kind === "area" ? (
            <textarea rows={4} value={val(k)} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box} />
          ) : kind === "district" ? (
            <select value={val(k)} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box}>
              <option value="">—</option>
              {DISTRICTS.map((x) => (
                <option key={x.en} value={x.en}>{bn ? x.bn : x.en}</option>
              ))}
            </select>
          ) : kind === "gender" ? (
            <select value={val(k)} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box}>
              <option value="">—</option>
              <option value="male">{bn ? "পুরুষ" : "Male"}</option>
              <option value="female">{bn ? "মহিলা" : "Female"}</option>
            </select>
          ) : kind === "subjects" ? (
            <span className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">
              {[...new Set([...(now[k] ?? []), ...SUBJECTS.map((s) => s.code)])].map((c: string) => {
                const cur: string[] = k in v ? v[k] : (now[k] ?? []), on = cur.includes(c), s = SUBJECTS.find((x) => x.code === c);
                return (
                  <button key={c} type="button" aria-pressed={on} onClick={() => setV({ ...v, [k]: on ? cur.filter((x) => x !== c) : [...cur, c] })} className={cn("rounded-full border px-3 py-1.5 text-xs font-bold", on ? "border-primary bg-primary/10 text-primary" : "border-border-strong text-muted")}>
                    {s ? (bn ? s.bn : s.en) : c}
                  </button>
                );
              })}
            </span>
          ) : (
            <input type={kind === "number" ? "number" : k === "email" ? "email" : "text"} inputMode={k.includes("phone") ? "tel" : undefined} value={val(k)} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={box} />
          )}
        </label>
      ))}
      {now.profile_photo_url && (
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" checked={!!v.remove_photo} onChange={(e) => setV({ ...v, remove_photo: e.target.checked })} className="size-4 accent-[var(--color-primary)]" />
          {bn ? "Profile ছবি সরিয়ে দিন" : "Remove the profile photo"}
        </label>
      )}
      {"email" in v && <p className="text-xs text-muted sm:col-span-2">{bn ? "Email বদলালে তিনি নতুন email দিয়ে আবার Log in করবেন।" : "After an e-mail change the person logs in again with the new address."}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <Button size="sm" type="submit" disabled={busy || !Object.keys(v).length}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
          Save
        </Button>
        <Button size="sm" type="button" variant="ghost" onClick={() => (setV({}), setOpen(false))}>
          {bn ? "থাক" : "Cancel"}
        </Button>
      </div>
    </form>
  );
}

/** Reset link to hand over on WhatsApp, and sign out everywhere. */
export function AccessTools({ id, phone, isSuper }: { id: string; phone: string | null; isSuper: boolean }) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const [link, setLink] = useState<string | null>(null);
  const wa = phone?.replace(/\D/g, "").replace(/^0/, "880");
  const text = `আসসালামু আলাইকুম। TSC-তে নতুন password দেওয়ার link (১ ঘণ্টা চলবে):\n${link}`;
  return (
    <>
      {isSuper && (
        <Button size="sm" variant="secondary" onClick={() => auth.resetLink(id).then((r: any) => (r.error ? toast.error(r.error.message) : setLink(r.data)))}>
          <Link2 aria-hidden />
          {bn ? "WhatsApp-এর জন্য reset link" : "Reset link for WhatsApp"}
        </Button>
      )}
      <Button size="sm" variant="secondary" onClick={() => window.confirm(bn ? "সব device থেকে Log out করাবেন?" : "Sign out on every device?") && act(() => rpc("admin_sign_out_user", { _user: id }), bn ? "সব device থেকে Log out হয়েছে" : "Signed out everywhere")}>
        <LogOut aria-hidden />
        {bn ? "সব device থেকে Log out" : "Sign out everywhere"}
      </Button>
      {link && (
        <div className="grid w-full gap-2 rounded-2xl bg-brand/10 p-3 text-sm">
          <p>{bn ? "শুধু account-এর মালিককেই এই link দিন। একবারই কাজ করবে।" : "Give this only to the account's owner. It works once."}</p>
          <code className="[overflow-wrap:anywhere]">{link}</code>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success("Copied"))}>Copy</Button>
            {wa && (
              <Button asChild size="sm">
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">WhatsApp</a>
              </Button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

const KIND: Record<string, [string, string]> = {
  unlock: ["নম্বর Unlock", "Number unlock"], trial: ["Trial class", "Trial class"], post: ["Tuition Post", "Tuition post"], match: ["Smart Match", "Smart Match"],
  payment: ["Payment", "Payment"], boost: ["Boost", "Boost"], admin: ["Admin-এর কাজ", "Admin action"],
};
/** The last 100 things that happened on an account. */
export function Activity({ id }: { id: string }) {
  const { locale } = useLocale();
  const [rows, setRows] = useState<U[] | null>(null);
  const [all, setAll] = useState(false);
  useEffect(() => {
    rpc<U[]>("admin_user_activity", { _user: id }).then((r) => setRows(r ?? [])).catch(() => setRows([]));
  }, [id]);
  if (!rows?.length) return null;
  return (
    <>
      <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{locale === "bn" ? "কার্যকলাপ" : "Activity"}</h3>
      <ul className="mt-2 grid gap-1.5 text-sm">
        {(all ? rows : rows.slice(0, 8)).map((r, i) => (
          <li key={i} className="flex justify-between gap-3 rounded-xl bg-surface/70 px-3 py-2">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <b>{KIND[r.kind]?.[locale === "bn" ? 0 : 1] ?? r.kind}</b> {r.label} · {String(r.status).replace(/_/g, " ")}
              {r.person?.full_name && <span className="text-muted"> · {r.person.full_name}</span>}
            </span>
            <span className="shrink-0 text-xs text-muted">{formatDate(r.at, locale, { dateStyle: "medium" })}</span>
          </li>
        ))}
      </ul>
      {!all && rows.length > 8 && (
        <Button size="sm" variant="ghost" className="mt-1" onClick={() => setAll(true)}>
          {locale === "bn" ? "সব দেখুন" : "Show all"}
        </Button>
      )}
    </>
  );
}
