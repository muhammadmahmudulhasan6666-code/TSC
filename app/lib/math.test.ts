// Every formula style found in the question bank, and that what comes out is LaTeX the typesetter accepts.
import { describe, expect, it } from "vitest";
import { mathParts, solution } from "./math";
import { toHtml } from "./katex";

const tex = (s: string, subject = "math") => mathParts(s, subject).map((p) => ("tex" in p ? `[${p.tex.trim()}]` : p.text)).join("");
describe("formulas", () => {
  it.each([
    ["3/2", "[\\frac{3}{2}]"], ["১০/৩৩", "[\\frac{১০}{৩৩}]"], ["−5/13", "[-\\frac{5}{13}]"], ["x²/2!", "[\\frac{x^{2}}{2!}]"], ["(2n + 1)π/2", "[\\frac{(2n + 1)\\pi }{2}]"],
    ["√(x + 1)/2", "[\\frac{\\sqrt{x + 1}}{2}]"], ["sin²θ = 1/4 হলে", "[\\sin ^{2}\\theta  = \\frac{1}{4}] হলে"], ["|A⃗ × B⃗|", "[\\left|\\vec{A} \\times  \\vec{B}\\right|]"],
  ])("%s", (a, b) => expect(tex(a).replace(/ +/g, " ")).toBe(b.replace(/ +/g, " ")));
  it("sets units upright and leaves plain words alone", () => {
    expect(tex("g = 9.8 m/s² ধরো", "physics")).toContain("\\mathrm{m/s^{2}}");
    expect(tex("ভরবেগ কাকে বলে?", "physics")).toBe("ভরবেগ কাকে বলে?");
    expect(tex("He/She went home", "english")).toBe("He/She went home");
  });
  it("keeps cells and compounds from turning into fractions", () => {
    expect(tex("Zn/Zn²⁺", "chemistry")).not.toContain("frac");
    expect(tex("H₂SO₄", "chemistry")).toBe("[\\mathrm{H}_{2}\\mathrm{SO}_{4}]");
  });
  it("sets what is written in dollars, with a catalyst over the arrow", () => {
    expect(mathParts("মান $\\frac{1}{2}$ হয়", "bangla")).toEqual([{ text: "মান " }, { tex: "\\frac{1}{2}", raw: "\\frac{1}{2}" }, { text: " হয়" }]);
    expect(toHtml("\\ce{N2 + 3H2 <=>[Fe][450\\,^\\circ C] 2NH3}")).toContain("katex");
    expect(toHtml("\\frac{1}{")).toBeNull();
  });
  it("finds the shortcut", () => expect(solution("ধাপ ১\nধাপ ২\nMMH Trick: সহজ")).toEqual({ steps: "ধাপ ১\nধাপ ২", trick: "সহজ" }));
});
