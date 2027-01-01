import { ExternalLink, Loader2, Plus, Rocket, Save, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { TextField } from "~/components/auth/parts";
import { Reveal } from "~/components/fx/reveal";

export const meta = () => [{ title: "Portfolio | TSC" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
const COVERS = ["gradient:sunset", "gradient:ocean", "gradient:forest"];

export default function PortfolioEditor() {
  const { t, href, locale } = useLocale();
  const x = t.pf;
  const { me } = useRequireAuth();
  const navigate = useNavigate();
  const [d, setD] = useState<R | null>(null);
  const [f, setF] = useState<R>({});
  const [busy, setBusy] = useState(false);
  const load = useCallback(
    () =>
      rpc("my_portfolio")
        .then(({ data }) => {
          const r = data as R;
          setD(r);
          setF({ ...(r.portfolio ?? {}), faqs: r.faqs.map((q: R) => ({ question: q.question, answer: q.answer })), courses: r.courses });
        }),
    [],
  );
  useEffect(() => {
    if (me) load();
  }, [me, load]);
  if (!d) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  const active = d.portfolio?.enabled;
  const offer = d.offer;
  const founders = offer.founders_active && offer.founders_left > 0;
  const list = (k: "faqs" | "courses", i: number, key: string, v: string) => setF((c) => ({ ...c, [k]: c[k].map((o: R, j: number) => (j === i ? { ...o, [key]: v } : o)) }));

  async function buy() {
    setBusy(true);
    const { data, error } = await rpc("buy_portfolio");
    setBusy(false);
    if (error) return toast.error(error.code === "TS403" ? x.verifiedOnly : t.auth.genericError);
    navigate(href(`/pay/${(data as R).payment_request_id}`));
  }
  async function save() {
    setBusy(true);
    const { error } = await rpc("save_portfolio", { _p: f });
    setBusy(false);
    if (error) return toast.error(error.code === "TS409" ? "Slug taken" : error.code === "TS422" ? t.account.errContact : t.auth.genericError);
    toast.success(t.account.saved);
    load();
  }

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl">{x.title}</h1>
        <p className="mt-2 text-muted">{x.subtitle}</p>
      </Reveal>
      {!active ? (
        <Card tint="gold">
          <CardBody className="grid gap-4">
            {founders && (
              <p className="font-bold text-gold">
                {x.founders}: {formatNumber(offer.founders_left, locale)} {x.slots}
              </p>
            )}
            <p className="tabular text-4xl font-bold">
              {formatTaka(offer.prices?.[founders ? "portfolio_founders" : "portfolio_year"] ?? 1000, locale)}
              <span className="text-lg text-muted">{x.perYear}</span>
            </p>
            <Button size="lg" onClick={buy} disabled={busy} className="justify-self-start">
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Rocket aria-hidden />}
              {x.buy}
            </Button>
          </CardBody>
        </Card>
      ) : (
        <>
          <Card tint="mint">
            <CardBody className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {x.active} {formatDate(d.portfolio.expires_at, locale, { dateStyle: "medium" })} · {x.views}: {formatNumber(d.portfolio.view_count ?? 0, locale)}
              </span>
              <Button asChild size="sm" variant="secondary">
                <Link to={`/p/${d.portfolio.vanity_slug}`} target="_blank">
                  <ExternalLink aria-hidden />
                  {x.view}
                </Link>
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="grid gap-4">
              <h2 className="text-xl">{x.editor}</h2>
              <TextField label={x.slug} value={f.vanity_slug ?? ""} onChange={(e) => setF({ ...f, vanity_slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} />
              <TextField label={x.brandName} value={f.brand_name ?? ""} onChange={(e) => setF({ ...f, brand_name: e.target.value })} />
              <TextField label={x.tagline} value={f.tagline ?? ""} onChange={(e) => setF({ ...f, tagline: e.target.value })} />
              <TextField label={x.quote} value={f.signature_quote ?? ""} onChange={(e) => setF({ ...f, signature_quote: e.target.value })} />
              <div className="flex flex-wrap items-end gap-4">
                <label className="grid gap-1 text-sm font-bold">
                  {x.accent}
                  <input type="color" value={f.accent_color ?? "#d0103a"} onChange={(e) => setF({ ...f, accent_color: e.target.value })} className="h-11 w-20 rounded-xl" />
                </label>
                <div className="flex gap-2">
                  {COVERS.map((c) => (
                    <button key={c} type="button" onClick={() => setF({ ...f, cover_banner_url: c })} className={`h-11 w-16 rounded-xl ring-2 ${f.cover_banner_url === c ? "ring-primary" : "ring-transparent"}`} style={{ background: { "gradient:sunset": "linear-gradient(135deg,#f97316,#db2777,#7c3aed)", "gradient:ocean": "linear-gradient(135deg,#0ea5e9,#2563eb,#7c3aed)", "gradient:forest": "linear-gradient(135deg,#10b981,#0d9488,#1e3a8a)" }[c] }} aria-label={c} />
                  ))}
                </div>
              </div>
              <TextField label={x.video} value={f.intro_video_url ?? ""} onChange={(e) => setF({ ...f, intro_video_url: e.target.value })} placeholder="https://youtu.be/…" />

              <h3 className="mt-2 font-bold">{x.courses}</h3>
              {(f.courses ?? []).map((c: R, i: number) => (
                <div key={i} className="grid gap-2 rounded-2xl bg-surface/70 p-3 sm:grid-cols-2">
                  <TextField label={x.courseTitle} value={c.title ?? ""} onChange={(e) => list("courses", i, "title", e.target.value)} />
                  <TextField label={x.courseLevel} value={c.level ?? ""} onChange={(e) => list("courses", i, "level", e.target.value)} />
                  <TextField label={x.courseDesc} value={c.description ?? ""} onChange={(e) => list("courses", i, "description", e.target.value)} />
                  <TextField label={x.courseFee} value={c.fee_text ?? ""} onChange={(e) => list("courses", i, "fee_text", e.target.value)} />
                  <Button size="sm" variant="ghost" className="justify-self-start" aria-label={locale === "bn" ? "মুছুন" : "Remove"} onClick={() => setF({ ...f, courses: f.courses.filter((_: R, j: number) => j !== i) })}>
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ))}
              <Button size="sm" variant="secondary" className="justify-self-start" onClick={() => setF({ ...f, courses: [...(f.courses ?? []), {}] })}>
                <Plus aria-hidden />
                {x.addCourse}
              </Button>

              <h3 className="mt-2 font-bold">{x.faqs}</h3>
              {(f.faqs ?? []).map((q: R, i: number) => (
                <div key={i} className="grid gap-2 rounded-2xl bg-surface/70 p-3">
                  <TextField label={x.question} value={q.question ?? ""} onChange={(e) => list("faqs", i, "question", e.target.value)} />
                  <TextField label={x.answer} value={q.answer ?? ""} onChange={(e) => list("faqs", i, "answer", e.target.value)} />
                  <Button size="sm" variant="ghost" className="justify-self-start" aria-label={locale === "bn" ? "মুছুন" : "Remove"} onClick={() => setF({ ...f, faqs: f.faqs.filter((_: R, j: number) => j !== i) })}>
                    <Trash2 aria-hidden />
                  </Button>
                </div>
              ))}
              <Button size="sm" variant="secondary" className="justify-self-start" onClick={() => setF({ ...f, faqs: [...(f.faqs ?? []), {}] })}>
                <Plus aria-hidden />
                {x.addFaq}
              </Button>
              <Button size="lg" onClick={save} disabled={busy}>
                {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
                {x.save}
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="grid gap-3">
              <h2 className="text-xl">{x.leads}</h2>
              {d.leads.length === 0 ? (
                <p className="text-muted">{x.noLeads}</p>
              ) : (
                d.leads.map((l: R) => (
                  <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-surface/70 p-3 text-sm">
                    <span>
                      <b>{l.name}</b> · <a href={`tel:${l.phone}`} className="tabular text-primary">{l.phone}</a> · {l.class_level}
                      {l.message && <span className="block text-muted">{l.message}</span>}
                    </span>
                    <select value={l.status} onChange={(e) => rpc("update_lead", { _id: l.id, _status: e.target.value }).then(load)} className="h-9 rounded-full border border-border-strong bg-surface px-2">
                      <option value="new">new</option>
                      <option value="contacted">contacted</option>
                      <option value="closed">closed</option>
                    </select>
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
