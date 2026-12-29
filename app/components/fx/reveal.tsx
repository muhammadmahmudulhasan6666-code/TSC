import { Children, type CSSProperties } from "react";
import { cn } from "~/lib/cn";

type From = "up" | "down" | "left" | "right" | "scale" | "blur" | "orbitLeft" | "orbitRight";

const cls: Record<From, string> = {
  up: "",
  blur: "",
  down: "reveal-down",
  left: "reveal-left",
  right: "reveal-right",
  scale: "reveal-scale",
  orbitLeft: "reveal-left",
  orbitRight: "reveal-right",
};

/**
 * Slides content in as it scrolls into view — pure CSS (scroll-driven animation), so the content is
 * already in the server-rendered HTML and visible without JavaScript. `delay` staggers siblings by
 * finishing their entrance a little later in the scroll.
 */
export function Reveal({ from = "up", delay = 0, className, children, as = "div" }: { from?: From; delay?: number; className?: string; children: React.ReactNode; as?: "div" | "section" | "li" }) {
  const Comp = as;
  const style = delay ? ({ "--reveal-end": `${Math.min(55 + delay * 60, 90)}%` } as CSSProperties) : undefined;
  return (
    <Comp className={cn("reveal", cls[from], className)} style={style}>
      {children}
    </Comp>
  );
}

/** Reveals each child in turn; `alternate` sends odd items in from the left and even from the right. */
export function Stagger({ children, className, step = 0.08, from = "up", alternate = false, orbit: orbitMode = false }: { children: React.ReactNode; className?: string; step?: number; from?: From; alternate?: boolean; orbit?: boolean }) {
  return (
    <div className={cn(className)}>
      {Children.toArray(children).map((child, i) => (
        // min-w-0: grid items default to their content's min width, which lets truncated text widen the column.
        <Reveal key={i} className="min-w-0" delay={(i % 6) * step} from={orbitMode || alternate ? (i % 2 ? "right" : "left") : from}>
          {child}
        </Reveal>
      ))}
    </div>
  );
}
