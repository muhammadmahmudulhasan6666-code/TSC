import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, Spinner, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Settings: TSC Admin" }, { name: "robots", content: "noindex" }];

interface Price {
  code: string;
  name_bn: string;
  name_en: string;
  price_bdt: number;
  is_active: boolean;
}

type Values = Record<string, unknown>;
type Input = [name: string, bn: string, en: string, kind: "text" | "number" | "switch" | "area", min?: number, max?: number];
/** Every setting an admin can change. `alert` asks once more before saving. */
const FORMS: { key: string; bn: string; en: string; inputs: Input[]; alert?: [string, string] }[] = [
  { key: "maintenance_mode", bn: "Site সাময়িক বন্ধ", en: "Pause the site", alert: ["Admin ছাড়া সবার জন্য site-এর অবস্থা বদলাবে। নিশ্চিত?", "This changes the site for everyone but admins. Continue?"], inputs: [["on", "বন্ধ রাখো (admin-রা ঢুকতে পারবেন)", "Paused (admins can still use it)", "switch"], ["message", "সবাই যা দেখবেন", "What visitors read", "area"]] },
  { key: "registration", bn: "নতুন account", en: "New accounts", inputs: [["student", "Student যোগ দিতে পারবেন", "Students can sign up", "switch"], ["teacher", "Teacher যোগ দিতে পারবেন", "Teachers can sign up", "switch"]] },
  { key: "notifications", bn: "Email", en: "E-mail", inputs: [["email", "Notification-এর email পাঠাও", "Send notification e-mail", "switch"], ["daily_limit", "দিনে সর্বোচ্চ কতটা (free plan-এ ৯৫)", "Most per day (95 on the free plan)", "number", 1, 95]] },
  { key: "contact", bn: "যোগাযোগ", en: "Contact", inputs: [["whatsapp", "WhatsApp নম্বর (880 দিয়ে শুরু)", "WhatsApp number (starting 880)", "text"], ["email", "Email", "E-mail", "text"]] },
  { key: "bkash_receiver", bn: "bKash", en: "bKash", alert: ["এখন থেকে সবাই এই নম্বরে টাকা পাঠাবেন। নম্বরটা আরেকবার মিলিয়ে নিন। ঠিক আছে?", "Everyone will send money to this number from now on. Please check it once more. Is it right?"], inputs: [["number", "যে নম্বরে টাকা আসবে", "Number that receives the money", "text"], ["type", "ধরন (personal / merchant)", "Type (personal / merchant)", "text"]] },
  { key: "contact_unlock", bn: "নম্বর Unlock", en: "Contact unlock", inputs: [["monthly_request_limit", "একজন মাসে সর্বোচ্চ কতবার চাইতে পারবেন", "Most requests per person a month", "number", 1, 100]] },
  { key: "smart_match", bn: "Smart Match", en: "Smart Match", inputs: [["max_teachers", "একটা request-এ সর্বোচ্চ কতজন teacher", "Most teachers per request", "number", 1, 2]] },
  { key: "solver", bn: "TSCI Solve", en: "TSCI Solve", inputs: [["free_per_day", "দিনে কয়টা free", "Free a day", "number", 0, 20], ["paid_per_day", "Premium-এ দিনে কয়টা", "A day with Premium", "number", 1, 100], ["site_per_day", "পুরো site-এ দিনে কয়টা", "A day for the whole site", "number", 1, 5000], ["seats", "একসাথে কয়জন Premium নিতে পারবে", "Premium places", "number", 0, 1000]] },
  { key: "mcq", bn: "TSC MCQ", en: "TSC MCQ", inputs: [["free_per_day", "দিনে কয়টা পরীক্ষা free", "Free exams a day", "number", 0, 50]] },
  { key: "solver", bn: "TSCI Solve", en: "TSCI Solve", inputs: [["free_per_day", "দিনে কয়টা সমাধান free", "Free solutions a day", "number", 0, 20], ["paid_per_day", "Premium-এ দিনে কয়টা", "Premium solutions a day", "number", 1, 50], ["site_per_day", "পুরো site-এ দিনে মোট (free hosting-এ ৪০)", "Whole site a day (40 on free hosting)", "number", 1, 5000], ["seats", "Premium-এর আসন (মোট ÷ দিনে)", "Premium places (site total ÷ per day)", "number", 0, 1000]] },
  { key: "mynotes", bn: "MyNotes", en: "MyNotes", inputs: [["seller_share_pct", "লেখকের ভাগ, নোট হুবহু (%)", "Writer's share, note as it is (%)", "number", 0, 100], ["digital_share_pct", "লেখকের ভাগ, TSC digital করলে (%)", "Writer's share, made digital by TSC (%)", "number", 0, 100]] },
  { key: "portfolio", bn: "Portfolio-র শুরুর দাম", en: "Portfolio founder price", inputs: [["founders_active", "শুরুর দাম চালু", "Founder price on", "switch"], ["founders_slots", "কতজন পাবেন", "How many people", "number", 0, 1000]] },
  { key: "referral", bn: "Referral", en: "Referral", inputs: [["enabled", "চালু", "On", "switch"], ["reward_bdt", "প্রতি জনে ছাড় (৳)", "Voucher per person (৳)", "number", 0, 500]] },
];

