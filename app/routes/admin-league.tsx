import { Check, Eye, EyeOff, Merge, Pencil, Plus, Save, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { TextField } from "~/components/auth/parts";
import { AdminPage, Spinner, Stats, Tabs, act, rpc, useTab } from "~/components/admin/kit";
import { type School, placeLine } from "~/components/site/school-picker";
import { Button } from "~/components/ui/button";
import { Solution, Tex } from "~/components/ui/tex";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "MCQ questions: TSC Admin" }, { name: "robots", content: "noindex" }];

interface Q { id?: string; subject: string; topic: string | null; q: string; options: string[]; answer: number; explain: string | null; check_pick?: number | null; is_active: number | boolean; reports?: number }
interface Data {
  counts: { subject: string; active: number; total: number; reported: number; pending: number; checking: number }[];
  pending: Q[];
  week: { runs: number; players: number; schools: { name: string; score: number; players: number }[] };
  questions: Q[];
  schools: { key: string; name: string; district: string | null; thana: string | null; players: number }[];
}
const CODES = ["math", "physics", "chemistry", "biology", "ict", "bangla", "english", "gk"];
const box = "w-full rounded-[14px] border border-border-strong bg-surface/80 p-3 text-base focus:border-primary focus:outline-none";

interface Added { key: string; name: string; district: string | null; thana: string | null; students: number; like: School[] }
/** Schools people added themselves: fix the name, or join it to the listed one. */
function NewSchools({ onDone }: { onDone: () => void }) {
  const { locale } = useLocale();
  const bn = locale === "bn", ok = bn ? "হয়ে গেছে" : "Done";
  const [list, setList] = useState<Added[] | null>(null);
  const load = useCallback(() => rpc<Added[]>("admin_schools").then(setList).catch(() => setList([])), []);
  useEffect(() => void load(), [load]);
  const after = (done: unknown) => done && (load(), onDone());
  if (!list) return null;
  return (
    <div className="grid gap-2">
      <b>{bn ? "যে প্রতিষ্ঠানগুলো user-রা যোগ করেছে" : "Schools added by users"} ({formatNumber(list.length, locale)})</b>
      {list.length === 0 && <p className="text-sm text-muted">{bn ? "এখনো কেউ নতুন প্রতিষ্ঠান যোগ করেনি।" : "None yet."}</p>}
      {list.map((s) => (
        <div key={s.key} className="grid gap-2 rounded-2xl bg-surface/80 p-3 ring-1 ring-border">
          <div className="flex items-start justify-between gap-2">
            <span className="min-w-0"><b className="block [overflow-wrap:anywhere]">{s.name}</b><span className="text-sm text-muted">{placeLine(s, bn)} · {formatNumber(s.students, locale)} {bn ? "জন" : "students"}</span></span>
            <Button size="sm" variant="ghost" onClick={() => { const name = window.prompt(bn ? "সঠিক নাম" : "Right name", s.name)?.trim(); if (name && name !== s.name) act(() => rpc("admin_school_rename", { _key: s.key, _name: name }), ok).then(after); }}><Pencil aria-hidden />{bn ? "নাম ঠিক করুন" : "Rename"}</Button>
          </div>
          {s.like.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted">{bn ? "আসলে কি এটা?" : "Is it really this one?"}</span>
              {s.like.map((l) => <Button key={l.id} size="sm" variant="secondary" className="h-auto min-h-9 whitespace-normal py-1.5 text-left" onClick={() => window.confirm(bn ? `"${s.name}" আর "${l.name}" এক করবেন?` : `Join "${s.name}" with "${l.name}"?`) && act(() => rpc("admin_school_merge", { _from: s.key, _to: l.id }), ok).then(after)}><Merge aria-hidden />{l.name}, {placeLine(l, bn)}</Button>)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function AdminLeague() {
  const { locale } = useLocale();
  const bn = locale === "bn", x = leagueText(locale), n = (v: number) => formatNumber(v ?? 0, locale), ok = bn ? "হয়ে গেছে" : "Done";
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useTab(["review", "questions", "schools"] as const, "review");
  const [subject, setSubject] = useState("math");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Q | null>(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const load = useCallback(() => rpc<Data>("admin_league", { _subject: subject, _q: q }).then(setD).catch(() => {}), [subject, q]);
  useEffect(() => {
    const id = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(id);
  }, [load, q]);
  const count = (s: string) => d?.counts.find((c) => c.subject === s);
  const save = (row: Q) => act(() => rpc("admin_quiz_save", { _p: { ...row, is_active: !!row.is_active } }), ok).then((done) => {
    if (!done) return;
    setEdit(null);
    load();
  });

  // Opens on a subject that still has something to decide.
  const next = d && tab === "review" && d.pending.length === 0 ? d.counts.find((c) => c.pending > 0 && c.subject !== subject)?.subject : undefined;
  useEffect(() => {
    if (next && d?.counts.find((c) => c.subject === subject)?.pending === 0) setSubject(next);
  }, [next, subject, d]);
  const judge = async (r: Q, yes: boolean) => {
    // The next one appears at once; the list is read again when this one is saved.
    setD((v) => v && { ...v, pending: v.pending.filter((p) => p.id !== r.id), counts: v.counts.map((c) => (c.subject === r.subject ? { ...c, pending: c.pending - 1, active: c.active + (yes ? 1 : 0) } : c)) });
    await rpc("admin_quiz_review", { _id: r.id, _ok: yes }).catch(() => void load());
  };

  return (
    <AdminPage title={bn ? "MCQ প্রশ্ন" : "MCQ questions"}>
      {!d ? (
        <Spinner />
      ) : (
        <>
          <Stats
            items={[
              [bn ? "এই সপ্তাহে খেলছে" : "Players this week", n(d.week.players)],
              [bn ? "শেষ হওয়া run" : "Finished runs", n(d.week.runs)],
              [bn ? "এগিয়ে আছে" : "Leading school", <span key="s" className="text-lg">{d.week.schools[0]?.name ?? "–"}</span>],
              [bn ? "ভুল বলে জানানো প্রশ্ন" : "Reported questions", n(d.counts.reduce((a, c) => a + c.reported, 0)), d.counts.some((c) => c.reported > 0)],
            ]}
          />
          <Tabs value={tab} onChange={setTab} items={[["review", bn ? "যাচাই engine" : "Checking engine", d.counts.reduce((a, c) => a + (c.pending ?? 0), 0)], ["questions", bn ? "প্রশ্নভান্ডার" : "Questions"], ["schools", bn ? "প্রতিষ্ঠানের নাম" : "School names", d.schools.length]]} />
          {tab === "review" ? (
            <Card>
              <CardBody className="grid gap-4">
                <div className="rounded-2xl bg-brand-soft p-4 text-brand">
                  <b className="block text-lg">{bn ? "প্রশ্ন যাচাই engine নিজেই করে" : "The engine checks every question itself"}</b>
                  {bn ? "আমাদের উত্তর না দেখে engine প্রশ্নটা নিজে সমাধান করে। মিললে সাথে সাথে live, না মিললে আবার দেখে। তবুও না মিললে তবেই এখানে আসে।" : "It solves each question without seeing our answer. A match goes live, a mismatch gets a second look, and only what still differs comes here."}
                  {d.counts.some((c) => c.checking > 0) && <b className="block">{bn ? `এখন দেখছে ${n(d.counts.reduce((a, c) => a + c.checking, 0))}টা` : `Checking ${d.counts.reduce((a, c) => a + c.checking, 0)} now`}</b>}
                </div>
                {d.counts.some((c) => c.pending > 0) && <Tabs value={subject} onChange={setSubject} items={CODES.map((s) => [s, x.subjects[s][1], count(s)?.pending] as [string, string, number])} />}
                {d.pending.length === 0 ? (
                  <p className="py-8 text-center text-muted">{bn ? "আপনার জন্য কিছু বাকি নেই।" : "Nothing is left for you."}</p>
                ) : (
                  <div className="grid gap-4">
                    <p className="text-sm text-muted">{bn ? `বাকি ${n(d.pending.length)}টা। হ্যাঁ দিলেই প্রশ্নটা TSC MCQ-এ চলে যাবে।` : `${n(d.pending.length)} left. Yes puts the question in the TSC MCQ.`}</p>
                    <div className="grid gap-3 rounded-3xl bg-surface/80 p-4 ring-1 ring-border sm:p-6">
                      <span className="text-xs font-bold text-muted">{d.pending[0].topic}</span>
                      <p className="whitespace-pre-line text-xl font-bold [overflow-wrap:anywhere]"><Tex subject={d.pending[0].subject}>{d.pending[0].q}</Tex></p>
                      <ul className="grid gap-2 sm:grid-cols-2">
                        {d.pending[0].options.map((o, i) => <li key={i} className={cn("rounded-2xl px-4 py-2.5", i === d.pending[0].answer ? "bg-brand-soft font-bold text-brand ring-1 ring-brand/40" : "bg-text/5")}>{"ABCDE"[i]}. <Tex subject={d.pending[0].subject}>{o}</Tex></li>)}
                      </ul>
                      {typeof d.pending[0].check_pick === "number" && <p className="font-bold text-gold">{bn ? "Engine বলছে: " : "The engine says: "}{d.pending[0].check_pick < 0 ? (bn ? "কোনোটাই ঠিক না" : "none is right") : "ABCDE"[d.pending[0].check_pick]}</p>}
                      {d.pending[0].explain && <p className="whitespace-pre-line text-muted"><Tex subject={d.pending[0].subject}>{d.pending[0].explain}</Tex></p>}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button size="lg" onClick={() => judge(d.pending[0], true)}><Check aria-hidden />{bn ? "হ্যাঁ" : "Yes"}</Button>
                      <Button size="lg" variant="secondary" onClick={() => judge(d.pending[0], false)}><X aria-hidden />{bn ? "না" : "No"}</Button>
                      <Button size="lg" variant="ghost" onClick={() => { setEdit({ ...d.pending[0], is_active: true }); setTab("questions"); }}><Pencil aria-hidden />{bn ? "ঠিক করে নিই" : "Fix it"}</Button>
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>
          ) : tab === "questions" ? (
            <Card>
              <CardBody className="grid gap-4">
                <Tabs value={subject} onChange={setSubject} items={CODES.map((s) => [s, x.subjects[s][1], count(s)?.active] as [string, string, number])} />
                <p className="text-sm text-muted">{bn ? "কোনো বিষয়ে ১০টা প্রশ্ন হলেই সেটা TSC MCQ-এ নিজে থেকে খুলে যায়।" : "A subject opens in the TSC MCQ by itself once it has 10 questions."}</p>
                <div className="flex flex-wrap gap-2">
                  <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-border-strong bg-surface/80 px-4">
                    <Search className="size-4 shrink-0 text-muted" aria-hidden />
                    <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={bn ? "প্রশ্ন বা topic খুঁজুন" : "Search question or topic"} className="min-w-0 flex-1 bg-transparent focus:outline-none" />
                  </label>
                  <Button size="sm" className="h-11" onClick={() => setEdit({ subject, topic: "", q: "", options: ["", "", "", ""], answer: 0, explain: "", is_active: true })}>
                    <Plus aria-hidden />
                    {bn ? "নতুন প্রশ্ন" : "New question"}
                  </Button>
                </div>
                {edit && (
                  <form className="grid gap-3 rounded-2xl bg-surface/80 p-4 ring-1 ring-primary/30" onSubmit={(e) => (e.preventDefault(), save(edit))}>
                    <div className="flex items-center justify-between">
                      <b>{x.subjects[edit.subject][1]}</b>
                      <button type="button" onClick={() => setEdit(null)} className="grid size-10 place-items-center rounded-full hover:bg-text/5" aria-label={bn ? "বন্ধ করুন" : "Close"}><X className="size-5" aria-hidden /></button>
                    </div>
                    <TextField label="Topic" value={edit.topic ?? ""} onChange={(e) => setEdit({ ...edit, topic: e.target.value })} />
                    <label className="grid gap-1 text-sm font-bold">
                      {bn ? "প্রশ্ন" : "Question"}
                      <textarea rows={3} className={cn(box, "font-normal")} value={edit.q} onChange={(e) => setEdit({ ...edit, q: e.target.value })} />
                    </label>
                    <p className="text-sm font-bold">{bn ? "Option লিখুন, সঠিকটার পাশের গোল বাটনে চাপ দিন" : "Write the options and tick the right one"}</p>
                    {edit.options.map((o, i) => (
                      <label key={i} className="flex items-center gap-2">
                        <input type="radio" name="answer" checked={edit.answer === i} onChange={() => setEdit({ ...edit, answer: i })} className="size-5 shrink-0 accent-[var(--primary)]" aria-label={`${"ABCDE"[i]}`} />
                        <input className={cn(box, "h-11 p-2")} value={o} onChange={(e) => setEdit({ ...edit, options: edit.options.map((v, k) => (k === i ? e.target.value : v)) })} aria-label={`Option ${"ABCDE"[i]}`} />
                      </label>
                    ))}
                    <label className="grid gap-1 text-sm font-bold">
                      {bn ? "ব্যাখ্যা" : "Explanation"}
                      <textarea rows={2} className={cn(box, "font-normal")} value={edit.explain ?? ""} onChange={(e) => setEdit({ ...edit, explain: e.target.value })} />
                    </label>
                    {/[$√²³₂]|MMH/.test(`${edit.q}${edit.options.join()}${edit.explain ?? ""}`) && <div className="grid gap-2 rounded-2xl bg-text/5 p-4"><p className="text-xs font-bold text-muted">{bn ? "Student যেমন দেখবে" : "As students see it"}</p><p className="whitespace-pre-line font-bold"><Tex subject={edit.subject}>{edit.q}</Tex></p><Solution text={edit.explain} subject={edit.subject} label={bn ? "সমাধান" : "Solution"} /></div>}
                    <Button type="submit" className="justify-self-start"><Save aria-hidden />{bn ? "Save করুন" : "Save"}</Button>
                  </form>
                )}
                <ul className="grid gap-2">
                  {d.questions.map((r) => (
                    <li key={r.id} className={cn("grid gap-2 rounded-2xl bg-surface/70 p-3", !r.is_active && "opacity-55")}>
                      <div className="flex items-start gap-2">
                        <p className="min-w-0 flex-1 whitespace-pre-line font-bold [overflow-wrap:anywhere]"><Tex subject={r.subject}>{r.q}</Tex></p>
                        <button type="button" onClick={() => { setEdit({ ...r }); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-text/5" aria-label={bn ? "বদলান" : "Edit"}><Pencil className="size-4" aria-hidden /></button>
                        <button type="button" onClick={() => save({ ...r, is_active: !r.is_active })} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-text/5" aria-label={r.is_active ? (bn ? "লুকান" : "Hide") : (bn ? "দেখান" : "Show")}>{r.is_active ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}</button>
                      </div>
                      <p className="text-sm text-muted">
                        {r.options.map((o, i) => <span key={i} className={cn("mr-3 inline-block", i === r.answer && "font-bold text-brand")}>{"ABCDE"[i]}. <Tex subject={r.subject}>{o}</Tex></span>)}
                      </p>
                      <p className="text-xs text-muted">
                        {r.topic}
                        {!!r.reports && <b className="ml-2 rounded-full bg-danger/10 px-2 py-0.5 text-danger">{bn ? `${n(r.reports)} জন ভুল বলেছেন` : `${n(r.reports)} reports`}</b>}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : (
            <Card>
              <CardBody className="grid gap-4">
                <NewSchools onDone={load} />
                <p className="text-muted">{bn ? "একই প্রতিষ্ঠান দুই বানানে থাকলে এখানে এক করুন। সব পয়েন্ট একসাথে যোগ হয়ে যাবে।" : "If one school appears under two spellings, join them here. All points add up."}</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {([[bn ? "এই বানানটা" : "This spelling", from, setFrom], [bn ? "এর সাথে মিলবে" : "Joins this one", to, setTo]] as const).map(([label, v, set]) => (
                    <label key={label} className="grid min-w-0 gap-1 text-sm font-bold">
                      {label}
                      <select value={v} onChange={(e) => set(e.target.value)} className="h-12 w-full min-w-0 rounded-[14px] border border-border-strong bg-surface px-3 text-base font-normal">
                        <option value="">–</option>
                        {d.schools.map((s) => <option key={s.key} value={s.key}>{[s.name, s.district].filter(Boolean).join(", ")}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <Button className="justify-self-start" disabled={!from || !to || from === to} onClick={() => window.confirm(bn ? "দুইটা প্রতিষ্ঠান এক করবেন?" : "Join these two schools?") && act(() => rpc("admin_school_merge", { _from: from, _to: to }), ok).then(() => (setFrom(""), setTo(""), load()))}>
                  <Merge aria-hidden />
                  {bn ? "এক করুন" : "Join"}
                </Button>
                <ul className="grid gap-1.5 sm:grid-cols-2">
                  {d.schools.map((s) => (
                    <li key={s.key} className="flex items-center justify-between gap-3 rounded-xl bg-surface/70 px-3 py-2 text-sm">
                      <span className="min-w-0 [overflow-wrap:anywhere]">{s.name}{s.district && <span className="block text-xs text-muted">{placeLine(s, bn)}</span>}</span>
                      <span className="tabular shrink-0 text-muted">{n(s.players)}</span>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
        </>
      )}
    </AdminPage>
  );
}
