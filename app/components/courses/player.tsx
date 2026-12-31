import { Loader2, Maximize, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { courseText } from "~/content/courses";
import { useLocale } from "~/i18n";
import { lessonUrl } from "~/lib/courses";
import { Button } from "~/components/ui/button";

/** Where the viewer's ID floats next; it never stays in a corner that can be cut away. */
const SPOTS = [[8, 12], [62, 70], [34, 40], [70, 18], [12, 74], [48, 8], [26, 58], [66, 46]];

/** A course video with the viewer's TSC ID moving over it, also in full screen, so a shared recording leads back. */
export function CoursePlayer({ id, stamp, next, start = 0, onTime, onEnd }: { id: string; stamp: string; next?: boolean; start?: number; onTime?: (s: number, done: boolean) => void; onEnd?: () => void }) {
  const { locale } = useLocale(), x = courseText(locale), box = useRef<HTMLDivElement>(null), video = useRef<HTMLVideoElement>(null), last = useRef(0);
  const [spot, setSpot] = useState(0), [state, setState] = useState<"wait" | "ok" | "bad">("wait"), [again, setAgain] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setSpot((s) => (s + 1) % SPOTS.length), 9000);
    return () => clearInterval(t);
  }, []);
  const tell = (force = false) => {
    const v = video.current;
    if (!v || !onTime || (!force && Math.abs(v.currentTime - last.current) < 30)) return;
    last.current = v.currentTime;
    onTime(v.currentTime, v.duration > 0 && v.currentTime / v.duration > 0.9);
  };
  const full = () => {
    const el = box.current!, v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else v?.webkitEnterFullscreen?.();
  };
  return (
    <div ref={box} className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-[22px] bg-black [&:fullscreen]:rounded-none" onContextMenu={(e) => e.preventDefault()}>
      <video ref={video} key={`${id}${again}`} src={lessonUrl(id, next)} controls playsInline preload="metadata" controlsList="nodownload noremoteplayback nofullscreen" disablePictureInPicture disableRemotePlayback className="size-full"
        onLoadedMetadata={(e) => { setState("ok"); if (start > 5 && start < e.currentTarget.duration - 10) e.currentTarget.currentTime = start; last.current = start; }}
        onError={() => setState("bad")} onTimeUpdate={() => tell()} onPause={() => tell(true)} onEnded={() => { tell(true); onEnd?.(); }} />
      {state === "ok" && <span aria-hidden className="pointer-events-none absolute select-none rounded bg-black/25 px-2 py-0.5 text-sm font-bold text-white/60 transition-all duration-[2500ms]" style={{ left: `${SPOTS[spot][0]}%`, top: `${SPOTS[spot][1]}%` }}>{stamp}</span>}
      {state === "ok" && <button type="button" onClick={full} aria-label="Full screen" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-black/55 text-white hover:bg-black/75"><Maximize className="size-5" aria-hidden /></button>}
      {state === "wait" && <Loader2 className="pointer-events-none absolute size-9 animate-spin text-white" aria-hidden />}
      {state === "bad" && <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 bg-black p-6 text-center text-white"><p>{x.failed}</p><Button variant="secondary" onClick={() => { setState("wait"); setAgain((a) => a + 1); }}><RotateCcw aria-hidden />{x.retry}</Button></div>}
    </div>
  );
}
export const YouTube = ({ id, title }: { id: string; title: string }) => <iframe title={title} src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="aspect-video w-full rounded-[22px] bg-black" />;
