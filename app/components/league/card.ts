// The result picture a player shares: drawn in the browser, 1080 x 1350, no upload.
export interface CardData { title: string; name: string; school: string | null; score: string; line: string; foot: string; url?: string }

export async function resultCard(d: CardData): Promise<Blob | null> {
  await document.fonts?.ready;
  const cv = document.createElement("canvas"), W = (cv.width = 1080), H = (cv.height = 1350), g = cv.getContext("2d");
  if (!g) return null;
  const font = getComputedStyle(document.body).fontFamily;
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#3a0512"); bg.addColorStop(0.55, "#12060a"); bg.addColorStop(1, "#04231a");
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (const [x, y, r, c] of [[140, 180, 520, "rgba(225,29,72,.45)"], [980, 1180, 560, "rgba(16,185,129,.35)"]] as const) {
    const o = g.createRadialGradient(x, y, 0, x, y, r);
    o.addColorStop(0, c); o.addColorStop(1, "transparent");
    g.fillStyle = o; g.fillRect(0, 0, W, H);
  }
  g.fillStyle = "rgba(255,255,255,.07)"; g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 2;
  g.beginPath(); g.roundRect(70, 300, W - 140, 790, 56); g.fill(); g.stroke();
  g.textAlign = "center";
  const line = (t: string, y: number, size: number, color: string, weight = 700) => {
    g.fillStyle = color;
    do g.font = `${weight} ${size}px ${font}`; while (g.measureText(t).width > W - 220 && (size -= 3) > 22);
    g.fillText(t, W / 2, y);
  };
  const logo = new Image();
  logo.src = "/brand/tsc-logo-192.webp";
  await logo.decode().then(() => { g.save(); g.beginPath(); g.roundRect(W / 2 - 60, 70, 120, 120, 30); g.clip(); g.drawImage(logo, W / 2 - 60, 70, 120, 120); g.restore(); }).catch(() => {});
  line(d.title, 262, 46, "#f6c453");
  line(d.name, 420, 62, "#ffffff");
  if (d.school) line(d.school, 492, 38, "#d9c8cc", 400);
  line(d.score, 800, 280, "#ff4d6d");
  line(d.line, 930, 46, "#ffffff");
  line(d.foot, 1190, 44, "#7ee7bf");
  line(d.url ?? "tscmmh.bd/league", 1270, 36, "#d9c8cc", 400);
  return new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.92));
}
/** Opens the phone's share sheet with the picture; on a computer it is saved instead. */
export async function shareCard(d: CardData, text: string, path: string) {
  const blob = await resultCard(d);
  if (!blob) return;
  const file = new File([blob], "tsc-result.jpg", { type: "image/jpeg" }), url = `${location.origin}${path}`;
  if (navigator.canShare?.({ files: [file] })) return void (await navigator.share({ files: [file], text: `${text} ${url}` }).catch(() => {}));
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}
