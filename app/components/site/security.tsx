import { KeyRound, Loader2, LogOut, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PasswordField, TextField } from "~/components/auth/parts";
import { LogOutButton } from "~/components/site/account-menu";
import { Button } from "~/components/ui/button";
import { codeError, securityText } from "~/content/security";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { auth } from "~/lib/backend";
import { formatDate } from "~/lib/format";

interface Access { admin: boolean; two_step: boolean; first_password: boolean; devices: { id: string; device: string | null; at: string; here: boolean }[] }

/** Password, the devices that are signed in and, for admins, the second login step. */
export function Security() {
  const { t, locale } = useLocale();
  const x = securityText(locale), a = t.account;
  const { me } = useAuth();
  const [d, setD] = useState<Access | null>(null);
  const [old, setOld] = useState(""), [pw, setPw] = useState(""), [busy, setBusy] = useState("");
  const [asking, setAsking] = useState(false), [code, setCode] = useState("");
  const load = (out?: string) => auth.devices(out).then((r) => (r.error ? void (out && toast.error(codeError(locale, r.error.code))) : (setD(r.data as Access), out ? void toast.success(x.outDone) : undefined)));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function change(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return void toast.error(a.passwordHint);
    setBusy("pw");
    const { error } = await auth.changePassword(pw, old);
    setBusy("");
    if (error) return void toast.error(error.code === "wrong_old_password" ? x.wrongOld : error.code === "weak_password" ? a.passwordHint : codeError(locale, error.code));
    setPw("");
    setOld("");
    toast.success(a.passwordChanged);
    load();
  }
  async function step(typed?: string) {
    setBusy("step");
    const on = !d!.two_step, { error } = await auth.twoStep(on, typed);
    setBusy("");
    if (error) return void toast.error(codeError(locale, error.code));
    setCode("");
    setAsking(!typed);
    if (!typed) return;
    toast.success(on ? x.nowOn : x.nowOff);
    load();
  }
  const others = d?.devices.filter((s) => !s.here) ?? [];
  return (
    <div id="security" className="grid scroll-mt-28 gap-7">
      <form onSubmit={change} className="grid gap-4">
        <TextField label={a.email} type="email" autoComplete="username" value={me?.email ?? ""} readOnly disabled />
        {d?.first_password ? null : <PasswordField label={x.old} value={old} onChange={(e) => setOld(e.target.value)} autoComplete="current-password" />}
        <PasswordField label={x.fresh} value={pw} onChange={(e) => setPw(e.target.value)} showMeter autoComplete="new-password" />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="secondary" disabled={!!busy || !pw || !(old || d?.first_password)}>
            {busy === "pw" ? <Loader2 className="animate-spin" aria-hidden /> : <KeyRound aria-hidden />}
            {a.changePassword}
          </Button>
          <LogOutButton className="w-auto" />
        </div>
      </form>

      {d ? (
        <div className="grid gap-3">
          <h3 className="flex items-center gap-2 text-lg"><MonitorSmartphone className="size-5 text-primary" aria-hidden />{x.devices}</h3>
          <ul className="grid gap-2">
            {d.devices.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-surface/70 p-3">
                <div className="min-w-0">
                  <p className="font-bold">{s.device ?? x.unknown}</p>
                  <p className="text-sm text-muted">{x.since} {formatDate(s.at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
                </div>
                {s.here ? <span className="rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand">{x.here}</span> : (
                  <Button size="sm" variant="ghost" onClick={() => load(s.id)} aria-label={`${x.out}: ${s.device ?? x.unknown}`}><LogOut aria-hidden />{x.out}</Button>
                )}
              </li>
            ))}
          </ul>
          {others.length > 1 ? <Button variant="secondary" className="justify-self-start" onClick={() => load("all")}><LogOut aria-hidden />{x.outAll}</Button> : others.length ? null : <p className="text-sm text-muted">{x.only}</p>}
        </div>
      ) : null}

      {d?.admin ? (
        <div className="grid gap-3 rounded-2xl border border-brand/25 bg-brand-soft/50 p-4">
          <h3 className="flex flex-wrap items-center gap-2 text-lg"><ShieldCheck className="size-5 text-brand" aria-hidden />{x.step}{d.two_step ? <span className="rounded-full bg-brand px-3 py-0.5 text-sm font-bold text-white">{x.on}</span> : null}</h3>
          <p className="text-sm leading-relaxed">{x.stepBody}</p>
          {asking ? (
            <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); step(code); }}>
              <p className="text-sm font-bold text-brand" role="status">{x.sent}</p>
              <TextField label={x.code} inputMode="numeric" autoComplete="one-time-code" maxLength={8} autoFocus value={code} onChange={(e) => setCode(e.target.value)} />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={!!busy || code.trim().length < 6}>{x.confirm}</Button>
                <Button type="button" variant="ghost" onClick={() => setAsking(false)}>{x.cancel}</Button>
              </div>
            </form>
          ) : (
            <Button className="justify-self-start" variant={d.two_step ? "secondary" : "primary"} disabled={!!busy} onClick={() => step()}>
              {busy === "step" ? <Loader2 className="animate-spin" aria-hidden /> : <ShieldCheck aria-hidden />}
              {d.two_step ? x.turnOff : x.turnOn}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
