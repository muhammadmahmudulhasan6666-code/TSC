import { Copy, Gift, Loader2, Share2, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { openShare } from "~/components/site/social";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatNumber, formatTaka } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { TextField } from "~/components/auth/parts";
import { Reveal } from "~/components/fx/reveal";

export const meta = () => [{ title: "Invite friends | TSC" }, { name: "robots", content: "noindex" }];

interface R {
  code: string;
  joined: number;
  qualified: number;
  ambassador: { status: "applied" | "active" | "rejected"; institution: string | null } | null;
  reward_bdt: number;
}

export default function Referral() {
  const { t, locale } = useLocale();
  const x = t.mod;
  const { me } = useRequireAuth();
  const [r, setR] = useState<R | null>(null);
  const [inst, setInst] = useState("");
  const load = () => rpc("my_referral").then(({ data }) => setR(data as R));
  useEffect(() => {
    if (me) load();
  }, [me]);
  if (!r) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  const link = `${typeof window !== "undefined" ? window.location.origin : "https://tscmmh.bd"}/r/${r.code}`;

  return (
    <div className="container-page grid max-w-2xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl">
          <Gift className="size-8 text-primary" aria-hidden />
          {x.referTitle}
        </h1>
        <p className="mt-2 text-muted">
          {x.referSubtitle} <b className="text-text">{formatTaka(r.reward_bdt, locale)} {x.referDiscount}</b>
        </p>
      </Reveal>
      <Card tint="rose">
        <CardBody className="grid gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">{x.yourLink}</p>
          <p className="tabular break-all rounded-2xl bg-surface/80 p-3 text-lg font-bold">{link}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigator.clipboard.writeText(link).then(() => toast.success(t.profile.copied))}>
              <Copy aria-hidden />
              {x.copy}
            </Button>
            <Button variant="secondary" onClick={() => openShare(locale === "bn" ? "TSC-তে এসে দেখুন: যাচাই করা teacher, প্রতিদিন free পরীক্ষা আর ভালো নোট।" : "Come and see TSC: checked teachers, free exams every day and good notes.", link)}>
              <Share2 aria-hidden />
              Share
            </Button>
          </div>
        </CardBody>
      </Card>
      <dl className="grid grid-cols-2 gap-3">
        <div className="glass rounded-[20px] p-4">
          <dd className="tabular text-3xl font-bold">{formatNumber(r.joined, locale)}</dd>
          <dt className="text-sm text-muted">{x.joined}</dt>
        </div>
        <div className="glass rounded-[20px] p-4">
          <dd className="tabular text-3xl font-bold">{formatNumber(r.qualified, locale)}</dd>
          <dt className="text-sm text-muted">{x.qualified}</dt>
        </div>
      </dl>
      <Card tint="gold">
        <CardBody className="grid gap-3">
          <h2 className="flex items-center gap-2 text-xl">
            <Star className="size-5 text-gold" aria-hidden />
            {x.ambassador}
          </h2>
          <p className="text-sm text-muted">{x.ambassadorBody}</p>
          {r.ambassador ? (
            <p className="font-bold">{x.ambassadorStatus[r.ambassador.status]}</p>
          ) : (
            <>
              <TextField label={x.institution} value={inst} onChange={(e) => setInst(e.target.value)} />
              <Button className="justify-self-start" disabled={!inst.trim()} onClick={() => rpc("apply_ambassador", { _institution: inst }).then(load)}>
                {x.ambassadorApply}
              </Button>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
