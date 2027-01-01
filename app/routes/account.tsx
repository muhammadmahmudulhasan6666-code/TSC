import { Camera, Check, Clock, Eye, FileUp, ImagePlus, KeyRound, Loader2, Plus, Rocket, Save, Trash2, Video } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { CURRICULA, DAYS, GROUPS, LEVELS, SUBJECTS, TEACHER_LEVELS, levelHasGroup, type Curriculum } from "~/data/education";
import { DISTRICTS } from "~/data/geo";
import { useAuth, useRequireAuth } from "~/lib/auth";
import { findContact } from "~/lib/contact-guard";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { privateFileUrl, publicMediaUrl, uploadFile, type UploadKind } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { SchoolPicker } from "~/components/site/school-picker";
import { LogOutButton } from "~/components/site/account-menu";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { FormError, PasswordField, TextField } from "~/components/auth/parts";
import { Field, selectCls, useOptions } from "~/components/posts/requirement-steps";
import { NotificationSettings } from "~/components/site/notification-settings";
import { Reveal } from "~/components/fx/reveal";
import { auth, call as rpc } from "~/lib/backend";
import { getPrices } from "~/lib/api";
import { FIELD_LABEL } from "../../workers/core/labels";

export const meta = () => [{ title: "My profile | TSC" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;
interface MyProfile {
  phone: string | null;
  student: Row | null;
  student_private: Row | null;
  teacher: Row | null;
  teacher_private: Row | null;
  pending_change: Row | null;
  documents: Row[];
  availability: Row[];
  media: Row[];
  boost: Row | null;
}


function Section({ title, children, aside, tint }: { title: string; children: React.ReactNode; aside?: React.ReactNode; tint?: "rose" | "mint" | "gold" | "violet" }) {
  return (
    <Reveal from="up">
      <Card tint={tint}>
        <CardBody className="grid gap-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl">{title}</h2>
            {aside}
          </div>
          {children}
        </CardBody>
      </Card>
    </Reveal>
  );
}

function FilePick({ accept, onFile, children, variant = "secondary", busy }: { accept: string; onFile: (f: File) => void; children: React.ReactNode; variant?: "secondary" | "primary"; busy?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input ref={ref} type="file" accept={accept} hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      <Button type="button" variant={variant} disabled={busy} onClick={() => ref.current?.click()}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {children}
      </Button>
    </>
  );
}

function useUpload() {
  const { t } = useLocale();
  const [busy, setBusy] = useState(false);
  const run = async (kind: UploadKind, file: File) => {
    setBusy(true);
    try {
      return await uploadFile(kind, file);
    } catch {
      toast.error(t.account.errUpload);
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, run };
}

/* ── Photo ─────────────────────────────────────────────────────────────────────────────────── */
function PhotoCard({ url, name, completion, status, waiting }: { url: string | null; name: string; completion: number; status?: string; waiting?: string | null }) {
  const { t, locale } = useLocale();
  const x = t.account;
  const { refresh } = useAuth();
  const [src, setSrc] = useState(url);
  const [next, setNext] = useState(waiting ?? null);
  const up = useUpload();
  async function onFile(f: File) {
    const r = await up.run("avatar", f);
    if (!r) return;
    const u = await rpc<{ url: string; pending: boolean }>("set_my_photo", { _key: r.key }).catch(() => null);
    if (!u) return void toast.error(t.auth.genericError);
    if (u.pending) setNext(u.url);
    else {
      setSrc(u.url);
      refresh();
    }
    toast.success(u.pending ? x.pendingSaved : x.saved);
  }
  return (
    <Reveal from="blur">
      <Card tint="rose">
        <CardBody className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="relative">
            <span className="grid size-28 place-items-center overflow-hidden rounded-[28px] bg-[image:var(--grad-primary)] text-4xl font-bold text-white shadow-[var(--glow-primary)]">
              {src ? <img src={src} alt="" className="size-full object-cover" /> : name.slice(0, 1).toUpperCase()}
            </span>
            {up.busy && (
              <span className="absolute inset-0 grid place-items-center rounded-[28px] bg-black/40 text-white">
                <Loader2 className="size-7 animate-spin" aria-hidden />
              </span>
            )}
          </div>
          <div className="grid min-w-0 flex-1 gap-3 text-center sm:text-left">
            <div>
              <h1 className="break-words text-2xl sm:text-3xl">{name}</h1>
              {status && <p className="mt-1 text-sm font-bold text-muted">{x.verification[status as keyof typeof x.verification] ?? status}</p>}
            </div>
            <div>
              <div className="flex justify-between text-xs font-bold text-muted">
                <span>{x.completion}</span>
                <span className="tabular">{formatNumber(completion, locale)}%</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-text/8">
                <div className="h-full rounded-full bg-[image:var(--grad-primary)] transition-all duration-700" style={{ width: `${completion}%` }} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <FilePick accept="image/jpeg,image/png,image/webp" onFile={onFile} busy={up.busy}>
                <Camera aria-hidden />
                {up.busy ? x.uploading : x.changePhoto}
              </FilePick>
              <span className="text-xs text-muted">{x.photoHint}</span>
            </div>
            {next && (
              <p className="flex items-center justify-center gap-3 rounded-2xl bg-gold-soft p-2 text-left text-sm font-bold text-gold sm:justify-start">
                <img src={next} alt="" className="size-12 rounded-xl object-cover" />
                {x.photoWaits}
              </p>
            )}
          </div>
        </CardBody>
      </Card>
    </Reveal>
  );
}

function SaveBar({ busy, onSave, error }: { busy: boolean; onSave: () => void; error?: string | null }) {
  const { t } = useLocale();
  return (
    <div className="grid gap-3">
      <FormError>{error}</FormError>
      <Button size="lg" onClick={onSave} disabled={busy} className="sm:justify-self-start">
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
        {busy ? t.account.saving : t.account.save}
      </Button>
    </div>
  );
}

function Area({ p, set }: { p: Row; set: (k: string, v: any) => void }) {
  const { t, locale } = useLocale();
  const d = DISTRICTS.find((x) => x.en === p.district);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t.posts.form.district}>
        <select className={selectCls} value={p.district ?? ""} onChange={(e) => (set("district", e.target.value || null), set("thana", null))}>
          <option value="">{t.posts.form.choose}</option>
          {DISTRICTS.map((x) => (
            <option key={x.en} value={x.en}>
              {locale === "bn" ? x.bn : x.en}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t.posts.form.thana}>
        <select className={selectCls} value={p.thana ?? ""} disabled={!d} onChange={(e) => set("thana", e.target.value || null)}>
          <option value="">{t.posts.form.choose}</option>
          {d?.thanas.map((th) => (
            <option key={th} value={th}>
              {th}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

const modeOptions = (f: { modeOffline: string; modeOnline: string; modeBoth: string }) => [
  { code: "offline", label: f.modeOffline },
  { code: "online", label: f.modeOnline },
  { code: "both", label: f.modeBoth },
];

/* ── Student ───────────────────────────────────────────────────────────────────────────────── */
function StudentForm({ data, reload }: { data: MyProfile; reload: () => void }) {
  const { t } = useLocale();
  const x = t.account;
  const f = t.posts.form;
  const L = useOptions();
  const s = data.student!;
  const sp = data.student_private ?? {};
  const [p, setP] = useState<Row>({
    full_name: s.full_name ?? "",
    gender: s.gender,
    curriculum: s.curriculum ?? "bangla_version",
    current_class: s.current_class,
    group_stream: s.group_stream,
    subjects: s.subjects ?? [],
    institution_name: s.institution_name ?? "",
    district: s.district,
    thana: s.thana,
    mode: s.teaching_mode_preference,
    budget_min: s.monthly_budget_min ?? "",
    budget_max: s.monthly_budget_max ?? "",
    negotiable: s.budget_negotiable,
    bio_summary: s.bio_summary ?? "",
    guardian_name: sp.guardian_name ?? "",
    guardian_phone: sp.guardian_phone ?? "",
    guardian_relationship: sp.guardian_relationship,
    address: sp.exact_address ?? "",
    phone: data.phone ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: any) => setP((c) => ({ ...c, [k]: v }));
  const levels = LEVELS[p.curriculum as Curriculum] ?? [];

  async function save() {
    if (findContact(p.bio_summary)) return setError(x.errContact);
    setBusy(true);
    setError(null);
    try {
      await rpc("update_my_student_profile", { _p: { ...p, group_stream: levelHasGroup(p.current_class) ? p.group_stream : null } });
      toast.success(x.saved);
      reload();
    } catch (e) {
      setError((e as { code?: string }).code === "TS422" ? x.errContact : t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Section title={x.basics}>
        <TextField label={x.fullName} value={p.full_name} onChange={(e) => set("full_name", e.target.value)} />
        <Field label={x.gender}>
          <Chips options={[{ code: "male", label: x.male }, { code: "female", label: x.female }]} value={p.gender} onChange={(v) => set("gender", v)} />
        </Field>
        <TextField label={x.phone} inputMode="tel" value={p.phone} onChange={(e) => set("phone", e.target.value)} />
      </Section>
      <Section title={x.study}>
        <Field label={f.curriculum}>
          <Chips options={L(CURRICULA)} value={p.curriculum} onChange={(v) => setP((c) => ({ ...c, curriculum: v ?? c.curriculum, current_class: null }))} />
        </Field>
        <Field label={f.level}>
          <Chips options={L(levels)} value={p.current_class} onChange={(v) => set("current_class", v)} />
        </Field>
        {levelHasGroup(p.current_class) && (
          <Field label={f.group}>
            <Chips options={L(GROUPS)} value={p.group_stream} onChange={(v) => set("group_stream", v)} />
          </Field>
        )}
        <Field label={f.subjects}>
          <Chips multi max={8} options={L(SUBJECTS)} value={p.subjects} onChange={(v) => set("subjects", v)} />
        </Field>
        <SchoolPicker value={p.institution_name} district={p.district} onPick={(s) => setP((c) => ({ ...c, school: undefined, school_add: undefined, school_district: undefined, school_thana: undefined, ...s }))} />
      </Section>
      <Section title={x.where}>
        <Area p={p} set={set} />
        <Field label={f.mode}>
          <Chips options={modeOptions(f)} value={p.mode} onChange={(v) => set("mode", v)} />
        </Field>
        <Field label={x.budget}>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" inputMode="numeric" className={cn(selectCls, "tabular")} placeholder="3000" value={p.budget_min} onChange={(e) => set("budget_min", e.target.value)} />
            <input type="number" inputMode="numeric" className={cn(selectCls, "tabular")} placeholder="6000" value={p.budget_max} onChange={(e) => set("budget_max", e.target.value)} />
          </div>
          <label className="flex items-center gap-3">
            <input type="checkbox" checked={!!p.negotiable} onChange={(e) => set("negotiable", e.target.checked)} className="size-5 accent-[var(--primary)]" />
            {f.negotiable}
          </label>
        </Field>
      </Section>
      <Section title={x.guardian}>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={x.guardianName} value={p.guardian_name} onChange={(e) => set("guardian_name", e.target.value)} />
          <TextField label={x.guardianPhone} inputMode="tel" value={p.guardian_phone} onChange={(e) => set("guardian_phone", e.target.value)} />
        </div>
        <Field label={x.relation}>
          <Chips options={L(x.relations)} value={p.guardian_relationship} onChange={(v) => set("guardian_relationship", v)} />
        </Field>
        <TextField label={x.address} value={p.address} onChange={(e) => set("address", e.target.value)} />
        <p className="text-xs text-muted">{x.phoneHint}</p>
        <SaveBar busy={busy} onSave={save} error={error} />
      </Section>
    </>
  );
}

/* ── Teacher ───────────────────────────────────────────────────────────────────────────────── */
function TeacherForm({ data, reload }: { data: MyProfile; reload: () => void }) {
  const { t, locale } = useLocale();
  const x = t.account;
  const f = t.posts.form;
  const L = useOptions();
  const tp = data.teacher!;
  const tpv = data.teacher_private ?? {};
  const pending = (data.pending_change?.changes ?? {}) as Row;
  // What waits for approval is shown in the form, so nobody types it twice.
  const v = (k: string) => (k in pending ? pending[k] : tp[k]);
  const [p, setP] = useState<Row>({
    full_name: v("full_name") ?? "",
    gender: v("gender"),
    university_name: v("university_name") ?? "",
    institution_name: v("institution_name") ?? "",
    department: v("department") ?? "",
    academic_year: v("academic_year") ?? "",
    subjects: v("subjects_offered") ?? [],
    levels: (v("teaching_level") ?? "").split(",").map((s: string) => s.trim()).filter(Boolean),
    curricula: v("curricula") ?? [],
    mode: v("teaching_mode_offered"),
    district: v("district"),
    thana: v("thana"),
    experience_years: v("experience_years") ?? "",
    monthly_rate_inperson: v("monthly_rate_inperson") ?? "",
    hourly_rate_online: v("hourly_rate_online") ?? "",
    rate_negotiable: v("rate_negotiable"),
    bio_summary: v("bio_summary") ?? "",
    notify_teacher_needed: tp.notify_teacher_needed,
    phone: data.phone ?? "",
    date_of_birth: tpv.date_of_birth ?? "",
    address: tpv.preferred_address ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: any) => setP((c) => ({ ...c, [k]: v }));
  const hasPending = !!data.pending_change;

  async function save() {
    if (findContact(p.bio_summary)) return setError(x.errContact);
    setBusy(true);
    setError(null);
    try {
      const r = await rpc<{ pending: Row }>("update_my_teacher_profile", { _p: { ...p, teaching_level: p.levels.join(", ") } });
      toast.success(Object.keys(r?.pending ?? {}).length ? x.pendingSaved : x.saved);
      reload();
    } catch (e) {
      setError((e as { code?: string }).code === "TS422" ? x.errContact : t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Section title={x.identity} aside={hasPending && <span className="rounded-full bg-gold-soft px-3 py-1 text-xs font-bold text-gold">{x.pendingApproval}</span>}>
        {["verified", "active"].includes(tp.verification_status) && <p className="rounded-2xl bg-surface/70 p-3 text-sm text-muted">{x.identityNote}</p>}
        {hasPending && (
          <p className="rounded-2xl bg-gold-soft p-3 text-sm font-bold text-gold">
            {x.waitingFields}: {Object.keys(pending).map((k) => FIELD_LABEL[k]?.[locale] ?? k).join(", ")}
          </p>
        )}
        <TextField label={x.fullName} value={p.full_name} onChange={(e) => set("full_name", e.target.value)} />
        <Field label={x.gender}>
          <Chips options={[{ code: "male", label: x.male }, { code: "female", label: x.female }]} value={p.gender} onChange={(v) => set("gender", v)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={x.university} value={p.university_name} onChange={(e) => set("university_name", e.target.value)} />
          <TextField label={x.department} value={p.department} onChange={(e) => set("department", e.target.value)} />
          <TextField label={x.academicYear} value={p.academic_year} onChange={(e) => set("academic_year", e.target.value)} />
          <TextField label={x.phone} inputMode="tel" value={p.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
      </Section>
      <Section title={x.teaching}>
        <Field label={x.subjects}>
          <Chips multi max={10} options={L(SUBJECTS)} value={p.subjects} onChange={(v) => set("subjects", v)} />
        </Field>
        <Field label={x.levels}>
          <Chips multi options={L(TEACHER_LEVELS)} value={p.levels} onChange={(v) => set("levels", v)} />
        </Field>
        <Field label={x.curricula}>
          <Chips multi options={L(CURRICULA)} value={p.curricula} onChange={(v) => set("curricula", v)} />
        </Field>
        <Field label={x.mode}>
          <Chips options={modeOptions(f)} value={p.mode} onChange={(v) => set("mode", v)} />
        </Field>
        <Area p={p} set={set} />
        <div className="grid gap-4 sm:grid-cols-3">
          <TextField label={x.experience} type="number" inputMode="numeric" value={p.experience_years} onChange={(e) => set("experience_years", e.target.value)} />
          <TextField label={x.monthlyRate} type="number" inputMode="numeric" value={p.monthly_rate_inperson} onChange={(e) => set("monthly_rate_inperson", e.target.value)} />
          <TextField label={x.hourlyRate} type="number" inputMode="numeric" value={p.hourly_rate_online} onChange={(e) => set("hourly_rate_online", e.target.value)} />
        </div>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={!!p.rate_negotiable} onChange={(e) => set("rate_negotiable", e.target.checked)} className="size-5 accent-[var(--primary)]" />
          {x.negotiable}
        </label>
        <Field label={x.bioTeacher}>
          <textarea
            value={p.bio_summary}
            maxLength={1200}
            rows={5}
            onChange={(e) => set("bio_summary", e.target.value)}
            placeholder={x.bioPh}
            className={cn("w-full rounded-[14px] border bg-surface/80 p-3.5 text-base focus:outline-none focus:ring-4", findContact(p.bio_summary) ? "border-danger" : "border-border-strong focus:border-primary focus:ring-primary/12")}
          />
          {findContact(p.bio_summary) && <p className="text-xs font-bold text-danger">{x.errContact}</p>}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={x.dob} type="date" value={p.date_of_birth} onChange={(e) => set("date_of_birth", e.target.value)} />
          <TextField label={x.address} value={p.address} onChange={(e) => set("address", e.target.value)} />
        </div>
        <label className="flex items-center gap-3">
          <input type="checkbox" checked={!!p.notify_teacher_needed} onChange={(e) => set("notify_teacher_needed", e.target.checked)} className="size-5 accent-[var(--primary)]" />
          {x.notifyPosts}
        </label>
        <SaveBar busy={busy} onSave={save} error={error} />
      </Section>
    </>
  );
}

function Documents({ docs, reload }: { docs: Row[]; reload: () => void }) {
  const { t, locale } = useLocale();
  const x = t.account;
  const L = useOptions();
  const [type, setType] = useState<string>("nid");
  const up = useUpload();
  async function onFile(file: File) {
    const r = await up.run("document", file);
    if (!r) return;
    await rpc("submit_verification_document", { _type: type, _key: r.key, _file_name: file.name }).then(
      () => (toast.success(x.saved), reload()),
      () => toast.error(t.auth.genericError),
    );
  }
  return (
    <Section title={x.documents} tint="mint">
      <p className="text-sm text-muted">{x.documentsBody}</p>
      <Chips options={L(x.docTypes)} value={type} onChange={(v) => setType(v ?? "nid")} />
      <div>
        <FilePick accept="image/jpeg,image/png,image/webp,application/pdf" onFile={onFile} busy={up.busy} variant="primary">
          <FileUp aria-hidden />
          {up.busy ? x.uploading : x.uploadDoc}
        </FilePick>
      </div>
      {docs.length > 0 && (
        <ul className="grid gap-2">
          {docs.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface/70 p-3 text-sm">
              <span className="min-w-0">
                <b>{x.docTypes.find((o) => o.code === d.doc_type)?.[locale] ?? d.doc_type}</b>
                <span className="block text-xs text-muted">{formatDate(d.created_at, locale, { dateStyle: "medium" })}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", d.status === "verified" ? "bg-brand-soft text-brand" : d.status === "rejected" ? "bg-danger/10 text-danger" : "bg-gold-soft text-gold")}>
                  {x.docStatus[d.status as keyof typeof x.docStatus]}
                </span>
                <Button size="sm" variant="ghost" onClick={() => privateFileUrl(d.file_key).then((u) => window.open(u, "_blank"), () => toast.error(t.auth.genericError))}>
                  <Eye aria-hidden />
                  {x.view}
                </Button>
              </span>
              {d.rejection_reason && <span className="w-full text-xs text-danger">{d.rejection_reason}</span>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Availability({ slots }: { slots: Row[] }) {
  const { t, locale } = useLocale();
  const x = t.account;
  // DAYS lists Sat→Fri; the DB uses 0 = Sunday.
  const dayNum: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const [rows, setRows] = useState(slots.map((s) => ({ day: s.day_of_week as number, start: String(s.start_time).slice(0, 5), end: String(s.end_time).slice(0, 5) })));
  const [busy, setBusy] = useState(false);
  const setRow = (i: number, k: string, v: any) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  async function save() {
    setBusy(true);
    try {
      await rpc("set_my_availability", { _slots: rows.filter((r) => r.end > r.start) });
      toast.success(x.saved);
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Section title={x.availability}>
      <p className="text-sm text-muted">{x.availabilityBody}</p>
      <ul className="grid gap-2">
        {rows.map((r, i) => (
          <li key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-2xl bg-surface/70 p-2 sm:grid-cols-[1fr_auto_auto_auto]">
            <select className={selectCls} value={r.day} onChange={(e) => setRow(i, "day", Number(e.target.value))} aria-label="day">
              {DAYS.map((d) => (
                <option key={d.code} value={dayNum[d.code]}>
                  {d[locale]}
                </option>
              ))}
            </select>
            <Button size="sm" variant="ghost" className="sm:order-last" aria-label={x.remove} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
              <Trash2 aria-hidden />
            </Button>
            <input type="time" className={cn(selectCls, "tabular")} value={r.start} onChange={(e) => setRow(i, "start", e.target.value)} aria-label={x.from} />
            <input type="time" className={cn(selectCls, "tabular")} value={r.end} onChange={(e) => setRow(i, "end", e.target.value)} aria-label={x.to} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setRows((r) => [...r, { day: 6, start: "16:00", end: "18:00" }])} disabled={rows.length >= 42}>
          <Plus aria-hidden />
          {x.addSlot}
        </Button>
        <Button onClick={save} disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Clock aria-hidden />}
          {x.saveSchedule}
        </Button>
      </div>
    </Section>
  );
}

function Media({ items, reload }: { items: Row[]; reload: () => void }) {
  const { t } = useLocale();
  const x = t.account;
  const up = useUpload();
  async function add(kind: "image" | "video", file: File) {
    const r = await up.run(kind === "image" ? "teaching" : "video", file);
    if (!r) return;
    await rpc("add_teacher_media", { _kind: kind, _key: r.key }).then(
      () => (toast.success(x.saved), reload()),
      () => toast.error(t.auth.genericError),
    );
  }
  return (
    <Section title={x.media} tint="violet">
      <p className="text-sm text-muted">{x.mediaBody}</p>
      <div className="flex flex-wrap gap-2">
        <FilePick accept="image/jpeg,image/png,image/webp" onFile={(f) => add("image", f)} busy={up.busy}>
          <ImagePlus aria-hidden />
          {x.addImage}
        </FilePick>
        <FilePick accept="video/mp4,video/webm,video/quicktime" onFile={(f) => add("video", f)} busy={up.busy}>
          <Video aria-hidden />
          {up.busy ? x.uploading : x.addVideo}
        </FilePick>
      </div>
      {items.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((m) => (
            <li key={m.id} className="relative overflow-hidden rounded-2xl bg-surface/70">
              {m.kind === "video" ? <video src={m.url} className="aspect-video w-full object-cover" controls preload="metadata" /> : <img src={m.url} alt={m.caption ?? ""} className="aspect-[4/3] w-full object-cover" loading="lazy" />}
              <div className="flex items-center justify-between gap-1 p-2 text-xs">
                <span className={cn("font-bold", m.status === "approved" ? "text-brand" : m.status === "rejected" ? "text-danger" : "text-gold")}>{x.mediaStatus[m.status as keyof typeof x.mediaStatus]}</span>
                <button type="button" aria-label={x.remove} className="grid size-8 place-items-center rounded-full hover:bg-text/8" onClick={() => rpc("remove_teacher_media", { _id: m.id }).then(reload)}>
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Boost({ boost, verified, prices }: { boost: Row | null; verified: boolean; prices: Record<string, number> }) {
  const { t, href, locale } = useLocale();
  const x = t.account;
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  async function buy(plan: "boost_7d" | "boost_30d") {
    setBusy(true);
    try {
      const r = await rpc<{ payment_request_id: string }>("request_boost", { _plan: plan });
      navigate(href(`/pay/${r.payment_request_id}`));
    } catch {
      toast.error(t.auth.genericError);
      setBusy(false);
    }
  }
  return (
    <Section title={x.boost} tint="gold">
      <p className="text-sm text-muted">{x.boostBody}</p>
      {boost ? (
        <p className="flex items-center gap-2 rounded-2xl bg-brand-soft p-3 font-bold text-brand">
          <Check className="size-5" aria-hidden />
          {x.boostActive} {formatDate(boost.ends_at, locale, { dateStyle: "medium" })}
        </p>
      ) : null}
      {verified ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(["boost_7d", "boost_30d"] as const).map((plan) => (
            <Button key={plan} size="lg" variant={plan === "boost_30d" ? "primary" : "secondary"} disabled={busy} onClick={() => buy(plan)}>
              <Rocket aria-hidden />
              {plan === "boost_7d" ? x.boost7 : x.boost30} — {formatTaka(prices[plan] ?? (plan === "boost_7d" ? 100 : 300), locale)}
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">{x.boostVerifiedOnly}</p>
      )}
    </Section>
  );
}

function SettingsCard() {
  const { t } = useLocale();
  const x = t.account;
  const { me } = useAuth();
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  async function change() {
    if (pw.length < 8) return toast.error(x.passwordHint);
    setBusy(true);
    const { error } = await auth.changePassword(pw);
    setBusy(false);
    if (error) toast.error(error.message);
    else {
      setPw("");
      toast.success(x.passwordChanged);
    }
  }
  return (
    <Section title={x.settings}>
      <TextField label={x.email} value={me?.email ?? ""} readOnly disabled />
      <PasswordField label={x.password} value={pw} onChange={(e) => setPw(e.target.value)} showMeter autoComplete="new-password" />
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={change} disabled={busy || !pw}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <KeyRound aria-hidden />}
          {x.changePassword}
        </Button>
        <LogOutButton className="w-auto" />
      </div>
    </Section>
  );
}

export default function Account() {
  const { me } = useRequireAuth();
  const [data, setData] = useState<MyProfile | null>(null);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [v, setV] = useState(0);
  const load = useCallback(() => rpc<MyProfile>("get_my_profile").then((d) => (setData(d), setV((n) => n + 1))), []);
  useEffect(() => {
    if (me) load();
  }, [me, load]);
  useEffect(() => {
    getPrices().then((p) => setPrices(Object.fromEntries(Object.values(p).map((r) => [r.code, r.price_bdt])))).catch(() => {});
  }, []);

  if (!me || !data) {
    return (
      <div className="grid min-h-[60svh] place-items-center text-primary">
        <Loader2 className="size-8 animate-spin" aria-hidden />
      </div>
    );
  }
  const tp = data.teacher;
  const sp = data.student;
  const prof = tp ?? sp ?? {};
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0" key={v}>
      <PhotoCard url={prof.profile_photo_url ?? null} name={prof.full_name || me.email} completion={prof.profile_completion_percentage ?? 0} status={tp?.verification_status} waiting={data.pending_change?.changes.profile_photo_key ? publicMediaUrl(data.pending_change.changes.profile_photo_key) : null} />
      {tp ? (
        <>
          <TeacherForm data={data} reload={load} />
          <Documents docs={data.documents} reload={load} />
          <Availability slots={data.availability} />
          <Media items={data.media} reload={load} />
          <Boost boost={data.boost} verified={["verified", "active"].includes(tp.verification_status)} prices={prices} />
          <Card tint="violet">
            <a href={`${typeof window !== "undefined" && window.location.pathname.startsWith("/en") ? "/en" : ""}/dashboard/portfolio`} className="flex items-center justify-between gap-3 p-5 font-bold">
              {"Premium Portfolio"} <span aria-hidden>→</span>
            </a>
          </Card>
        </>
      ) : sp ? (
        <StudentForm data={data} reload={load} />
      ) : null}
      <NotificationSettings />
      <SettingsCard />
    </div>
  );
}
