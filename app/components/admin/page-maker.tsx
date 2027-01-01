import { Loader2, ShieldCheck, TriangleAlert } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";
import { useLocale } from "~/i18n";
import { call } from "~/lib/backend";
import { formatNumber } from "~/lib/format";
import type { Todo } from "~/lib/reader";

interface State { now: { title: string; done: number; all: number; left: number } | null; bad: string[] }
let state: State = { now: null, bad: [] }, busy = false;
const ears = new Set<() => void>(), tell = (s: Partial<State>) => { state = { ...state, ...s }; ears.forEach((f) => f()); };

/** Works through the list outside React, so moving between admin pages never stops it. */
export async function makePagesNow() {
  if (busy) return; // the running loop asks for the list again after every file
  busy = true;
  const failed = new Set<string>();
  try {
    for (;;) {
      const todo = (await call<Todo[]>("reader_todo")).filter((t) => !failed.has(t.src));
      if (!todo.length) break;
      const t = todo[0], { makePages } = await import("~/lib/reader"), now = { title: t.title, done: 0, all: 0, left: todo.length };
      tell({ now });
      try { await makePages(t, (done, all) => tell({ now: { ...now, done, all } })); }
      catch (e) {
        console.error(t.doc, e);
        failed.add(t.src);
        const line = `${t.doc}: ${t.title}`;
        if (!state.bad.includes(line)) tell({ bad: [...state.bad, line] });
      }
    }
  } catch { /* the server will list them again next time */ }
  busy = false;
  tell({ now: null });
}

/** Turns every paid PDF without protected pages into some, quietly, while an admin has the panel open. */
export function PageMaker() {
  const { locale } = useLocale(), bn = locale === "bn", n = (v: number) => formatNumber(v, locale), { now, bad } = useSyncExternalStore((f) => { ears.add(f); return () => ears.delete(f); }, () => state, () => state);
  useEffect(() => { const later = setTimeout(makePagesNow, 2500); return () => clearTimeout(later); }, []);
  if (!now && !bad.length) return null;
  return (
    <div role="status" className="mb-4 grid gap-1 rounded-2xl bg-violet/10 p-3 text-sm">
      {now && <p className="flex items-center gap-2"><Loader2 className="size-4 shrink-0 animate-spin text-violet" aria-hidden /><span><b>{now.title}</b>: {bn ? `সুরক্ষিত পাতা তৈরি হচ্ছে${now.all ? `, ${n(now.done)}/${n(now.all)}` : ""}। এই পাতাটা খোলা রাখুন।` : `making protected pages${now.all ? `, ${now.done}/${now.all}` : ""}. Keep this page open.`}</span><ShieldCheck className="ml-auto size-4 shrink-0 text-violet" aria-hidden /></p>}
      {bad.map((b) => <p key={b} className="flex items-center gap-2 text-danger"><TriangleAlert className="size-4 shrink-0" aria-hidden />{b}: {bn ? "ফাইলটা খোলা গেল না, PDF-টা আবার দিন।" : "the file did not open; please add the PDF again."}</p>)}
    </div>
  );
}
