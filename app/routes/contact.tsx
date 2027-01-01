import { CheckCircle2, Loader2, Mail, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Route } from "./+types/contact";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { pageMeta } from "~/lib/seo";
import { adminWhatsApp, usePublicSettings } from "~/lib/settings";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { TextField } from "~/components/auth/parts";
import { Reveal } from "~/components/fx/reveal";
import { submitSupport } from "./support";

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "যোগাযোগ | TSC", description: "TSC-র সাথে যোগাযোগ করুন। WhatsApp, email বা নিচের form।" },
    en: { title: "Contact | TSC", description: "Get in touch with TSC, WhatsApp, email or the form below." },
  });

export default function Contact() {
  const { t, locale } = useLocale();
  const x = t.mod;
  const { me } = useAuth();
  const { contact } = usePublicSettings();
  const [p, setP] = useState({ name: me?.fullName ?? "", email: me?.email ?? "", phone: "", subject: "", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (p.website) return setDone(true); // honeypot: bots fill hidden fields
    if (!p.message.trim() || (!p.email.trim() && !p.phone.trim())) return toast.error(!p.message.trim() ? (locale === "bn" ? "কী জানতে চান, এক লাইনে লিখুন।" : "Please write your message.") : locale === "bn" ? "Email বা mobile নম্বর, যেকোনো একটা দিন, নইলে উত্তর পাঠাতে পারব না।" : "Please give an e-mail or a mobile number so that we can reply.");
    setBusy(true);
    try {
      await submitSupport("contact", { name: p.name, email: p.email, phone: p.phone, subject: p.subject, message: p.message });
      setDone(true);
    } catch {
      toast.error(t.auth.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-6 pb-24 pt-10 sm:pt-16 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-4xl sm:text-5xl">{t.site.contact}</h1>
        <p className="mt-3 text-lg text-muted">{locale === "bn" ? "প্রশ্ন, পরামর্শ বা অভিযোগ, আমরা শুনছি।" : "Questions, ideas or complaints, we're listening."}</p>
      </Reveal>
      <div className="grid gap-3 sm:grid-cols-2">
        <a href={adminWhatsApp(contact.whatsapp, t.site.whatsappGreeting)} target="_blank" rel="noreferrer" className="glass flex items-center gap-3 rounded-[22px] p-5 hover:bg-surface">
          <MessageCircle className="size-8 text-[#25D366]" aria-hidden />
          <span>
            <b className="block">WhatsApp</b>
            <span className="tabular text-sm text-muted">+{contact.whatsapp}</span>
          </span>
        </a>
        <a href={`mailto:${contact.email}`} className="glass flex items-center gap-3 rounded-[22px] p-5 hover:bg-surface">
          <Mail className="size-8 text-primary" aria-hidden />
          <span>
            <b className="block">Email</b>
            <span className="text-sm text-muted">{contact.email}</span>
          </span>
        </a>
      </div>
      {done ? (
        <Card tint="mint">
          <CardBody className="grid justify-items-center gap-3 py-10 text-center">
            <CheckCircle2 className="size-12 text-brand" aria-hidden />
            <p className="text-xl font-bold">{x.sentThanks}</p>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardBody>
            <form onSubmit={send} className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <TextField label={x.name} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
                <TextField label={x.email} type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} />
                <TextField label={x.phone} inputMode="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} />
              </div>
              <TextField label={x.topic} value={p.subject} onChange={(e) => setP({ ...p, subject: e.target.value })} />
              <label className="grid gap-1.5 text-sm font-bold">
                {x.details}
                <textarea rows={5} maxLength={3000} value={p.message} onChange={(e) => setP({ ...p, message: e.target.value })} className="rounded-[14px] border border-border-strong bg-surface/80 p-3 font-normal" />
              </label>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" value={p.website} onChange={(e) => setP({ ...p, website: e.target.value })} className="hidden" aria-hidden />
              <Button size="lg" type="submit" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
                {x.send}
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
