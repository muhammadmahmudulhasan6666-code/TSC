import { expect, test } from "vitest";
import { levelRule, teaches } from "../suggest.ts";
import { PAGES, QUICK, prompt, readyAnswer, tidy, type TsciFacts } from "../tsci.ts";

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
  expect(prompt({ ...f, admin: { users: 359 } }, "bn")).toContain("users 359");
});
test("a bare address becomes a readable name", () => {
  expect(tidy("দেখুন [/teachers](/teachers) বা [smart-match](/smart-match), [নিয়ম](/terms)", "bn")).toBe("দেখুন [Teacher দেখুন](/teachers) বা [Smart Match](/smart-match), [নিয়ম](/terms)");
});
test("an address in the middle of a sentence becomes a link", () => {
  expect(tidy("আগে /admin/support থেকে, পরে [Payment](/admin/payments)", "bn")).toBe("আগে [Support](/admin/support) থেকে, পরে [Payment](/admin/payments)");
});
test("levels and subjects match exactly", () => {
  expect(levelRule("class_10")!.test("Higher Secondary (Class 11-12)")).toBe(false);
  expect(levelRule("class_10")!.test("Junior Secondary (Class 6-8), Secondary (Class 9-10)")).toBe(true);
  expect(levelRule("class_7")!.test("Secondary (Class 9-10)")).toBe(false);
  expect(teaches("Mathematics", ["Higher Mathematics"])).toBe(false);
  expect(teaches("Finance", ["Accounting", "Finance & Banking, Management"])).toBe(true);
});
test("a teacher gets the teacher's steps, someone looking for one does not", () => {
  for (const q of ["আমি teacher, কীভাবে শুরু করব?", "আমি একজন শিক্ষক", "teacher হতে চাই", "I am a teacher"]) expect(readyAnswer(q, "en", f)).toContain("/register");
  for (const q of ["আমি শিক্ষক খুঁজছি", "আমি teacher চাই", "শিক্ষক কীভাবে খুঁজব?"]) expect(readyAnswer(q, "en", f)).not.toContain("/register");
});
