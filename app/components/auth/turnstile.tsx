import { useEffect, useRef } from "react";

// Cloudflare Turnstile (bot check) — switched on only when VITE_TURNSTILE_SITE_KEY is set at build time
// and captcha protection is enabled in Supabase Auth with the matching secret. Invisible for most people.
export const TURNSTILE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;

declare global {
  interface Window { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; reset: (id?: string) => void; remove: (id: string) => void } }
}

let loader: Promise<void> | null = null;
function loadScript() {
  loader ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("turnstile"));
    document.head.appendChild(s);
  });
  return loader;
}

/** Renders the widget and reports a fresh token (null when it expires). Renders nothing when not configured. */
export function Turnstile({ onToken, lang }: { onToken: (t: string | null) => void; lang: "bn" | "en" }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!TURNSTILE_KEY || !box.current) return;
    let id: string | undefined;
    loadScript()
      .then(() => {
        if (!box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: TURNSTILE_KEY,
          language: lang === "bn" ? "bn" : "en",
          appearance: "interaction-only",
          callback: (t: string) => onToken(t),
          "expired-callback": () => onToken(null),
          "error-callback": () => onToken(null),
        });
      })
      .catch(() => onToken(null));
    return () => {
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [lang, onToken]);
  if (!TURNSTILE_KEY) return null;
  return <div ref={box} className="flex justify-center" />;
}
