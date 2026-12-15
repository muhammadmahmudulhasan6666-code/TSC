import { useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { useLocale } from "~/i18n";

export const meta = () => [{ title: "TSC" }, { name: "robots", content: "noindex" }];

/** /r/:code — remembers who invited the visitor, then sends them to sign up. */
export default function ReferralRedirect() {
  const { code = "" } = useParams();
  const { href } = useLocale();
  const navigate = useNavigate();
  useEffect(() => {
    try {
      localStorage.setItem("tsc-ref", code.toUpperCase());
    } catch {
      /* ignore */
    }
    navigate(href("/register"), { replace: true });
  }, [code, href, navigate]);
  return <div className="min-h-[60svh]" aria-busy="true" />;
}

/** Called once after sign-in: attaches the remembered referral code to a brand-new account. */
export async function claimStoredReferral(rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<unknown>) {
  try {
    const code = localStorage.getItem("tsc-ref");
    if (!code) return;
    localStorage.removeItem("tsc-ref");
    await rpc("claim_referral", { _code: code });
  } catch {
    /* ignore */
  }
}
