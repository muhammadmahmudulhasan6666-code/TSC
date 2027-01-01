import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatNumber } from "~/lib/format";

/** Current time, starting only after mount so the pre-rendered HTML and the first client render match. */
export function useNow(ms = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function Countdown({ to, ahead = 0 }: { to: string; ahead?: number }) {
  const { t, locale } = useLocale();
  const x = t.ms;
  const clock = useNow(), now = clock && clock + ahead;
  const left = now ? Math.max(0, Date.parse(to) - now) : 0;
  const parts: [number, string][] = [
    [Math.floor(left / 864e5), x.days],
    [Math.floor((left / 36e5) % 24), x.hours],
    [Math.floor((left / 6e4) % 60), x.mins],
    [Math.floor((left / 1e3) % 60), x.secs],
  ];
  return (
    <div className="grid grid-cols-4 gap-2" role="timer">
      {parts.map(([n, l]) => (
        <div key={l} className="glass min-w-0 rounded-2xl px-1 py-3 text-center">
          <div className="tabular text-2xl font-bold sm:text-4xl">{now ? formatNumber(n, locale).padStart(2, locale === "bn" ? "০" : "0") : "–"}</div>
          <div className="text-xs text-muted">{l}</div>
        </div>
      ))}
    </div>
  );
}
