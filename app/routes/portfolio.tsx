import { BadgeCheck, CheckCircle2, GraduationCap, Loader2, MapPin, Quote, Send, Star } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/portfolio";
import { useLocale } from "~/i18n";
import { publicRpc, type TeacherProfile } from "~/lib/api";
import { pageMeta, SITE_URL } from "~/lib/seo";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { TextField } from "~/components/auth/parts";
import { Avatar, TrustRing } from "~/components/teachers/teacher-card";
import { Reveal, Stagger } from "~/components/fx/reveal";

/* eslint-disable @typescript-eslint/no-explicit-any */
interface P {
  portfolio: { slug: string; brand_name: string | null; tagline: string | null; signature_quote: string | null; accent_color: string | null; cover_banner_url: string | null; intro_video_url: string | null };
  teacher: TeacherProfile;
  faqs: { q: string; a: string }[];
  courses: { title: string; level: string | null; description: string | null; fee: string | null }[];
  stories: any[];
  reviews: any[];
  extras: { media: { id: string; kind: string; url: string }[] } | null;
}

export async function loader({ params }: Route.LoaderArgs) {
  return { p: await publicRpc<P | null>("get_portfolio", { _slug: params.slug }).catch(() => null) };
}
export async function clientLoader({ params, serverLoader }: Route.ClientLoaderArgs) {
  try {
    return await serverLoader();
  } catch {
    return { p: await publicRpc<P | null>("get_portfolio", { _slug: params.slug }).catch(() => null) };
  }
}
clientLoader.hydrate = true as const;

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const p = loaderData?.p;
  if (!p) return [{ title: "Portfolio — TSC" }, { name: "robots", content: "noindex" }];
  const name = p.portfolio.brand_name || p.teacher.full_name || p.teacher.tsc_id;
  const desc = p.portfolio.tagline ?? `${p.teacher.full_name} — ${p.teacher.subjects.join(", ")}`;
  return pageMeta({
    path: location.pathname,
    image: p.teacher.photo_url ?? undefined,
    bn: { title: `${name} | TSC Portfolio`, description: desc },
    en: { title: `${name} | TSC Portfolio`, description: desc },
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "Person", name: p.teacher.full_name, jobTitle: "Tutor", url: `${SITE_URL}/p/${p.portfolio.slug}`, image: p.teacher.photo_url ?? undefined, knowsAbout: p.teacher.subjects },
        ...(p.faqs.length ? [{ "@type": "FAQPage", mainEntity: p.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : []),
      ],
    },
  });
};

const GRADIENTS: Record<string, string> = {
  "gradient:sunset": "linear-gradient(135deg,#f97316,#db2777 55%,#7c3aed)",
  "gradient:ocean": "linear-gradient(135deg,#0ea5e9,#2563eb 55%,#7c3aed)",
  "gradient:forest": "linear-gradient(135deg,#10b981,#0d9488 55%,#1e3a8a)",
};
const youtubeId = (u?: string | null) => u?.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/)?.[1];

function LeadForm({ slug, accent }: { slug: string; accent: string }) {
  const { t } = useLocale();
  const x = t.pf;
  const [p, setP] = useState({ name: "", phone: "", class_level: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  if (done)
    return (
      <p className="flex items-center gap-2 font-bold text-brand">
        <CheckCircle2 className="size-5" aria-hidden />
        {x.leadDone}
      </p>
    );
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await publicRpc("submit_portfolio_lead", { _slug: slug, _p: p });
          setDone(true);
        } catch {
          setBusy(false);
        }
      }}
    >
      <TextField label={x.leadName} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required />
      <TextField label={x.leadPhone} inputMode="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} required />
      <TextField label={x.leadClass} value={p.class_level} onChange={(e) => setP({ ...p, class_level: e.target.value })} />
      <TextField label={x.leadMsg} value={p.message} onChange={(e) => setP({ ...p, message: e.target.value })} />
      <Button type="submit" disabled={busy} className="sm:col-span-2" style={{ background: accent }}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
        {x.leadSend}
      </Button>
    </form>
  );
}

