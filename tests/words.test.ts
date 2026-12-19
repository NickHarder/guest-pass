/** Matching a store's words, however it styles them. */
import { describe, expect, it } from "vitest";

import { containsPhrase, GUEST_PHRASES, normalizeWords } from "../src/words.ts";

describe("words", () => {
  it("matches guest options in capitals, with arrows and curly apostrophes", () => {
    for (const words of [
      "CHECKOUT  AS GUEST",
      "Continue as a guest →",
      "I\u2019m a guest",
      "Guest Checkout ›",
    ]) {
      expect(containsPhrase(normalizeWords(words), GUEST_PHRASES)).toBe(true);
    }
  });

  it("doesn't match a phrase inside a longer word", () => {
    expect(containsPhrase("guest checkouts", ["guest checkout"])).toBe(false);
    expect(containsPhrase("loginradius", ["login"])).toBe(false);
  });
});
