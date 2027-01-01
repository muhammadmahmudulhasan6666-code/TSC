import { Download, FileText, Gift, Heart, Loader2, Lock, Play, Search, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/free-materials";
import { useLocale } from "~/i18n";
import { SUBJECTS } from "~/data/education";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { rpc } from "~/lib/backend";
import { uploadFile } from "~/lib/upload";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { TextField } from "~/components/auth/parts";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { VeiledPage, useLoginHere } from "~/components/site/veil";
import { Reveal, Stagger } from "~/components/fx/reveal";

interface M {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  class_level: string | null;
  file_url: string | null; // null for a visitor
  download_count: number;
  love_count: number;
  created_at: string;
  uploader: string | null;
}

interface Tutorial {
  id: string;
  audience: string;
  title_bn: string;
  title_en: string;
  video_id: string | null; // null for a visitor
}

export async function loader() {
  const [items, tutorials] = await Promise.all([publicRpc<M[]>("list_free_materials", {}).catch(() => [] as M[]), publicRpc<Tutorial[]>("list_tutorials", {}).catch(() => [] as Tutorial[])]);
  return { items, tutorials };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "Free Materials: বিনামূল্যে নোট, শিট ও সমাধান | TSC", description: "SSC, HSC, O/A Level-এর জন্য verified teacher-দের শেয়ার করা free নোট, formula sheet আর past paper সমাধান।" },
    en: { title: "Free materials: free notes, sheets & solutions | TSC", description: "Free notes, formula sheets and past-paper solutions for SSC, HSC and O/A Level, shared by verified teachers." },
  });