export default function Portfolio({ loaderData }: Route.ComponentProps) {
  const { t, href, locale } = useLocale();
  const x = t.pf;
  const p = loaderData.p;
  if (!p) return <p className="container-page py-24 text-center text-muted">404</p>;
  const tc = p.teacher;
  const accent = p.portfolio.accent_color ?? "#d0103a";
  const cover = p.portfolio.cover_banner_url;
  const yt = youtubeId(p.portfolio.intro_video_url);

  return (
    <div className="grid grid-cols-1 gap-8 pb-24 [&>*]:min-w-0">
      <section
        className="relative overflow-hidden"
        style={{ background: cover?.startsWith("gradient:") ? GRADIENTS[cover] : cover ? `url(${cover}) center/cover` : `linear-gradient(135deg, ${accent}, #1f1d2b)` }}
      >
        <div className="absolute inset-0 bg-black/25" aria-hidden />
        <div className="container-page relative grid gap-6 py-16 text-white sm:py-24 md:grid-cols-[auto_1fr] md:items-center">
          <Reveal from="scale">
            <div className="rounded-[34px] bg-white/15 p-2 backdrop-blur">
              <Avatar name={tc.full_name} url={tc.photo_url} size={150} className="rounded-[28px]" />
            </div>
          </Reveal>
          <Reveal from="up">
            <p className="text-sm font-bold uppercase tracking-[0.25em] text-white/80">{tc.full_name}</p>
            <h1 className="mt-2 text-4xl leading-tight sm:text-6xl">{p.portfolio.brand_name || tc.full_name}</h1>
            {p.portfolio.tagline && <p className="mt-4 max-w-2xl text-lg text-white/90">{p.portfolio.tagline}</p>}
            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 font-bold">
                <BadgeCheck className="size-4" aria-hidden />
                {x.poweredBy}
              </span>
              {tc.university_name && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1">
                  <GraduationCap className="size-4" aria-hidden />
                  {[tc.university_name, tc.department].filter(Boolean).join(" · ")}
                </span>
              )}
              {tc.district && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1">
                  <MapPin className="size-4" aria-hidden />
                  {[tc.thana, tc.district].filter(Boolean).join(", ")}
                </span>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <div className="container-page grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="grid content-start gap-6 [&>*]:min-w-0">
          {p.portfolio.signature_quote && (
            <Reveal from="up">
              <blockquote className="glass flex gap-3 rounded-[24px] p-6 text-xl italic">
                <Quote className="size-8 shrink-0" style={{ color: accent }} aria-hidden />
                {p.portfolio.signature_quote}
              </blockquote>
            </Reveal>
          )}
          {tc.bio_summary && (
            <Card>
              <CardBody>
                <h2 className="text-2xl">{t.profile.about}</h2>
                <p className="mt-3 whitespace-pre-line text-muted">{tc.bio_summary}</p>
              </CardBody>
            </Card>
          )}
          {yt && (
            <Card className="overflow-hidden">
              <iframe className="aspect-video w-full" src={`https://www.youtube-nocookie.com/embed/${yt}`} title="intro" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
            </Card>
          )}
          {p.courses.length > 0 && (
            <section>
              <h2 className="text-2xl">{x.courses}</h2>
              <Stagger className="mt-4 grid gap-3 sm:grid-cols-2">
                {p.courses.map((c) => (
                  <Card key={c.title} className="h-full">
                    <CardBody className="grid gap-2">
                      <h3 className="text-lg">{c.title}</h3>
                      {c.level && <p className="text-sm font-bold" style={{ color: accent }}>{c.level}</p>}
                      {c.description && <p className="text-sm text-muted">{c.description}</p>}
                      {c.fee && <p className="tabular font-bold">{c.fee}</p>}
                    </CardBody>
                  </Card>
                ))}
              </Stagger>
            </section>
          )}
          {(p.extras?.media ?? []).filter((m) => m.kind === "image").length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {p.extras!.media.filter((m) => m.kind === "image").map((m) => (
                <img key={m.id} src={m.url} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
              ))}
            </div>
          )}
          {p.stories.length > 0 && (
            <section>
              <h2 className="text-2xl">{x.results}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {p.stories.map((s: any) => (
                  <Card key={s.id} tint="gold">
                    <CardBody>
                      <b>{s.student_name}</b>
                      <p className="font-bold" style={{ color: accent }}>{s.achievement}</p>
                      <p className="text-sm text-muted">{[s.institution, s.year].filter(Boolean).join(" · ")}</p>
                    </CardBody>
                  </Card>
                ))}
              </div>
            </section>
          )}
          {p.faqs.length > 0 && (
            <section className="grid gap-3">
              <h2 className="text-2xl">{x.faqs}</h2>
              {p.faqs.map((f) => (
                <details key={f.q} className="glass group rounded-[20px] p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none justify-between gap-4 font-bold">
                    {f.q}
                    <span className="transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-muted">{f.a}</p>
                </details>
              ))}
            </section>
          )}
          {p.reviews.length > 0 && (
            <section className="grid gap-3">
              <h2 className="text-2xl">{t.review.sectionTitle}</h2>
              {p.reviews.map((r: any) => (
                <Card key={r.id}>
                  <CardBody>
                    <span className="flex">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={cn("size-4", k <= r.rating ? "fill-gold text-gold" : "text-border-strong")} aria-hidden />)}</span>
                    {r.comment && <p className="mt-2">“{r.comment}”</p>}
                    <p className="mt-1 text-xs text-muted">{r.reviewer_name}</p>
                  </CardBody>
                </Card>
              ))}
            </section>
          )}
        </div>
        <aside className="grid content-start gap-4 lg:sticky lg:top-24">
          <Card>
            <CardBody className="grid gap-4">
              {tc.total_reviews > 0 && (
                <div className="flex items-center gap-3">
                  <TrustRing score={tc.trust_score} size={56} label="Trust" />
                  <span className="text-sm text-muted">{t.profile.trustScore}</span>
                </div>
              )}
              <h2 className="text-xl">{x.leadTitle}</h2>
              <p className="text-sm text-muted">{x.leadBody}</p>
              <LeadForm slug={p.portfolio.slug} accent={accent} />
              <Button asChild variant="secondary">
                <Link to={href(`/teachers/${tc.tsc_id}`)}>{x.viewProfile} · {tc.tsc_id}</Link>
              </Button>
            </CardBody>
          </Card>
          <p className="text-center text-xs text-muted">{locale === "bn" ? "TSC-র Premium Portfolio" : "A TSC Premium Portfolio"}</p>
        </aside>
      </div>
    </div>
  );
}
