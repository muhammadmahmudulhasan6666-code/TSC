import { motion } from "motion/react";
import { useEffect } from "react";

/** While a phone panel is open: the page behind stays exactly where it was, and Escape closes the panel. */
export function useOverlay(open: boolean, close: () => void, lockBelow = 1024) {
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", key);
    const root = document.documentElement, lock = innerWidth < lockBelow;
    if (lock) root.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", key);
      if (lock) root.style.overflow = "";
    };
  });
}

/** Dims the page under a panel; a tap on it closes the panel. */
export function Scrim({ onClose, className = "" }: { onClose: () => void; className?: string }) {
  return <motion.div aria-hidden onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className={`fixed inset-0 z-[-2] bg-black/45 ${className}`} />;
}
