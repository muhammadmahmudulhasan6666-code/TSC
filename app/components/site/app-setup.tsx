import { BellRing, CheckCircle2, Download, EllipsisVertical, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { useInstall } from "~/lib/install";
import { type PushState, pushOn, pushState } from "~/lib/push";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

const HIDE = "tsc-app-later";

/** Two steps: put TSC on the home screen, then let it send notifications. Gone once both are done. */
export function AppSetup({ always = false }: { always?: boolean }) {
  const { locale, t } = useLocale();
  const bn = locale === "bn";
  const { me } = useAuth();
  const { state, install } = useInstall();
  const [push, setPush] = useState<PushState | null>(null);
  const [later, setLater] = useState(true);
  const [added, setAdded] = useState(false);
  useEffect(() => {
    pushState().then(setPush).catch(() => setPush("unsupported"));
    try {
      setLater(Number(localStorage.getItem(HIDE) ?? 0) > Date.now());
    } catch {
      setLater(false);
    }
  }, []);
  if (!state || !push || (!always && later)) return null;
  const installed = state === "app" || added;
  if (!always && installed && (push === "on" || push === "denied" || !me)) return null;

  const row = "flex items-start gap-3 rounded-2xl bg-surface/80 p-4";
  const done = <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />;
  const how: [typeof Share, string][] =
    state === "iphone"
      ? [
          [Share, bn ? "Safari-র নিচে Share বোতামে চাপুন" : "Tap Share at the bottom of Safari"],
          [SquarePlus, bn ? "\"Add to Home Screen\" বাছুন, তারপর Add চাপুন" : "Choose \"Add to Home Screen\", then Add"],
        ]
      : [
          [EllipsisVertical, bn ? "Chrome-এর উপরে ডানে তিন ডট চাপুন" : "Tap the three dots at the top right of Chrome"],
          [Download, bn ? "\"Install app\" বা \"Add to Home screen\" চাপুন" : "Tap \"Install app\" or \"Add to Home screen\""],
        ];
  return (
    <Card tint="rose">
      <CardBody className="grid gap-4">
        <div className="flex items-start gap-4">
          <img src="/brand/icon-192.png" alt="" className="size-14 shrink-0 rounded-2xl shadow-[var(--glow-primary)]" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl">{bn ? "TSC আপনার phone-এ, app হিসেবে" : "TSC on your phone, as an app"}</h2>
            <p className="mt-1 text-muted">{bn ? "এক চাপে খুলবে, আর জরুরি খবর সরাসরি phone-এর উপরে দেখাবে।" : "Opens with one tap and shows important news right on your screen."}</p>
          </div>
          {!always && (
            <button
              type="button"
              aria-label={bn ? "পরে" : "Later"}
              className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-text/8"
              onClick={() => {
                try {
                  localStorage.setItem(HIDE, String(Date.now() + 7 * 864e5));
                } catch {
                  /* ignore */
                }
                setLater(true);
              }}
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
        </div>
        <div className={row}>
          {installed ? done : <Download className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />}
          <div className="grid min-w-0 flex-1 gap-3">
            <p className="font-bold">{installed ? (bn ? "App install করা আছে" : "App installed") : bn ? "১. App install করুন" : "1. Install the app"}</p>
            {!installed && state === "ready" && (
              <Button className="justify-self-start" onClick={() => install().then((ok) => ok && setAdded(true))}>
                <Download aria-hidden />
                {bn ? "এখনই Install করুন" : "Install now"}
              </Button>
            )}
            {!installed && state !== "ready" && (
              <ol className="grid gap-2 text-sm">
                {how.map(([Icon, text]) => (
                  <li key={text} className="flex items-center gap-2">
                    <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                    {text}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
        {me && (
          <div className={row}>
            {push === "on" ? done : <BellRing className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden />}
            <div className="grid min-w-0 flex-1 gap-3">
              <p className="font-bold">{push === "on" ? (bn ? "Notification চালু আছে" : "Notifications are on") : bn ? "২. Notification চালু করুন" : "2. Turn on notifications"}</p>
              {push === "off" && (
                <Button
                  variant={installed || state !== "ready" ? "primary" : "secondary"}
                  className="justify-self-start"
                  onClick={() => pushOn().then((s) => (setPush(s), s === "on" && toast.success(t.notif.pushDone))).catch(() => toast.error(t.auth.genericError))}
                >
                  <BellRing aria-hidden />
                  {bn ? "চালু করুন" : "Turn on"}
                </Button>
              )}
              {push === "denied" && <p className="text-sm text-muted">{t.notif.pushDenied}</p>}
              {(push === "iphone" || push === "unsupported") && <p className="text-sm text-muted">{push === "iphone" ? (bn ? "App install করার পর Home Screen থেকে খুলে এখানে এসে চালু করুন।" : "After installing, open TSC from the Home Screen and turn it on here.") : bn ? "Chrome দিয়ে খুললে চালু করা যাবে।" : "Open TSC in Chrome to turn this on."}</p>}
            </div>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
