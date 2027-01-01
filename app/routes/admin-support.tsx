import { MessageCircle, Phone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { whatsappLink } from "~/lib/money";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Spinner, Tabs, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Support: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type S = Record<string, any>;
const STATUS = ["new", "in_progress", "resolved", "declined"] as const;

export default function AdminSupport() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const [tab, setTab] = useState<string>("open");
  const [rows, setRows] = useState<S[] | null>(null);
  const load = useCallback(() => {
    setRows(null);
    rpc<S[]>("admin_list_support", { _status: tab }).then((r) => setRows(r ?? []));
  }, [tab]);
  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminPage title={x.sections.support} actions={<CsvButton name="tsc-support" rows={rows} />}>
      <Tabs value={tab} onChange={setTab} items={[["open", x.supportStatus.new + " + " + x.supportStatus.in_progress], ["resolved", x.supportStatus.resolved], ["declined", x.supportStatus.declined], ["all", x.all]]} />
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center text-muted">{x.nothing}</CardBody>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {rows.map((s) => (
            <Card key={s.id}>
              <CardBody className="grid gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-violet/10 px-2.5 py-1 text-xs font-bold text-violet">{x.supportKinds[s.kind as keyof typeof x.supportKinds]}</span>
                  <span className="text-xs text-muted">{formatDate(s.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
                </div>
                <p className="font-bold">{[s.name, s.tsc_id, s.role].filter(Boolean).join(" · ") || "—"}</p>
                <p className="text-sm text-muted [overflow-wrap:anywhere]">{[s.email, s.phone].filter(Boolean).join(" · ")}</p>
                {s.subject && <p className="font-bold">{s.subject}</p>}
                {s.message && <p className="whitespace-pre-line text-sm [overflow-wrap:anywhere]">{s.message}</p>}
                {s.details && Object.keys(s.details).length > 0 && (
                  <pre className="overflow-x-auto rounded-xl bg-surface/70 p-2 text-xs">{JSON.stringify(s.details, null, 1)}</pre>
                )}
                {s.admin_note && <p className="rounded-xl bg-gold-soft p-2 text-sm text-gold">{s.admin_note}</p>}
                <div className="flex flex-wrap gap-2">
                  {s.phone && (
                    <>
                      <Button asChild size="sm" variant="secondary">
                        <a href={`tel:${s.phone}`} aria-label={locale === "bn" ? "Call করুন" : "Call"}>
                          <Phone aria-hidden />
                        </a>
                      </Button>
                      <Button asChild size="sm" variant="secondary">
                        <a href={whatsappLink(s.phone)} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                          <MessageCircle aria-hidden />
                        </a>
                      </Button>
                    </>
                  )}
                  {STATUS.filter((st) => st !== s.status).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => act(() => rpc("admin_update_support", { _id: s.id, _status: st, _note: st === "declined" || st === "resolved" ? window.prompt(x.note) || null : null }), x.done).then(load)}
                      className={cn("rounded-full border px-3 py-1 text-xs font-bold", st === "resolved" ? "border-brand text-brand" : "border-border-strong text-muted")}
                    >
                      → {x.supportStatus[st]}
                    </button>
                  ))}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </AdminPage>
  );
}
