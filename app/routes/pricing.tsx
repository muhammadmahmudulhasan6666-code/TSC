import { CheckCircle2, ShieldCheck } from "lucide-react";
import type { Route } from "./+types/pricing";
import { useLocale } from "~/i18n";
import { getPrices } from "~/lib/api";
import { formatTaka } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal, Stagger } from "~/components/fx/reveal";

export async function loader() {
  return { prices: await getPrices() };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "Pricing: স্বচ্ছ, হালাল মূল্য | TSC", description: "খোঁজা, Tuition Post আর Trial free। নম্বর Unlock, Smart Match, MathSprint, Boost আর Portfolio-র নির্দিষ্ট ফি, ফেরতের নিশ্চয়তাসহ।" },
    en: { title: "Pricing: clear, halal pricing | TSC", description: "Searching, tuition posts and trials are free. Fixed fees for unlocks, Smart Match, MathSprint, Boost and Portfolio, with refund guarantees." },
  });

export default function Pricing({ loaderData }: Route.ComponentProps) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const p = loaderData.prices;
  const price = (code: string) => (p[code] ? formatTaka(p[code].price_bdt, locale) : "—");
  const free = bn ? "Free" : "Free";
  const groups: { title: string; tint: "rose" | "mint" | "gold" | "violet"; rows: [string, string, string?][] }[] = [
    {
      title: bn ? "Student ও অভিভাবক" : "Students & guardians",
      tint: "rose",
      rows: [
        [bn ? "Teacher খোঁজা, profile দেখা, save, compare" : "Search, profiles, save, compare", free],
        [bn ? "Tuition Post + teacher-দের hand raise" : "Tuition post + teachers' hand-raises", free],
        [bn ? "Trial class" : "Trial class", free],
        [bn ? "নম্বর Unlock" : "Number unlock", price("contact_unlock"), bn ? "Reject বা ৭২ ঘণ্টায় উত্তর না দিলে পুরো টাকা ফেরত" : "Full refund if declined or no reply in 72 h"],
        ["Smart Match", price("smart_match"), bn ? "১ জন dedicated teacher + ১ বার replacement; কাউকে না পেলে ফেরত" : "1 dedicated teacher + 1 replacement; refund if none found"],
        [bn ? "TSC MCQ: প্রতিদিন নিজের পছন্দের পরীক্ষা, rank আর ব্যাখ্যা" : "TSC MCQ: exams of your choice every day, with rank and explanations", free],
        [bn ? "TSC MCQ Premium: ৩০ দিন, সব বিষয়ে যত খুশি পরীক্ষা" : "TSC MCQ Premium: 30 days, every subject, no limit", price("mcq_month"), bn ? "নিজে থেকে টাকা কাটে না" : "Nothing renews by itself"],
        [bn ? "MathSprint পরীক্ষা, certificate ও rank" : "MathSprint exam, certificate and rank", free],
        [bn ? "MathSprint Preparation Companion (ঐচ্ছিক বই)" : "MathSprint Preparation Companion (optional book)", `${price("mathsprint_junior")} / ${price("mathsprint_mid")} / ${price("mathsprint_senior")}`, bn ? "Junior / Mid / Senior, না কিনলেও পরীক্ষা বা ফলে কোনো পার্থক্য নেই" : "Junior / Mid / Senior, not buying it changes nothing in the exam or results"],
        [bn ? "Physics, Chemistry, Biology Companion (ঐচ্ছিক বই)" : "Physics, Chemistry, Biology Companions (optional books)", `${price("companion_physics_ssc")} / ${price("companion_physics_hsc")}`, bn ? "SSC / HSC, প্রতি বই থেকে ১০টা প্রশ্ন free" : "SSC / HSC, 10 questions of each book are free"],
      ],
    },
    {
      title: bn ? "Teacher" : "Teachers",
      tint: "mint",
      rows: [
        [bn ? "Signup, verification, profile, hand raise" : "Sign-up, verification, profile, hand-raises", free],
        [bn ? "টিউশনির বেতনে commission" : "Commission on tuition fees", "০%"],
        [bn ? "TSC Pro (প্রথম ৩০ দিন free, পরে ৩০ দিন)" : "TSC Pro (first 30 days free, then 30 days)", price("pro_month")],
        [bn ? "Profile Boost: ৭ দিন" : "Profile Boost: 7 days", price("boost_7d")],
        [bn ? "Profile Boost: ৩০ দিন" : "Profile Boost: 30 days", price("boost_30d")],
        [bn ? "Premium Portfolio (Founders, ১ বছর)" : "Premium Portfolio (founders, 1 year)", price("portfolio_founders")],
        [bn ? "Premium Portfolio (১ বছর)" : "Premium Portfolio (1 year)", price("portfolio_year")],
        [bn ? "MyNotes-এ নোট বিক্রি" : "Selling notes on MyNotes", bn ? "আপনি ৭০%" : "You keep 70%"],
      ],
    },
  ];

  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-10 pb-24 pt-10 sm:pt-16 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-4xl leading-tight sm:text-5xl">{bn ? "স্বচ্ছ মূল্য, পুরোটাই হালাল।" : "Clear pricing. Fully halal."}</h1>
        <p className="mt-4 flex items-start gap-2 text-lg text-muted">
          <ShieldCheck className="mt-1 size-6 shrink-0 text-brand" aria-hidden />
          {bn
            ? "যে সেবা নেবেন, শুধু তারই দাম। সেবা না পেলে পুরো টাকা ফেরত। Payment bKash-এ, প্রতিটার receipt সহ।"
            : "Pay only for the service you choose. If we cannot deliver it, you get a full refund. Payment is by bKash, with a receipt every time."}
        </p>
      </Reveal>
      <Stagger className="grid grid-cols-1 gap-5">
        {groups.map((g) => (
          <Card key={g.title} tint={g.tint}>
            <CardBody>
              <h2 className="text-2xl">{g.title}</h2>
              <ul className="mt-4 grid gap-2">
                {g.rows.map(([k, v, note]) => (
                  <li key={k} className="grid gap-1 rounded-2xl bg-surface/70 px-4 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
                    <span className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                      <span>
                        {k}
                        {note && <span className="block text-xs text-muted">{note}</span>}
                      </span>
                    </span>
                    <b className="tabular text-lg sm:text-right">{v}</b>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}
