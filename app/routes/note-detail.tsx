import { ArrowLeft, BookOpen, Download, Eye, Heart, Loader2, ShoppingBag, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { noteFileUrl } from "~/lib/upload";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";
import { StarInput } from "./review-new";

export const meta = () => [{ title: "MyNotes — TSC" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = Record<string, any>;

export default function NoteDetail() {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const navigate = useNavigate();
  const { code = "" } = useParams();
  const [d, setD] = useState<{ note: N; reviews: N[] } | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);
  const load = () =>
    Promise.resolve(me ? supabase().rpc("get_note", { _code: code }).then((r) => r.data) : publicRpc<N>("get_note", { _code: code }))
      .then((r: any) => setD(r?.note ? r : null))
      .catch(() => setD(null));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, me]);

  if (d === undefined) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  if (d === null) return <p className="container-page py-24 text-center text-muted">404</p>;
  const n = d.note;
  const owned = n.my_purchase === "paid" || n.is_mine;

  async function buy() {
    if (!me) return navigate(`${href("/login")}?next=${encodeURIComponent(href(`/mynotes/${code}`))}`);
    setBusy(true);
    const { data, error } = await supabase().rpc("buy_note", { _note: n.id });
    setBusy(false);
    if (error) return toast.error(t.auth.genericError);
    const r = data as { payment_request_id?: string; status?: string };
    if (r.payment_request_id) navigate(href(`/pay/${r.payment_request_id}`));
    else load();
  }
  async function read() {
    setBusy(true);
    try {
      window.open(await noteFileUrl(n.code), "_blank");
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-5 pb-28 pt-6 sm:pt-10 [&>*]:min-w-0">
      <Link to={href("/mynotes")} className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-text/5">
        <ArrowLeft className="size-4" aria-hidden />
        {x.notesTitle}
      </Link>
      <Reveal from="blur">
        <Card tint="violet">
          <CardBody className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="min-w-0">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{n.code}</span>
              <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">{n.title}</h1>
              {n.seller_name && (
                <p className="mt-2 text-muted">
                  {x.by}: <b className="text-text">{n.seller_name}</b>
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                {n.subject && <span>{n.subject}</span>}
                {n.class_level && <span>{n.class_level}</span>}
                {n.pages && <span>{formatNumber(n.pages, locale)} {x.pages}</span>}
                <span className="inline-flex items-center gap-1"><ShoppingBag className="size-4" aria-hidden />{formatNumber(n.sales_count, locale)} {x.sold}</span>
                <button type="button" className="inline-flex items-center gap-1" onClick={() => me && supabase().rpc("toggle_love", { _type: "note", _id: n.id }).then(load)}>
                  <Heart className="size-4" aria-hidden />
                  {formatNumber(n.love_count, locale)}
                </button>
                {n.rating_avg && <span className="inline-flex items-center gap-1"><Star className="size-4 fill-gold text-gold" aria-hidden />{formatNumber(Number(n.rating_avg), locale)}</span>}
              </div>
            </div>
            <div className="grid gap-2 sm:min-w-56">
              {!owned && <p className="tabular text-4xl font-bold text-primary">{formatTaka(n.price_bdt, locale)}</p>}
              {owned ? (
                <Button size="lg" onClick={read} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
                  {x.download}
                </Button>
              ) : n.my_purchase === "payment_review" ? (
                <span className="rounded-2xl bg-gold-soft p-3 text-center font-bold text-gold">{t.ms.paymentReview}</span>
              ) : (
                <Button size="lg" onClick={buy} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : <ShoppingBag aria-hidden />}
                  {x.buy}
                </Button>
              )}
              {n.preview_url && (
                <Button asChild variant="secondary">
                  <a href={n.preview_url} target="_blank" rel="noreferrer">
                    <Eye aria-hidden />
                    {x.preview}
                  </a>
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      </Reveal>
      {n.description && (
        <Card>
          <CardBody>
            <h2 className="flex items-center gap-2 text-xl"><BookOpen className="size-5 text-primary" aria-hidden />{t.profile.about}</h2>
            <p className="mt-3 whitespace-pre-line text-muted">{n.description}</p>
          </CardBody>
        </Card>
      )}
      {n.preview_url && (
        <Card className="overflow-hidden">
          <iframe src={`${n.preview_url}#toolbar=0`} title={x.preview} className="h-[70svh] w-full bg-white" loading="lazy" />
        </Card>
      )}
      <Card>
        <CardBody className="grid gap-4">
          <h2 className="text-xl">{t.review.sectionTitle}</h2>
          {n.my_purchase === "paid" && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface/70 p-3">
              <span className="font-bold">{x.rate}</span>
              <StarInput value={rating} size={26} label={x.rate} onChange={(r) => { setRating(r); supabase().rpc("review_note", { _code: n.code, _rating: r }).then(() => { toast.success(t.account.saved); load(); }); }} />
            </div>
          )}
          {d.reviews.length === 0 ? (
            <p className="text-muted">—</p>
          ) : (
            <ul className="grid gap-3">
              {d.reviews.map((r, i) => (
                <li key={i} className="rounded-2xl bg-surface/70 p-3">
                  <span className="flex items-center gap-0.5">{[1, 2, 3, 4, 5].map((k) => <Star key={k} className={k <= r.rating ? "size-4 fill-gold text-gold" : "size-4 text-border-strong"} aria-hidden />)}</span>
                  {r.comment && <p className="mt-1">{r.comment}</p>}
                  <p className="mt-1 text-xs text-muted">{r.name} · {formatDate(r.created_at, locale, { dateStyle: "medium" })}</p>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
