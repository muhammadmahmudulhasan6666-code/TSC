import { Download, FileText, Gift, Heart, Loader2, Search, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Route } from "./+types/free-materials";
import { useLocale } from "~/i18n";
import { SUBJECTS } from "~/data/education";
import { publicRpc } from "~/lib/api";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { supabase } from "~/lib/supabase";
import { uploadFile } from "~/lib/upload";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { TextField } from "~/components/auth/parts";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { Reveal, Stagger } from "~/components/fx/reveal";

interface M {
  id: string;
  title: string;
  description: string | null;
  subject: string | null;
  class_level: string | null;
  file_url: string;
  download_count: number;
  love_count: number;
  created_at: string;
  uploader: string | null;
}

export async function loader() {
  return { items: await publicRpc<M[]>("list_free_materials", {}).catch(() => [] as M[]) };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "Free Materials — বিনামূল্যে নোট, শিট ও সমাধান | TSC", description: "SSC, HSC, O/A Level-এর জন্য verified teacher-দের শেয়ার করা free নোট, formula sheet আর past paper সমাধান।" },
    en: { title: "Free materials — free notes, sheets & solutions | TSC", description: "Free notes, formula sheets and past-paper solutions for SSC, HSC and O/A Level, shared by verified teachers." },
  });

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
              supabase()
                .rpc("submit_free_material", { _p: p })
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
  const { t, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const [items, setItems] = useState<M[]>(loaderData.items);
  const [q, setQ] = useState("");
  const [showUp, setShowUp] = useState(false);
  const canUpload = !!me?.roles.some((r) => r !== "student");
  const load = () => publicRpc<M[]>("list_free_materials", { _q: q || null }).then(setItems).catch(() => {});
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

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
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.materialsSearch} className="glass h-14 w-full rounded-full pl-12 pr-4 text-lg focus:outline-none" />
      </div>
      <Stagger step={0.04} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((m) => (
          <Card key={m.id} tint="mint" className="h-full">
            <CardBody className="flex h-full flex-col gap-3">
              <FileText className="size-8 text-brand" aria-hidden />
              <h2 className="text-lg leading-snug">{m.title}</h2>
              {m.description && <p className="line-clamp-3 text-sm text-muted">{m.description}</p>}
              <p className="mt-auto text-xs text-muted">
                {[m.subject, m.class_level, m.uploader].filter(Boolean).join(" · ")} · {formatDate(m.created_at, locale, { dateStyle: "medium" })}
              </p>
              <div className="flex items-center justify-between gap-2">
                <span className="flex gap-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Download className="size-3.5" aria-hidden />{formatNumber(m.download_count, locale)}</span>
                  <button type="button" className="inline-flex items-center gap-1" onClick={() => me && supabase().rpc("toggle_love", { _type: "material", _id: m.id }).then(load)}>
                    <Heart className="size-3.5" aria-hidden />
                    {formatNumber(m.love_count, locale)}
                  </button>
                </span>
                <Button asChild size="sm">
                  <a href={m.file_url} target="_blank" rel="noreferrer" onClick={() => publicRpc("count_material_download", { _id: m.id }).catch(() => {})}>
                    <Download aria-hidden />
                    {x.open}
                  </a>
                </Button>
              </div>
            </CardBody>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}
