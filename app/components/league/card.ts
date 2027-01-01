// The result picture a player shares: drawn in the browser, 1080 x 1350, no upload.
export interface CardData {
  title: string; name: string; school: string | null;
  /** The big number, and how much of the whole it is (0 to 1) for the ring; without it there is no ring. */
  score: string; of?: string; part?: number;
  /** One line under the number, such as the rank. */
  line: string;
  /** Small facts side by side: right, wrong, time. */
  facts?: [value: string, label: string, tone: "good" | "bad" | "plain"][];
  foot: string; url?: string;
}
const TONE = { good: "#5eead4", bad: "#ff8fa3", plain: "#ffffff" };

export async function resultCard(d: CardData): Promise<Blob | null> {
  // Canvas text does not wait for a font by itself.
  await Promise.all([document.fonts?.load('700 40px "TSC Serif"'), document.fonts?.load('400 40px "TSC Bangla"', "ক")]).catch(() => {});
  const cv = document.createElement("canvas"), W = (cv.width = 1080), H = (cv.height = 1350), g = cv.getContext("2d");
  if (!g) return null;
  const font = getComputedStyle(document.body).fontFamily;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#3a0512"); bg.addColorStop(0.55, "#12060a"); bg.addColorStop(1, "#04231a");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[140, 180, 520, "rgba(225,29,72,.45)"], [980, 1180, 560, "rgba(16,185,129,.35)"], [540, 640, 420, "rgba(246,196,83,.16)"]] as const) {
    const o = g.createRadialGradient(x, y, 0, x, y, r);
    o.addColorStop(0, c); o.addColorStop(1, "transparent");
    g.fillStyle = o; g.fillRect(0, 0, W, H);
  }
  // A frame of thin gold, as on a certificate.
  const gold = g.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, "#ffe9a8"); gold.addColorStop(0.5, "#b9801f"); gold.addColorStop(1, "#ffe9a8");
  g.strokeStyle = gold; g.lineWidth = 4; g.beginPath(); g.roundRect(34, 34, W - 68, H - 68, 52); g.stroke();
  g.fillStyle = "rgba(255,255,255,.07)"; g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 2;
  g.beginPath(); g.roundRect(80, 300, W - 160, 810, 50); g.fill(); g.stroke();
  g.textAlign = "center";
  const line = (t: string, y: number, size: number, color: string | CanvasGradient, weight = 700, x = W / 2, room = W - 240) => {
    g.fillStyle = color;
    do g.font = `${weight} ${size}px ${font}`; while (g.measureText(t).width > room && (size -= 3) > 22);
    g.fillText(t, x, y, room);
  };
  const logo = new Image();
  logo.src = "/brand/tsc-logo-192.webp";
  await logo.decode().then(() => { g.save(); g.beginPath(); g.roundRect(W / 2 - 60, 74, 120, 120, 30); g.clip(); g.drawImage(logo, W / 2 - 60, 74, 120, 120); g.restore(); }).catch(() => {});
  line(d.title, 264, 44, "#f6c453");
  line(d.name, 396, 58, "#ffffff");
  if (d.school) line(d.school, 456, 36, "#d9c8cc", 400);
  const cx = W / 2, cy = 690, R = 182;
  if (d.part !== undefined) {
    g.lineCap = "round"; g.lineWidth = 26; g.strokeStyle = "rgba(255,255,255,.13)";
    g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
    const part = Math.min(1, Math.max(0, d.part));
    if (part > 0) {
      const ring = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
      ring.addColorStop(0, "#ffd873"); ring.addColorStop(1, "#ff4d6d");
      g.strokeStyle = ring; g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); g.stroke();
    }
    line(d.score, cy + 38, 128, "#ffffff", 700, cx, 300);
    if (d.of) line(d.of, cy + 96, 40, "#d9c8cc", 400, cx, 260);
  } else line(d.score, 780, 240, "#ff4d6d");
  line(d.line, 950, 44, "#ffe9a8");
  const facts = d.facts ?? [], step = (W - 260) / Math.max(1, facts.length);
  facts.forEach(([v, k, tone], i) => {
    const x = 130 + step * (i + 0.5);
    line(v, 1030, 50, TONE[tone], 700, x, step - 16);
    line(k, 1074, 28, "#d9c8cc", 400, x, step - 16);
  });
  line(d.foot, 1196, 44, "#7ee7bf");
  line(d.url ?? "tscmmh.bd/league", 1264, 34, "#d9c8cc", 400);
  return new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.92));
}
