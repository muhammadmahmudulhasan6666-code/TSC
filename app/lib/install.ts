// Installing TSC as an app from the browser. The page's inline script keeps Chrome's offer in window.tscInstall.
import { useEffect, useState } from "react";

type Offer = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    tscInstall?: Offer | null;
  }
}
/** app: opened from its own icon · ready: one tap installs it · iphone / menu: the person does it from the browser's menu. */
export type InstallState = "app" | "ready" | "iphone" | "menu";

const read = (): InstallState =>
  matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone
    ? "app"
    : window.tscInstall
      ? "ready"
      : /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
        ? "iphone"
        : "menu";

export function useInstall() {
  const [state, setState] = useState<InstallState | null>(null);
  useEffect(() => {
    const on = () => setState(read());
    on();
    window.addEventListener("tsc-install", on);
    return () => window.removeEventListener("tsc-install", on);
  }, []);
  async function install() {
    const offer = window.tscInstall;
    if (!offer) return false;
    try { await offer.prompt(); } catch { return false; } // the browser refused: the steps for doing it by hand stay on the page
    const { outcome } = await offer.userChoice;
    window.tscInstall = null; // Chrome allows each offer only once
    setState(read());
    return outcome === "accepted";
  }
  return { state, install };
}
