import { ArrowRight, Check, KeyRound, LogIn } from "lucide-react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { Logo } from "~/components/site/brand";
import { Button } from "~/components/ui/button";
import { Reveal } from "~/components/fx/reveal";

const Frame = ({ src, label, caption, width, height, live }: { src: string; label: string; caption: string; width: number; height: number; live?: boolean }) => (
  <figure className="min-w-0">
    <div className={`overflow-hidden rounded-[20px] border bg-surface shadow-[var(--shadow-lift)] ${live ? "border-primary/40" : "border-border"}`}>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Logo size={22} />
        <span className="truncate text-sm font-bold">tscmmh.bd</span>
        <span className={`ml-auto shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${live ? "bg-primary text-white" : "bg-border text-muted"}`}>{label}</span>
      </div>
      <img src={src} alt={caption} width={width} height={height} loading="lazy" decoding="async" className="block h-auto w-full" />
    </div>
    <figcaption className="mt-2.5 text-center text-sm text-muted">{caption}</figcaption>
  </figure>
);

/** For people who knew the earlier site: its picture next to the new one, and what stayed the same. */
export function SameTsc() {
  const { t, href } = useLocale();
  const x = t.same;
  return (
    <section id="same-tsc" className="container-page scroll-mt-24 pb-16 sm:pb-24">
      <Reveal from="up">
        <div className="glass relative overflow-hidden rounded-[28px] p-5 sm:p-10">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl sm:text-4xl">{x.title}</h2>
            <p className="mt-3 text-lg text-muted">{x.body}</p>
          </div>
          <div className="relative mt-8 grid grid-cols-1 items-start gap-6 sm:grid-cols-2 sm:gap-10">
            <Frame src="/brand/old-tsc-desktop.webp" label={x.before} caption={x.beforeCaption} width={1200} height={750} />
            <span aria-hidden className="absolute left-1/2 top-[34%] z-10 hidden size-12 -translate-x-1/2 place-items-center rounded-full bg-[image:var(--grad-primary)] text-white shadow-[var(--glow-primary)] sm:grid">
              <ArrowRight className="size-5" />
            </span>
            <Frame src="/brand/new-tsc-desktop.webp" label={x.now} caption={x.nowCaption} width={1200} height={750} live />
          </div>
          <ul className="mx-auto mt-8 grid max-w-3xl grid-cols-1 gap-3 sm:grid-cols-2">
            {x.points.map((p) => (
              <li key={p} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Check className="size-4" aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link to={href("/login")}>
                <LogIn aria-hidden />
                {x.login}
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link to={href("/forgot-password")}>
                <KeyRound aria-hidden />
                {x.forgot}
              </Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
