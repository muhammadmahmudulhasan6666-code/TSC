import { Archive, Eye, Pin, Plus, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { DISTRICTS } from "~/data/geo";
import { formatDate, formatNumber } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { TextField } from "~/components/auth/parts";
import { Field, selectCls } from "~/components/posts/requirement-steps";
import { AdminPage, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Broadcast: TSC Admin" }, { name: "robots", content: "noindex" }];

interface Notice {
  id: string;
  title: string;
  body: string;
  audience: string;
  pinned: boolean;
  link: string | null;
  published_at: string;
  expires_at: string | null;
}

const area = "w-full rounded-[14px] border border-border-strong bg-surface/80 p-3 text-base focus:border-primary focus:outline-none";

export default function AdminBroadcast() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const [aud, setAud] = useState("all");
  const [district, setDistrict] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [mail, setMail] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [n, setN] = useState<Partial<Notice>>({ audience: "all", pinned: false });
  const audience = district ? `district:${district}` : aud;

  const loadNotices = () =>
    rpc<Notice[] | null>("admin_notices").then((d) => setNotices(d ?? []));
  useEffect(() => {
    loadNotices();
  }, []);
  useEffect(() => setCount(null), [audience]);

  return (
    <AdminPage title={x.sections.broadcast} wide={false}>
      <Card tint="violet">
        <CardBody className="grid gap-4">
          <h2 className="text-xl">{x.broadcast}</h2>
          <Field label={x.audience}>
            <Chips options={Object.entries(x.audiences).map(([code, label]) => ({ code, label }))} value={aud} onChange={(v) => (setAud(v ?? "all"), setDistrict(""))} />
          </Field>
          <Field label={x.district}>
            <select className={selectCls} value={district} onChange={(e) => setDistrict(e.target.value)}>
              <option value="">—</option>
              {DISTRICTS.map((d) => (
                <option key={d.en} value={d.en}>
                  {locale === "bn" ? d.bn : d.en}
                </option>
              ))}
            </select>
          </Field>
          <TextField label={x.msgTitle} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          <Field label={x.msgBody}>
            <textarea className={area} rows={4} value={body} maxLength={1000} aria-label={x.msgBody} onChange={(e) => setBody(e.target.value)} />
          </Field>
          <TextField label={x.link} value={link} onChange={(e) => setLink(e.target.value)} placeholder="/mathsprint" />
          <label className="flex items-start gap-3">
            <input type="checkbox" checked={mail} onChange={(e) => setMail(e.target.checked)} className="mt-0.5 size-5 accent-[var(--primary)]" />
            <span>
              <b>{locale === "bn" ? "Email-ও পাঠান" : "Send by e-mail too"}</b>
              <span className="block text-sm text-muted">{locale === "bn" ? "দিনে প্রায় ৫৫টা করে যায়, তাই বেশি মানুষ হলে কয়েক দিন লাগে। App আর phone-এ সাথে সাথেই যায়।" : "About 55 go out a day, so a large group takes a few days. In the app and on phones it arrives at once."}</span>
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => rpc<number>("admin_broadcast", { _audience: audience, _title: title || "-", _body: body || "-", _dry_run: true }).then(setCount)}>
              <Eye aria-hidden />
              {x.preview}
            </Button>
            {count !== null && (
              <span className="font-bold">
                {formatNumber(count, locale)} {x.recipients}
              </span>
            )}
            <Button
              disabled={!title.trim() || !body.trim() || count === null}
              onClick={() =>
                window.confirm(`${x.confirm} (${count} ${x.recipients})`) &&
                act(() => rpc("admin_broadcast", { _audience: audience, _title: title.trim(), _body: body.trim(), _link: link.trim() || null, _mail: mail }), x.sent).then(
                  (ok) => ok && (setTitle(""), setBody(""), setLink(""), setCount(null)),
                )
              }
            >
              <Send aria-hidden />
              {x.sendNow}
            </Button>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="grid gap-4">
          <h2 className="text-xl">{x.notices}</h2>
          <div className="grid gap-3 rounded-2xl bg-surface/70 p-4">
            <p className="font-bold">{x.newNotice}</p>
            <TextField label={x.msgTitle} value={n.title ?? ""} onChange={(e) => setN({ ...n, title: e.target.value })} />
            <textarea className={area} rows={3} value={n.body ?? ""} onChange={(e) => setN({ ...n, body: e.target.value })} aria-label={x.msgBody} />
            <Chips options={Object.entries(x.audiences).slice(0, 3).map(([code, label]) => ({ code, label }))} value={n.audience} onChange={(v) => setN({ ...n, audience: v ?? "all" })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField label={x.link} value={n.link ?? ""} onChange={(e) => setN({ ...n, link: e.target.value })} />
              <TextField label={x.expires} type="date" value={n.expires_at?.slice(0, 10) ?? ""} onChange={(e) => setN({ ...n, expires_at: e.target.value })} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!n.pinned} onChange={(e) => setN({ ...n, pinned: e.target.checked })} className="size-5 accent-[var(--primary)]" />
              {x.pinned}
            </label>
            <Button
              className="justify-self-start"
              disabled={!n.title?.trim() || !n.body?.trim()}
              onClick={() => act(() => rpc("admin_save_notice", { _p: n }), x.done).then((ok) => {
                  if (ok) {
                    setN({ audience: "all", pinned: false });
                    loadNotices();
                  }
                })}
            >
              <Plus aria-hidden />
              {x.newNotice}
            </Button>
          </div>
          <ul className="grid gap-2">
            {notices.map((it) => {
              const live = !it.expires_at || new Date(it.expires_at) > new Date();
              return (
                <li key={it.id} className="flex items-start justify-between gap-3 rounded-2xl border border-border p-3" style={{ opacity: live ? 1 : 0.5 }}>
                  <span className="min-w-0">
                    <b className="flex items-center gap-1.5">
                      {it.pinned && <Pin className="size-4 text-primary" aria-hidden />}
                      {it.title}
                    </b>
                    <span className="block text-sm text-muted">{it.body}</span>
                    <span className="block text-xs text-muted">
                      {x.audiences[it.audience as keyof typeof x.audiences]} · {formatDate(it.published_at, locale, { dateStyle: "medium" })}
                    </span>
                  </span>
                  {live && (
                    <Button size="sm" variant="ghost" onClick={() => act(() => rpc("admin_delete_notice", { _id: it.id }), x.done).then(loadNotices)} aria-label={x.archive}>
                      <Archive aria-hidden />
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </CardBody>
      </Card>
    </AdminPage>
  );
}
