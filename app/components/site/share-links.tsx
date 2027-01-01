import { Check, Copy, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { Button } from "~/components/ui/button";

/** Share on Facebook, WhatsApp, Messenger and the rest: the phone's own sheet where there is one, direct links everywhere. */
export function ShareLinks({ url, text }: { url: string; text: string }) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState(false);
  useEffect(() => setSheet(!!navigator.share), []);
  const u = encodeURIComponent(url), q = encodeURIComponent(text);
  const sites: [string, string][] = [
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["WhatsApp", `https://wa.me/?text=${q}%20${u}`],
    ["Telegram", `https://t.me/share/url?url=${u}&text=${q}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["X", `https://twitter.com/intent/tweet?url=${u}&text=${q}`],
  ];
  const copy = () => navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2500); }, () => void window.prompt(bn ? "Link-টা copy করুন" : "Copy this link", url));
  return (
    <div className="flex flex-wrap gap-2">
      {sheet && <Button size="sm" onClick={() => void navigator.share({ title: text, text, url }).catch(() => {})}><Share2 aria-hidden />Share</Button>}
      {sites.map(([name, to]) => <Button key={name} asChild size="sm" variant="secondary"><a href={to} target="_blank" rel="noreferrer">{name}</a></Button>)}
      <Button size="sm" variant="ghost" onClick={copy}>{copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? (bn ? "Copy হয়েছে" : "Copied") : bn ? "Link copy" : "Copy link"}</Button>
    </div>
  );
}
