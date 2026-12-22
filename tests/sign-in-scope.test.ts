/** What a "Sign in with…" button shares, in plain words, and reading a provider's sign-in address. */
import { describe, expect, it } from "vitest";

import { mostPrivate, readConsentAddress, sharingFor } from "../src/sign-in-scope.ts";

/** The words of a sharing, extras marked with stars, for short expectations. */
function wordsOf(provider: Parameters<typeof sharingFor>[0], scopes: string[] | null): string[] {
  return sharingFor(provider, scopes).items.map((item) =>
    item.isExtra ? `*${item.words}*` : item.words,
  );
}

describe("sharingFor", () => {
  it("says what a provider always shares, as at least, when the scopes can't be read", () => {
    const google = sharingFor("google", null);
    expect(google.certainty).toBe("at-least");
    expect(wordsOf("google", null)).toEqual(["name", "email address", "profile picture"]);
    expect(sharingFor("apple", null).note).toBe("Apple lets you hide your email address.");
  });

  it("reads Google's basic scopes as name, email and picture, with nothing extra", () => {
    expect(wordsOf("google", ["openid", "email", "profile"])).toEqual([
      "name",
      "email address",
      "profile picture",
    ]);
    expect(
      wordsOf("google", [
        "https://www.googleapis.com/auth/userinfo.email",
        "https://www.googleapis.com/auth/drive.readonly",
      ]),
    ).toEqual(["email address", "*all your Google Drive files*"]);
  });

  it("marks what goes beyond the basic profile as extra", () => {
    expect(
      wordsOf("facebook", ["public_profile", "email", "user_birthday", "user_friends"]),
    ).toEqual([
      "name",
      "email address",
      "profile picture",
      "*birthday*",
      "*friends who use this site*",
    ]);
    expect(wordsOf("github", ["repo", "user:email"])).toEqual([
      "public profile",
      "*all your repositories, private ones too*",
      "*email addresses*",
    ]);
  });

  it("shows a scope it doesn't know by its own name, as extra", () => {
    expect(wordsOf("microsoft", ["openid", "Tasks.ReadWrite"])).toEqual(['*"tasks.readwrite"*']);
  });

  it("falls back to the basic set when the scopes add nothing a person would notice", () => {
    expect(sharingFor("google", ["openid"]).certainty).toBe("at-least");
  });
});

describe("sharingFor, where a wrong word would mislead", () => {
  it("never leaves out full access to Gmail", () => {
    expect(wordsOf("google", ["email", "https://mail.google.com/"])).toEqual([
      "email address",
      "*all your Gmail, with changes*",
    ]);
  });

  it("counts Facebook's name and picture even when the link asks only for an email address", () => {
    expect(wordsOf("facebook", ["email"])).toEqual(["name", "email address", "profile picture"]);
  });

  it("says at most for Apple, which shares nothing more than a name and an email address", () => {
    expect(sharingFor("apple", null).certainty).toBe("at-most");
  });

  it("doesn't repeat a site's own long or odd text, and keeps a long list short", () => {
    expect(wordsOf("google", ["is-safe!!<b>", "z".repeat(200)])).toEqual([
      "*something Guest Pass doesn't recognise*",
    ]);
    const many = wordsOf(
      "google",
      Array.from({ length: 12 }, (_, index) => `scope${index}`),
    );
    expect(many).toHaveLength(6);
    expect(many.at(-1)).toBe("*7 more things*");
  });
});

describe("readConsentAddress", () => {
  it("names the site behind Google's pop-up, and no site for an app's own address", () => {
    const from = (back: string) =>
      readConsentAddress(
        `https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=${encodeURIComponent(back)}`,
      )?.site;
    expect(from("storagerelay://https/www.ledger.example?id=auth1")).toBe("ledger.example");
    expect(from("com.ledger.app:/callback")).toBeNull();
    expect(from("postmessage")).toBeNull();
  });

  it("reads the request while the provider asks you to sign in first", () => {
    const approval = "client_id=1&redirect_uri=https%3A%2F%2Fledger.example%2Fcb&scope=email";
    expect(
      readConsentAddress(`https://accounts.google.com/v3/signin/identifier?${approval}`),
    ).toEqual({ provider: "google", scopes: ["email"], site: "ledger.example" });
    expect(
      readConsentAddress(
        `https://github.com/login?client_id=1&return_to=${encodeURIComponent(`/login/oauth/authorize?${approval}`)}`,
      ),
    ).toEqual({ provider: "github", scopes: ["email"], site: "ledger.example" });
    expect(
      readConsentAddress(
        `https://www.facebook.com/login.php?next=${encodeURIComponent(`https://www.facebook.com/v19.0/dialog/oauth?${approval}`)}`,
      ),
    ).toEqual({ provider: "facebook", scopes: ["email"], site: "ledger.example" });
  });

  it("doesn't follow a return address to another site", () => {
    const next = encodeURIComponent("https://github.com/login/oauth/authorize?client_id=1");
    expect(readConsentAddress(`https://ledger.example/login?next=${next}`)).toBeNull();
  });

  it("reads the provider, the scopes and the site that asked", () => {
    expect(
      readConsentAddress(
        "https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=https%3A%2F%2Fwww.ledger.example%2Fcb&scope=openid%20email",
      ),
    ).toEqual({ provider: "google", scopes: ["openid", "email"], site: "ledger.example" });
    expect(
      readConsentAddress(
        "https://www.facebook.com/v19.0/dialog/oauth?client_id=2&redirect_uri=https%3A%2F%2Fa.example%2F&scope=public_profile,email",
      ),
    ).toEqual({ provider: "facebook", scopes: ["public_profile", "email"], site: "a.example" });
  });

  it("is null for a provider's other pages and for any other site", () => {
    expect(readConsentAddress("https://accounts.google.com/ServiceLogin")).toBeNull();
    expect(readConsentAddress("https://www.facebook.com/ledger")).toBeNull();
    expect(readConsentAddress("https://ledger.example/o/oauth2/v2/auth")).toBeNull();
    expect(readConsentAddress("not an address")).toBeNull();
  });
});

describe("mostPrivate", () => {
  it("names the sign-in that clearly shares the least", () => {
    expect(
      mostPrivate([
        sharingFor("google", null),
        sharingFor("apple", null),
        sharingFor("facebook", ["public_profile", "email", "user_friends"]),
      ]),
    ).toBe("apple");
  });

  it("never names a sign-in whose list is only the least it shares", () => {
    expect(mostPrivate([sharingFor("google", null), sharingFor("facebook", null)])).toBeNull();
    expect(mostPrivate([sharingFor("google", null), sharingFor("x", null)])).toBeNull();
    expect(mostPrivate([sharingFor("apple", null), sharingFor("x", null)])).toBe("apple");
  });

  it("names none for one button, or a tie", () => {
    expect(mostPrivate([sharingFor("google", null)])).toBeNull();
    expect(mostPrivate([sharingFor("google", null), sharingFor("linkedin", null)])).toBeNull();
  });
});
