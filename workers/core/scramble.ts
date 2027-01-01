// Pages of a paid document are kept cut into shuffled tiles, so neither the stored file nor what travels is a readable picture.
export const COLS = 6, ROWS = 8;
/** Where each tile of page `n` stands in the stored picture. Same seed, same order. */
export function order(seed: string, n: number, count = COLS * ROWS): number[] {
  let h = 2166136261;
  for (const ch of `${seed}:${n}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const rand = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const a = [...Array(count).keys()];
  for (let i = count - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
