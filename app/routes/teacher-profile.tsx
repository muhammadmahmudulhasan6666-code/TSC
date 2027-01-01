import { leagueText } from "~/content/league";
import { BadgeWall } from "~/components/league/badges";
import { ArrowLeft, BadgeCheck, CalendarCheck, CalendarDays, GraduationCap, Layers, MapPin, MonitorSmartphone, Phone, Share2, ShieldCheck, Star, Wallet, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, redirect, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/teacher-profile";
import { TrustCard } from "~/components/teachers/trust";
import { openShare } from "~/components/site/social";
import { useLocale } from "~/i18n";
import { getPublicTeacher, publicRpc, type TeacherProfile } from "~/lib/api";
import { formatDate, formatNumber } from "~/lib/format";
import { pageMeta, SITE_URL } from "~/lib/seo";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { ErrorState } from "~/components/site/error-state";
import { Magnetic } from "~/components/fx/magnetic";
import { Reveal } from "~/components/fx/reveal";
import { Avatar, TrustRing, rateLabel } from "~/components/teachers/teacher-card";
import { isAdminRole, useAuth } from "~/lib/auth";
import { moneyErrorKey, requestContactUnlock } from "~/lib/money";
import { getTeacherReviews, type PublicReview } from "~/lib/trials";
import { DAYS } from "~/data/education";
import { SaveButton } from "~/components/teachers/save-button";
import { hueStyle } from "~/lib/hue";
import { cn } from "~/lib/cn";
import { call } from "~/lib/backend";
import { type CourseCard as Course, listCourses } from "~/lib/courses";
import { courseText } from "~/content/courses";
import { CourseCard } from "~/components/courses/card";

export async function loader({ params }: Route.LoaderArgs) {
  const [teacher, reviews] = await Promise.all([getPublicTeacher(params.tscId), getTeacherReviews(params.tscId).catch(() => [])]);
  return { teacher, reviews };
}

// Teachers verified after the last build have no pre-rendered data file: fetch live in the browser instead.
export async function clientLoader({ params, serverLoader, request }: Route.ClientLoaderArgs) {
  // Old-site links: /teachers/<uuid> or /teachers/<portfolio-slug> → the new TSC ID page or /p/<slug>.
  if (!/^T\d+$/i.test(params.tscId)) {
    const ref = await publicRpc<{ tsc_id?: string; slug?: string } | null>("resolve_teacher_ref", { _ref: params.tscId }).catch(() => null);
    const en = new URL(request.url).pathname.startsWith("/en/");
    if (ref?.tsc_id) throw redirect(`${en ? "/en" : ""}/teachers/${ref.tsc_id}`);
    if (ref?.slug) throw redirect(`${en ? "/en" : ""}/p/${ref.slug}`);
  }
  try {
    return await serverLoader();
  } catch {
    const [teacher, reviews] = await Promise.all([getPublicTeacher(params.tscId), getTeacherReviews(params.tscId).catch(() => [])]);
    return { teacher, reviews };
  }
}
clientLoader.hydrate = true as const;

export const meta: Route.MetaFunction = ({ loaderData, location }) => {
  const p = loaderData?.teacher;
  if (!p) return [{ title: "Teacher | TSC" }, { name: "robots", content: "noindex" }];
  const name = p.full_name?.trim() || p.tsc_id;
  const where = [p.institution ?? p.university_name?.trim(), p.department].filter(Boolean).join(" · ");
  const subjects = p.subjects.slice(0, 4).join(", ");
  return pageMeta({
    path: location.pathname,
    image: p.photo_url ?? undefined,
    bn: { title: `${name}: Verified Teacher${where ? ` (${where})` : ""} | TSC`, description: `${name}${where ? `, ${where}` : ""}। ${subjects} পড়ান${p.district ? `, ${p.district}` : ""}। TSC-র যাচাই করা TSC teacher (${p.tsc_id})।` },
    en: { title: `${name}: Verified teacher${where ? ` (${where})` : ""} | TSC`, description: `${name}${where ? `, ${where}` : ""}. Teaches ${subjects}${p.district ? ` in ${p.district}` : ""}. TSC-verified TSC teacher (${p.tsc_id}).` },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Person",
      name,
      identifier: p.tsc_id,
      jobTitle: "Tutor",
      image: p.photo_url ?? undefined,
      url: `${SITE_URL}/teachers/${p.tsc_id}`,
      alumniOf: p.university_name?.trim() || undefined,
      knowsAbout: p.subjects,
      aggregateRating: p.total_reviews > 0 ? { "@type": "AggregateRating", ratingValue: Number(p.average_rating), reviewCount: p.total_reviews, bestRating: 5 } : undefined,
      address: p.district ? { "@type": "PostalAddress", addressLocality: p.thana ?? undefined, addressRegion: p.district, addressCountry: "BD" } : undefined,
    },
  });
};

