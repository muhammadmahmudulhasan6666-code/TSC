import { Pencil, Save, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { TextField } from "~/components/auth/parts";
import { AdminPage, Spinner, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Tutorials — TSC Admin" }, { name: "robots", content: "noindex" }];

interface T { id: string; audience: string; title_bn: string; title_en: string; video_id: string; sort_order: number; is_active: boolean }
const empty = { id: "", title_bn: "", title_en: "", url: "", audience: "all", sort_order: 0, is_active: true };

export default function AdminTutorials() {
  const { locale, t } = useLocale();
  const bn = locale === "bn";
  const [rows, setRows] = useState<T[] | null>(null);
  const [p, setP] = useState(empty);
  const load = useCallback(() => rpc<T[]>("admin_list_tutorials").then((r) => setRows(r ?? [])), []);
  useEffect(() => { load(); }, [load]);
  const who = Object.entries({ all: bn ? "সবাই" : "Everyone", student: "Student", guardian: bn ? "অভিভাবক" : "Guardian", teacher: "Teacher" }).map(([code, label]) => ({ code, label }));
  return (
    <AdminPage title={bn ? "Video Tutorial" : "Video tutorials"}>
      <p className="-mt-3 text-muted">{bn ? "YouTube-এর link দিন। Free Materials পাতার উপরে video-গুলো দেখাবে।" : "Paste a YouTube link. The videos show at the top of the Free Materials page."}</p>
      <Card tint="violet"><CardBody className="grid gap-4">
        <h2 className="text-xl">{p.id ? (bn ? "Video বদলান" : "Edit video") : bn ? "নতুন video" : "New video"}</h2>
        <TextField label={bn ? "YouTube link" : "YouTube link"} value={p.url} onChange={(e) => setP({ ...p, url: e.target.value })} placeholder="https://youtu.be/…" />
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={bn ? "শিরোনাম (বাংলা)" : "Title (Bangla)"} value={p.title_bn} maxLength={160} onChange={(e) => setP({ ...p, title_bn: e.target.value })} />
          <TextField label={bn ? "শিরোনাম (English)" : "Title (English)"} value={p.title_en} maxLength={160} onChange={(e) => setP({ ...p, title_en: e.target.value })} />
        </div>
        <Chips options={who} value={p.audience} onChange={(v) => setP({ ...p, audience: v ?? "all" })} />
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-28"><TextField label={bn ? "ক্রম" : "Order"} type="number" value={p.sort_order} onChange={(e) => setP({ ...p, sort_order: Number(e.target.value) })} /></div>
          <label className="flex h-12 items-center gap-2"><input type="checkbox" checked={p.is_active} onChange={(e) => setP({ ...p, is_active: e.target.checked })} className="size-5 accent-[var(--primary)]" />{bn ? "Site-এ দেখাও" : "Show on the site"}</label>
          <Button disabled={!p.title_bn.trim() || !p.url.trim()} onClick={() => act(() => rpc("admin_save_tutorial", { _p: p }), t.admin.done).then((ok) => { if (ok) { setP(empty); load(); } })}><Save aria-hidden />{t.admin.saveRow}</Button>
          {p.id && <Button variant="ghost" onClick={() => setP(empty)}>{bn ? "থাক" : "Cancel"}</Button>}
        </div>
      </CardBody></Card>
      {!rows ? <Spinner /> : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((v) => (
            <Card key={v.id} className={v.is_active ? "" : "opacity-60"}>
              <img src={`https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover" />
              <CardBody className="grid gap-2">
                <p className="font-bold">{bn ? v.title_bn : v.title_en}</p>
                <p className="text-sm text-muted">{who.find((w) => w.code === v.audience)?.label}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => { setP({ ...v, url: `https://youtu.be/${v.video_id}` }); window.scrollTo({ top: 0, behavior: "smooth" }); }}><Pencil aria-hidden />{bn ? "বদলান" : "Edit"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => window.confirm(t.admin.confirm) && act(() => rpc("admin_delete_tutorial", { _id: v.id }), t.admin.done).then(load)}><Trash2 aria-hidden />{t.admin.archive}</Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </AdminPage>
  );
}
