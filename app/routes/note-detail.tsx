import { ArrowLeft, BookOpen, CheckCircle2, Download, Eye, Heart, Loader2, ShieldCheck, ShoppingBag, Star, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { MyNotesLogo } from "~/components/site/brand";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { noteFileUrl } from "~/lib/upload";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";
import { StarInput } from "./review-new";
import { NoteCover } from "~/components/notes/note-card";
import { Veil, PaperDecoy } from "~/components/site/veil";
import { ShareLinks } from "~/components/site/share-links";

export const meta = () => [{ title: "MyNotes | TSC" }];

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
  const [comment, setComment] = useState<string | null>(null);
  const load = () =>
    Promise.resolve(me ? rpc("get_note", { _code: code }).then((r) => r.data) : publicRpc<N>("get_note", { _code: code }))
      .then((r: any) => setD(r?.note ? r : null))
      .catch(() => setD(null));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, me]);

  if (d === undefined) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  if (d === null) return <p className="container-page py-24 text-center text-muted">404</p>;
  const n = d.note;
  const owned = n.my_purchase === "paid" || n.is_mine, free = n.price_bdt === 0, bn = locale === "bn", stars = rating || n.my_rating?.rating || 0;
  const link = `https://tscmmh.bd${href(`/mynotes/${n.code}`)}`;
  const rate = () => rpc("review_note", { _code: n.code, _rating: stars, _comment: (comment ?? n.my_rating?.comment ?? "").trim() || null }).then(({ error }) => {
    if (error) return void toast.error(t.auth.genericError);
    toast.success(bn ? "আপনার rating যোগ হয়েছে" : "Your rating is in");
    load();
  });

  async function buy() {
    if (!me) return navigate(`${href("/login")}?next=${encodeURIComponent(href(`/mynotes/${code}`))}`);
    setBusy(true);
    const { data, error } = await rpc("buy_note", { _note: n.id });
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
        <MyNotesLogo size={28} />
        {x.notesTitle}
      </Link>
      <Reveal from="blur">
        <Card tint="violet">
          <NoteCover note={n as never} className="max-h-72" />
          <CardBody className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="min-w-0">
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">{n.code}</span>
              <h1 className="mt-3 text-3xl leading-tight sm:text-4xl">{n.title}</h1>
              {n.seller_name && (
                <p className="mt-2 text-muted">
                  {x.by}:{" "}
                  {n.seller_tsc_id ? (
                    <Link to={href(`/mynotes/seller/${n.seller_tsc_id}`)} className="font-bold text-text hover:text-primary hover:underline">{n.seller_name}</Link>
                  ) : (
                    <b className="text-text">{n.seller_name}</b>
                  )}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                {n.subject && <span>{n.subject}</span>}
                {n.class_level && <span>{n.class_level}</span>}
                {n.pages && <span>{formatNumber(n.pages, locale)} {x.pages}</span>}
                <span className="inline-flex items-center gap-1"><ShoppingBag className="size-4" aria-hidden />{formatNumber(n.sales_count, locale)} {x.sold}</span>
                <button type="button" className="-my-2 inline-flex min-h-10 items-center gap-1 px-1" aria-pressed={!!n.loved} aria-label={bn ? "পছন্দ" : "Love"} onClick={() => (me ? rpc("toggle_love", { _type: "note", _id: n.id }).then(load) : navigate(`${href("/login")}?next=${encodeURIComponent(href(`/mynotes/${n.code}`))}`))}>
                  <Heart className={n.loved ? "size-4 fill-primary text-primary" : "size-4"} aria-hidden />
                  {formatNumber(n.love_count, locale)}
                </button>
                {Number(n.rating_avg) > 0 && <span className="inline-flex items-center gap-1"><Star className="size-4 fill-gold text-gold" aria-hidden />{formatNumber(Number(n.rating_avg), locale)}</span>}
              </div>
            </div>
            <div className="grid gap-2 sm:min-w-56">
              {!owned && <p className="tabular text-4xl font-bold text-primary">{free ? "Free" : formatTaka(n.price_bdt, locale)}</p>}
              {owned && !free ? (
                <Button size="lg" asChild><Link to={href(`/read/${n.code}`)}><BookOpen aria-hidden />{x.read}</Link></Button>
              ) : owned ? (
                <Button size="lg" onClick={read} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Download aria-hidden />}
                  {x.download}
                </Button>
              ) : n.my_purchase === "payment_review" ? (
                <span className="rounded-2xl bg-gold-soft p-3 text-center font-bold text-gold">{t.ms.paymentReview}</span>
              ) : (
                <Button size="lg" onClick={buy} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : free ? <BookOpen aria-hidden /> : <ShoppingBag aria-hidden />}
                  {free ? (bn ? "Free-তে পড়ুন" : "Read for free") : x.buy}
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
      {n.status === "live" && (
        <Card>
          <CardBody className="grid gap-3">
            <h2 className="text-xl">{free ? (bn ? "বন্ধুদেরও পড়তে দিন" : "Let your friends read it too") : bn ? "যার কাজে লাগবে তাকে জানান" : "Tell someone who needs it"}</h2>
            <ShareLinks url={link} text={free ? (bn ? `${n.title}: TSC-তে পুরো নোটটা free` : `${n.title}: the whole note is free on TSC`) : n.title} />
          </CardBody>
        </Card>
      )}
      {!free && <Card tint="mint">
        <CardBody className="grid gap-3">
          <h2 className="flex items-center gap-2 text-xl"><ShieldCheck className="size-5 text-brand" aria-hidden />{x.whatYouGet}</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {x.getList.map((g) => (
              <li key={g} className="flex items-start gap-2 text-sm"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />{g}</li>
            ))}
          </ul>
          {!owned && <p className="text-sm text-muted">{x.paySafe}</p>}
          <p className="text-xs text-muted">
            {x.refundNote}{" "}
            <Link to={href("/refund-policy")} className="font-bold text-primary hover:underline">Refund Policy</Link>
          </p>
        </CardBody>
      </Card>}
      {n.description && (
        <Card>
          <CardBody>
            <h2 className="flex items-center gap-2 text-xl"><BookOpen className="size-5 text-primary" aria-hidden />{t.profile.about}</h2>
            <p className="mt-3 whitespace-pre-line text-muted">{n.description}</p>
          </CardBody>
        </Card>
      )}
      {!n.preview_url && (n.has_preview || free) && !me && n.status === "live" && (
        <Veil title={free ? (bn ? "পুরো নোটটা free" : "The whole note is free") : bn ? "নমুনা পাতাগুলো দেখে নিন" : "See the sample pages"} body={bn ? "একবার login করলেই পাতাগুলো পরিষ্কার দেখা যাবে। Account খুলতে এক মিনিট, একদম free।" : "Log in once and the pages become clear. An account takes a minute and is free."}><PaperDecoy /></Veil>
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
            <div className="grid gap-3 rounded-2xl bg-surface/70 p-4">
              <b>{n.my_rating ? (bn ? "আপনার rating, চাইলে বদলাতে পারেন" : "Your rating; change it any time") : bn ? "নোটটা কেমন লাগল?" : "How was this note?"}</b>
              <StarInput value={stars} size={30} label={x.rate} onChange={setRating} />
              <textarea rows={2} maxLength={500} value={comment ?? n.my_rating?.comment ?? ""} onChange={(e) => setComment(e.target.value)} placeholder={bn ? "কী ভালো লাগল, কী থাকলে আরও ভালো হতো" : "What helped, and what would make it better"} aria-label={bn ? "মন্তব্য" : "Comment"} className="w-full rounded-[14px] border border-border-strong bg-surface p-3 focus:border-primary focus:outline-none" />
              <Button size="sm" className="justify-self-start" disabled={!stars} onClick={rate}>{x.rate}</Button>
            </div>
          )}
          {d.reviews.length === 0 ? (
            <p className="text-muted">{bn ? "এখনো কেউ rating দেয়নি। পড়ে প্রথম rating-টা আপনিই দিন।" : "No ratings yet. Read it and leave the first one."}</p>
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
      {n.seller_tsc_id && (
        <Link to={href(`/mynotes/seller/${n.seller_tsc_id}`)} className="glass flex items-center justify-between gap-3 rounded-[22px] p-4 font-bold hover:text-primary">
          <span className="flex items-center gap-2"><UserRound className="size-5" aria-hidden />{x.moreFromSeller}</span>
          <span aria-hidden>→</span>
        </Link>
      )}
      {/* Phone: the price and the buy button stay in reach while reading the preview. */}
      {!owned && n.my_purchase !== "payment_review" && (
        <div className="sticky-buy fixed inset-x-0 bottom-[calc(var(--tabbar-h,0px)+env(safe-area-inset-bottom))] z-30 border-t border-border bg-surface/95 px-4 py-3 sm:hidden">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <span className="tabular text-2xl font-bold text-primary">{free ? "Free" : formatTaka(n.price_bdt, locale)}</span>
            <Button onClick={buy} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" aria-hidden /> : free ? <BookOpen aria-hidden /> : <ShoppingBag aria-hidden />}
              {free ? (bn ? "Free-তে পড়ুন" : "Read for free") : x.buy}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
