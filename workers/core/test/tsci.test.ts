import { expect, test } from "vitest";
import { levelRule, teaches } from "../suggest.ts";
import { PAGES, QUICK, prompt, readyAnswer, type TsciFacts } from "../tsci.ts";

const f: TsciFacts = { prices: [{ code: "contact_unlock", name: "Unlock", bdt: 100 }], teachers: 51, districts: 9, signedIn: false, role: null, admin: null };
test("every quick question has its own ready answer, and its links exist", () => {
  for (const l of ["bn", "en"] as const) {
    const out = QUICK[l].map((q) => readyAnswer(q, l, f)!);
    expect(new Set(out).size).toBe(4);
    for (const m of out.join(" ").matchAll(/\]\(([^)]+)\)/g)) expect(PAGES).toContain(m[1]);
  }
});
test("only an admin's question carries the totals and admin pages", () => {
  expect(prompt(f, "bn")).not.toContain("/admin");
  expect(prompt({ ...f, admin: { users: 359 } }, "bn")).toContain('"users":359');
});
test("levels and subjects match exactly", () => {
  expect(levelRule("class_10")!.test("Higher Secondary (Class 11-12)")).toBe(false);
  expect(levelRule("class_10")!.test("Junior Secondary (Class 6-8), Secondary (Class 9-10)")).toBe(true);
  expect(levelRule("class_7")!.test("Secondary (Class 9-10)")).toBe(false);
  expect(teaches("Mathematics", ["Higher Mathematics"])).toBe(false);
  expect(teaches("Finance", ["Accounting", "Finance & Banking, Management"])).toBe(true);
});
