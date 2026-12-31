import { BadgeCheck, GraduationCap, IdCard, Star, UserRound } from "lucide-react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import type { Trust } from "~/lib/api";
import { formatNumber } from "~/lib/format";
import { Card, CardBody } from "~/components/ui/card";
import { TrustRing } from "./teacher-card";

/** The score taken apart, so nobody has to guess what it means. `own`: a teacher looking at their own, with the next step. */
export function TrustCard({ trust: s, own }: { trust: Trust; own?: boolean }) {
  const { locale, href } = useLocale();
  const bn = locale === "bn";
  const n = (v: number) => formatNumber(v, locale);
  const rows: [typeof Star, string, number, number, string][] = [
    [UserRound, bn ? "Profile কতটা পূর্ণ" : "Profile completeness", s.profile, 40, bn ? `${n(Math.round(s.profile * 2.5))}% পূর্ণ` : `${Math.round(s.profile * 2.5)}% complete`],
    [IdCard, bn ? "পরিচয় যাচাই" : "Identity check", s.identity, 45, s.nid && s.university ? (bn ? "NID ও University ID" : "NID and University ID") : s.nid ? "NID" : s.university ? "University ID" : s.identity ? (bn ? "TSC যাচাই করেছে" : "Checked by TSC") : bn ? "Document-এর অপেক্ষায়" : "Waiting for a document"],
    [Star, bn ? "কাজের প্রমাণ" : "Proven work", s.work, 15, s.is_new ? (bn ? "Review আর Trial দিয়ে বাড়বে" : "Grows with reviews and trials") : bn ? "Review, Trial ও certificate" : "Reviews, trials, certificate"],
  ];
  const next: [string, string] | null = !own
    ? null
    : s.profile < 40
      ? [bn ? "Profile পূর্ণ করে score বাড়ান" : "Complete your profile to raise it", "/dashboard/profile"]
      : !s.nid || !s.university
        ? [!s.nid ? (bn ? "NID যোগ করে score বাড়ান" : "Add your NID to raise it") : bn ? "University ID যোগ করে score বাড়ান" : "Add your University ID to raise it", "/dashboard/profile"]
        : null;
  return (
    <Card tint="mint">
      <CardBody className="grid gap-5">
        <div className="flex items-center gap-4">
          <TrustRing score={s.total} size={84} label="Trust Score" />
          <div className="min-w-0">
            <h2 className="text-xl">{own ? (bn ? "আপনার Trust Score" : "Your Trust Score") : "Trust Score"}</h2>
            <p className="mt-1 text-sm text-muted">
              {s.is_new
                ? bn ? "নতুন teacher। Score এসেছে profile আর পরিচয় যাচাই থেকে।" : "New on TSC. The score comes from the profile and identity check."
                : bn ? "Profile, পরিচয় যাচাই আর student-দের মতামত মিলিয়ে।" : "From the profile, identity check and student reviews."}
            </p>
          </div>
        </div>
        <ul className="grid gap-4">
          {rows.map(([Icon, label, v, max, note]) => (
            <li key={label} className="grid gap-1.5">
              <p className="flex items-center gap-2 text-sm font-bold">
                <Icon className="size-4 shrink-0 text-brand" aria-hidden />
                <span className="min-w-0 flex-1">{label}</span>
                <span className="tabular shrink-0">{n(v)}/{n(max)}</span>
              </p>
              <span className="h-2 overflow-hidden rounded-full bg-text/8">
                <span className="block h-full rounded-full bg-brand" style={{ width: `${Math.max(0, (v / max) * 100)}%` }} />
              </span>
              <span className="text-xs text-muted">{note}</span>
            </li>
          ))}
        </ul>
        {next && (
          <Link to={href(next[1])} className="inline-flex min-h-11 items-center gap-2 justify-self-start font-bold text-primary hover:underline">
            {s.profile < 40 ? <BadgeCheck className="size-5" aria-hidden /> : <GraduationCap className="size-5" aria-hidden />}
            {next[0]}
          </Link>
        )}
      </CardBody>
    </Card>
  );
}
