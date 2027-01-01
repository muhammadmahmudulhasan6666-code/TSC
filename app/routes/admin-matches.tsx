import { Check, CircleAlert, Loader2, Undo2, UserCheck, Wand2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { GOALS, LEARNING_STYLES, SUBJECTS, TEACHER_QUALITIES, TIME_SLOTS, DAYS, label, levelLabel } from "~/data/education";
import { districtLabel } from "~/data/geo";
import { isAdminRole, useRequireAuth } from "~/lib/auth";
import { formatDate, formatTaka } from "~/lib/format";
import { adminAssignMatch, adminListMatches, adminMatchSuggestions, adminUnfulfillMatch, type AdminMatch, type MatchPick } from "~/lib/match";
import { cn } from "~/lib/cn";
import { AdminPage, useTab } from "~/components/admin/kit";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Avatar } from "~/components/teachers/teacher-card";
import { matchTone } from "./my-matches";

export const meta = () => [{ title: "Smart Match: TSC Admin" }, { name: "robots", content: "noindex" }];

function MatchCard({ m, reload }: { m: AdminMatch; reload: () => void }) {
  const { t, locale } = useLocale();
  const x = t.match;
  const [tsc, setTsc] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [picks, setPicks] = useState<MatchPick[] | null>(null);
  const open = m.status === "searching" || m.status === "replacement_requested";
  const bn = locale === "bn";
  const show = useCallback(() => adminMatchSuggestions(m.id).then(setPicks).catch(() => setPicks([])), [m.id]);
  useEffect(() => void (open && show()), [open, show]);
  const L = <T extends { code: string; bn: string; en: string }>(list: T[], codes: string[]) => codes.map((c) => label(list, c, locale)).join(", ");

  async function act(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      toast.success(t.adminPay.done);
      reload();
    } catch (e) {
      toast.error((e as { message?: string }).message ?? t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }

  const rows: [string, string | null][] = [
    [x.subjectsShort, `${levelLabel(m.level, locale)} · ${L(SUBJECTS, m.subjects)}`],
    [x.areaShort, m.mode_text === "online" ? t.posts.form.modeOnline : [m.thana, m.district && districtLabel(m.district, locale)].filter(Boolean).join(", ") + (m.mode_text === "both" ? ` (+${t.posts.form.modeOnline})` : "")],
    [t.posts.form.days, [L(DAYS, m.days), m.time_slot && label(TIME_SLOTS, m.time_slot, locale)].filter(Boolean).join(" · ") || null],
    [t.posts.form.budget, m.budget_min || m.budget_max ? [m.budget_min, m.budget_max].filter(Boolean).map((n) => formatTaka(n!, locale)).join(" – ") : null],
    [x.goalsShort, L(GOALS, m.goals) || null],
    [x.styles.replace(/\s*\(.*$/, ""), L(LEARNING_STYLES, m.learning_styles) || null],
    [x.qualities.replace(/\s*\(.*$/, ""), L(TEACHER_QUALITIES, m.teacher_qualities) || null],
    [t.posts.form.teacherGender, m.teacher_gender !== "any" ? m.teacher_gender : null],
    ["University", m.preferred_institutions.join(", ") || null],
    ["Trial", m.trial_topic ?? null],
    ["Note", m.note ?? null],
  ];

  return (
    <Card className="min-w-0">
      <CardBody className="grid gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-bold">{m.requester.full_name?.trim() || m.email}</p>
            <p className="truncate text-sm text-muted">{[m.requester.tsc_id, m.email].filter(Boolean).join(" · ")}</p>
          </div>
          <span className="tabular shrink-0 rounded-full bg-text/6 px-2.5 py-1 text-xs font-bold">{m.code}</span>
        </div>
        <span className={cn("justify-self-start rounded-full px-2.5 py-1 text-xs font-bold", matchTone[m.status])}>{x.status[m.status]}</span>

        <dl className="grid gap-1.5 text-sm">
          {rows
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-2">
                <dt className="text-muted">{k}</dt>
                <dd className="min-w-0 [overflow-wrap:anywhere]">{v}</dd>
              </div>
            ))}
        </dl>

        {m.t1 && (
          <p className="rounded-xl bg-surface/70 p-2.5 text-sm">
            {m.status === "replacement_requested" ? x.replacementFor : "Teacher"}: <b>{m.t1.full_name || m.t1.tsc_id}</b> ({m.t1.tsc_id})
            {m.t2 && (
              <>
                {" → "}
                <b>{m.t2.full_name || m.t2.tsc_id}</b> ({m.t2.tsc_id})
              </>
            )}
            {m.replacement_reason && <span className="block text-muted">“{m.replacement_reason}”</span>}
          </p>
        )}

        {open && (
          <div className="grid gap-2 border-t border-border pt-3">
            <p className="flex items-center gap-2 font-bold"><Wand2 className="size-4 text-primary" aria-hidden />{bn ? "মানানসই teacher, এক চাপে পাঠান" : "Best fits, one tap to send"}{!picks && <Loader2 className="size-4 animate-spin text-muted" aria-hidden />}</p>
            {picks && (
              <ul className="grid gap-2">
                {picks.map((p) => (
                  <li key={p.tsc_id} className="grid gap-1.5">
                    <button type="button" aria-pressed={tsc === p.tsc_id} onClick={() => setTsc(p.tsc_id)} className={cn("grid w-full gap-2 rounded-2xl border p-3 text-left text-sm", tsc === p.tsc_id ? "border-primary bg-primary/8" : "border-border-strong bg-surface/70")}>
                      <span className="flex items-center gap-3">
                        <Avatar name={p.full_name} url={p.photo_url} size={44} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold [overflow-wrap:anywhere]">{p.full_name || p.tsc_id}</span>
                          <span className="block text-xs text-muted">{[p.tsc_id, p.institution, p.district, `Trust ${p.trust_score}`].filter(Boolean).join(" · ")}</span>
                        </span>
                        <span className="tabular shrink-0 rounded-full bg-brand-soft px-3 py-1 font-bold text-brand">{p.score}%</span>
                      </span>
                      <span className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                        {p.why.map((w) => <span key={w} className="inline-flex items-center gap-1 text-brand"><Check className="size-3.5" aria-hidden />{w}</span>)}
                        {p.check.map((w) => <span key={w} className="inline-flex items-center gap-1 text-muted"><CircleAlert className="size-3.5" aria-hidden />{w}</span>)}
                      </span>
                    </button>
                    <Button size="sm" className="justify-self-end" disabled={busy} onClick={() => window.confirm(bn ? `${p.full_name || p.tsc_id}-কে এই student-এর কাছে পাঠাব? দুজনেই নম্বরসহ খবর পাবেন।` : `Send ${p.full_name || p.tsc_id} to this student? Both will be told, with phone numbers.`) && act(() => adminAssignMatch(m.id, p.tsc_id, note.trim()))}>
                      <UserCheck aria-hidden />{bn ? "এই teacher-কে পাঠান" : "Send this teacher"}
                    </Button>
                  </li>
                ))}
                {picks.length === 0 && <li className="text-sm text-muted">{locale === "bn" ? "এই চাহিদায় এখন কেউ মিলছে না।" : "Nobody fits this request yet."}</li>}
              </ul>
            )}
            <div className="grid gap-2 sm:grid-cols-[10rem_1fr]">
              <input value={tsc} onChange={(e) => setTsc(e.target.value.toUpperCase())} placeholder={x.assignPh} className="tabular h-11 rounded-[14px] border border-border-strong bg-surface/80 px-3 focus:border-primary focus:outline-none" />
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={x.assignNote} className="h-11 min-w-0 rounded-[14px] border border-border-strong bg-surface/80 px-3 focus:border-primary focus:outline-none" />
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button disabled={busy || !/^T\d+$/.test(tsc)} onClick={() => act(() => adminAssignMatch(m.id, tsc, note.trim()))}>
                {busy ? <Loader2 className="animate-spin" aria-hidden /> : <UserCheck aria-hidden />}
                {x.assign}
              </Button>
              {!m.t1 && (
                <Button
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(x.unfulfill + "?")) act(() => adminUnfulfillMatch(m.id, note.trim()));
                  }}
                >
                  <Undo2 aria-hidden />
                  {x.unfulfill}
                </Button>
              )}
            </div>
          </div>
        )}
        <p className="text-xs text-muted">{formatDate(m.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
      </CardBody>
    </Card>
  );
}

