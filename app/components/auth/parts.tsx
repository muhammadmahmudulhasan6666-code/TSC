import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { passwordStrength } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { Logo } from "~/components/site/brand";

/** Centered glass card on the aurora backdrop, with a soft crimson glow behind it. */
export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  const { href } = useLocale();
  return (
    <section className="container-page grid min-h-[calc(100svh-88px)] place-items-center py-10">
      <div className="rise relative w-full max-w-[440px]">
        <div aria-hidden className="absolute -inset-10 -z-10 rounded-[48px] bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--primary-2)_22%,transparent),transparent)] blur-2xl" />
        <div className="glass glass-strong rounded-[28px] p-6 shadow-[var(--shadow-lift)] sm:p-8">
          <div className="relative">
            <Link to={href("/")} className="mx-auto mb-5 block w-fit" aria-label="TSC">
              <span className="logo-ring">
                <Logo size={52} className="shadow-none" />
              </span>
            </Link>
            <h1 className="text-center text-3xl">{title}</h1>
            {subtitle && <p className="mx-auto mt-2 max-w-sm text-center text-muted">{subtitle}</p>}
            <div className="mt-7">{children}</div>
          </div>
        </div>
        {footer && <div className="mt-6 text-center text-muted">{footer}</div>}
      </div>
    </section>
  );
}

const inputCls =
  "h-12 w-full rounded-[14px] border border-border-strong bg-surface/80 px-4 text-base text-text placeholder:text-muted/60 transition-[border-color,box-shadow] focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/12";

export function TextField({ label, error, className, ...props }: React.ComponentProps<"input"> & { label: string; error?: string }) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input id={id} aria-invalid={error ? true : undefined} className={cn(inputCls, error && "border-danger", className)} {...props} />
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}

export function PasswordField({ label, showMeter, hint, ...props }: React.ComponentProps<"input"> & { label: string; showMeter?: boolean; hint?: string }) {
  const { t } = useLocale();
  const id = useId();
  const [visible, setVisible] = useState(false);
  const value = String(props.value ?? "");
  const score = passwordStrength(value);
  const colors = ["bg-danger", "bg-danger", "bg-warning", "bg-brand", "bg-brand"];
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <div className="relative">
        <input id={id} type={visible ? "text" : "password"} className={cn(inputCls, "pr-12")} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? t.auth.hidePassword : t.auth.showPassword}
          className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-full text-muted hover:bg-text/5 hover:text-text"
        >
          {visible ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
        </button>
      </div>
      {showMeter && (
        <div aria-live="polite">
          <div className="mt-1 grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={cn("h-1.5 rounded-full transition-colors duration-300", value && score >= i ? colors[score] : "bg-text/10")} />
            ))}
          </div>
          <p className="mt-1.5 text-xs text-muted">{value ? t.auth.strength[score] : hint}</p>
        </div>
      )}
    </div>
  );
}

export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-2xl border border-danger/25 bg-danger/8 px-4 py-3 text-sm text-danger">
      {children}
    </p>
  );
}

/** Mask an email for display: ma•••••@gmail.com */
export const maskEmail = (e: string) => e.replace(/^(.{2})[^@]*(@.*)$/, (_, a, b) => `${a}•••••${b}`);
