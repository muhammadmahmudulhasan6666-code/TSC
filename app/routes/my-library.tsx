import { BookOpen, CreditCard, Download, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MyNotesLogo } from "~/components/site/brand";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatDate } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { noteFileUrl } from "~/lib/upload";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";

export const meta = () => [{ title: "My library | TSC" }, { name: "robots", content: "noindex" }];

interface Item {
  code: string;
  title: string;
  subject: string | null;
  pages: number | null;
  price_bdt: number;
  paid_at: string | null;
  status: string;
  payment_request_id: string | null;
}

export default function MyLibrary() {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const { me } = useRequireAuth();
  const [items, setItems] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    if (me) rpc("my_library").then(({ data }) => setItems((data as Item[]) ?? []));
  }, [me]);

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl"><MyNotesLogo size={48} />{x.library}</h1>
      </Reveal>
      {items === null ? (
        <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden />
      ) : items.length === 0 ? (
        <Card>
          <CardBody className="grid justify-items-center gap-4 py-10 text-center">
            <p className="text-muted">{x.libraryEmpty}</p>
            <Button asChild>
              <Link to={href("/mynotes")}>
                <BookOpen aria-hidden />
                {x.browseNotes}
              </Link>
            </Button>
          </CardBody>
        </Card>
      ) : (
        items.map((it) => (
          <Card key={it.code}>
            <CardBody className="flex flex-wrap items-center justify-between gap-3">
              <Link to={href(`/mynotes/${it.code}`)} className="min-w-0">
                <b className="block truncate hover:underline">{it.title}</b>
                <span className="text-xs text-muted">
                  {it.code} {it.paid_at && `· ${formatDate(it.paid_at, locale, { dateStyle: "medium" })}`}
                </span>
              </Link>
              {it.status === "paid" && it.price_bdt > 0 ? (
                <Button size="sm" asChild><Link to={href(`/read/${it.code}`)}><BookOpen aria-hidden />{x.read}</Link></Button>
              ) : it.status === "paid" ? (
                <Button
                  size="sm"
                  disabled={busy === it.code}
                  onClick={() => {
                    setBusy(it.code);
                    noteFileUrl(it.code)
                      .then((u) => window.open(u, "_blank"), () => toast.error(t.auth.genericError))
                      .finally(() => setBusy(null));
                  }}
                >
                  {busy === it.code ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
                  {x.download}
                </Button>
              ) : it.status === "awaiting_payment" && it.payment_request_id ? (
                <Button asChild size="sm" variant="secondary">
                  <Link to={href(`/pay/${it.payment_request_id}`)}>
                    <CreditCard aria-hidden />
                    {t.unlock.payNow}
                  </Link>
                </Button>
              ) : (
                <span className="text-sm font-bold text-gold">{it.status === "payment_review" ? t.ms.paymentReview : it.status}</span>
              )}
            </CardBody>
          </Card>
        ))
      )}
    </div>
  );
}
