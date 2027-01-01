import { Check, Landmark, Loader2, MapPin, Pencil, Plus, Search } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { DISTRICTS } from "~/data/geo";
import { useLocale } from "~/i18n";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { selectCls } from "~/components/posts/requirement-steps";
import { Button } from "~/components/ui/button";

export interface School { id: string; name: string; kind: string; district: string; thana: string }
/** What a form sends along; the server decides which school it is (workers/core/schools.ts). */
export interface SchoolChoice { institution_name: string; school?: string; school_add?: boolean; school_district?: string; school_thana?: string }

const TEXT = {
  bn: {
    label: "স্কুল / কলেজ / মাদ্রাসার নাম", hint: "বাংলা বা English, যেভাবে খুশি লিখো। যেমন: কুমিল্লা জিলা স্কুল", change: "বদলাও", add: "তালিকায় নেই? নামটা যোগ করো", addTitle: "প্রতিষ্ঠানটা কোথায়?", district: "জেলা", thana: "উপজেলা / থানা", choose: "বেছে নাও", save: "যোগ করো", none: "এই নামে কিছু পাইনি। বানানটা একটু বদলে দেখো, বা নিচে যোগ করো।",
    addHint: "জেলা আর উপজেলা দিলে তোমার সহপাঠীরাও একই প্রতিষ্ঠান খুঁজে পাবে।", kinds: { s: "স্কুল", c: "কলেজ", b: "স্কুল ও কলেজ", m: "মাদ্রাসা", t: "টেকনিক্যাল" } as Record<string, string>,
  },
  en: {
    label: "School / college / madrasah", hint: "Bangla or English, any way you spell it. E.g. Comilla Zilla School", change: "Change", add: "Not in the list? Add it", addTitle: "Where is it?", district: "District", thana: "Upazila / thana", choose: "Choose", save: "Add", none: "Nothing found. Try another spelling, or add it below.",
    addHint: "With the district and upazila your classmates will find the same school.", kinds: { s: "School", c: "College", b: "School & college", m: "Madrasah", t: "Technical" } as Record<string, string>,
  },
};
export const placeLine = (s: { district?: string | null; thana?: string | null }, bn: boolean) => {
  const d = DISTRICTS.find((x) => x.en === s.district);
  return [s.thana, bn ? (d?.bn ?? s.district) : s.district].filter(Boolean).join(", ");
};

