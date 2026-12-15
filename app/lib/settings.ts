// Public platform settings (admin-editable rows in platform_settings where is_public), cached per page load.
import { useEffect, useState } from "react";
import { SUPABASE_KEY, SUPABASE_URL } from "./supabase";

export interface PublicSettings {
  contact: { email: string; whatsapp: string };
}

const FALLBACK: PublicSettings = { contact: { email: "tsc.mmh.bd@gmail.com", whatsapp: "8801861977995" } };
let cache: Promise<PublicSettings> | null = null;

export function loadPublicSettings(): Promise<PublicSettings> {
  cache ??= fetch(`${SUPABASE_URL}/rest/v1/rpc/get_public_settings`, { method: "POST", headers: { apikey: SUPABASE_KEY, "content-type": "application/json" }, body: "{}" })
    .then((r) => (r.ok ? r.json() : {}))
    .then((obj: Record<string, unknown>) => ({ ...FALLBACK, ...obj }) as PublicSettings)
    .catch(() => FALLBACK);
  return cache;
}

export function usePublicSettings() {
  const [s, setS] = useState<PublicSettings>(FALLBACK);
  useEffect(() => {
    loadPublicSettings().then(setS);
  }, []);
  return s;
}

/** wa.me link to TSC admin with a prefilled, page-aware greeting. */
export const adminWhatsApp = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
