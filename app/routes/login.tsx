import { HeartHandshake, KeyRound, LogIn, MailCheck, MessageCircle, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { useLocale } from "~/i18n";
import { authErrorKey, isAdminRole, useAuth } from "~/lib/auth";
import { suggestEmail } from "~/lib/email-hint";
import { adminWhatsApp, usePublicSettings } from "~/lib/settings";
import { Button } from "~/components/ui/button";
import { AuthShell, FormError, PasswordField, TextField } from "~/components/auth/parts";
import { auth } from "~/lib/backend";
import { codeError, securityText } from "~/content/security";

export const meta = () => [{ title: "Log in | TSC" }, { name: "robots", content: "noindex" }];

export default function Login() {
  const { t, href, locale } = useLocale();
  const a = t.auth;
  const { me, refresh } = useAuth();
  const { contact } = usePublicSettings();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get("next");
  const [email, setEmail] = useState(params.get("email") ?? "");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [resetState, setResetState] = useState<"idle" | "sending" | "sent">("idle");
  const [step, setStep] = useState(false);
  const [code, setCode] = useState("");
  const s = securityText(locale);
  const hint = suggestEmail(email);
  const cleanEmail = email.trim().toLowerCase();

  // Already logged in (or just logged in): go where they were headed.
  useEffect(() => {
    if (me) navigate(next && /^\/(?![\/\\])/.test(next) ? next : href(isAdminRole(me) ? "/admin" : "/dashboard"), { replace: true });
  }, [me, next, navigate, href]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error: err } = await auth.login(cleanEmail, password);
    if (err) {
      setBusy(false);
      if (err.code === "code_not_sent") return setError(codeError(locale, err.code));
      const key = authErrorKey(err);
      if (key === "invalidCredentials") setFailures((f) => f + 1);
      return setError(a[key] ?? a.genericError);
    }
    if ((data as { code?: boolean } | null)?.code) {
      setBusy(false);
      setCode("");
      return setStep(true);
    }
    await refresh();
    setBusy(false);
  }
  async function onCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await auth.loginCode(code);
    if (err) {
      setBusy(false);
      return setError(codeError(locale, err.code));
    }
    await refresh();
    setBusy(false);
  }

  async function sendReset() {
    setResetState("sending");
    const { error: err } = await auth.sendReset(cleanEmail, locale);
    // Never reveal whether the account exists: only rate limits surface as errors.
    if (err && authErrorKey(err) === "rateLimited") {
      setResetState("idle");
      return setError(a.rateLimited);
    }
    setResetState("sent");
  }

  if (step)
    return (
      <AuthShell title={s.codeTitle} subtitle={s.sent}>
        <form onSubmit={onCode} className="grid gap-4">
          <TextField label={s.code} inputMode="numeric" autoComplete="one-time-code" maxLength={8} autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
          <FormError>{error}</FormError>
          <Button type="submit" size="lg" block disabled={busy || code.trim().length < 6}>
            <LogIn aria-hidden />
            {s.enter}
          </Button>
          <Button type="button" variant="ghost" block onClick={() => (setStep(false), setError(null))}>{s.back}</Button>
        </form>
      </AuthShell>
    );

  return (
    <AuthShell
      title={a.loginTitle}
      subtitle={a.loginSubtitle}
      footer={
        <>
          {a.noAccount}{" "}
          <Link to={`${href("/register")}${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-primary hover:underline">
            {a.createAccount}
          </Link>
        </>
      }
    >
      {/* Reassurance for members of the old site: same account, same password. */}
      <div className="mb-5 rounded-2xl border border-brand/25 bg-brand-soft/60 p-4 text-sm">
        <p className="flex items-center gap-2 font-bold text-brand">
          <HeartHandshake className="size-4 shrink-0" aria-hidden />
          {a.oldMemberTitle}
        </p>
        <p className="mt-1.5 leading-relaxed text-text/80">{a.oldMemberBody}</p>
        <Link to={href("/forgot-password") + (cleanEmail ? `?email=${encodeURIComponent(cleanEmail)}` : "")} className="mt-1 inline-flex min-h-10 items-center gap-1.5 font-bold text-primary hover:underline">
          <KeyRound className="size-4" aria-hidden />
          {a.oldMemberForgot}
        </Link>
      </div>

      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <div className="grid gap-1.5">
          <TextField label={a.email} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          {hint && (
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted" role="status">
              <Sparkles className="size-4 text-gold" aria-hidden />
              {a.didYouMean} <b className="text-text">{hint}</b>?
              <button type="button" className="font-bold text-primary hover:underline" onClick={() => setEmail(hint)}>
                {a.useThis}
              </button>
            </p>
          )}
        </div>
        <PasswordField label={a.password} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <div className="-mt-1 text-right">
          <Link to={href("/forgot-password") + (cleanEmail ? `?email=${encodeURIComponent(cleanEmail)}` : "")} className="inline-flex min-h-10 items-center text-sm font-bold text-primary hover:underline">
            {a.forgot}
          </Link>
        </div>
        <FormError>{error}</FormError>
        <Button type="submit" size="lg" block disabled={busy || !email || !password}>
          <LogIn aria-hidden />
          {busy ? a.loggingIn : a.loginCta}
        </Button>
      </form>

      {/* After a wrong email/password: the three ways back in, right where they are. */}
      {failures > 0 && (
        <div className="mt-5 grid gap-3 rounded-2xl border border-border bg-surface/70 p-4 text-sm" aria-live="polite">
          <p className="font-bold">{a.helpTitle}</p>
          <p className="text-muted">1. {a.helpEmail}</p>
          <div className="grid gap-2">
            <p className="text-muted">2. {a.helpReset} {cleanEmail && <b className="text-text">{cleanEmail}</b>}</p>
            {resetState === "sent" ? (
              <p className="flex items-start gap-2 rounded-xl bg-brand-soft p-3 font-semibold text-brand">
                <MailCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                {a.helpResetSent}
              </p>
            ) : (
              <Button type="button" variant="secondary" block disabled={!cleanEmail.includes("@") || resetState === "sending"} onClick={sendReset}>
                <KeyRound aria-hidden />
                {resetState === "sending" ? a.sending : a.helpResetCta}
              </Button>
            )}
          </div>
          <div className="grid gap-2">
            <p className="text-muted">3. {a.helpWhatsApp}</p>
            <a href={adminWhatsApp(contact.whatsapp, a.helpWhatsAppText + cleanEmail)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 font-bold text-white">
              <MessageCircle className="size-4" aria-hidden />
              {a.helpWhatsAppCta}
            </a>
          </div>
        </div>
      )}
    </AuthShell>
  );
}