/** Search every school and college of Bangladesh, or add a missing one with its place. */
export function SchoolPicker({ value, district, onPick, label }: { value: string; district?: string | null; onPick: (c: SchoolChoice) => void; label?: string }) {
  const { locale } = useLocale();
  const x = TEXT[locale], bn = locale === "bn", id = useId();
  const [open, setOpen] = useState(!value);
  const [q, setQ] = useState("");
  const [list, setList] = useState<School[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [where, setWhere] = useState<{ d: string; t: string }>({ d: district ?? "", t: "" });
  const [place, setPlace] = useState<string | null>(null);
  const [at, setAt] = useState(-1);
  // The saved name arrives after the form has opened.
  useEffect(() => {
    if (value && !q) setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  useEffect(() => {
    setAt(-1);
    if (q.trim().length < 2) return setList(null), setBusy(false);
    let live = true;
    setBusy(true);
    const t = setTimeout(
      () =>
        call<School[]>("school_search", { _q: q, _district: district ?? null })
          .then((r) => live && setList(r))
          .catch(() => live && setList([]))
          .finally(() => live && setBusy(false)),
      220,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, district]);

  const done = (c: SchoolChoice, line: string) => {
    onPick(c);
    setPlace(line);
    setOpen(false);
    setAdding(false);
    setQ("");
  };
  const pick = (s: School) => done({ institution_name: s.name, school: s.id }, placeLine(s, bn));
  const d = DISTRICTS.find((v) => v.en === where.d);

  if (!open && value)
    return (
      <div className="grid gap-1.5">
        <span className="text-sm font-bold">{label ?? x.label}</span>
        <div className="flex items-center gap-3 rounded-2xl bg-brand-soft p-3 ring-1 ring-brand/30">
          <Landmark className="size-5 shrink-0 text-brand" aria-hidden />
          <span className="min-w-0 flex-1">
            <b className="block [overflow-wrap:anywhere]">{value}</b>
            {place && <span className="block text-sm text-muted">{place}</span>}
          </span>
          <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-bold text-primary hover:bg-primary/8">
            <Pencil className="size-4" aria-hidden />
            {x.change}
          </button>
        </div>
      </div>
    );

  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-bold">{label ?? x.label}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id={id}
          value={q}
          onChange={(e) => (setQ(e.target.value), setAdding(false))}
          onKeyDown={(e) => {
            if (!list?.length) return void (e.key === "Enter" && e.preventDefault());
            if (e.key === "ArrowDown") (e.preventDefault(), setAt((i) => Math.min(i + 1, list.length - 1)));
            else if (e.key === "ArrowUp") (e.preventDefault(), setAt((i) => Math.max(i - 1, 0)));
            else if (e.key === "Enter") (e.preventDefault(), pick(list[Math.max(at, 0)]));
          }}
          placeholder={value || x.hint}
          maxLength={120}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded={!!list?.length}
          aria-controls={`${id}-list`}
          className={cn(selectCls, "pl-12 pr-11")}
        />
        {busy && <Loader2 className="absolute right-4 top-1/2 size-5 -translate-y-1/2 animate-spin text-muted" aria-hidden />}
      </div>
      {list && !adding && (
        <ul id={`${id}-list`} role="listbox" className="grid max-h-80 gap-1 overflow-y-auto overscroll-contain rounded-2xl bg-surface/90 p-1.5 ring-1 ring-border">
          {list.length === 0 && !busy && <li className="px-3 py-3 text-sm text-muted">{x.none}</li>}
          {list.map((s, i) => (
            <li key={s.id} role="option" aria-selected={i === at}>
              <button type="button" onClick={() => pick(s)} className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-primary/8", i === at && "bg-primary/10")}>
                <span className="min-w-0 flex-1">
                  <b className="block leading-snug [overflow-wrap:anywhere]">{s.name}</b>
                  <span className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                    <MapPin className="size-3.5 shrink-0" aria-hidden />
                    {placeLine(s, bn)}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-text/6 px-2.5 py-1 text-xs font-bold text-muted">{x.kinds[s.kind] ?? x.kinds.s}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 3 && !adding && list && !busy && (
        <button type="button" onClick={() => setAdding(true)} className="inline-flex min-h-11 items-center gap-2 justify-self-start rounded-full px-3 text-sm font-bold text-primary hover:bg-primary/8">
          <Plus className="size-4" aria-hidden />
          {x.add}
        </button>
      )}
      {adding && (
        <div className="grid gap-3 rounded-2xl bg-surface/80 p-4 ring-1 ring-primary/30">
          <p>
            <b className="block [overflow-wrap:anywhere]">{q.trim()}</b>
            <span className="text-sm text-muted">{x.addTitle} {x.addHint}</span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid min-w-0 gap-1 text-sm font-bold">
              {x.district}
              <select className={selectCls} value={where.d} onChange={(e) => setWhere({ d: e.target.value, t: "" })}>
                <option value="">{x.choose}</option>
                {DISTRICTS.map((v) => <option key={v.en} value={v.en}>{bn ? v.bn : v.en}</option>)}
              </select>
            </label>
            <label className="grid min-w-0 gap-1 text-sm font-bold">
              {x.thana}
              <select className={selectCls} value={where.t} disabled={!d} onChange={(e) => setWhere((c) => ({ ...c, t: e.target.value }))}>
                <option value="">{x.choose}</option>
                {d?.thanas.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>
          </div>
          <Button type="button" size="sm" className="justify-self-start" disabled={!where.d || !where.t} onClick={() => done({ institution_name: q.trim(), school_add: true, school_district: where.d, school_thana: where.t }, placeLine({ district: where.d, thana: where.t }, bn))}>
            <Check aria-hidden />
            {x.save}
          </Button>
        </div>
      )}
      {value && open && (
        <button type="button" onClick={() => (setOpen(false), setQ(""))} className="justify-self-start px-3 text-sm text-muted underline-offset-4 hover:underline">{value}</button>
      )}
    </div>
  );
}