export default function AdminMatches() {
  const { t, locale } = useLocale();
  const x = t.match;
  const { me } = useRequireAuth();
  const isAdmin = isAdminRole(me);
  const [tab, setTab] = useTab(["open", "done", "all"] as const, "open");
  const [rows, setRows] = useState<AdminMatch[] | null>(null);

  const load = useCallback(() => {
    setRows(null);
    adminListMatches(tab)
      .then((r) => setRows(r ?? []))
      .catch(() => setRows([]));
  }, [tab]);
  useEffect(() => {
    if (isAdmin) load();
  }, [isAdmin, load]);

  return (
    <AdminPage title={x.adminTitle}>
      <div className="flex gap-2" role="tablist">
        {(["open", "done", "all"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cn("h-10 rounded-full px-4 text-sm font-bold", tab === k ? "bg-[image:var(--grad-primary)] text-white shadow-[var(--glow-primary)]" : "glass text-muted hover:text-text")}
          >
            {k === "open" ? x.filterOpen : k === "done" ? (locale === "bn" ? "Teacher দেওয়া হয়েছে" : "Matched") : x.filterAll}
          </button>
        ))}
      </div>
      {rows === null ? (
        <div className="grid place-items-center py-16 text-primary">
          <Loader2 className="size-8 animate-spin" aria-hidden />
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center text-muted">{x.adminEmpty}</CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {rows.map((m) => (
            <MatchCard key={m.id} m={m} reload={load} />
          ))}
        </div>
      )}
    </AdminPage>
  );
}
