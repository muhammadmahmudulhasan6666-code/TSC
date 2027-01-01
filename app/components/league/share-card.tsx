import { AnimatePresence, motion } from "motion/react";
import { Copy, Download, Image, Loader2, Share2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { useOverlay } from "~/components/site/overlay";
import { Button } from "~/components/ui/button";
import { type CardData, resultCard } from "./card";

const words = {
  bn: { title: "তোমার result card", send: "ছবিসহ পাঠাও", save: "ছবি save করো", copy: "Link copy", copied: "Link copy হয়েছে", saved: "ছবি save হয়েছে", close: "বন্ধ", tip: "Instagram বা Messenger-এ দিতে ছবিটা save করে সেখানে যোগ করো। Facebook-এ link-এর সাথে ছবিটাও দিলে বন্ধুরা result দেখতে পাবে।" },
  en: { title: "Your result card", send: "Send with the picture", save: "Save picture", copy: "Copy link", copied: "Link copied", saved: "Picture saved", close: "Close", tip: "For Instagram or Messenger, save the picture and add it there. On Facebook, add the picture to the link so friends can see your result." },
};
const SITES: [name: string, color: string, url: (link: string, text: string) => string][] = [
  ["Facebook", "#1877f2", (l) => `https://www.facebook.com/sharer/sharer.php?u=${l}`],
  ["WhatsApp", "#128c4b", (l, t) => `https://wa.me/?text=${t}%20${l}`],
  ["Telegram", "#1f7fb8", (l, t) => `https://t.me/share/url?url=${l}&text=${t}`],
  ["X", "#111111", (l, t) => `https://twitter.com/intent/tweet?url=${l}&text=${t}`],
  ["LinkedIn", "#0a66c2", (l) => `https://www.linkedin.com/sharing/share-offsite/?url=${l}`],
];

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
                  <Button variant={both ? "secondary" : "primary"} disabled={!pic} onClick={save}><Download aria-hidden />{w.save}</Button>
                  <Button variant="secondary" onClick={() => navigator.clipboard.writeText(`${text} ${link}`).then(() => toast.success(w.copied))}><Copy aria-hidden />{w.copy}</Button>
                </div>
                <ul className="flex flex-wrap justify-center gap-2">
                  {SITES.map(([name, color, url]) => (
                    <li key={name}><a href={url(encodeURIComponent(link), encodeURIComponent(text))} target="_blank" rel="noopener noreferrer" style={{ background: color }} className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-bold text-white ring-1 ring-white/20">{name}</a></li>
                  ))}
                </ul>
                <p className="text-center text-sm text-muted">{w.tip}</p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>, document.body)}
    </>
  );
}
