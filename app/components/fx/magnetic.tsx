import { cn } from "~/lib/cn";

/** Wrapper kept for API compatibility; the cursor-pull effect was removed for smoothness. */
export function Magnetic({ children, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  return <span className={cn("inline-flex", className)}>{children}</span>;
}
