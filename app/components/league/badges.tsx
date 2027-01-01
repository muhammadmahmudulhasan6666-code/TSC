import { Award, BadgeCheck, BookOpen, Flame, GraduationCap, Heart, Landmark, Medal, Rocket, ShieldCheck, Star, Target, Trophy, Orbit } from "lucide-react";
import { badgeText } from "~/content/league";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import type { Badge } from "~/lib/league";

const GOLD = "from-[#ffe08a] via-[#e3a92b] to-[#a86d08]", SILVER = "from-[#f2f5fa] via-[#a9b4c4] to-[#69768a]", BRONZE = "from-[#f6c79a] via-[#c27a3c] to-[#7f4716]";
const RED = "from-[#ff8aa0] via-[#d0103a] to-[#8a0a28]", GREEN = "from-[#7fe3bd] via-[#0c9a6c] to-[#045c40]", VIOLET = "from-[#cdb8ff] via-[#7c4dff] to-[#4a22b8]", BLUE = "from-[#a6d8ff] via-[#2b86d9] to-[#124d8a]";
const LOOK: Record<string, [typeof Award, string]> = {
  ms_gold: [Trophy, GOLD], ms_silver: [Medal, SILVER], ms_bronze: [Medal, BRONZE], ms_cracker: [Target, VIOLET], ms_player: [Award, RED],
  league_gold: [Trophy, GOLD], league_silver: [Medal, SILVER], league_bronze: [Medal, BRONZE], school_win: [Landmark, GREEN], all_rounder: [Orbit, GOLD], team_gold: [Landmark, GOLD], team_silver: [Landmark, SILVER], team_bronze: [Landmark, BRONZE], solver: [Target, BLUE], streak: [Flame, RED],
  author: [BookOpen, VIOLET], ambassador: [Rocket, VIOLET], pioneer: [Star, GREEN], taught: [GraduationCap, GOLD], double_id: [ShieldCheck, GREEN], trust: [BadgeCheck, BLUE], trials: [Star, VIOLET], loved: [Heart, RED], certified: [ShieldCheck, GOLD],
};

export function Seal({ code, size = 56 }: { code: string; size?: number }) {
  const [Icon, tone] = LOOK[code] ?? [Award, RED];
  return (
    <span className="grid shrink-0 place-items-center drop-shadow-[0_6px_10px_rgb(0_0_0/0.22)]" style={{ width: size, height: size }} aria-hidden>
      <span className={cn("grid size-full place-items-center bg-gradient-to-br text-white [clip-path:polygon(50%_0,93%_25%,93%_75%,50%_100%,7%_75%,7%_25%)]", tone)}>
        <span className="grid size-[84%] place-items-center bg-white/18 [clip-path:polygon(50%_0,93%_25%,93%_75%,50%_100%,7%_75%,7%_25%)]">
          <Icon style={{ width: size * 0.42, height: size * 0.42 }} strokeWidth={2.2} />
        </span>
      </span>
    </span>
  );
}

const useText = () => {
  const { locale } = useLocale();
  return (b: Badge) => badgeText(locale, b.code, b.ref, b.n == null ? "" : formatNumber(b.n, locale));
};

export function BadgeWall({ badges }: { badges: Badge[] }) {
  const text = useText();
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {badges.map((b, i) => {
        const [title, line] = text(b);
        return (
          <li key={`${b.code}${b.ref ?? i}`} className="grid min-w-0 justify-items-center gap-2 rounded-2xl bg-surface/70 p-3 text-center transition-transform duration-300 hover:-translate-y-1">
            <Seal code={b.code} />
            <span className="min-w-0">
              <b className="block text-sm leading-snug [overflow-wrap:anywhere]">{title}</b>
              <span className="mt-0.5 block text-xs leading-snug text-muted">{line}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** One line of small seals with their names. */
export function BadgeRow({ badges, max = 4 }: { badges: Badge[]; max?: number }) {
  const text = useText();
  if (!badges.length) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {badges.slice(0, max).map((b, i) => {
        const [title, line] = text(b);
        return (
          <li key={`${b.code}${b.ref ?? i}`} title={line} className="inline-flex items-center gap-1.5 rounded-full bg-text/6 py-0.5 pl-0.5 pr-2.5 text-xs font-bold">
            <Seal code={b.code} size={24} />
            {title}
          </li>
        );
      })}
    </ul>
  );
}
