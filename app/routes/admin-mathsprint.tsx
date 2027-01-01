import { Flag, ImagePlus, Megaphone, RefreshCcw, Save, Trash2, Trophy, Upload } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { sprintName } from "~/lib/league";
import { TIERS, fmtMs, type Tier } from "~/lib/mathsprint";
import { privateFileUrl, uploadFile } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { TextField } from "~/components/auth/parts";
import { AdminPage, CsvButton, Spinner, Tabs, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "MathSprint: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type D = Record<string, any>;
const local = (iso?: string) => (iso ? new Date(new Date(iso).getTime() + 6 * 36e5).toISOString().slice(0, 16) : "");
const toIso = (v: string) => (v ? new Date(`${v}:00+06:00`).toISOString() : null);

function QuestionImg({ q }: { q: D }) {
  const [src, setSrc] = useState<string | null>(q.image_url);
  useEffect(() => {
    if (!q.image_url && q.image_key) privateFileUrl(q.image_key).then(setSrc).catch(() => {});
  }, [q]);
  return src ? <img src={src} alt="" className="w-full rounded-xl bg-white" loading="lazy" /> : <div className="h-24 rounded-xl bg-text/6" />;
}

export default function AdminMathSprint() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const bn = locale === "bn";
  const [codes, setCodes] = useState<string[]>([]);
  const [code, setCode] = useState<string>("3.0");
  const [tab, setTab] = useState<"setup" | "questions" | "registrations" | "live">("setup");
  const [d, setD] = useState<D | null>(null);
  const [e, setE] = useState<D>({});
  const [qTier, setQTier] = useState<Tier>("junior");
  const [correct, setCorrect] = useState("A");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const compRef = useRef<HTMLInputElement>(null);
  const [compTier, setCompTier] = useState<Tier>("junior");

  useEffect(() => {
    rpc<string[] | null>("admin_ms_editions").then((d) => setCodes(d ?? []));
  }, []);
  const load = useCallback(() => rpc<D>("admin_ms_dashboard", { _edition: code }).then((r) => (setD(r), setE(r?.edition ?? {}))), [code]);
  // A new Sprint starts hidden, with its own code ("physics-3.0"); nothing of the open edition changes.
  const [fresh, setFresh] = useState(false);
  function create(subject: string) {
    const [pre, name] = ({ math: ["", "MathSprint"], physics: ["physics-", "PhysicsSprint"], chemistry: ["chem-", "ChemSprint"], biology: ["bio-", "BioSprint"] } as Record<string, [string, string]>)[subject];
    const used = codes.filter((c) => (pre ? c.startsWith(pre) : /^\d/.test(c))).map((c) => parseFloat(c.slice(pre.length)) || 0), v = `${Math.floor(Math.max(0, ...used)) + 1}.0`;
    setTab("setup");
    setFresh(true);
    setE({ code: pre + v, label: `${name} ${v}`, subject, late_start_minutes: 10, seconds_per_question: 60, questions_per_paper: 10, is_published: false, prizes: {}, companion_keys: {} });
  }
  async function saveNew() {
    if (!e.reg_opens_at || !e.reg_closes_at || !e.exam_at) return void act(() => Promise.reject(new Error(bn ? "তিনটা তারিখই দিন" : "Set all three dates")), "");
    if (!(await act(() => rpc("admin_ms_save_edition", { _p: e }), x.done))) return;
    setCodes((c) => [...new Set([...c, e.code as string])]);
    setFresh(false);
    setCode(e.code);
  }
  useEffect(() => {
    setD(null);
    load();
  }, [load]);
  useEffect(() => {
    if (tab !== "live") return;
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [tab, load]);

  const saveEdition = (extra: D = {}) =>
    act(
      () =>
        rpc("admin_ms_save_edition", {
          _p: { ...e, ...extra, reg_opens_at: e.reg_opens_at, reg_closes_at: e.reg_closes_at, exam_at: e.exam_at },
        }),
      x.done,
    ).then(load);

  async function addQuestion(file: File) {
    setBusy(true);
    try {
      const r = await uploadFile("question", file);
      await rpc("admin_ms_add_question", { _edition: code, _tier: qTier, _key: r.key, _correct: correct, _num_options: 4 });
      load();
    } catch {
      act(() => Promise.reject(new Error(t.account.errUpload)), "");
    } finally {
      setBusy(false);
    }
  }
  async function addCompanion(file: File) {
    setBusy(true);
    try {
      const r = await uploadFile("question", file);
      await saveEdition({ companion_keys: { ...(e.companion_keys ?? {}), [compTier]: r.key } });
    } finally {
      setBusy(false);
    }
  }

  const regs: D[] = d?.registrations ?? [];
  const qs: D[] = (d?.questions ?? []).filter((q: D) => q.tier === qTier);
  const attempts: D[] = d?.attempts ?? [];

  return (
    <AdminPage
      title={fresh ? e.label : sprintName(code)}
      actions={
        <>
        <select className="h-11 rounded-full border border-border-strong bg-surface px-4 font-bold" value="" onChange={(ev) => ev.target.value && create(ev.target.value)} aria-label={bn ? "নতুন Sprint" : "New Sprint"}>
          <option value="">{bn ? "+ নতুন Sprint" : "+ New Sprint"}</option>
          {[["math", "MathSprint"], ["physics", "PhysicsSprint"], ["chemistry", "ChemSprint"], ["biology", "BioSprint"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select className="h-11 rounded-full border border-border-strong bg-surface px-4 font-bold" value={code} onChange={(ev) => (setFresh(false), setCode(ev.target.value))}>
          {codes.map((c) => (
            <option key={c} value={c}>{sprintName(c)}</option>
          ))}
        </select>
        </>
      }
    >
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          ["setup", bn ? "সেটআপ" : "Setup"],
          ["questions", locale === "bn" ? "প্রশ্ন" : "Questions", d?.questions?.length],
          ["registrations", locale === "bn" ? "Registration" : "Registrations", regs.filter((r) => r.status === "registered").length],
          ["live", locale === "bn" ? "Live / ফলাফল" : "Live / results", attempts.length],
        ]}
      />
      {!d ? (
        <Spinner />
      ) : tab === "setup" ? (
        <Card>
          <CardBody className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label={bn ? "আসরের নম্বর" : "Code"} value={e.code ?? ""} disabled onChange={(ev) => setE({ ...e, code: ev.target.value })} />
              <TextField label={bn ? "নাম" : "Label"} value={e.label ?? ""} onChange={(ev) => setE({ ...e, label: ev.target.value })} />
              <TextField label={bn ? "Registration শুরু (বাংলাদেশ সময়)" : "Registration opens (BD time)"} type="datetime-local" value={local(e.reg_opens_at)} onChange={(ev) => setE({ ...e, reg_opens_at: toIso(ev.target.value) })} />
              <TextField label={bn ? "Registration শেষ" : "Registration closes"} type="datetime-local" value={local(e.reg_closes_at)} onChange={(ev) => setE({ ...e, reg_closes_at: toIso(ev.target.value) })} />
              <TextField label={bn ? "পরীক্ষা শুরু" : "Exam starts"} type="datetime-local" value={local(e.exam_at)} onChange={(ev) => setE({ ...e, exam_at: toIso(ev.target.value) })} />
              <TextField label={bn ? "কত মিনিট দেরিতে ঢোকা যাবে" : "Late start allowed (min)"} type="number" value={e.late_start_minutes ?? 10} onChange={(ev) => setE({ ...e, late_start_minutes: Number(ev.target.value) })} />
              <TextField label={bn ? "প্রতি প্রশ্নে সেকেন্ড" : "Seconds per question"} type="number" value={e.seconds_per_question ?? 60} onChange={(ev) => setE({ ...e, seconds_per_question: Number(ev.target.value) })} />
              <TextField label={bn ? "প্রশ্নপত্রে কয়টা প্রশ্ন" : "Questions per paper"} type="number" value={e.questions_per_paper ?? 10} onChange={(ev) => setE({ ...e, questions_per_paper: Number(ev.target.value) })} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!e.is_published} onChange={(ev) => setE({ ...e, is_published: ev.target.checked })} className="size-5 accent-[var(--primary)]" />
              {bn ? "সবাই দেখতে পাবে" : "Published"}
            </label>
            <Button className="justify-self-start" onClick={() => (fresh ? saveNew() : saveEdition())}>
              <Save aria-hidden />
              {x.saveRow}
            </Button>
            <div className="grid gap-2 rounded-2xl bg-surface/70 p-4">
              <p className="font-bold">{t.ms.companion} (PDF)</p>
              <div className="flex flex-wrap items-center gap-2">
                <Tabs value={compTier} onChange={setCompTier} items={TIERS.map((k) => [k, `${k}${e.companion_keys?.[k] ? " (PDF)" : ""}`] as [Tier, string])} />
                <input ref={compRef} type="file" accept="application/pdf" hidden onChange={(ev) => ev.target.files?.[0] && addCompanion(ev.target.files[0])} />
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => compRef.current?.click()}>
                  <Upload aria-hidden />
                  Upload
                </Button>
              </div>
            </div>
          </CardBody>
        </Card>
      ) : tab === "questions" ? (
        <Card>
          <CardBody className="grid gap-4">
            <Tabs value={qTier} onChange={setQTier} items={TIERS.map((k) => [k, k, (d.questions ?? []).filter((q: D) => q.tier === k).length] as [Tier, string, number])} />
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-surface/70 p-3">
              <span className="text-sm font-bold">{locale === "bn" ? "সঠিক উত্তর" : "Correct answer"}:</span>
              {["A", "B", "C", "D", "E"].map((l) => (
                <button key={l} type="button" onClick={() => setCorrect(l)} className={cn("grid size-10 place-items-center rounded-xl border-2 font-bold", correct === l ? "border-primary bg-primary/10" : "border-border-strong")}>
                  {l}
                </button>
              ))}
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(ev) => ev.target.files?.[0] && addQuestion(ev.target.files[0])} />
              <Button size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
                <ImagePlus aria-hidden />
                {locale === "bn" ? "প্রশ্নের ছবি যোগ" : "Add question image"}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {qs.map((q, i) => (
                <div key={q.id} className="grid gap-1 rounded-2xl bg-surface/70 p-2">
                  <QuestionImg q={q} />
                  <div className="flex items-center justify-between text-sm">
                    <b>
                      #{i + 1} · {q.correct}
                    </b>
                    <button type="button" aria-label="delete" onClick={() => window.confirm(x.confirm) && act(() => rpc("admin_ms_delete_question", { _id: q.id }), x.done).then(load)}>
                      <Trash2 className="size-4 text-muted" aria-hidden />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      ) : tab === "registrations" ? (
        <Card>
          <CardBody className="grid gap-3">
            <div className="flex justify-end">
              <CsvButton name={`mathsprint-${code}`} rows={regs} />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <tbody>
                  {regs.map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="p-2 font-bold">{r.name}</td>
                      <td className="p-2">{r.tsc_id}</td>
                      <td className="p-2 capitalize">{r.tier}</td>
                      <td className="p-2">{r.institution}</td>
                      <td className="p-2 tabular">{r.phone}</td>
                      <td className={cn("p-2 font-bold", r.status === "registered" ? "text-brand" : "text-gold")}>{r.status}</td>
                      <td className="p-2 text-muted">{formatDate(r.created_at, locale, { dateStyle: "short" })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody className="grid gap-3">
            <div className="flex flex-wrap justify-between gap-2">
              <Button size="sm" variant="secondary" onClick={load}>
                <RefreshCcw aria-hidden />
              </Button>
              <div className="flex gap-2">
                <CsvButton name={`mathsprint-${code}-results`} rows={attempts.map(({ events, ...a }) => a)} />
                <Button size="sm" onClick={() => window.confirm(x.confirm) && act(() => rpc("admin_ms_publish", { _edition: code }), x.done).then(load)}>
                  <Megaphone aria-hidden />
                  {locale === "bn" ? "ফলাফল প্রকাশ" : "Publish results"}
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="p-2">#</th>
                    <th className="p-2">{bn ? "নাম" : "Name"}</th>
                    <th className="p-2">{bn ? "বিভাগ" : "Tier"}</th>
                    <th className="p-2">{bn ? "অবস্থা" : "Status"}</th>
                    <th className="p-2">{bn ? "প্রশ্ন" : "Q"}</th>
                    <th className="p-2">{bn ? "Score" : "Score"}</th>
                    <th className="p-2">{bn ? "সময়" : "Time"}</th>
                    <th className="p-2">{bn ? "সতর্কতা" : "Flags"}</th>
                    <th className="p-2" />
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id} className={cn("border-t border-border", a.flagged && "bg-danger/5")}>
                      <td className="p-2">{a.rank ?? "—"}</td>
                      <td className="p-2 font-bold">{a.name}</td>
                      <td className="p-2 capitalize">{a.tier}</td>
                      <td className="p-2">{a.status}</td>
                      <td className="p-2 tabular">
                        {a.index}/{a.total}
                      </td>
                      <td className="p-2 tabular font-bold">{a.score}</td>
                      <td className="p-2 tabular">{fmtMs(a.total_ms)}</td>
                      <td className="p-2" title={JSON.stringify(a.events)}>
                        {a.strikes}
                        {a.flagged && ` · ${a.flag_reason ?? "flag"}`}
                      </td>
                      <td className="flex gap-1 p-2">
                        <button type="button" title="flag" onClick={() => act(() => rpc("admin_ms_flag", { _attempt: a.id, _flag: !a.flagged, _reason: a.flagged ? null : window.prompt(x.suspendReason) }), x.done).then(load)}>
                          <Flag className={cn("size-4", a.flagged ? "text-danger" : "text-muted")} aria-hidden />
                        </button>
                        {a.status === "in_progress" && (
                          <button type="button" title="reset device" onClick={() => act(() => rpc("admin_ms_reset_device", { _attempt: a.id }), x.done)}>
                            <RefreshCcw className="size-4 text-muted" aria-hidden />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!attempts.length && (
                <p className="py-8 text-center text-muted">
                  <Trophy className="mx-auto mb-2 size-6" aria-hidden />
                  {x.nothing}
                </p>
              )}
            </div>
          </CardBody>
        </Card>
      )}
    </AdminPage>
  );
}
