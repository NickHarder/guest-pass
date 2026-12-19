// @vitest-environment happy-dom
/**
 * Finding "Sign in with…" buttons on made-up pages: a news site's sign-in wall with scoped links,
 * an app's sign-in with Google's own button frame and an icon-only row, a link with GitHub scopes,
 * and a blog whose share links must stay quiet.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { readSignInWall } from "../src/checkout-page.ts";
import { readSignInButtons } from "../src/sign-in-buttons.ts";

/** Put a made-up page from `tests/pages/` into the test's document. */
function loadPage(fileName: string): Document {
  const html = readFileSync(join(import.meta.dirname, "pages", fileName), "utf8");
  document.documentElement.innerHTML = html.replace(/^<!doctype html>\s*/i, "");
  return document;
}

describe("readSignInButtons", () => {
  it("reads the scopes in a news site's sign-in links, and the provider of a plain button", () => {
    const found = readSignInButtons(loadPage("news-sign-in-wall.html"));
    expect(found?.buttons.map((button) => button.control.id)).toEqual([
      "google",
      "facebook",
      "apple",
    ]);
    const [google, facebook, apple] = found?.buttons ?? [];
    expect(google?.sharing.isAtLeast).toBe(false);
    expect(
      facebook?.sharing.items.filter((item) => item.isExtra).map((item) => item.words),
    ).toEqual(["birthday", "friends who use this site"]);
    expect(apple?.sharing.isAtLeast).toBe(true);
    expect(found?.panelAnchor.id).toBe("social-row");
  });

  it("still finds the guest option on a sign-in wall that isn't a store", () => {
    const reading = readSignInWall(loadPage("news-sign-in-wall.html"));
    expect(reading.kind).toBe("wall");
    if (reading.kind !== "wall") return;
    expect(reading.guestControl.id).toBe("later");
  });

  it("finds Google's own button frame and a site's sign-in links, not a link to a repository", () => {
    const found = readSignInButtons(loadPage("app-sign-in.html"));
    expect(found?.buttons.map((button) => button.sharing.provider)).toEqual([
      "google",
      "github",
      "microsoft",
    ]);
    expect(found?.buttons.some((button) => button.control.id === "github-repo-link")).toBe(false);
  });

  it("reads a GitHub link's scopes", () => {
    const found = readSignInButtons(loadPage("github-scopes.html"));
    expect(found?.buttons).toHaveLength(1);
    expect(found?.buttons[0]?.sharing.items.map((item) => item.words)).toEqual([
      "public profile",
      "all your repositories, private ones too",
      "email addresses",
    ]);
  });

  it("finds an icon-only row of buttons named only by provider", () => {
    document.documentElement.innerHTML = `<body><main><div id="row">
      <span><button id="g" aria-label="Google"></button></span>
      <span><button id="a"><img alt="Apple logo" src="data:,"></button></span>
    </div></main></body>`;
    const found = readSignInButtons(document);
    expect(found?.buttons.map((button) => button.control.id)).toEqual(["g", "a"]);
  });

  it("stays quiet on share links and a footer's social links", () => {
    expect(readSignInButtons(loadPage("blog-share-links.html"))).toBeNull();
    loadPage("news-sign-in-wall.html");
    for (const id of ["google", "facebook", "apple"]) document.getElementById(id)?.remove();
    expect(readSignInButtons(document)).toBeNull();
  });

  it("measures only the few controls whose words match, however long the page", () => {
    const links = Array.from(
      { length: 4000 },
      (_, index) =>
        `<p><a href="/story/${index}">Story number ${index} of the day</a> <button>Save</button></p>`,
    ).join("");
    document.documentElement.innerHTML = `<body><main>${links}<a href="/auth/google">Continue with Google</a></main></body>`;
    const measure = vi.spyOn(window, "getComputedStyle");
    const found = readSignInButtons(document);
    readSignInWall(document);
    expect(found?.buttons).toHaveLength(1);
    expect(measure.mock.calls.length).toBeLessThan(40);
    measure.mockRestore();
  });
});
