// Public platform settings (admin-editable rows in platform_settings where is_public), cached per page load.
import { useEffect, useState } from "react";
import { call } from "./backend";

export interface PublicSettings {
  contact: { email: string; whatsapp: string };
  maintenance_mode?: { on: boolean; message: string };
}

const FALLBACK: PublicSettings = { contact: { email: "tsc.mmh.bd@gmail.com", whatsapp: "8801861977995" } };
let cache: Promise<PublicSettings> | null = null;

export function loadPublicSettings(): Promise<PublicSettings> {
  cache ??= call<Record<string, unknown>>("get_public_settings")
    .then((obj) => ({ ...FALLBACK, ...obj }) as PublicSettings)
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
