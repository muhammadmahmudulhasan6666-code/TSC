import { BadgeCheck, BellRing, ChartColumn, Check, Loader2, Lock, MapPin, Rocket, Sparkles } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { proText } from "~/content/pro";
import { DISTRICTS } from "~/data/geo";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { type Plan, Plans, planName, usePlan } from "~/components/money/plans";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSC Pro | TSC" }, { name: "robots", content: "noindex" }];

interface Pro {
  verified: boolean; plans: Plan[]; trial: boolean; on: boolean; ends_at: string | null; boost_left: boolean; boost_until: string | null; waiting: boolean; views: number;
  stats: { before: number; people: number; days: { day: string; n: number }[]; hours: { hour: number; n: number }[]; areas: { district: string; n: number }[] } | null;
}
const ICONS = [BellRing, Rocket, ChartColumn, BadgeCheck];

function Days({ days }: { days: { day: string; n: number }[] }) {
  const { locale } = useLocale();
  const by = new Map(days.map((d) => [d.day, d.n])), today = Date.now() + 6 * 36e5;
  const list = Array.from({ length: 30 }, (_, i) => new Date(today - (29 - i) * 864e5).toISOString().slice(0, 10)).map((day) => ({ day, n: by.get(day) ?? 0 }));
  const top = Math.max(1, ...list.map((d) => d.n));
  const [at, setAt] = useState(29);
  const say = (day: string) => formatDate(`${day}T06:00:00Z`, locale, { day: "numeric", month: "short" });
  return (
    <div>
      <p className="mb-2 text-sm text-muted" aria-live="polite">{say(list[at].day)}: <b className="tabular text-text">{formatNumber(list[at].n, locale)}</b></p>
      <div className="flex h-32 items-end gap-[2px] border-b border-border" onPointerLeave={() => setAt(29)}>
        {list.map((d, i) => (
          <button key={d.day} type="button" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)} className="flex h-full min-w-0 flex-1 items-end" aria-label={`${say(d.day)}: ${formatNumber(d.n, locale)}`}>
            <span className={`w-full rounded-t-[4px] ${i === at ? "bg-primary" : "bg-primary/40"}`} style={{ height: d.n ? `${Math.max(6, (d.n / top) * 100)}%` : 2 }} />
          </button>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-xs text-muted"><span>{say(list[0].day)}</span><span>{say(list[29].day)}</span></p>
    </div>
  );
}

export default function ProPage() {
  const { locale, href } = useLocale();
  const x = proText(locale), n = (v: number) => formatNumber(v, locale), bn = locale === "bn";
  const { me } = useRequireAuth();
  const navigate = useNavigate();
  const [d, setD] = useState<Pro | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => call<Pro>("my_pro").then(setD).catch(() => {}), []);
  useEffect(() => {
    if (me) load();
  }, [me, load]);
  async function run(f: () => Promise<unknown>, ok?: string) {
    setBusy(true);
    try {
      await f();
      if (ok) toast.success(ok);
      await load();
    } catch {
      toast.error(bn ? "হলো না, আরেকবার চেষ্টা করুন।" : "That didn't work, please try again.");
    } finally {
      setBusy(false);
    }
  }
  const [plan, setPlan] = usePlan(d?.plans), at = d?.plans.find((p) => p.code === plan);
  const buy = () => run(() => call<{ payment_request_id: string }>("pro_buy", { _plan: plan }).then((r) => navigate(href(`/pay/${r.payment_request_id}`))));
  const date = (s: string) => formatDate(s, locale, { dateStyle: "medium" });
  const hour = (h: number) => (bn ? `${h < 4 ? "রাত" : h < 12 ? "সকাল" : h < 16 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত"} ${n(h % 12 || 12)}টা` : `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`);
  if (!d) return <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-6 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <header>
        <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1 text-sm font-bold text-gold"><Sparkles className="size-4" aria-hidden />{x.tag}</span>
        <h1 className="mt-3 text-4xl sm:text-5xl">{x.title}</h1>
        <p className="mt-3 text-lg text-muted">{x.lead}</p>
      </header>

      <Card tint="gold">
        <CardBody className="grid gap-4 sm:p-8">
          {d.on && d.ends_at && <p className="flex items-center gap-2 text-xl font-bold text-brand"><Check className="size-6" aria-hidden />{x.on}, {bn ? `${date(d.ends_at)} ${x.until}` : `${x.until} ${date(d.ends_at)}`}</p>}
          {!d.verified ? (
            <>
              <p className="font-bold">{x.notYet}</p>
              <Button asChild className="justify-self-start"><Link to={href("/dashboard/profile")}>{x.verify}</Link></Button>
            </>
          ) : (
            <>
              {!d.trial && !d.waiting && !!d.plans.length && <Plans plans={d.plans} value={plan} onChange={setPlan} />}
              <div className="flex flex-wrap gap-3">
                {d.on && (d.boost_left ? (
                  <Button size="lg" disabled={busy} onClick={() => run(() => call("pro_boost"), x.boosted)}><Rocket aria-hidden />{x.boostUse}</Button>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full bg-text/6 px-4 py-3 font-bold text-muted"><Rocket className="size-5" aria-hidden />{d.boost_until ? `${x.boostOn}: ${date(d.boost_until)}` : x.boostUsed}</span>
                ))}
                {d.waiting ? (
                  <span className="rounded-full bg-gold-soft px-4 py-3 font-bold text-gold">{x.waiting}</span>
                ) : d.trial ? (
                  <Button size="lg" disabled={busy} onClick={() => run(() => call("pro_start"), x.started)}><Sparkles aria-hidden />{x.start}</Button>
                ) : at ? (
                  <Button size="lg" variant={d.on ? "secondary" : "primary"} disabled={busy} onClick={buy}>{(d.on ? x.more : x.buy)(planName(at, bn), formatTaka(at.price, locale))}</Button>
                ) : null}
              </div>
              <p className="text-sm text-muted">{d.trial ? x.startNote : x.buyNote}</p>
            </>
          )}
        </CardBody>
      </Card>

      <ul className="grid gap-3 sm:grid-cols-2">
        {x.gifts.map(([t, b], i) => {
          const Icon = ICONS[i];
          return (
            <li key={t} className="glass flex items-start gap-3 rounded-3xl p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Icon className="size-5" aria-hidden /></span>
              <span><b className="block">{t}</b><span className="text-sm text-muted">{b}</span></span>
            </li>
          );
        })}
      </ul>
      <p className="rounded-2xl bg-surface/70 p-4 text-sm text-muted">{x.honest}</p>

      <Card>
        <CardBody className="grid gap-5 sm:p-8">
          <div>
            <h2 className="text-lg text-muted">{x.views}</h2>
            <p className="tabular text-4xl font-bold">{n(d.views)}</p>
            {d.stats && <p className="text-sm text-muted">{x.before}: {n(d.stats.before)} · {n(d.stats.people)} {x.people}</p>}
          </div>
          {!d.stats ? (
            <p className="flex items-center gap-2 rounded-2xl bg-text/5 p-4 text-muted"><Lock className="size-5 shrink-0" aria-hidden />{x.locked}</p>
          ) : d.views === 0 ? (
            <p className="text-muted">{x.none}</p>
          ) : (
            <>
              <div><h3 className="mb-1 font-bold">{x.perDay}</h3><Days days={d.stats.days} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><h3 className="mb-2 font-bold">{x.hours}</h3><ul className="flex flex-wrap gap-2">{d.stats.hours.map((h) => <li key={h.hour} className="rounded-full bg-text/6 px-3 py-1.5 text-sm font-bold">{hour(h.hour)}</li>)}</ul></div>
                {d.stats.areas.length > 0 && <div><h3 className="mb-2 font-bold">{x.areas}</h3><ul className="grid gap-1.5">{d.stats.areas.map((a) => <li key={a.district} className="flex items-center justify-between gap-2 text-sm"><span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-muted" aria-hidden />{bn ? (DISTRICTS.find((v) => v.en === a.district)?.bn ?? a.district) : a.district}</span><b className="tabular">{n(a.n)}</b></li>)}</ul></div>}
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
