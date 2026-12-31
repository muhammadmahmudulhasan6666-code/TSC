import { CheckCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call, onLive } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatDate } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import type { Note } from "~/components/site/notifications";
import { AppSetup } from "~/components/site/app-setup";
import { NotificationSettings } from "~/components/site/notification-settings";

export const meta = () => [{ title: "Notifications — TSC" }, { name: "robots", content: "noindex" }];

export default function Notifications() {
  const { t, locale, href } = useLocale();
  const { me } = useRequireAuth();
  const [d, setD] = useState<{ items: Note[]; unread: number } | null>(null);
  const load = useCallback(() => call<{ items: Note[]; unread: number }>("my_notifications", { _limit: 50 }).then(setD).catch(() => {}), []);
  useEffect(() => {
    if (!me) return;
    load();
    return onLive("notifications", load);
  }, [me, load]);
  if (!me) return null;
  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl sm:text-4xl">{t.notif.title}</h1>
        {!!d?.unread && <Button size="sm" variant="secondary" onClick={() => call("mark_notifications_read").then(load)}><CheckCheck aria-hidden />{t.notif.markAll}</Button>}
      </div>
      <AppSetup />
      <NotificationSettings />
      <Card>
        {d?.items.length === 0 && <CardBody className="py-12 text-center text-muted">{t.notif.empty}</CardBody>}
        <ul className="divide-y divide-border">
          {d?.items.map((n) => (
            <li key={n.id} className={cn(!n.is_read && "bg-primary/5")}>
              <Link to={href(n.link)} onClick={() => !n.is_read && call("mark_notifications_read", { _id: n.id })} className="block p-4 hover:bg-text/4">
                <p className="flex items-start gap-2 font-bold">{!n.is_read && <span className="mt-2 size-2 shrink-0 rounded-full bg-primary" aria-hidden />}<span className="min-w-0 break-words">{n.title}</span></p>
                <p className="mt-0.5 break-words text-muted">{n.message}</p>
                <p className="mt-1 text-xs text-muted">{formatDate(n.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      {d && d.items.length >= 50 && d.items.length % 50 === 0 && (
        <Button variant="secondary" className="justify-self-center" onClick={() => call<{ items: Note[] }>("my_notifications", { _limit: 50, _before: d.items[d.items.length - 1].created_at }).then((r) => setD({ ...d, items: [...d.items, ...r.items] }))}>{t.admin.loadMore}</Button>
      )}
    </div>
  );
}
