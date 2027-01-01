// A small calculator for what TSCI writes: checks its arithmetic and draws its curves. Reads plain text such as 2*pi*sqrt(9.8/2); runs no code.
const FN: Record<string, (x: number) => number> = { sqrt: Math.sqrt, cbrt: Math.cbrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, ln: Math.log, log: Math.log10, exp: Math.exp, abs: Math.abs, sind: (x) => Math.sin((x * Math.PI) / 180), cosd: (x) => Math.cos((x * Math.PI) / 180), tand: (x) => Math.tan((x * Math.PI) / 180) };
const BN = "০১২৩৪৫৬৭৮৯";

/** The expression as a function of x, or null when it is not plain arithmetic. */
export function formula(text: string): ((x: number) => number) | null {
  const s = text.replace(/[০-৯]/g, (d) => String(BN.indexOf(d))).replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/π/g, "pi").replace(/\*\*/g, "^").replace(/\s+/g, "").replace(/(\d),(?=\d{3}(\D|$))/g, "$1");
  if (!s || s.length > 200) return null;
  let i = 0, deep = 0;
  type F = (x: number) => number;
  const bad = (): never => { throw new Error("not arithmetic"); };
  const sum = (): F => { let a = term(); while (s[i] === "+" || s[i] === "-") { const op = s[i++], l = a, r = term(); a = op === "+" ? (x) => l(x) + r(x) : (x) => l(x) - r(x); } return a; };
  const term = (): F => {
    let a = sign();
    for (;;) {
      if (s[i] === "*" || s[i] === "/") { const op = s[i++], l = a, r = sign(); a = op === "*" ? (x) => l(x) * r(x) : (x) => l(x) / r(x); }
      else if (i < s.length && /[a-z(]/.test(s[i])) { const l = a, r = power(); a = (x) => l(x) * r(x); } // 2x, 3(x+1)
      else return a;
    }
  };
  const sign = (): F => { if (s[i] === "-") { i++; const a = sign(); return (x) => -a(x); } if (s[i] === "+") i++; return power(); };
  const power = (): F => { const a = post(); if (s[i] !== "^") return a; i++; const b = sign(); return (x) => a(x) ** b(x); };
  const post = (): F => { const a = atom(); if (s[i] !== "!") return a; i++; return (x) => { let n = a(x), r = 1; if (n < 0 || n > 170 || n % 1) return NaN; while (n > 1) r *= n--; return r; }; };
  const atom = (): F => {
    if (++deep > 300) bad();
    if (s[i] === "(") { i++; const a = sum(); if (s[i++] !== ")") bad(); return a; }
    const n = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i);
    if (n) { i += n[0].length; const v = Number(n[0]); return () => v; }
    const w = s.slice(i).match(/^[a-z]+/)?.[0];
    if (!w) return bad();
    const f = Object.keys(FN).sort((a, b) => b.length - a.length).find((k) => w.startsWith(k));
    if (f) { i += f.length; if (s[i++] !== "(") bad(); const a = sum(); if (s[i++] !== ")") bad(); return (x) => FN[f](a(x)); }
    if (w.startsWith("pi")) { i += 2; return () => Math.PI; }
    if (w[0] === "e") { i++; return () => Math.E; }
    if (w[0] === "x") { i++; return (x) => x; }
    return bad();
  };
  try { const f = sum(); return i === s.length ? f : null; } catch { return null; }
}
export const value = (text: string): number | null => { if (/x(?!p)/.test(text.replace(/exp/g, ""))) return null; const v = formula(text)?.(0); return v !== undefined && Number.isFinite(v) ? v : null; };

/** "a*b = c" → does it hold, within the rounding people use in a solution? null when it cannot be read. */
export function holds(line: string): boolean | null {
  const m = line.split(/=|≈/);
  if (m.length !== 2) return null;
  const a = value(m[0]), b = value(m[1]);
  if (a === null || b === null) return null;
  return Math.abs(a - b) <= Math.max(1e-9, 0.012 * Math.max(Math.abs(a), Math.abs(b)));
}

/** Points of a curve for drawing, in pieces where it breaks. */
export function curve(text: string, from: number, to: number, n = 160): [number, number][][] {
  const f = formula(text), out: [number, number][][] = [[]];
  if (!f || !(to > from)) return [];
  for (let k = 0; k <= n; k++) { const x = from + ((to - from) * k) / n, y = f(x); if (Number.isFinite(y) && Math.abs(y) < 1e6) out.at(-1)!.push([x, y]); else if (out.at(-1)!.length) out.push([]); }
  return out.filter((p) => p.length > 1);
}
