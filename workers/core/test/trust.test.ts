import { expect, test } from "vitest";
import { trustOf } from "../trust.ts";

const t = { profile_completion_percentage: 100, average_rating: 0, total_reviews: 0, is_tsc_certified: false, verification_status: "verified" };
const by = (x: object, ...docs: string[]) => trustOf({ ...t, ...x }, new Set(docs)).total;

test("a complete profile with any checked ID starts at 80 or more, and the kinds of ID differ", () => {
  expect([by({}, "university_id"), by({}, "nid"), by({}, "nid", "university_id")]).toEqual([80, 82, 85]);
});
test("an unchecked, half-filled profile stays low", () => expect(by({ profile_completion_percentage: 50, verification_status: "pending" })).toBe(20));
test("good work reaches 100, poor reviews pull a complete profile down", () => {
  expect(trustOf({ ...t, average_rating: 5, total_reviews: 9, is_tsc_certified: true }, new Set(["nid", "university_id"]), 4).total).toBe(100);
  expect(by({ average_rating: 1.5, total_reviews: 5 }, "nid", "university_id")).toBe(70);
});
