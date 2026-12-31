import { useRef } from "react";
import { cn } from "~/lib/cn";

/**
 * Glass card that lifts on hover and presses on tap, with a spotlight that follows the mouse.
 * CSS-only motion: the pointer position is written to CSS variables (no React re-render, no springs),
 * so dozens of cards on a page cost nothing while scrolling. `intensity` is kept for API compatibility.
 */
export function TiltCard({ className, children, tint, style }: { className?: string; children: React.ReactNode; intensity?: number; tint?: "rose" | "mint" | "gold" | "violet" | "own"; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--sx", `${((e.clientX - r.left) / r.width) * 100}%`);
    ref.current.style.setProperty("--sy", `${((e.clientY - r.top) / r.height) * 100}%`);
  }
  return (
    <div ref={ref} style={style} onPointerMove={onMove} className={cn("glass lift group relative overflow-hidden rounded-[22px]", tint && `tint-${tint}`, className)}>
      <div aria-hidden className="spot pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100 group-hover:duration-300" />
      <div className="relative">{children}</div>
    </div>
  );
}
