import { BellRing, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { type PushState, pushOff, pushOn, pushState } from "~/lib/push";
import { Card, CardBody } from "~/components/ui/card";

function Switch({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onClick} className={cn("relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-50", on ? "bg-brand" : "bg-text/20")}>
      <span className={cn("absolute top-1 size-6 rounded-full bg-white shadow transition-[left]", on ? "left-7" : "left-1")} />
    </button>
  );
}

/** Where a person wants TSC's news: this device and e-mail. In the app it always arrives. */
export function NotificationSettings() {
  const { t, locale } = useLocale();
  const bn = locale === "bn";
  const [push, setPush] = useState<PushState>("unsupported");
  const [mail, setMail] = useState<{ email: boolean; address: string } | null>(null);
  useEffect(() => {
    pushState().then(setPush).catch(() => {});
    call<{ email: boolean; address: string }>("my_notification_prefs").then(setMail).catch(() => {});
  }, []);
  async function togglePush() {
    try {
      const now = push === "on" ? await pushOff() : await pushOn();
      setPush(now);
      if (now !== "denied") toast.success(now === "on" ? t.notif.pushDone : t.notif.pushStopped);
    } catch {
      toast.error(t.auth.genericError);
    }
  }
  const row = "flex items-center gap-3";
  return (
    <Card tint="mint">
      <CardBody className="grid gap-5">
        <div className={row}>
          <BellRing className="size-6 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{bn ? "এই device-এ notification" : "Notifications on this device"}</p>
            <p className="text-sm text-muted">{push === "denied" ? t.notif.pushDenied : push === "iphone" ? t.notif.pushIphone : push === "unsupported" ? (bn ? "এই browser-এ চলে না। Chrome দিয়ে খুলে দেখুন।" : "This browser does not support it. Try Chrome.") : bn ? "TSC বন্ধ থাকলেও জরুরি খবর সাথে সাথে পাবেন।" : "Get important news at once, even when TSC is closed."}</p>
          </div>
          <Switch on={push === "on"} disabled={push !== "on" && push !== "off"} label={bn ? "এই device-এ notification" : "Notifications on this device"} onClick={togglePush} />
        </div>
        <div className={row}>
          <Mail className="size-6 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-bold">Email</p>
            <p className="text-sm text-muted [overflow-wrap:anywhere]">{mail?.address}</p>
          </div>
          <Switch on={!!mail?.email} disabled={!mail} label="Email" onClick={() => mail && call("set_notification_prefs", { _email: !mail.email }).then(() => (setMail({ ...mail, email: !mail.email }), toast.success(t.account.saved))).catch(() => toast.error(t.auth.genericError))} />
        </div>
      </CardBody>
    </Card>
  );
}