function Fact({ icon: Icon, label, children }: { icon: typeof MapPin; label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-text/6 text-muted">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-bold uppercase tracking-wider text-muted">{label}</dt>
        <dd className="mt-0.5 break-words">{children}</dd>
      </div>
    </div>
  );
}

export default function TeacherProfilePage({ loaderData }: Route.ComponentProps) {
  const { t, href, locale } = useLocale();
  const x = t.profile;
  const tt = t.teachers;
  const { tscId = "" } = useParams();
  const [p, setP] = useState<TeacherProfile | null>(loaderData.teacher);
  const { me } = useAuth();
  const navigate = useNavigate();
  const [unlocking, setUnlocking] = useState(false);
  const [reviews, setReviews] = useState<PublicReview[]>(loaderData.reviews ?? []);
  const [extras, setExtras] = useState<{ media: { id: string; kind: string; url: string; caption: string | null }[]; availability: { day: number; start: string; end: string }[]; badges?: import("~/lib/league").Badge[] }>({ media: [], availability: [] });

  const [courses, setCourses] = useState<Course[]>([]);

  // Unlock: logged-out → log in and come back; otherwise create/reuse the unlock and go to payment or the list.
  async function unlock() {
    if (!me) {
      navigate(`${href("/login")}?next=${encodeURIComponent(href(`/teachers/${tscId}`))}`);
      return;
    }
    setUnlocking(true);
    try {
      const r = await requestContactUnlock(tscId);
      navigate(href(r.status === "awaiting_payment" ? `/pay/${r.payment_request_id}` : "/dashboard/unlocks"));
    } catch (e) {
      const k = moneyErrorKey(e as { code?: string });
      toast.error(k && k in t.unlock ? (t.unlock[k as keyof typeof t.unlock] as string) : t.auth.genericError);
    } finally {
      setUnlocking(false);
    }
  }

  useEffect(() => {
    getPublicTeacher(tscId).then(setP).catch(() => {});
    getTeacherReviews(tscId).then(setReviews).catch(() => {});
    call<typeof extras>("get_teacher_extras", { _tsc_id: tscId }).then((e) => e && setExtras(e)).catch(() => {});
    listCourses({ teacher: tscId }).then(setCourses).catch(() => {});
    call("log_profile_view", { _tsc_id: tscId, _source: document.referrer ? "link" : "direct" }).catch(() => {});
  }, [tscId]);

  if (!p) return <ErrorState code="404" title={x.notFoundTitle} body={x.notFoundBody} action={x.back} homeHref={href("/teachers")} />;

  const name = p.full_name?.trim() || p.tsc_id;
  const modeLabel = p.mode === "both" ? tt.both : p.mode === "online" ? tt.online : p.mode === "offline" ? tt.offline : null;

  function share() {
    const url = `${window.location.origin}${href(`/teachers/${p!.tsc_id}`)}`;
    openShare(`${name} | TSC`, url);
  }

  return (
    <div className="container-page grid grid-cols-1 gap-5 pb-28 pt-6 sm:pt-10 [&>*]:min-w-0">
      <Reveal from="left">
        <Link to={href("/teachers")} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-text/5 hover:text-text">
          <ArrowLeft className="size-4" aria-hidden />
          {x.back}
        </Link>
      </Reveal>

      {p.preview && (
        <p className="rounded-2xl bg-gold-soft p-4 font-bold text-gold">
          {locale === "bn" ? "এখন শুধু আপনি আর TSC admin এই profile দেখছেন। Verified হলে সবাই দেখতে পাবেন।" : "Only you and TSC admins can see this profile now. Everyone will once it is verified."}
          {me && isAdminRole(me) && <Link to={href(`/admin/teachers/${p.tsc_id}`)} className="ml-2 underline">{locale === "bn" ? "যাচাই করুন" : "Review"}</Link>}
        </p>
      )}

      {/* Identity */}
      <Reveal from="blur">
        <Card tint="own" style={hueStyle(p.tsc_id)}>
          <CardBody className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="logo-ring w-fit self-center sm:self-auto">
              <Avatar name={p.full_name} url={p.photo_url} size={120} className="rounded-[26px]" />
            </div>
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h1 className="break-words text-3xl sm:text-4xl">{name}</h1>
              <p className="mt-2 flex items-center justify-center gap-1.5 text-muted sm:justify-start">
                <GraduationCap className="size-5 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{[p.university_name?.trim(), p.department, p.academic_year].filter(Boolean).join(" · ")}</span>
              </p>
              <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                {!p.preview && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-sm font-bold text-brand">
                    <BadgeCheck className="size-4" aria-hidden />
                    {t.common.verified}
                  </span>
                )}
                {p.is_tsc_certified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-1 text-sm font-bold text-gold ring-1 ring-gold/40">
                    <ShieldCheck className="size-4" aria-hidden />
                    {t.common.certified}
                  </span>
                )}
                {p.pro && <span className="rounded-full bg-gold-soft px-2.5 py-1 text-sm font-bold text-gold-text">TSC Pro</span>}
                <span className="rounded-full bg-text/6 px-2.5 py-1 text-sm font-bold text-muted">
                  {t.common.tscId}: {p.tsc_id}
                </span>
              </div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <TrustRing score={p.trust_score} size={76} label={x.trustScore} />
              <span className="text-xs font-bold text-muted">{x.trustScore}</span>
            </div>
          </CardBody>
        </Card>
      </Reveal>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr] [&>*]:min-w-0">
        <div className="grid gap-5 [&>*]:min-w-0">
          <Reveal from="orbitLeft">
            <Card>
              <CardBody>
                <h2 className="text-xl">{x.about}</h2>
                <p className="mt-3 whitespace-pre-line text-muted">{p.bio_summary?.trim() || x.noBio}</p>
              </CardBody>
            </Card>
          </Reveal>
          {p.trust && (
            <Reveal from="orbitLeft" delay={0.05}>
              <TrustCard trust={p.trust} />
            </Reveal>
          )}
          {p.subjects.length > 0 && (
            <Reveal from="orbitLeft" delay={0.08}>
              <Card>
                <CardBody>
                  <h2 className="text-xl">{x.subjects}</h2>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {p.subjects.map((s) => (
                      <li key={s} className="rounded-full border border-border-strong bg-surface/70 px-3.5 py-1.5">
                        {s}
                      </li>
                    ))}
                  </ul>
                  {p.teaching_level && (
                    <>
                      <h3 className="mt-6 text-sm font-bold uppercase tracking-wider text-muted">{x.levels}</h3>
                      <ul className="mt-2 flex flex-wrap gap-2">
                        {p.teaching_level.split(",").map((l) => (
                          <li key={l} className="rounded-full bg-text/6 px-3 py-1 text-sm">
                            {l.trim()}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </CardBody>
              </Card>
            </Reveal>
          )}
          {!!extras.badges?.length && (
            <Reveal from="orbitLeft" delay={0.09}>
              <Card>
                <CardBody>
                  <h2 className="mb-4 text-xl">{leagueText(locale).achievements}</h2>
                  <BadgeWall badges={extras.badges} />
                </CardBody>
              </Card>
            </Reveal>
          )}
          {(extras.media.length > 0 || extras.availability.length > 0) && (
            <Reveal from="orbitLeft" delay={0.1}>
              <Card>
                <CardBody className="grid gap-5">
                  {extras.media.length > 0 && (
                    <div>
                      <h2 className="text-xl">{t.account.media}</h2>
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {extras.media.map((m) =>
                          m.kind === "video" ? (
                            <video key={m.id} src={m.url} controls preload="metadata" className="col-span-2 aspect-video w-full rounded-2xl bg-black sm:col-span-3" />
                          ) : (
                            <a key={m.id} href={m.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl">
                              <img src={m.url} alt={m.caption ?? ""} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 hover:scale-105" />
                            </a>
                          ),
                        )}
                      </div>
                    </div>
                  )}
                  {extras.availability.length > 0 && (
                    <div>
                      <h2 className="text-xl">{t.account.availability}</h2>
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {extras.availability.map((a, i) => (
                          <li key={i} className="tabular rounded-full border border-border-strong bg-surface/70 px-3 py-1.5 text-sm">
                            {DAYS.find((d) => ({ sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 })[d.code as "sun"] === a.day)?.[locale]} · {a.start.slice(0, 5)}–{a.end.slice(0, 5)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardBody>
              </Card>
            </Reveal>
          )}
          <Reveal from="orbitLeft" delay={0.12}>
            <Card>
              <CardBody>
                <h2 className="flex items-center gap-2 text-xl">
                  {t.review.sectionTitle}
                  {p.total_reviews > 0 && (
                    <span className="inline-flex items-center gap-1 text-base text-muted">
                      <Star className="size-4 fill-gold text-gold" aria-hidden />
                      {formatNumber(Number(p.average_rating), locale)} · {formatNumber(p.total_reviews, locale)}
                    </span>
                  )}
                </h2>
                {reviews.length === 0 ? (
                  <p className="mt-3 text-muted">{t.review.none}</p>
                ) : (
                  <ul className="mt-4 grid gap-4">
                    {reviews.map((r) => (
                      <li key={r.id} className="rounded-2xl bg-surface/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="flex items-center gap-0.5" aria-label={`${r.rating}/5`}>
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star key={n} className={cn("size-4", n <= r.rating ? "fill-gold text-gold" : "text-border-strong")} aria-hidden />
                            ))}
                          </span>
                          {r.after_trial && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand">{t.review.afterTrial}</span>}
                        </div>
                        {r.tags.length > 0 && (
                          <p className="mt-2 text-sm">{r.tags.map((c) => t.review.tags.find((g) => g.code === c)?.[locale] ?? c).join(" · ")}</p>
                        )}
                        {r.comment && <p className="mt-2 [overflow-wrap:anywhere]">“{r.comment}”</p>}
                        <p className="mt-2 text-xs text-muted">
                          {[r.reviewer_name, r.reviewer_class].filter(Boolean).join(" · ")} · {formatDate(r.created_at, locale, { year: "numeric", month: "short" })}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </Reveal>
        </div>

        <div className="grid content-start gap-5 [&>*]:min-w-0">
          <Reveal from="orbitRight">
            <Card>
              <CardBody>
                <dl className="grid gap-5">
                  {(p.district || p.thana) && (
                    <Fact icon={MapPin} label={x.location}>
                      {[p.thana, p.district].filter(Boolean).join(", ")}
                    </Fact>
                  )}
                  {modeLabel && (
                    <Fact icon={MonitorSmartphone} label={tt.mode}>
                      {modeLabel}
                    </Fact>
                  )}
                  <Fact icon={Wallet} label={x.rate}>
                    <span className="tabular font-bold">{rateLabel(p, locale, tt)}</span>
                  </Fact>
                  {p.experience_years != null && p.experience_years > 0 && (
                    <Fact icon={Layers} label={tt.years}>
                      {formatNumber(p.experience_years, locale)}
                    </Fact>
                  )}
                  {p.total_reviews > 0 && (
                    <Fact icon={Star} label="Rating">
                      {formatNumber(Number(p.average_rating), locale)} ({formatNumber(p.total_reviews, locale)})
                    </Fact>
                  )}
                  <Fact icon={CalendarDays} label={x.memberSince}>
                    {formatDate(p.created_at, locale, { year: "numeric", month: "long" })}
                  </Fact>
                </dl>

              </CardBody>
            </Card>
          </Reveal>

          <Reveal from="up" delay={0.1}>
            <div className="grid gap-3">
              <Magnetic className="block">
                <Button size="lg" block onClick={unlock} disabled={unlocking}>
                  <Phone aria-hidden />
                  {t.unlock.cta}
                </Button>
              </Magnetic>
              {!(me?.roles.includes("teacher") && !me.roles.includes("student")) && (
              <Button asChild size="lg" variant="secondary" block>
                <Link to={me ? href(`/trial/${p.tsc_id}`) : `${href("/login")}?next=${encodeURIComponent(href(`/trial/${p.tsc_id}`))}`}>
                  <CalendarCheck aria-hidden />
                  {t.trial.cta}
                </Link>
              </Button>
              )}
              <Button asChild size="lg" variant="secondary" block>
                <Link to={href("/smart-match")}>
                  <Zap aria-hidden />
                  {x.smartMatch}
                </Link>
              </Button>
              <div className="grid grid-cols-2 gap-2">
                <SaveButton tscId={p.tsc_id} />
                <Button variant="ghost" onClick={share}>
                  <Share2 aria-hidden />
                  {x.share}
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
      {!!courses.length && (
        <section className="mt-12 grid gap-5">
          <h2 className="text-2xl sm:text-3xl">{courseText(locale).more}</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{courses.map((k) => <li key={k.code} className="min-w-0"><CourseCard c={k} /></li>)}</ul>
        </section>
      )}
    </div>
  );
}
