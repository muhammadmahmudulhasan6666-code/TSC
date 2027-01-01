// Loaded only when a page shows a formula.
import "katex/dist/katex.min.css";
import katex from "katex";
// \ce{...}: reactions with the catalyst over the arrow and the condition under it.
import "katex/contrib/mhchem";

/** HTML of a formula, or null when it cannot be set; the page then shows the plain text. */
export function toHtml(tex: string): string | null {
  try { return katex.renderToString(/\\(frac|ce|int|sum|lim|xrightarrow)/.test(tex) ? `\\displaystyle ${tex}` : tex, { throwOnError: true, strict: "ignore", output: "htmlAndMathml" }); } catch { return null; }
}
