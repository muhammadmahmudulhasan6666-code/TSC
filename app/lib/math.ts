// Turns the formulas in a question into LaTeX. New questions are written with $...$; older ones use signs such as x², √3, a/b
// and H₂SO₄ and are turned into LaTeX here, for showing only: the stored text never changes.
export type Part = { text: string } | { tex: string; raw: string };

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁺": "+", "⁻": "-", "⁽": "(", "⁾": ")", "ⁿ": "n", "ⁱ": "i", "ˣ": "x", "ʸ": "y", "ᵃ": "a", "ᵇ": "b", "ᵉ": "e", "ᵐ": "m", "ᵏ": "k", "ᵗ": "t", "ᵖ": "p", "ʷ": "w", "ᵞ": "\\gamma ", "ʳ": "r", "ᵒ": "o", "ᵀ": "T" };
const SUB: Record<string, string> = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "₊": "+", "₋": "-", "ₙ": "n", "ₐ": "a", "ₑ": "e", "ₓ": "x", "ₘ": "m", "ₚ": "p", "ᵣ": "r", "ₛ": "s", "ₜ": "t", "ᵢ": "i", "ₖ": "k", "ₕ": "h", "ₗ": "l", "ₒ": "o", "ᵥ": "v" };
const SIGN: Record<string, string> = { "×": "\\times ", "÷": "\\div ", "−": "-", "·": "\\cdot ", "±": "\\pm ", "≤": "\\le ", "≥": "\\ge ", "≠": "\\ne ", "≈": "\\approx ", "≡": "\\equiv ", "∝": "\\propto ", "∞": "\\infty ", "∫": "\\int ", "∑": "\\sum ", "∂": "\\partial ", "∇": "\\nabla ", "∆": "\\Delta ", "→": "\\to ", "⇒": "\\Rightarrow ", "↔": "\\leftrightarrow ", "⇌": "\\rightleftharpoons ", "∅": "\\varnothing ", "∈": "\\in ", "∪": "\\cup ", "∩": "\\cap ", "⊂": "\\subset ", "∠": "\\angle ", "⊥": "\\perp ", "∥": "\\parallel ", "≪": "\\ll ", "≫": "\\gg ", "…": "\\ldots ", "°": "^{\\circ}", "′": "'", "″": "''", "½": "\\tfrac{1}{2}", "⅓": "\\tfrac{1}{3}", "¼": "\\tfrac{1}{4}", "¾": "\\tfrac{3}{4}", "⅔": "\\tfrac{2}{3}", "%": "\\%", "#": "\\#", "&": "\\&", "_": "\\_", "$": "\\$", "{": "\\{", "}": "\\}", "Å": "\\text{Å}", "–": "\\text{–}", "—": "\\text{—}", "µ": "\\mu ", "μ": "\\mu ", "~": "\\sim " };
const GREEK = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho - sigma tau upsilon phi chi psi omega".split(" ");
for (const [i, g] of GREEK.entries()) if (g !== "-") SIGN[String.fromCharCode(0x3b1 + i)] ??= `\\${g === "omicron" ? "text{ο}" : g} `;
for (const g of ["Gamma", "Delta", "Theta", "Lambda", "Xi", "Pi", "Sigma", "Phi", "Psi", "Omega"]) SIGN[{ Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω" }[g]!] = `\\${g} `;

const FUNCS = ["cosec", "sinh", "cosh", "tanh", "sin", "cos", "tan", "cot", "sec", "log", "exp", "lim", "max", "min", "det", "ln"];
const UNITS = new Set("m cm mm km nm pm fm dm kg g mg s ms h min N J kJ MJ W kW MW V kV mV A mA C F H T Wb Hz kHz MHz Pa kPa MPa K eV keV MeV GeV rad dB atm mol mmol cal kcal L mL ml cc ft D Ω amu ppm M Bq Ci rpm kWh VA".split(" "));
const WORDS = new Set("and or not of if in is the an to for with are then only both none NOT AND OR NAND NOR XOR".split(" "));
const DIGIT = /[0-9০-৯]/;
/** A sign that only a formula has. */
const STRONG = new RegExp(`[${Object.keys(SUP).join("")}${Object.keys(SUB).join("")}√∫∑∇∂∞∝≤≥≠≈≡∈∪∩⊂∠⊥∥≪≫⇌½⅓¼¾⅔°^\\u20d7\\u0302\\u0304îĵ]|[α-ωΑ-Ω]|[A-Za-z0-9০-৯)\\]]\\/[A-Za-z0-9০-৯(√]|[A-Za-z)]\\([A-Za-z0-9০-৯]`, "u");
const OPER = /^[=+\-−×÷·<>±≤≥≈≡∝→⇒⇌↔|/:]+$/u;
const FUNC = new RegExp(`^[(\\[|−+-]*[0-9০-৯]*(?:${FUNCS.join("|")})(?![a-z]{2})`);

/** Chemical letters stand upright. */
const CHEM = /(?:H₂O|CO₂|SO₂|NO₂|O₂|H₂|N₂|NH₃|CH₄|CaCO₃|H₂SO₄)/;

function group(s: string, i: number): number {
  const open = s[i], close = { "(": ")", "[": "]", "{": "}" }[open]!;
  for (let k = i, d = 0; k < s.length; k++) { if (s[k] === open) d++; else if (s[k] === close && --d === 0) return k; }
  return -1;
}

function run(s: string, chem: boolean, after = false): string {
  let out = "", i = 0, atom = 0, unit = after; // `atom`: where the piece that a slash divides begins
  const fresh = () => { atom = out.length; };
  while (i < s.length) {
    const c = s[i];
    if (c === " ") {
      // Two things side by side (H₂O ১০৪.৫°) keep their distance; LaTeX drops a bare space.
      const gap = chem && /[A-Za-z0-9০-৯₀-₉⁰¹²³⁴-⁹⁺⁻°)]/u.test(s[i - 1] ?? "") && /[A-Za-z0-9০-৯(]/.test(s[i + 1] ?? "");
      out += gap ? "\\ " : " "; i++; fresh(); continue;
    }
    if (c === "|") {
      const e = s.indexOf("|", i + 1);
      if (e > i + 1 && !(s[i + 1] === " " && s[e - 1] === " ")) { out += `\\left|${run(s.slice(i + 1, e), chem)}\\right|`; i = e + 1; continue; }
    }
    if (SUP[c] !== undefined || SUB[c] !== undefined) {
      const map = SUP[c] !== undefined ? SUP : SUB; let t = "";
      while (i < s.length && map[s[i]] !== undefined) t += map[s[i++]];
      if (!out.slice(atom).trim()) out += "{}";
      out += `${map === SUP ? "^" : "_"}{${t}}`; continue;
    }
    if (c === "√") {
      i++;
      if (s[i] === "(") { const e = group(s, i); if (e < 0) throw 0; out += `\\sqrt{${run(s.slice(i + 1, e), chem)}}`; i = e + 1; continue; }
      const m = s.slice(i).match(/^(?:[0-9০-৯]+(?:\.[0-9০-৯]+)?|[A-Za-zα-ω])(?:[a-z](?![a-z]))?/u); if (!m) throw 0;
      out += `\\sqrt{${run(m[0], chem)}}`; i += m[0].length; continue;
    }
    if (c === "^") {
      i++; let t: string;
      if (s[i] === "(") { const e = group(s, i); if (e < 0) throw 0; t = s.slice(i + 1, e); i = e + 1; }
      else { const m = s.slice(i).match(/^[−+-]?[A-Za-z0-9০-৯]+/u); if (!m) throw 0; t = m[0]; i += t.length; }
      out += `^{${run(t, chem)}}`; continue;
    }
    if ("([".includes(c)) {
      const e = group(s, i); if (e < 0) { out += c; i++; continue; }
      const t = run(s.slice(i + 1, e), chem), tall = t.includes("\\frac");
      out += tall ? `\\left${c}${t}\\right${s[e]}` : `${c}${t}${s[e]}`; i = e + 1; continue;
    }
    // Zn/Zn²⁺ and mol/L are no fractions.
    if (c === "/" && (!chem || !/[A-Z]|mathrm/.test(out.slice(atom) + (s.slice(i + 1).match(/^\S+/)?.[0] ?? "")))) {
      const top = out.slice(atom), m = s.slice(i + 1).match(/^[−-]?(?:[0-9০-৯.]+|√[0-9০-৯A-Za-z]+|[A-Za-zα-ωΑ-Ω]|[₀-₉ₐₑₓₘₙᵣₛ]|[⁰¹²³⁴-⁹⁻⁺ⁿˣᵞ]|[\u20d7\u0302]|[°!])+/u)?.[0] ?? "";
      let end = i + 1 + m.length;
      if (!/[−-]$/.test(m) && "([√|".includes(s[end] ?? " ") && (s[end] !== "√" || s[end + 1] === "(")) { const g = s[end] === "|" ? s.indexOf("|", end + 1) : group(s, s[end] === "√" ? end + 1 : end); if (g > 0) { end = g + 1; const more = s.slice(end).match(/^[⁰¹²³⁴-⁹⁻⁺ⁿˣ]+/u); if (more) end += more[0].length; } }
      // 9.8/6.4×10⁶, written without spaces, divides by the whole number.
      end += /^[0-9.০-৯]+$/.test(s.slice(i + 1, end)) ? (s.slice(end).match(/^×10[⁻⁰¹²³⁴-⁹]+/u)?.[0].length ?? 0) : 0;
      const low = s.slice(i + 1, end), bare = (t: string) => (/^\(.*\)$/s.test(t) && group(t, 0) === t.length - 1 ? t.slice(1, -1) : t);
      const neg = top.startsWith("-") ? "-" : "", up = neg ? top.slice(1) : top;
      if (up.trim() && low) {
        const strip = (t: string) => { const l = t.match(/^\\left\((.*)\\right\)$/s); return l ? l[1] : bare(t); };
        out = `${out.slice(0, atom)}${neg}\\frac{${strip(up)}}{${run(bare(low), chem)}}`; i = end; continue;
      }
      out += "/"; i++; continue;
    }
    if (DIGIT.test(c)) {
      const m = s.slice(i).match(/^[0-9০-৯]+(?:[.,][0-9০-৯]+)*/)![0];
      out += m.replace(/,/g, "{,}"); i += m.length; unit = true; continue;
    }
    if (/[A-Za-z]/.test(c)) {
      const w = s.slice(i).match(/^[A-Za-z]+/)![0];
      // A unit follows a number and a space: 10 m/s², 5 kg.
      const u = unit && (i === 0 || s[i - 1] === " ") ? s.slice(i).match(/^[A-Za-zΩ]+(?:[⁻¹²³⁴]+)?(?:[/·][A-Za-zΩ]+[⁻¹²³⁴]*)*(?![A-Za-z(₀-₉])/u)?.[0] : undefined;
      if (u && u.split(/[/·]/).every((p) => UNITS.has(p.replace(/[⁻¹²³⁴]/g, "")))) {
        out += `\\,\\mathrm{${[...u].map((x) => (SUP[x] ? x : x === "·" ? "\\cdot " : x === "Ω" ? "\\Omega " : x)).join("").replace(/[⁻¹²³⁴]+/g, (x) => `^{${[...x].map((y) => SUP[y]).join("")}}`)}}`;
        i += u.length; unit = false; fresh(); continue;
      }
      const f = FUNCS.find((n) => w.startsWith(n) && (w.length - n.length <= 1 || /^[a-z]{2}$/.test(w.slice(n.length)) === false));
      if (f && !chem) {
        out += f === "cosec" ? "\\operatorname{cosec}" : `\\${f}`; i += f.length;
        if (f === "lim" && s[i] === "(") { const e = group(s, i); if (e > 0) { out += `_{${run(s.slice(i + 1, e), chem)}}`; i = e + 1; } }
        out += " "; continue;
      }
      if (chem) { out += /^[a-z]$/.test(w) ? w : `\\mathrm{${w}}`; i += w.length; continue; }
      if (WORDS.has(w) || (w.length >= 4 && !/^[A-Z]{4}$/.test(w))) { out += `\\text{${w}}`; i += w.length; continue; }
      const l = w[0], mark = s[i + 1];
      if (mark === "\u20d7" || mark === "\u0302" || mark === "\u0304") { out += `\\${{ "\u20d7": "vec", "\u0302": "hat", "\u0304": "bar" }[mark]}{${l}}`; i += 2; continue; }
      out += l; i++; continue;
    }
    if (c === "î" || c === "ĵ") { out += `\\hat{${c === "î" ? "\\imath" : "\\jmath"}}`; i++; continue; }
    if (c === "k" && s[i + 1] === "\u0302") { out += "\\hat{k}"; i += 2; continue; }
    if (c === "\u200c" || c === "\u200d") { i++; continue; }
    if (c === "°" && /[CF]/.test(s[i + 1] ?? "")) { out += `^{\\circ}\\mathrm{${s[i + 1]}}`; i += 2; continue; }
    if (/[=+\-−×÷<>±≤≥≈≡∝→⇒⇌↔,;:∫∑]/u.test(c)) { out += SIGN[c] ?? c; i++; unit = false; fresh(); if ("−-".includes(c) && !out.slice(0, -1).trim()) atom = out.length - 1; continue; }
    if (c === "/") { out += "/"; i++; continue; }
    if (SIGN[c] !== undefined) { out += SIGN[c]; i++; continue; }
    if (/[।"'“”‘’!?.|*]/.test(c) || /[\u0980-\u09ff]/.test(c)) { out += /[\u0980-\u09ff।]/.test(c) ? `\\text{${c}}` : c; i++; continue; }
    throw 0;
  }
  return out;
}

const weak = (t: string) => OPER.test(t) || /^[(\[{|−+-]*(?:[A-Za-z…]|[0-9০-৯]+(?:[.,][0-9০-৯]+)*)[)\]}|,;:.]*$/.test(t);
const upright = (t: string) => UNITS.has(t.replace(/[,;.)]+$/, ""));

function plain(s: string, chem: boolean): Part[] {
  const out: Part[] = [], push = (t: string) => { const l = out.at(-1); if (l && "text" in l) l.text += t; else if (t) out.push({ text: t }); };
  const bits = s.split(/(\s+)/);
  const kind = bits.map((b) => (!b || /^\s/.test(b) ? " " : /[\u0980-\u09e5\u09f0-\u09ff]/.test(b) ? "w" : STRONG.test(b) || (!chem && FUNC.test(b)) ? "S" : weak(b) ? (OPER.test(b) ? "o" : "n") : /^[(\[|−+-]*[0-9০-৯]*[A-Za-z]{1,3}[)\]|,;.]*$/.test(b) && !WORDS.has(b) ? "v" : chem && /^[(\[]*[A-Z][A-Za-z0-9()\[\]⁺⁻–+-]*[)\],;.]*$/.test(b) && /\d|[a-z][A-Z]/.test(b) ? "S" : "w"));
  for (let i = 0; i < bits.length; ) {
    if (kind[i] === "w" || /^\s+$/.test(bits[i]) || !bits[i]) { push(bits[i++]); continue; }
    let e = i;
    while (e + 1 < bits.length && (kind[e + 1] !== " " ? kind[e + 1] !== "w" : !bits[e + 1].includes("\n") && e + 2 < bits.length && kind[e + 2] !== "w" && kind[e + 2] !== " ")) e++;
    const ks = kind.slice(i, e + 1), text = bits.slice(i, e + 1).join("");
    // A formula needs a sign of its own, or both sides of an operator, or a number with its unit.
    const yes = ks.includes("S") || (ks.includes("o") && ks.filter((k) => k === "n" || k === "v").length >= 2 && !/^[0-9০-৯]+ ?[-–:] ?[0-9০-৯]+$/.test(text)) || (ks.filter((k) => k !== " ").length === 2 && /^[−-]?[0-9০-৯.,]+ /.test(text) && upright(bits[e]));
    let lead = text.match(/^["'“‘]*/)![0], core = text.slice(lead.length), tail = core.match(/(?:[,;:.।?"'”’]|(?<![0-9A-Za-z০-৯)])!)*$/)![0];
    core = core.slice(0, core.length - tail.length);
    // A bracket opened or closed by the sentence around the formula belongs to the sentence.
    const many = (c: string) => core.split(c).length - 1;
    while (core.startsWith("(") && many("(") > many(")")) { lead += "("; core = core.slice(1); }
    while (core.endsWith(")") && many(")") > many("(")) { tail = `)${tail}`; core = core.slice(0, -1); }
    if (yes && core) {
      try { const tex = run(core, chem || CHEM.test(core)); push(lead); out.push({ tex, raw: core }); push(tail); } catch { push(text); }
    } else push(text);
    i = e + 1;
  }
  return out.filter((p) => !("text" in p) || p.text);
}

/** Subjects whose bare signs are formulas. In the others only $...$ counts. */
const MATHS = new Set(["math", "physics", "chemistry", "biology", "ict", "accounting", "finance", "economics", "admission", "mixed"]);
export function mathParts(s: string, subject?: string | null): Part[] {
  const out: Part[] = [], chem = subject === "chemistry" || subject === "biology", auto = !subject || MATHS.has(subject);
  for (const [i, b] of s.split(/\$([^$\n]+)\$/).entries()) {
    if (i % 2) out.push({ tex: b, raw: b });
    else if (b) out.push(...(auto && /[^\s\u0980-\u09ff।]/.test(b) ? plain(b, chem) : [{ text: b }]));
  }
  return out;
}

/** Splits a worked answer into the solution and its shortcut. */
export function solution(s: string | null | undefined): { steps: string; trick: string | null } {
  const [steps, trick] = (s ?? "").split(/\n?\s*MMH Trick:\s*/);
  return { steps: steps.trim(), trick: trick?.trim() || null };
}
