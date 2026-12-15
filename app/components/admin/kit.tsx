import { ArrowLeft, Download, Loader2, ShieldAlert } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { isAdminRole, useRequireAuth } from "~/lib/auth";
import { supabase } from "~/lib/supabase";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Reveal } from "~/components/fx/reveal";

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase().rpc(fn, args);
  if (error) throw error;
  return data as T;
}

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
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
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
  const { t } = useLocale();
  return (
    <Button size="sm" variant="secondary" disabled={!rows?.length} onClick={() => rows && downloadCsv(name, rows)}>
      <Download aria-hidden />
      {t.admin.exportCsv}
    </Button>
  );
}

export function Tabs<K extends string>({ value, onChange, items }: { value: K; onChange: (k: K) => void; items: [K, string, number?][] }) {
  return (
    <div className="-mx-4 overflow-x-auto px-4" role="tablist">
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
            {!!n && <span className={cn("tabular rounded-full px-1.5 text-xs", value === k ? "bg-white/25" : "bg-primary/12 text-primary")}>{n}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="grid place-items-center py-16 text-primary">
      <Loader2 className="size-8 animate-spin" aria-hidden />
    </div>
  );
}

/** Page shell for every admin screen: guards the role and links back to the admin home. */
export function AdminPage({ title, actions, children, wide = true }: { title: string; actions?: React.ReactNode; children: React.ReactNode; wide?: boolean }) {
  const { href, t } = useLocale();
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
    <div className={cn("container-page grid grid-cols-1 gap-5 pb-28 pt-6 sm:pt-10 [&>*]:min-w-0", !wide && "max-w-3xl")}>
      <Reveal from="blur">
        <Link to={href("/admin")} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-text/5 hover:text-text">
          <ArrowLeft className="size-4" aria-hidden />
          {t.admin.title}
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl sm:text-4xl">{title}</h1>
          {actions}
        </div>
      </Reveal>
      {children}
    </div>
  );
}
