// Notifications on this device while TSC is closed (Web Push). The push is only a wake-up call; public/sw.js fetches the text.
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { call } from "./backend";

// Public half of the VAPID_KEY secret of workers/core. Changing it switches notifications off for everyone until they turn them on again.
const KEY = (import.meta.env.VITE_VAPID_PUBLIC as string | undefined) ?? "BDbqfSN2iFmwXKz8sXIXPL2QcIms6NDDF0bAiEzukzMR9GnjnJ3U6magCS2T5eZS1EaKOjTlqEYJ3sLdBE3Kppc";
/** quiet: the browser hid its question behind a small icon in the address bar and is still waiting for an answer. */
export type PushState = "off" | "on" | "denied" | "quiet" | "iphone" | "unsupported";

const within = <T,>(p: Promise<T>, ms: number, why: string) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error(why)), ms))]);
/** The worker is normally registered when the page loads; if that failed or was cleared, do it now instead of waiting for ever. */
async function worker() {
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  if (!reg.active) await within(navigator.serviceWorker.ready, 15e3, "worker");
  return reg;
}

export async function pushState(): Promise<PushState> {
  if (!KEY) return "unsupported";
  if (!("PushManager" in window) || !("serviceWorker" in navigator)) return /iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  return sub ? "on" : "off";
}
export async function pushOn(): Promise<PushState> {
  const said = await within(Notification.requestPermission(), 12e3, "quiet").catch(() => "quiet" as const);
  // "default" means the question was closed or never shown: it can be asked again.
  if (said === "quiet" || said === "default") return "quiet";
  if (said !== "granted") return "denied";
  const reg = await worker();
  const raw = Uint8Array.from(atob(KEY!.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const ask = () => within(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw }), 20e3, "push service");
  // A subscription made with an older key has to go first.
  const sub = await ask().catch(async (e) => {
    const old = await reg.pushManager.getSubscription();
    if (!old) throw e;
    await old.unsubscribe();
    return ask();
  });
  await call("push_on", { _endpoint: sub.endpoint });
  return "on";
}
/** Also runs at sign-out, so the next person on this device does not get someone else's notifications. */
export async function pushOff(): Promise<PushState> {
  const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
  if (sub) {
    await call("push_off", { _endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe();
  }
  return "off";
}

/** The switch every screen shares: its state, whether it is working, and words for whatever happened. */
export function usePush(active = true) {
  const { t } = useLocale();
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!active) return;
    const look = () => pushState().then(setState, () => setState("unsupported"));
    look();
    // Coming back from the browser's settings.
    const back = () => document.visibilityState === "visible" && look();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [active]);
  const n = t.notif;
  const help = state === "denied" ? n.pushDenied : state === "quiet" ? n.pushQuiet : state === "iphone" ? n.pushIphone : state === "unsupported" ? n.pushUnsupported : null;
  const toggle = useCallback(async () => {
    setBusy(true);
    try {
      const now = state === "on" ? await pushOff() : await pushOn();
      setState(now);
      if (now === "on") toast.success(n.pushDone);
      else if (now === "off") toast.success(n.pushStopped);
      else toast.warning(now === "quiet" ? n.pushQuiet : n.pushDenied, { duration: 12e3 });
    } catch (e) {
      console.error("push", e);
      toast.error(n.pushFailed, { duration: 12e3 });
    } finally {
      setBusy(false);
    }
  }, [state, n]);
  return { state, busy, toggle, help };
}
