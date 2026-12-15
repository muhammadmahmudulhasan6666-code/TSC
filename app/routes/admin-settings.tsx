import { Save } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { supabase } from "~/lib/supabase";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, Spinner, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Settings — TSC Admin" }, { name: "robots", content: "noindex" }];

interface Price {
  code: string;
  name_bn: string;
  name_en: string;
  price_bdt: number;
  is_active: boolean;
}

export default function AdminSettings() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const { me } = useAuth();
  const isSuper = !!me?.roles.includes("super_admin");
  const [prices, setPrices] = useState<Price[] | null>(null);
  const [settings, setSettings] = useState<{ key: string; value: unknown; description: string | null }[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = () => {
    supabase().from("service_prices").select("code, name_bn, name_en, price_bdt, is_active").order("code").then(({ data }) => setPrices((data as Price[]) ?? []));
    supabase()
      .from("platform_settings")
      .select("key, value, description")
      .order("key")
      .then(({ data }) => {
        setSettings(data ?? []);
        setDrafts(Object.fromEntries((data ?? []).map((s) => [s.key, JSON.stringify(s.value, null, 2)])));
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
            settings.map((s) => (
              <div key={s.key} className="grid gap-2">
                <label htmlFor={`s-${s.key}`} className="font-bold">
                  {x.settingKeys[s.key as keyof typeof x.settingKeys] ?? s.key}
                </label>
                <textarea
                  id={`s-${s.key}`}
                  value={drafts[s.key] ?? ""}
                  onChange={(e) => setDrafts((d) => ({ ...d, [s.key]: e.target.value }))}
                  rows={Math.min(8, (drafts[s.key] ?? "").split("\n").length + 1)}
                  disabled={!isSuper}
                  spellCheck={false}
                  className="w-full rounded-[14px] border border-border-strong bg-surface/80 p-3 font-mono text-sm"
                />
                {isSuper && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="justify-self-start"
                    onClick={() => {
                      let v: unknown;
                      try {
                        v = JSON.parse(drafts[s.key]);
                      } catch {
                        return act(() => Promise.reject(new Error("JSON error")), "");
                      }
                      act(() => rpc("admin_set_setting", { _key: s.key, _value: v }), x.done);
                    }}
                  >
                    <Save aria-hidden />
                    {x.saveRow}
                  </Button>
                )}
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </AdminPage>
  );
}
