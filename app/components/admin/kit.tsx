import { Download, Loader2, ShieldAlert } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { isAdminRole, useRequireAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { AdminShell } from "./shell";

export { call as rpc } from "~/lib/backend";


/** Runs an admin action with a toast; returns true on success. */
export async function act(fn: () => Promise<unknown>, okText: string): Promise<boolean> {
  try {
    await fn();
    toast.success(okText);
    return true;
  } catch (e) {
    toast.error((e as { message?: string }).message ?? "Error");
    return false;
  }
}

/** Download rows as a UTF-8 CSV (BOM so Excel shows Bangla correctly). */
export function downloadCsv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const cell = (v: unknown) => {
    let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d.]+$/.test(s)) s = `'${s}`; // a name such as "=HYPERLINK(...)" must stay text in Excel
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function CsvButton({ name, rows }: { name: string; rows: Record<string, unknown>[] | null }) {
  const { t, locale } = useLocale();
  return (
    <Button size="sm" variant="secondary" disabled={!rows?.length} onClick={() => { if (!rows) return; downloadCsv(name, rows); toast.success(locale === "bn" ? "CSV file নামানো হয়েছে" : "CSV file downloaded"); }}>
      <Download aria-hidden />
      {t.admin.exportCsv}
    </Button>
  );
}

export function Tabs<K extends string>({ value, onChange, items }: { value: K; onChange: (k: K) => void; items: [K, string, number?][] }) {
  const { locale } = useLocale();
  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
      <div className="flex w-max gap-2">
        {items.map(([k, label, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={value === k}
            onClick={() => onChange(k)}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition-colors",
              value === k ? "bg-[image:var(--grad-primary)] text-white shadow-[var(--glow-primary)]" : "glass text-muted hover:text-text",
            )}
          >
            {label}
            {!!n && <span className={cn("tabular rounded-full px-1.5 text-xs", value === k ? "bg-white/25" : "bg-primary/12 text-primary")}>{formatNumber(n, locale)}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The open tab lives in the address, so the board and alerts can link to one exact list. */
export function useTab<K extends string>(keys: readonly K[], first: K, name = "tab"): [K, (k: K) => void] {
  const [sp, setSp] = useSearchParams();
  const now = sp.get(name) as K;
  return [keys.includes(now) ? now : first, (k) => setSp((p) => {
    const n = new URLSearchParams(p);
    n.set(name, k);
    if (name === "tab") n.delete("f");
    return n;
  }, { replace: true, preventScrollReset: true })];
}

export function Spinner() {
  return (
    <div className="grid place-items-center py-16 text-primary">
      <Loader2 className="size-8 animate-spin" aria-hidden />
    </div>
  );
}

export interface Who { user_id?: string; tsc_id?: string; full_name?: string | null; photo_url?: string | null }
/** A person's name; opens their full account in the Users page. */
export function Person({ p, phone }: { p?: Who | null; phone?: string | null }) {
  const { href } = useLocale();
  if (!p?.tsc_id) return <span className="text-muted">—</span>;
  return (
    <span className="min-w-0">
      <Link to={href(`/admin/users?q=${encodeURIComponent(p.tsc_id)}`)} className="font-bold hover:text-primary hover:underline">
        {p.full_name?.trim() || p.tsc_id}
      </Link>{" "}
      {p.full_name?.trim() && <span className="tabular text-xs text-muted">{p.tsc_id}</span>}
      {phone && (
        <a href={`tel:${phone}`} className="tabular block text-sm font-bold text-primary">
          {phone}
        </a>
      )}
    </span>
  );
}

export function Stats({ items }: { items: [label: string, value: React.ReactNode, bad?: boolean][] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([label, value, bad]) => (
        <div key={label} className="glass min-w-0 rounded-[20px] p-4">
          <dd className={cn("tabular text-2xl font-bold", bad && "text-danger")}>{value}</dd>
          <dt className="mt-1 text-sm leading-snug text-muted">{label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** Page shell for every admin screen: guards the role and links back to the admin home. */
export function AdminPage({ title, actions, children, wide = true, hideTitle }: { title: string; hideTitle?: boolean; actions?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  const { me, ready } = useRequireAuth();
  if (ready && me && !isAdminRole(me)) {
    return (
      <div className="container-page grid min-h-[50svh] place-items-center text-center text-muted">
        <ShieldAlert className="size-10" aria-hidden />
      </div>
    );
  }
  if (!me) return <Spinner />;
  return (
    <AdminShell>
      <div className={cn("grid grid-cols-1 gap-5 pb-28 pt-2 lg:pt-0 [&>*]:min-w-0", !wide && "max-w-3xl")}>
        {!hideTitle && (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-3xl sm:text-4xl">{title}</h1>
            {actions}
          </div>
        )}
        {children}
      </div>
    </AdminShell>
  );
}
