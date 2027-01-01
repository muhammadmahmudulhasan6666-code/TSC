/** Words a question calls underlined, in the order they stand. The paper had a line under them; on the screen it is drawn here, and the text stays as it was. */
export function underlined(q: string, options: string[]): [from: number, to: number][] {
  if (!/underlined|রেখাঙ্কিত/i.test(q)) return [];
  const which = /^\s*Which underlined [^?]*\?/i.exec(q);
  const words = which ? options : [/(?:underlined(?: word| phrase| part| idiom)?:? ?|রেখাঙ্কিত )['"‘“]?([^'"’”)]+)['"’”)]/i.exec(q)?.[1] ?? ""];
  const out: [number, number][] = [], low = q.toLowerCase();
  let at = which ? which[0].length : 0;
  for (const w of words.map((v) => v.trim().replace(/\.$/, "").toLowerCase()).filter(Boolean)) {
    let i = low.indexOf(w, at);
    // A whole word, not a piece of a longer one.
    while (i >= 0 && (/[a-z]/.test(low[i - 1] ?? "") || /[a-z]/.test(low[i + w.length] ?? ""))) i = low.indexOf(w, i + 1);
    if (i < 0) return []; // not sure of every line: draw none
    out.push([i, i + w.length]);
    if (which) at = i + w.length;
  }
  return out;
}
