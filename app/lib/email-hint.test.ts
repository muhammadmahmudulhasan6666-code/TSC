import { describe, expect, it } from "vitest";
import { suggestEmail } from "./email-hint";

describe("suggestEmail", () => {
  it("fixes common typos", () => {
    expect(suggestEmail("rahim@gmial.com")).toBe("rahim@gmail.com");
    expect(suggestEmail("Rahim@GMAIL.CON")).toBe("rahim@gmail.com");
    expect(suggestEmail("a@yaho.com")).toBe("a@yahoo.com");
  });
  it("leaves correct or unknown domains alone", () => {
    expect(suggestEmail("rahim@gmail.com")).toBeNull();
    expect(suggestEmail("rahim@cuet.ac.bd")).toBeNull();
    expect(suggestEmail("not-an-email")).toBeNull();
  });
});
