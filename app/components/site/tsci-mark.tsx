import { cn } from "~/lib/cn";

/** The TSCI logo: gold to silver letters on black, the same in both themes. The 4K master is in assets/logos. */
export const TsciMark = ({ className }: { className?: string }) => (
  <span className={cn("tsci-mark relative block overflow-hidden rounded-full", className)}>
    <img src="/brand/tsci-256.webp" alt="" width="256" height="256" draggable={false} className="size-full" />
  </span>
);
