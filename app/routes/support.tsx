import { BookOpenCheck, CheckCircle2, Headphones, Loader2, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Route } from "./+types/support";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { pageMeta } from "~/lib/seo";
import { SUPABASE_KEY, SUPABASE_URL, supabase } from "~/lib/supabase";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { TextField } from "~/components/auth/parts";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { Reveal } from "~/components/fx/reveal";

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "1-Click Support ও জ্ঞান পিপাসা — TSC", description: "কী দরকার জানান — TSC team নিজে call করবে। নির্দিষ্ট topic-এর নোট দরকার হলে জ্ঞান পিপাসায় request করুন।" },
    en: { title: "1-Click Support & knowledge requests — TSC", description: "Tell us what you need and the TSC team will call you. Need notes on a topic? Send a knowledge request." },
  });

/** Works logged out too (plain REST call with the public key). */
export async function submitSupport(kind: "callback" | "contact" | "knowledge", p: Record<string, unknown>, signedIn: boolean) {
  if (signedIn) {
    const { error } = await supabase().rpc("submit_support_request", { _kind: kind, _p: p });
    if (error) throw error;
    return;
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_support_request`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "content-type": "application/json" },
    body: JSON.stringify({ _kind: kind, _p: p }),
  });
  if (!res.ok) throw new Error(String(res.status));
}

export default function Support() {
  const { t } = useLocale();
  const x = t.mod;
  const L = useOptions();
  const { me } = useAuth();
  const [kind, setKind] = useState<"callback" | "knowledge">("callback");
  const [who, setWho] = useState<string>();
  const [needs, setNeeds] = useState<string[]>([]);
  const [p, setP] = useState({ name: me?.fullName ?? "", phone: "", email: me?.email ?? "", subject: "", message: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function send() {
    if (!p.phone.trim() && !p.email.trim()) return toast.error(x.phone);
    setBusy(true);
    try {
      await submitSupport(kind, { ...p, role: who, details: { needs } }, !!me);
      setDone(true);
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="container-page grid min-h-[60svh] max-w-lg place-items-center">
        <Card tint="mint" className="w-full">
          <CardBody className="grid justify-items-center gap-3 py-10 text-center">
            <CheckCircle2 className="size-12 text-brand" aria-hidden />
            <p className="text-xl font-bold">{x.sentThanks}</p>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-28 pt-10 sm:pt-14 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="flex items-center gap-3 text-4xl">
          {kind === "callback" ? <Headphones className="size-9 text-primary" aria-hidden /> : <BookOpenCheck className="size-9 text-violet" aria-hidden />}
          {kind === "callback" ? x.supportTitle : x.knowledgeTitle}
        </h1>
        <p className="mt-2 text-lg text-muted">{kind === "callback" ? x.supportSubtitle : x.knowledgeBody}</p>
      </Reveal>
      <div className="flex gap-2">
        <Button size="sm" variant={kind === "callback" ? "primary" : "secondary"} onClick={() => setKind("callback")}>
          {x.supportTitle}
        </Button>
        <Button size="sm" variant={kind === "knowledge" ? "primary" : "secondary"} onClick={() => setKind("knowledge")}>
          {x.knowledgeTitle}
        </Button>
      </div>
      <Card>
        <CardBody className="grid gap-5">
          <Field label={x.supportWho}>
            <Chips options={L(x.supportWhos)} value={who} onChange={setWho} />
          </Field>
          {kind === "callback" ? (
            <Field label={x.supportNeeds}>
              <Chips multi options={L(x.supportNeedList)} value={needs} onChange={setNeeds} />
            </Field>
          ) : (
            <TextField label={x.topic} value={p.subject} onChange={(e) => setP({ ...p, subject: e.target.value })} placeholder="HSC Physics — Vector" />
          )}
          <Field label={x.details}>
            <textarea rows={3} maxLength={3000} value={p.message} onChange={(e) => setP({ ...p, message: e.target.value })} className="w-full rounded-[14px] border border-border-strong bg-surface/80 p-3" />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <TextField label={x.name} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
            <TextField label={x.phone} inputMode="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
            <TextField label={x.email} type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} />
          </div>
          <Button size="lg" onClick={send} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
            {x.send}
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