/** How-to videos chosen by the admin; a video loads from YouTube only when someone plays it. */
function Tutorials({ initial }: { initial: Tutorial[] }) {
  const { locale } = useLocale();
  const [rows, setRows] = useState(initial);
  const [play, setPlay] = useState<string | null>(null);
  const { me } = useAuth(), login = useLoginHere();
  useEffect(() => {
    rpc("list_tutorials").then(({ data }) => Array.isArray(data) && setRows(data as Tutorial[]));
  }, [me]);
  if (!rows.length) return null;
  return (
    <section className="grid gap-4">
      <h2 className="text-2xl">{locale === "bn" ? "Video দেখে শিখুন" : "Learn by video"}</h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((v) => {
          const title = locale === "bn" ? v.title_bn : v.title_en;
          return (
            <Card key={v.id} className="overflow-hidden">
              {!v.video_id ? (
                <Link to={login} aria-label={`${title}, Log in`} className="block"><VeiledPage wide /></Link>
              ) : play === v.id ? (
                <iframe title={title} src={`https://www.youtube-nocookie.com/embed/${v.video_id}?autoplay=1`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" className="aspect-video w-full" />
              ) : (
                <button type="button" onClick={() => setPlay(v.id)} aria-label={title} className="relative block w-full">
                  <img src={`https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  <span className="absolute inset-0 grid place-items-center bg-black/20"><span className="grid size-14 place-items-center rounded-full bg-primary text-on-primary"><Play className="size-6 fill-current" aria-hidden /></span></span>
                </button>
              )}
              <CardBody><p className="font-bold">{title}</p></CardBody>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

function UploadBox({ onDone }: { onDone: () => void }) {
  const { t } = useLocale();
  const x = t.mod;
  const L = useOptions();
  const ref = useRef<HTMLInputElement>(null);
  const [p, setP] = useState({ title: "", description: "", subject: "", class_level: "", key: "" });
  const [busy, setBusy] = useState(false);
  const [own, setOwn] = useState(false);
  return (
    <Card tint="mint">
      <CardBody className="grid gap-4">
        <h2 className="text-xl">{x.uploadMaterial}</h2>
        <TextField label={x.noteTitle} value={p.title} onChange={(e) => setP({ ...p, title: e.target.value })} />
        <TextField label={x.noteDesc} value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} />
        <Field label={x.subject}>
          <Chips options={L(SUBJECTS)} value={p.subject || undefined} onChange={(v) => setP({ ...p, subject: v ?? "" })} />
        </Field>
        <TextField label={x.classLevel} value={p.class_level} onChange={(e) => setP({ ...p, class_level: e.target.value })} />
        <input
          ref={ref}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            const r = await uploadFile("material", f).catch(() => null);
            setBusy(false);
            if (r) setP((c) => ({ ...c, key: r.key }));
            else toast.error(t.account.errUpload);
          }}
        />
        <label className="flex items-start gap-3 text-sm font-medium">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" checked={own} onChange={(e) => setOwn(e.target.checked)} />
          {x.ownWork}
        </label>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" disabled={busy} onClick={() => ref.current?.click()}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Upload aria-hidden />}
            {p.key ? x.pdfReady : x.uploadPdf}
          </Button>
          <Button
            disabled={!p.key || !p.title.trim() || !own}
            onClick={() =>
              rpc("submit_free_material", { _p: p })
                .then(({ error }) => {
                  if (error) return toast.error(error.code === "TS422" ? t.account.errContact : t.auth.genericError);
                  toast.success(x.materialSent);
                  setP({ title: "", description: "", subject: "", class_level: "", key: "" });
                  onDone();
                })
            }
          >
            {x.send}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

export default function FreeMaterials({ loaderData }: Route.ComponentProps) {
  const { t, locale, href } = useLocale();
  const navigate = useNavigate();
  const x = t.mod;
  const { me } = useAuth();
  const [items, setItems] = useState<M[]>(loaderData.items);
  const [q, setQ] = useState("");
  const [showUp, setShowUp] = useState(false);
  const canUpload = !!me?.roles.some((r) => r !== "student");
  const login = useLoginHere();
  const load = () => Promise.resolve(me ? rpc("list_free_materials", { _q: q || null }).then((r) => (r.data ?? []) as M[]) : publicRpc<M[]>("list_free_materials", { _q: q || null })).then(setItems).catch(() => {});
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, me]);

  return (
    <div className="container-page grid grid-cols-1 gap-8 pb-24 pt-10 sm:pt-14 [&>*]:min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Reveal from="blur">
          <h1 className="flex items-center gap-3 text-4xl sm:text-5xl">
            <Gift className="size-10 text-brand" aria-hidden />
            {x.materialsTitle}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">{x.materialsSubtitle}</p>
        </Reveal>
        {canUpload && (
          <Button onClick={() => setShowUp((v) => !v)}>
            <Upload aria-hidden />
            {x.uploadMaterial}
          </Button>
        )}
      </div>
      {showUp && <UploadBox onDone={() => setShowUp(false)} />}
      <Tutorials initial={loaderData.tutorials} />
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.materialsSearch} className="glass h-14 w-full rounded-full pl-12 pr-4 text-lg focus:outline-none" />
      </div>
      <Stagger step={0.04} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((m) => (
          <Card key={m.id} tint="mint" className="h-full">
            <CardBody className="flex h-full flex-col gap-3">
              {m.file_url ? <FileText className="size-8 text-brand" aria-hidden /> : <VeiledPage />}
              <h2 className="text-lg leading-snug">{m.title}</h2>
              {m.description && <p className="line-clamp-3 text-sm text-muted">{m.description}</p>}
              <p className="mt-auto text-xs text-muted">
                {[m.subject, m.class_level, m.uploader].filter(Boolean).join(" · ")} · {formatDate(m.created_at, locale, { dateStyle: "medium" })}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="flex gap-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden />{formatNumber(m.download_count, locale)}</span>
                  <button type="button" className="-my-2 inline-flex min-h-10 items-center gap-1 px-1" aria-label={locale === "bn" ? "পছন্দ" : "Love"} onClick={() => (me ? rpc("toggle_love", { _type: "material", _id: m.id }).then(load) : navigate(`${href("/login")}?next=${encodeURIComponent(href("/free-materials"))}`))}>
                    <Heart className="size-3.5" aria-hidden />
                    {formatNumber(m.love_count, locale)}
                  </button>
                </span>
                {!m.file_url ? <Button asChild size="sm"><Link to={login}><Lock aria-hidden />{locale === "bn" ? "Login করে পড়ুন" : "Log in to read"}</Link></Button> : <Button asChild size="sm">
                  <a href={m.file_url} target="_blank" rel="noreferrer" onClick={() => publicRpc("count_material_download", { _id: m.id }).catch(() => {})}>
                    <Download aria-hidden />
                    {x.open}
                  </a>
                </Button>}
              </div>
            </CardBody>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}
