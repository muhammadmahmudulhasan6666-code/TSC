import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Link, useLocation } from "react-router";
import type { Route } from "./+types/info";
import { PAGES } from "~/content/pages";
import { stripLocale, useLocale } from "~/i18n";
import { pageMeta } from "~/lib/seo";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";

const slugOf = (pathname: string) => stripLocale(pathname).replace(/^\//, "").replace(/\/$/, "");

export const meta: Route.MetaFunction = ({ location }) => {
  const p = PAGES[slugOf(location.pathname)];
  if (!p) return [{ title: "TSC" }];
  const faq = p.bn.blocks.find((b) => "faq" in b) as { faq: [string, string][] } | undefined;
  return pageMeta({
    path: location.pathname,
    bn: { title: p.bn.title, description: p.bn.description },
    en: { title: p.en.title, description: p.en.description },
    jsonLd: faq
      ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) }
      : undefined,
  });
};

export default function Info() {
  const { locale, href, t } = useLocale();
  const page = PAGES[slugOf(useLocation().pathname)]?.[locale];
  if (!page) return null;
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-8 pb-24 pt-10 sm:pt-16 [&>*]:min-w-0">
      <Reveal from="blur">
        <span className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary">{page.eyebrow}</span>
        <h1 className="mt-5 text-4xl leading-tight sm:text-5xl">{page.title.replace(/ [—|] TSC$/, "")}</h1>
        <p className="mt-4 text-lg text-muted">{page.lead}</p>
        {page.updated && <p className="mt-2 text-xs text-muted">Updated: {page.updated}</p>}
      </Reveal>
      {page.blocks.map((b, i) =>
        "faq" in b ? (
          <div key={i} className="grid gap-3">
            {b.faq.map(([q, a]) => (
              <Reveal key={q} from="up">
                <details className="glass group rounded-[22px] p-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                    {q}
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-text/6 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-muted">{a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal key={i} from={i % 2 ? "orbitRight" : "orbitLeft"}>
            <Card>
              <CardBody>
                <h2 className="text-2xl">{b.h}</h2>
                {b.p && <p className="mt-3 text-muted">{b.p}</p>}
                {b.list && (
                  <ul className="mt-4 grid gap-2">
                    {b.list.map((li) => (
                      <li key={li} className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                        {li}
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </Reveal>
        ),
      )}
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg">
          <Link to={href("/teachers")}>
            {t.nav.findTeachers}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link to={href("/support")}>{t.mod.supportTitle}</Link>
        </Button>
      </div>
    </div>
  );
}
