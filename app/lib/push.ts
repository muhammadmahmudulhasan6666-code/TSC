// Notifications on this device while TSC is closed (Web Push). The push is only a wake-up call; public/sw.js fetches the text.
import { call } from "./backend";

// Public half of the VAPID_KEY secret of workers/core. Changing it switches notifications off for everyone until they turn them on again.
const KEY = (import.meta.env.VITE_VAPID_PUBLIC as string | undefined) ?? "BDbqfSN2iFmwXKz8sXIXPL2QcIms6NDDF0bAiEzukzMR9GnjnJ3U6magCS2T5eZS1EaKOjTlqEYJ3sLdBE3Kppc";
export type PushState = "off" | "on" | "denied" | "iphone" | "unsupported";

export async function pushState(): Promise<PushState> {
  if (!KEY) return "unsupported";
  if (!("PushManager" in window) || !("serviceWorker" in navigator)) return /iPhone|iPad/.test(navigator.userAgent) ? "iphone" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  return sub ? "on" : "off";
}
export async function pushOn(): Promise<PushState> {
  if ((await Notification.requestPermission()) !== "granted") return "denied";
  const reg = await navigator.serviceWorker.ready;
  const raw = Uint8Array.from(atob(KEY!.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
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
