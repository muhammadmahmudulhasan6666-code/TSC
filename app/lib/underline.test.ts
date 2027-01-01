import { expect, it } from "vitest";
import { underlined } from "./underline";
const of = (q: string, o: string[] = []) => underlined(q, o).map(([a, b]) => q.slice(a, b));
it("draws the line where the paper had it", () => {
  const q = "Which underlined part is incorrect? Fiber is important element in nutrition and it aids in protecting the digestive tract as well.";
  expect(of(q, ["is important", "in", "protecting", "tract"])).toEqual(["is important", "in", "protecting", "tract"]);
  expect(of("Affluent people have an obligation. Substitute the underlined word 'affluent'-")).toEqual(["Affluent"]);
  expect(of("He will take examination. (underlined: take)")).toEqual(["take"]);
  expect(of("He has hardly any money on him. Underlined 'hardly' means-")).toEqual(["hardly"]);
  expect(of("'বিপন্ন মানবতার পাশে আমাদের দাঁড়ানো উচিত'- রেখাঙ্কিত 'পাশে' শব্দটির শ্রেণি")).toEqual(["পাশে"]);
});
it("draws nothing where it cannot tell", () => {
  expect(of("I ran into my teacher last night. The underlined phrase means-")).toEqual([]);
  expect(of("Which underlined part is incorrect? He go home.", ["He goes", "home"])).toEqual([]);
  expect(of("What is 2 + 2?", ["4"])).toEqual([]);
});
