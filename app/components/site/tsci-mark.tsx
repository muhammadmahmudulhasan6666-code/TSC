import { useId } from "react";
import { cn } from "~/lib/cn";

/** The TSCI logo as drawing: gold T S, silver C I on a disc that follows the theme, with a turning edge and a passing light. */
export function TsciMark({ className }: { className?: string }) {
  const id = useId().replace(/[^\w]/g, ""), u = (k: string) => `url(#${id}${k})`;
  const letters = <><path d="M14 40H35M24.5 40V62" /><path d="M53 43.5C50.5 38.5 40 38.5 40 45C40 51.5 53.5 49.5 53.5 56.5C53.5 63 42.5 63.5 39.5 58" /></>, more = <><path d="M75.5 43.5A11 11 0 1 0 75.5 58" /><path d="M85 40V62" /></>;
  return (
    <svg viewBox="0 0 100 100" aria-hidden className={cn("tsci-mark", className)} fill="none" strokeWidth="6.4" strokeLinejoin="round">
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="14" y1="36" x2="54" y2="66"><stop stopColor="var(--tsci-g1)" /><stop offset=".5" stopColor="var(--tsci-g2)" /><stop offset="1" stopColor="var(--tsci-g3)" /></linearGradient>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="56" y1="36" x2="88" y2="66"><stop stopColor="var(--tsci-s1)" /><stop offset=".5" stopColor="var(--tsci-s2)" /><stop offset="1" stopColor="var(--tsci-s3)" /></linearGradient>
        <linearGradient id={`${id}l`}><stop stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <mask id={`${id}m`}><g stroke="#fff">{letters}{more}</g></mask>
      </defs>
      <circle cx="50" cy="50" r="47" fill="var(--tsci-disc)" stroke="var(--tsci-edge)" strokeWidth="1.5" />
      <g className="tsci-ring" strokeWidth="3.2" strokeLinecap="round"><path d="M50 3A47 47 0 0 1 95 37" stroke={u("g")} /><path d="M50 97A47 47 0 0 1 5 63" stroke="var(--primary)" /></g>
      <g stroke={u("g")}>{letters}</g><g stroke={u("s")}>{more}</g>
      <g mask={u("m")}><rect className="tsci-light" x="-34" y="30" width="30" height="42" fill={u("l")} /></g>
    </svg>
  );
}
