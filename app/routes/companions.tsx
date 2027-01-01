import { BookOpen, CalendarDays, CheckCircle2, CreditCard, Download, Loader2, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { Route } from "./+types/companions";
import { companionText } from "~/content/companions";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { publicRpc } from "~/lib/api";
import { call } from "~/lib/backend";
import { formatTaka } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { privateFileUrl, publicMediaUrl } from "~/lib/upload";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

interface Book { code: string; price: number | null; on_sale: boolean; status: "waiting" | "paid" | "refunded" | null; pay: string | null }
const TINTS = ["mint", "violet", "rose"] as const;

export async function loader() {
  return { books: await publicRpc<Book[]>("companions").catch(() => [] as Book[]) };
}
export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: companionText("bn").metaTitle, description: companionText("bn").metaDesc },
    en: { title: companionText("en").metaTitle, description: companionText("en").metaDesc },
  });

export default function Companions({ loaderData }: Route.ComponentProps) {
  const { locale, href } = useLocale();
  const x = companionText(locale);
  const { me } = useAuth();
  const navigate = useNavigate();
  const [books, setBooks] = useState<Book[]>(loaderData.books);
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => void (me ? call<Book[]>("companions") : publicRpc<Book[]>("companions")).then(setBooks).catch(() => {}), [me]);

  async function run(code: string, job: () => Promise<unknown>) {
    setBusy(code);
    setNote(null);
    try {
      await job();
    } catch {
      setNote(x.failed);
    } finally {
      setBusy(null);
    }
  }
  const buy = (b: Book) =>
    me ? run(b.code, async () => navigate(href(`/pay/${(await call<{ payment_request_id: string }>("companion_buy", { _book: b.code })).payment_request_id}`))) : navigate(`${href("/login")}?next=${encodeURIComponent(href("/companions"))}`);
  const open = (b: Book) =>
    run(b.code, async () => {
      const a = document.createElement("a");
      a.href = await privateFileUrl(`companions/${b.code}.pdf`);
      a.download = `TSC-${b.code}.pdf`;
      a.click();
    });
  async function share(url: string, title: string) {
    if (navigator.share) return void navigator.share({ title, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(() => setNote(x.copied), () => setNote(url));
  }

  return (
    <div className="container-page grid gap-10 py-10 sm:py-16">
      <Reveal from="up">
        <p className="font-bold text-primary">{x.eyebrow}</p>
        <h1 className="mt-2 max-w-3xl text-4xl leading-tight sm:text-5xl">{x.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{x.lead}</p>
      </Reveal>
      {note && <p role="status" className="rounded-2xl bg-gold-soft px-4 py-3 font-bold text-gold">{note}</p>}
      <Stagger className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {books.map((b, i) => {
          const t = x.books[b.code], free = publicMediaUrl(`companions/${b.code}-free.pdf`);
          if (!t) return null;
          const wait = busy === b.code;
          return (
            <Card key={b.code} tint={TINTS[i % 3]} className="h-full">
              <CardBody className="flex h-full flex-col gap-4">
                <div>
                  <p className="text-sm font-bold text-muted">{t.sprint}</p>
                  <h2 className="text-3xl">{t.part}</h2>
                  <p className="font-bold">{t.who}</p>
                </div>
                <p className="text-sm text-muted">{t.topics}</p>
                <div className="grid gap-2 rounded-2xl bg-surface/80 p-4">
                  <p className="font-bold text-brand">{x.freeTitle}</p>
                  <p className="text-sm text-muted">{x.freeBody}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="secondary"><a href={free} target="_blank" rel="noreferrer"><Download aria-hidden />{x.free}</a></Button>
                    <Button size="sm" variant="ghost" onClick={() => share(free, `${t.sprint} ${t.part}: Preparation Companion`)}><Share2 aria-hidden />{x.share}</Button>
                  </div>
                </div>
                <div className="mt-auto grid gap-2">
                  <p className="text-sm text-muted">{x.full}</p>
                  {b.status === "paid" ? (
                    <>
                      <p className="flex items-center gap-2 font-bold text-brand"><CheckCircle2 className="size-5" aria-hidden />{x.yours}</p>
                      <Button onClick={() => open(b)} disabled={wait}>{wait ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}{wait ? x.opening : x.open}</Button>
                    </>
                  ) : (
                    <>
                      <p className="tabular text-3xl font-bold">{b.price != null && formatTaka(b.price, locale)}</p>
                      <Button onClick={() => buy(b)} disabled={wait}>
                        {wait ? <Loader2 className="animate-spin" aria-hidden /> : b.pay && b.status === "waiting" ? <CreditCard aria-hidden /> : <BookOpen aria-hidden />}
                        {b.pay && b.status === "waiting" ? x.pay : x.buy}
                      </Button>
                    </>
                  )}
                </div>
              </CardBody>
            </Card>
          );
        })}
      </Stagger>
      <Reveal from="up">
        <Card><CardBody className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl">{x.honest}</p>
          <Button asChild variant="secondary"><Link to={href("/mathsprint")}><CalendarDays aria-hidden />{x.sprint}</Link></Button>
        </CardBody></Card>
      </Reveal>
    </div>
  );
}
