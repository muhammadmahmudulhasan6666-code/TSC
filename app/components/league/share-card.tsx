import { AnimatePresence, motion } from "motion/react";
import { Download, Image, Loader2, Share2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { SocialRow } from "~/components/site/social";
import { useOverlay } from "~/components/site/overlay";
import { Button } from "~/components/ui/button";
import { type CardData, resultCard } from "./card";

const words = {
  bn: { title: "তোমার result card", send: "ছবিসহ পাঠাও", save: "ছবি save করো", saved: "ছবি save হয়েছে", close: "বন্ধ", tip: "Facebook-এ link-এর সাথে save করা ছবিটাও দিলে বন্ধুরা result দেখতে পাবে।" },
  en: { title: "Your result card", send: "Send with the picture", save: "Save picture", saved: "Picture saved", close: "Close", tip: "On Facebook, add the saved picture to your post so friends can see the result." },
};
/** A button that shows the result picture first, then sends it anywhere. */
export function ShareCard({ card, text, path, label, variant = "primary", className }: { card: () => CardData; text: string; path: string; label: string; variant?: "primary" | "secondary"; className?: string }) {
  const { locale } = useLocale(), w = words[locale];
  const [open, setOpen] = useState(false);
  const [pic, setPic] = useState<{ file: File; src: string } | null>(null);
  useOverlay(open, () => setOpen(false), Infinity);
  useEffect(() => () => void (pic && URL.revokeObjectURL(pic.src)), [pic]);
  async function show() {
    setPic(null);
    setOpen(true);
    const blob = await resultCard(card()).catch(() => null);
    if (blob) setPic({ file: new File([blob], "tsc-result.jpg", { type: "image/jpeg" }), src: URL.createObjectURL(blob) });
  }
  const link = typeof window === "undefined" ? "" : `${window.location.origin}${path}`, both = pic && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [pic.file] });
  const save = () => pic && (Object.assign(document.createElement("a"), { href: pic.src, download: pic.file.name }).click(), toast.success(w.saved));
  return (
    <>
      <Button variant={variant} className={className} onClick={show}><Image aria-hidden />{label}</Button>
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} className="fixed inset-0 z-[95] grid items-end justify-items-center overflow-y-auto bg-black/60 sm:place-items-center sm:p-4" onClick={() => setOpen(false)}>
              <motion.div role="dialog" aria-modal="true" aria-label={w.title} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ duration: 0.22 }} onClick={(e) => e.stopPropagation()} className="grid w-full max-w-md gap-4 rounded-t-[28px] bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-[28px]">
                <div className="flex items-center justify-between"><h2 className="text-xl">{w.title}</h2><button type="button" onClick={() => setOpen(false)} aria-label={w.close} className="grid size-11 place-items-center rounded-full hover:bg-text/8"><X className="size-5" aria-hidden /></button></div>
                <div className="mx-auto grid aspect-[4/5] h-[min(46svh,440px)] place-items-center overflow-hidden rounded-[18px] bg-text/6">{pic ? <img src={pic.src} alt={w.title} className="size-full object-contain" /> : <Loader2 className="size-8 animate-spin text-muted" aria-hidden />}</div>
                <div className="grid grid-cols-2 gap-2">
                  {both && <Button className="col-span-2" onClick={() => navigator.share({ files: [pic.file], text: `${text} ${link}` }).catch(() => {})}><Share2 aria-hidden />{w.send}</Button>}
                  <Button className="col-span-2" variant={both ? "secondary" : "primary"} disabled={!pic} onClick={save}><Download aria-hidden />{w.save}</Button>
                  
                </div>
                <SocialRow text={text} url={link} file={pic?.file} onPicture={save} className="[&_ul]:justify-center" />
                <p className="text-center text-sm text-muted">{w.tip}</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>, document.body)}
    </>
  );
}
