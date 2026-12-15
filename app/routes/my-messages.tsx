import { Loader2, Send } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatDate } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";

export const meta = () => [{ title: "Messages — TSC" }, { name: "robots", content: "noindex" }];

export interface Msg {
  id: string;
  from_admin: boolean;
  subject: string | null;
  body: string;
  created_at: string;
}

/** Chat bubbles + composer; shared by the member page and the admin inbox. */
export function Thread({ items, mineIsAdmin, onSend, busy }: { items: Msg[]; mineIsAdmin: boolean; onSend: (body: string) => Promise<void>; busy: boolean }) {
  const { t, locale } = useLocale();
  const x = t.hub;
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [items.length]);
  return (
    <div className="grid gap-4">
      <div className="grid max-h-[60svh] gap-3 overflow-y-auto pr-1">
        {items.length === 0 && <p className="py-8 text-center text-muted">{x.messagesEmpty}</p>}
        {items.map((m) => {
          const mine = m.from_admin === mineIsAdmin;
          return (
            <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-[20px] px-4 py-3", mine ? "rounded-br-md bg-[image:var(--grad-primary)] text-white" : "rounded-bl-md bg-surface/90 ring-1 ring-border")}>
                {m.subject && <p className="mb-1 text-sm font-bold">{m.subject}</p>}
                <p className="whitespace-pre-line break-words text-[0.95rem] [overflow-wrap:anywhere]">{m.body}</p>
                <p className={cn("mt-1.5 text-[0.7rem]", mine ? "text-white/75" : "text-muted")}>
                  {m.from_admin ? x.admin : x.you} · {formatDate(m.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!text.trim()) return;
          await onSend(text.trim());
          setText("");
        }}
      >
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          maxLength={5000}
          placeholder={x.write}
          className="min-h-12 w-full flex-1 resize-none rounded-[16px] border border-border-strong bg-surface/80 p-3 text-base focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/12"
        />
        <Button type="submit" disabled={busy || !text.trim()} aria-label={x.send}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          <span className="hidden sm:inline">{x.send}</span>
        </Button>
      </form>
    </div>
  );
}

export default function MyMessages() {
  const { t } = useLocale();
  const x = t.hub;
  const { me } = useRequireAuth();
  const [items, setItems] = useState<Msg[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => supabase().rpc("my_messages").then(({ data }) => setItems((data as Msg[]) ?? [])), []);
  useEffect(() => {
    if (!me) return;
    load();
    const ch = supabase()
      .channel(`msg-${me.userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `user_id=eq.${me.userId}` }, () => load())
      .subscribe();
    return () => {
      supabase().removeChannel(ch);
    };
  }, [me, load]);

  async function send(body: string) {
    setBusy(true);
    const { error } = await supabase().rpc("send_message", { _body: body });
    setBusy(false);
    if (error) toast.error(t.auth.genericError);
    else load();
  }

  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl">{x.messagesTitle}</h1>
        <p className="mt-2 text-muted">{x.messagesSubtitle}</p>
      </Reveal>
      <Card>
        <CardBody>{items === null ? <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-hidden /> : <Thread items={items} mineIsAdmin={false} onSend={send} busy={busy} />}</CardBody>
      </Card>
    </div>
  );
}
