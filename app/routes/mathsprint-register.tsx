import { MyTeam } from "~/components/league/teams";
import { Seal } from "~/components/league/badges";
import { formatDate } from "~/lib/format";
import { type SprintBoard, getSprintSchools, sprintName } from "~/lib/league";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { champText } from "~/content/champions";
import { useLocale } from "~/i18n";
import { LEVELS } from "~/data/education";
import { useRequireAuth } from "~/lib/auth";
import { TIERS, msOverview, msRegister, type Overview, type Tier } from "~/lib/mathsprint";
import { rpc } from "~/lib/backend";
import { SchoolPicker, type SchoolChoice } from "~/components/site/school-picker";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { FormError, TextField } from "~/components/auth/parts";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { Reveal } from "~/components/fx/reveal";

export const meta = () => [{ title: "Sprint registration | TSC" }, { name: "robots", content: "noindex" }];

export default function MathSprintRegister() {
  const { t, href, locale } = useLocale();
  const x = t.ms;
  const L = useOptions();
  const { me } = useRequireAuth();
  const { edition = "" } = useParams();
  const navigate = useNavigate();
  const [ov, setOv] = useState<Overview | null>(null);
  const [tier, setTier] = useState<Tier>();
  const [p, setP] = useState({ full_name: "", current_class: "", institution_name: "", guardian_phone: "" });
  const [district, setDistrict] = useState<string | null>(null);
  // Only what was picked here; an untouched name keeps the school of the profile.
  const [choice, setChoice] = useState<Partial<SchoolChoice>>({});
  const setSchool = (s: SchoolChoice) => (setChoice(s), setP((c) => ({ ...c, institution_name: s.institution_name })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false), [board, setBoard] = useState<SprintBoard | null>(null);

  useEffect(() => {
    if (!me) return;
    msOverview(true).then(setOv);
    // Prefill from the student's profile.
    rpc("get_my_profile")
      .then(({ data }) => {
        const s = (data as { student?: Record<string, string>; student_private?: Record<string, string>; phone?: string } | null) ?? {};
        setDistrict(s.student?.district ?? null);
        setP((c) => ({
          full_name: c.full_name || s.student?.full_name || me.fullName || "",
          current_class: c.current_class || s.student?.current_class || "",
          institution_name: c.institution_name || s.student?.institution_name || "",
          guardian_phone: c.guardian_phone || s.student_private?.guardian_phone || s.phone || "",
        }));
      });
  }, [me]);

  const e = ov?.editions.find((x) => x.code === edition);
  const set = (k: keyof typeof p, v: string) => setP((c) => ({ ...c, [k]: v }));

  async function submit() {
    if (!tier || !p.full_name.trim()) return setError(x.chooseTier);
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(p.guardian_phone.replace(/[\s-]/g, ""))) return setError(x.errPhone);
    setBusy(true);
    setError(null);
    try {
      const r = await msRegister(edition, { ...p, ...choice, district, tier });
      if (r.payment_request_id) return navigate(href(`/pay/${r.payment_request_id}`));
      setBoard(await getSprintSchools(edition).catch(() => null));
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const c = (err as { code?: string }).code;
      setError(c === "TS409" ? x.errPhoneUsed : c === "TS423" ? x.errClosed : c === "TS422" ? x.errPhone : t.auth.genericError);
      setBusy(false);
    }
  }

  if (!ov) {
    return (
      <div className="grid min-h-[60svh] place-items-center text-primary">
        <Loader2 className="size-8 animate-spin" aria-hidden />
      </div>
    );
  }
  if (done) {
    const cx = champText(locale), name = e?.label ?? sprintName(edition);
    return (
      <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
        <Card tint="gold"><CardBody className="grid justify-items-center gap-4 py-8 text-center sm:px-10">
          <Seal code="ms_player" size={92} />
          <h1 className="text-3xl sm:text-4xl">{cx.inTitle}</h1>
          <p className="text-lg text-muted">{cx.inBody(name)}</p>
          {e && <p className="rounded-2xl bg-surface/80 px-5 py-3 font-bold">{formatDate(e.exam_at, locale, { dateStyle: "full", timeStyle: "short", timeZone: "Asia/Dhaka" })}</p>}
          <div className="flex flex-wrap justify-center gap-3"><Button asChild><Link to={href("/dashboard")}>{cx.inDash}</Link></Button><Button variant="secondary" asChild><Link to={href("/mcq/s/math")}>{cx.inPractice}</Link></Button></div>
        </CardBody></Card>
        {board && <MyTeam board={board} code={edition} />}
      </div>
    );
  }
  const classes = [...(LEVELS.bangla_version ?? []), ...(LEVELS.english_medium ?? [])].filter((l, i, a) => a.findIndex((z) => z.code === l.code) === i);

  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl">{x.regTitle}</h1>
        <p className="mt-2 text-muted">{e?.label}</p>
      </Reveal>
      <Card>
        <CardBody className="grid gap-6">
          <Field label={x.chooseTier}>
            <Chips
              options={TIERS.filter((k) => !e || e.tiers[k]).map((k) => ({ code: k, label: e?.tiers[k]?.[locale] ?? k, hint: x.free }))}
              value={tier}
              onChange={setTier}
            />
          </Field>
          <TextField label={x.fullName} value={p.full_name} onChange={(ev) => set("full_name", ev.target.value)} />
          <Field label={x.class}>
            <Chips options={L(classes)} value={p.current_class || undefined} onChange={(v) => set("current_class", v ?? "")} />
          </Field>
          <SchoolPicker value={p.institution_name} district={district} onPick={setSchool} />
          {!p.institution_name && <p className="text-sm text-muted">{champText(locale).steps[2][1]}</p>}
          <TextField label={x.guardianPhone} inputMode="tel" value={p.guardian_phone} onChange={(ev) => set("guardian_phone", ev.target.value)} placeholder="01XXXXXXXXX" />
          <p className="text-sm text-muted">{x.feeNote}</p>
          <FormError>{error}</FormError>
          <Button size="lg" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : <CheckCircle2 aria-hidden />}
            {x.continuePay}
          </Button>
        </CardBody>
      </Card>
    </div>
  );
}
