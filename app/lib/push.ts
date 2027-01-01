// Notifications on this device while TSC is closed (Web Push). The push is only a wake-up call; public/sw.js fetches the text.
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { call } from "./backend";

// Public half of the VAPID_KEY secret of workers/core. Changing it switches notifications off for everyone until they turn them on again.
const KEY = (import.meta.env.VITE_VAPID_PUBLIC as string | undefined) ?? "BDbqfSN2iFmwXKz8sXIXPL2QcIms6NDDF0bAiEzukzMR9GnjnJ3U6magCS2T5eZS1EaKOjTlqEYJ3sLdBE3Kppc";
/** quiet: the browser hid its question behind a small icon in the address bar and is still waiting for an answer. */
export type PushState = "off" | "on" | "denied" | "quiet" | "iphone" | "unsupported";

class Slow extends Error {}
const within = <T,>(p: Promise<T>, ms: number, why: string) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Slow(why)), ms))]);
/** The worker is normally registered when the page loads; if that failed or was cleared, do it now instead of waiting for ever. */
async function worker() {
  const reg = (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
  if (!reg.active) await within(navigator.serviceWorker.ready, 30e3, "worker");
  return reg;
}
const current = async () => (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();

/** The address our server was last told on this page. A browser can be subscribed while the server does not know it. */
let told = "";
async function tell(endpoint: string) {
  if (told === endpoint) return;
  await call("push_on", { _endpoint: endpoint });
  told = endpoint;
}

export async function pushState(): Promise<PushState> {
  if (!KEY) return "unsupported";
  if (!("PushManager" in window) || !("serviceWorker" in navigator)) return /iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = await current();
  if (sub) tell(sub.endpoint).catch(() => {}); // not signed in, or offline: tried again on the next page
  return sub ? "on" : "off";
}

/** One request at a time: if it outlives our patience it still finishes, and the next press picks it up. */
let asking: Promise<void> | null = null;
async function subscribe() {
  const reg = await worker(), raw = Uint8Array.from(atob(KEY.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const ask = () => reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  // A subscription made with an older key has to go first.
  const sub = await ask().catch(async (e) => {
    const old = await reg.pushManager.getSubscription();
    if (!old) throw e;
    await old.unsubscribe();
    return ask();
  });
  await tell(sub.endpoint);
}
export async function pushOn(): Promise<PushState> {
  const said = await within(Notification.requestPermission(), 12e3, "quiet").catch(() => "quiet" as const);
  // "default" means the question was closed or never shown: it can be asked again.
  if (said === "quiet" || said === "default") return "quiet";
  if (said !== "granted") return "denied";
  // A browser's first registration with its push service took over 30 seconds in Chrome on a desktop.
  asking ??= subscribe().finally(() => void (asking = null));
  await within(asking, 90e3, "push service");
  return "on";
}
/** Also runs at sign-out, so the next person on this device does not get someone else's notifications. */
export async function pushOff(): Promise<PushState> {
  const sub = await current();
  told = "";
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
  const [slow, setSlow] = useState(false);
  const working = useRef(false);
  useEffect(() => {
    if (!active) return;
    const look = () => !working.current && pushState().then(setState, () => setState("unsupported"));
    look();
    // Coming back from the browser's settings.
    const back = () => document.visibilityState === "visible" && look();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [active]);
  const n = t.notif;
  const help = busy && slow ? n.pushWait : state === "denied" ? n.pushDenied : state === "quiet" ? n.pushQuiet : state === "iphone" ? n.pushIphone : state === "unsupported" ? n.pushUnsupported : null;
  const toggle = useCallback(async () => {
    setBusy((working.current = true));
    const wait = setTimeout(() => setSlow(true), 3e3);
    try {
      const now = state === "on" ? await pushOff() : await pushOn();
      setState(now);
      if (now === "on") toast.success(n.pushDone);
      else if (now === "off") toast.success(n.pushStopped);
      else toast.warning(now === "quiet" ? n.pushQuiet : n.pushDenied, { duration: 12e3 });
    } catch (e) {
      console.error("push", e);
      toast.error(e instanceof Slow ? n.pushSlow : n.pushFailed, { description: e instanceof Slow ? undefined : String((e as Error)?.message ?? e), duration: 15e3 });
    } finally {
      clearTimeout(wait);
      setSlow(false);
      setBusy((working.current = false));
    }
  }, [state, n]);
  return { state, busy, toggle, help };
}