function SettingForm({ form: f, value, disabled }: { form: (typeof FORMS)[number]; value: Values; disabled: boolean }) {
  const { t, locale } = useLocale();
  const bn = locale === "bn";
  const [saved, setSaved] = useState(value);
  const [v, setV] = useState(value);
  const changed = f.inputs.some(([k]) => v[k] !== saved[k]);
  const cls = "min-h-11 w-full rounded-[14px] border border-border-strong bg-surface/80 px-3 py-2 focus:border-primary focus:outline-none";
  function save() {
    for (const [k, b, e, kind, min = 0, max = 1e6] of f.inputs)
      if (kind === "number" && !(Number.isInteger(v[k]) && (v[k] as number) >= min && (v[k] as number) <= max)) return void act(() => Promise.reject(new Error(`${bn ? b : e}: ${min}–${max}`)), "");
    if (f.key === "bkash_receiver" && !/^01[3-9]\d{8}$/.test(String(v.number))) return void act(() => Promise.reject(new Error(bn ? "নম্বর 01 দিয়ে শুরু ১১ সংখ্যার হতে হবে" : "The number must have 11 digits and start with 01")), "");
    if (f.key === "contact" && !/^8801[3-9]\d{8}$/.test(String(v.whatsapp))) return void act(() => Promise.reject(new Error(bn ? "WhatsApp নম্বর 8801 দিয়ে শুরু ১৩ সংখ্যার হতে হবে" : "The WhatsApp number must have 13 digits and start with 8801")), "");
    if (f.alert && !window.confirm(f.alert[bn ? 0 : 1])) return;
    act(() => rpc("admin_set_setting", { _key: f.key, _value: v }), t.admin.done).then((ok) => ok && setSaved(v));
  }
  return (
    <fieldset disabled={disabled} className="grid gap-3 rounded-2xl bg-surface/70 p-4">
      <legend className="contents"><span className="font-bold">{bn ? f.bn : f.en}</span></legend>
      {f.inputs.map(([k, b, e, kind, min, max]) =>
        kind === "switch" ? (
          <label key={k} className="flex items-center gap-3">
            <input type="checkbox" checked={!!v[k]} onChange={(ev) => setV({ ...v, [k]: ev.target.checked })} className="size-5 accent-[var(--primary)]" />
            {bn ? b : e}
          </label>
        ) : (
          <label key={k} className="grid gap-1 text-sm">
            <span className="text-muted">{bn ? b : e}</span>
            {kind === "area" ? (
              <textarea rows={2} maxLength={300} value={String(v[k] ?? "")} onChange={(ev) => setV({ ...v, [k]: ev.target.value })} className={cls} />
            ) : (
              <input type={kind} min={min} max={max} value={String(v[k] ?? "")} onChange={(ev) => setV({ ...v, [k]: kind === "number" ? Number(ev.target.value) : ev.target.value.trim() })} className={cls} />
            )}
          </label>
        ),
      )}
      {changed && !disabled && (
        <Button size="sm" className="justify-self-start" onClick={save}>
          <Save aria-hidden />
          {t.admin.saveRow}
        </Button>
      )}
    </fieldset>
  );
}

export default function AdminSettings() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const { me } = useAuth();
  const isSuper = !!me?.roles.includes("super_admin");
  const [prices, setPrices] = useState<Price[] | null>(null);
  const [settings, setSettings] = useState<{ key: string; value: unknown; description: string | null }[] | null>(null);

  const load = () => {
    rpc<Price[] | null>("admin_prices").then((d) => setPrices(d ?? []));
    rpc<{ key: string; value: unknown; description: string | null }[] | null>("admin_settings").then((d) => {
      setSettings(d ?? []);
    });
  };
  useEffect(load, []);

  return (
    <AdminPage title={x.sections.settings} wide={false}>
      <Card>
        <CardBody className="grid gap-3">
          <h2 className="text-xl">{x.prices}</h2>
          {!prices ? (
            <Spinner />
          ) : (
            prices.map((p) => (
              <form
                key={p.code}
                className="grid grid-cols-[1fr_7rem_auto] items-center gap-2 rounded-2xl bg-surface/70 p-3 sm:grid-cols-[1fr_7rem_auto_auto]"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  act(() => rpc("admin_update_price", { _code: p.code, _price: Number(f.get("price")), _active: f.get("active") === "on" }), x.done).then(load);
                }}
              >
                <span className="min-w-0">
                  <b className="block truncate">{locale === "bn" ? p.name_bn : p.name_en}</b>
                  <span className="text-xs text-muted">{p.code}</span>
                </span>
                <input name="price" type="number" min={0} defaultValue={p.price_bdt} className="tabular h-11 rounded-[12px] border border-border-strong bg-surface px-3" aria-label="price" />
                <label className="flex items-center gap-1.5 text-sm">
                  <input name="active" type="checkbox" defaultChecked={p.is_active} className="size-5 accent-[var(--primary)]" />
                  <span className="hidden sm:inline">{x.active}</span>
                </label>
                <Button size="sm" type="submit" className="col-span-3 sm:col-span-1">
                  <Save aria-hidden />
                  {x.saveRow}
                </Button>
              </form>
            ))
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="grid gap-4">
          <h2 className="text-xl">{x.settings}</h2>
          {!isSuper && <p className="rounded-2xl bg-gold-soft p-3 text-sm text-gold">{x.superOnly}</p>}
          {!settings ? (
            <Spinner />
          ) : (
            FORMS.filter((f) => settings.some((s) => s.key === f.key)).map((f) => <SettingForm key={f.key} form={f} value={settings.find((s) => s.key === f.key)!.value as Values} disabled={!isSuper} />)
          )}
        </CardBody>
      </Card>
    </AdminPage>
  );
}
