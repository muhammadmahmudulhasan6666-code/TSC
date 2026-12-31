import { BellRing, Mail } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { usePush } from "~/lib/push";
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
  const push = usePush();
  const [mail, setMail] = useState<{ email: boolean; address: string } | null>(null);
  useEffect(() => {
    call<{ email: boolean; address: string }>("my_notification_prefs").then(setMail).catch(() => {});
  }, []);
  const row = "flex items-center gap-3";
  return (
    <Card tint="mint">
      <CardBody className="grid gap-5">
        <div className={row}>
          <BellRing className="size-6 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{bn ? "এই device-এ notification" : "Notifications on this device"}</p>
            <p className="text-sm text-muted">{push.help ?? (bn ? "TSC বন্ধ থাকলেও জরুরি খবর এখানে দেখাবে।" : "Important news shows here even when TSC is closed.")}</p>
          </div>
          <Switch on={push.state === "on"} disabled={push.busy || !push.state || push.state === "iphone" || push.state === "unsupported"} label={bn ? "এই device-এ notification" : "Notifications on this device"} onClick={push.toggle} />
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
