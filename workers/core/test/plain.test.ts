import fs from "node:fs";
import { expect, test } from "vitest";
import { plainText } from "../plain.ts";

test("no emoji leaves TSC, and Bangla joins stay intact", () => {
  expect(plainText("🎁 ২ Connects পেয়েছেন!")).toBe("২ Connects পেয়েছেন!");
  expect(plainText("অনুরোধ ✏️")).toBe("অনুরোধ");
  expect(plainText("র\u200d্যাব ৳১০০ → ১ ©")).toBe("র\u200d্যাব ৳১০০ → ১ ©");
});
test("no emoji in the source", () => {
  const bad = ["app", "workers/core", "functions"].flatMap((d) =>
    fs.readdirSync(d, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !/test|\.d\.ts/.test(f)).filter((f) => /[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(fs.readFileSync(`${d}/${f}`, "utf8"))),
  );
  expect(bad).toEqual([]);
});
