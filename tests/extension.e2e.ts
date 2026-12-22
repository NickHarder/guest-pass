/**
 * Guest Pass end to end: the built extension in Chromium, on the made-up pages in `tests/pages/`
 * served at checkout-like addresses of a made-up shop.
 *
 * - On a sign-in wall with the guest link at the bottom, the card appears above the form, and its
 *   button takes the store's own guest link.
 * - On a checkout, the store's ticked sign-up boxes are unticked with a note each, terms and
 *   billing boxes are left alone, and Undo ticks a box again.
 * - On a checkout that doesn't mark them, phone, birthday and similar fields get an Optional tag.
 * - Switched off for the site, everything it drew goes, and the boxes are ticked again.
 * - On a news site's sign-in wall, the card says "without an account", and a panel above the
 *   "Continue with" row says what each sign-in shares; a blog's share links stay quiet.
 * - On Google's own sign-in page, a bar says what the site is asking for.
 * - A sign-in form in a web component, or in a frame from another site, is read too.
 * - The pieces drawn on pages, and the popup, welcome and privacy pages pass axe-core in light and dark.
 *
 * Guest Pass draws in closed shadow roots, so its pieces are read and clicked through the DevTools
 * protocol, which sees inside them.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page, type Worker } from "playwright";
import { rolldown } from "rolldown";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/** axe-core's script, run in each extension page for the accessibility checks. */
const AXE_SOURCE = readFileSync(
  createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
  "utf8",
);

/** The built extension, which `npm run e2e` writes before this test runs. */
const BUILT_EXTENSION_FOLDER = join(import.meta.dirname, "..", "dist");

/** The made-up shop's address. */
const SHOP = "https://shop.example";

/** A made-up news site, a made-up blog, and Google's sign-in address, served from made-up pages. */
const NEWS = "https://ledger.example";
const BLOG = "https://rye.example";

/** Where a made-up shop keeps its sign-in form, on another site, in a frame. */
const LOGIN = "https://id.example";
const GOOGLE_CONSENT =
  "https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=https%3A%2F%2Fledger.example%2Fauth%2Fcallback&response_type=code&scope=openid%20email%20profile%20https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fcontacts.readonly";

/** The made-up pages, by the address they are served at. */
const PAGES: Readonly<Record<string, string>> = {
  [`${NEWS}/2026/river-towns`]: "news-sign-in-wall.html",
  [`${BLOG}/rye-bread`]: "blog-share-links.html",
  [`${SHOP}/account/login?return=checkout`]: "retailer-sign-in.html",
  [`${SHOP}/checkouts/cn/abc`]: "shopify-checkout.html",
  [`${SHOP}/checkout/`]: "woo-checkout.html",
  [`${SHOP}/checkout/sign-in`]: "busy-columns.html",
  [`${SHOP}/checkout/details`]: "redrawn-checkout.html",
  [`${SHOP}/shop/search`]: "own-choices.html",
  [`${SHOP}/checkout/your-details`]: "opt-out-form.html",
  [`${SHOP}/kasse`]: "web-component-login.html",
  [`${SHOP}/checkout/framed`]: "framed-login.html",
  [`${LOGIN}/login`]: "retailer-sign-in.html",
};

/** A node as the DevTools protocol describes it. */
interface DomNode {
  readonly nodeName: string;
  readonly nodeValue?: string;
  readonly backendNodeId: number;
  readonly attributes?: string[];
  readonly children?: DomNode[];
  readonly shadowRoots?: DomNode[];
  readonly contentDocument?: DomNode;
}

let context: BrowserContext;
let worker: Worker;
let extensionId: string;

beforeAll(async () => {
  context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "guest-pass-e2e-")), {
    channel: "chromium",
    locale: "en-US",
    args: [
      `--disable-extensions-except=${BUILT_EXTENSION_FOLDER}`,
      `--load-extension=${BUILT_EXTENSION_FOLDER}`,
    ],
  });
  const serve = (route: import("playwright").Route) => {
    const address = route.request().url();
    const fileName = PAGES[address] ?? PAGES[address.split("?")[0] ?? ""];
    const body = fileName
      ? readFileSync(join(import.meta.dirname, "pages", fileName), "utf8")
      : `<!doctype html><html><head><title>Page</title></head><body><h1 id="landed">${new URL(route.request().url()).pathname}</h1></body></html>`;
    return route.fulfill({ contentType: "text/html", body });
  };
  for (const site of [SHOP, NEWS, BLOG, LOGIN]) await context.route(`${site}/**`, serve);
  await context.route("https://accounts.google.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><html><head><title>Sign in with Google</title></head><body><main><h1 id="consent">Choose an account</h1></main></body></html>`,
    }),
  );
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  extensionId = new URL(worker.url()).host;
  const welcome = context.pages().find((page) => page.url().endsWith("/welcome.html"));
  await welcome?.close();
});

afterAll(async () => {
  await context.close();
});

/** The text under a node, shadow roots included. */
function textOf(node: DomNode): string {
  if (node.nodeName === "#text") return node.nodeValue ?? "";
  if (node.nodeName === "STYLE") return "";
  return [...(node.shadowRoots ?? []), ...(node.children ?? [])].map(textOf).join("");
}

/** Every node of the page, closed shadow roots included. */
async function allNodes(page: Page): Promise<DomNode[]> {
  const session = await context.newCDPSession(page);
  try {
    const { root } = (await session.send("DOM.getDocument", { depth: -1, pierce: true })) as {
      root: DomNode;
    };
    const nodes: DomNode[] = [];
    const visit = (node: DomNode): void => {
      nodes.push(node);
      const framed = node.contentDocument ? [node.contentDocument] : [];
      for (const child of [...(node.shadowRoots ?? []), ...(node.children ?? []), ...framed]) {
        visit(child);
      }
    };
    visit(root);
    return nodes;
  } finally {
    await session.detach();
  }
}

/** The text of each of Guest Pass's pieces with this element name, in page order. */
async function piecesText(page: Page, tagName: string): Promise<string[]> {
  return (await allNodes(page))
    .filter((node) => node.nodeName === tagName.toUpperCase())
    .map((node) => textOf(node).replace(/\s+/g, " ").trim());
}

/** Click the button with these words inside one of Guest Pass's pieces. */
async function clickOwnButton(page: Page, words: string, index = 0): Promise<void> {
  const buttons = (await allNodes(page)).filter(
    (node) => node.nodeName === "BUTTON" && textOf(node).trim() === words,
  );
  const button = buttons[index];
  if (!button) throw new Error(`no button "${words}"`);
  const session = await context.newCDPSession(page);
  try {
    await session.send("DOM.scrollIntoViewIfNeeded", { backendNodeId: button.backendNodeId });
    const { model } = (await session.send("DOM.getBoxModel", {
      backendNodeId: button.backendNodeId,
    })) as { model: { content: number[] } };
    const [x1 = 0, y1 = 0, , , x3 = 0, y3 = 0] = model.content;
    await page.mouse.click((x1 + x3) / 2, (y1 + y3) / 2);
  } finally {
    await session.detach();
  }
}

/**
 * Ask the front tab's content script for its report, from the service worker, as the popup does.
 * Guest Pass has no `tabs` permission, so the tab is found as the active one, not by address.
 */
async function reportOf(page: Page): Promise<unknown> {
  await page.bringToFront();
  return worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab?.id === undefined) return null;
    return chrome.tabs.sendMessage(tab.id, { type: "guest-pass/get-report" }, { frameId: 0 });
  });
}

/** Open a made-up page and wait for Guest Pass to read it. */
async function openShopPage(address: string): Promise<Page> {
  const page = await context.newPage();
  await page.goto(address);
  await page.waitForTimeout(700);
  return page;
}

/** Whether each named box is ticked. */
async function ticked(page: Page, ids: readonly string[]): Promise<boolean[]> {
  return Promise.all(ids.map((id) => page.isChecked(`#${id}`)));
}

/** What axe finds wrong on a page its script has been put on. */
async function axeViolations(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: () => Promise<{ violations: unknown[] }> } })
      .axe;
    const result = await axe.run();
    return result.violations.map((violation) => {
      const { id, nodes } = violation as { id: string; nodes: Array<{ target: string[] }> };
      return `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`;
    });
  });
}

/**
 * A script that draws one of each of Guest Pass's pieces on a page, in open shadow roots: axe can't
 * see inside the closed ones the extension uses.
 */
async function piecesScript(): Promise<string> {
  const source = join(import.meta.dirname, "..", "src");
  const bundle = await rolldown({
    input: "pieces",
    plugins: [
      {
        name: "pieces",
        resolveId: (id) => (id === "pieces" ? id : null),
        load: (id) =>
          id === "pieces"
            ? `import { makeGuestCard, makeOptionalTag, makeSecondLookBar, makeSignInPanel, makeUntickNote } from ${JSON.stringify(join(source, "page-view.ts"))};
               import { mostPrivate, sharingFor } from ${JSON.stringify(join(source, "sign-in-scope.ts"))};
               const attach = Element.prototype.attachShadow;
               Element.prototype.attachShadow = function () { return attach.call(this, { mode: "open" }); };
               const none = () => {};
               const sharings = [sharingFor("google", null), sharingFor("facebook", ["user_birthday"]), sharingFor("apple", null)];
               const main = document.createElement("main");
               main.append(...document.body.childNodes);
               const label = document.createElement("label");
               const field = document.createElement("input");
               label.append("Phone ", makeOptionalTag(document), field);
               main.append(makeGuestCard(document, { onContinue: none, onHide: none }),
                 makeSignInPanel(document, sharings, mostPrivate(sharings), none), label,
                 makeUntickNote(document, { onUndo: () => true }));
               document.body.append(makeSecondLookBar(document, sharings[1], "shop.example", none), main);
               document.documentElement.lang = "en";`
            : null,
      },
    ],
  });
  const { output } = await bundle.generate({ format: "iife" });
  await bundle.close();
  return output[0].code;
}

describe("Guest Pass, end to end", () => {
  it("puts guest checkout first on a sign-in wall, and its button takes the store's guest link", async () => {
    const page = await openShopPage(`${SHOP}/account/login?return=checkout`);
    expect(await piecesText(page, "guest-pass-card")).toEqual([
      "Guest checkout is available.Continue as guest×",
    ]);
    const cardIsFirst = await page.evaluate(() => {
      const card = document.querySelector("guest-pass-card");
      const form = document.getElementById("sign-in");
      return card?.nextElementSibling === form && card?.getAttribute("aria-label") === "Guest Pass";
    });
    expect(cardIsFirst).toBe(true);
    expect(await reportOf(page)).toMatchObject({ wall: "guest-put-first" });
    await clickOwnButton(page, "Continue as guest");
    await page.waitForURL(`${SHOP}/checkout/guest`);
    expect(await page.locator("#landed").textContent()).toBe("/checkout/guest");
    await page.close();
  });

  it("works on a news site's sign-in wall: the guest card, and what each sign-in shares", async () => {
    const page = await openShopPage(`${NEWS}/2026/river-towns`);
    expect(await piecesText(page, "guest-pass-card")).toEqual([
      "You can go on without an account.Continue without an account×",
    ]);
    expect(await piecesText(page, "guest-pass-sign-in")).toEqual([
      "What each sign-in shares" +
        "Google: name, email address and profile picture." +
        "Facebook: name, email address, profile picture, birthday and friends who use this site." +
        "Apple: at most name and email address.Shares the leastApple lets you hide your email address.×",
    ]);
    const order = await page.evaluate(() =>
      [...(document.getElementById("wall")?.children ?? [])].map(
        (child) => child.id || child.tagName.toLowerCase(),
      ),
    );
    expect(order).toEqual([
      "h2",
      "guest-pass-card",
      "guest-pass-sign-in",
      "social-row",
      "email-form",
      "p",
    ]);
    expect(await reportOf(page)).toMatchObject({
      wall: "guest-put-first",
      onCheckout: false,
      signInButtons: 3,
      mostPrivate: "Apple",
    });
    await clickOwnButton(page, "×", 1);
    await expect.poll(() => piecesText(page, "guest-pass-sign-in")).toEqual([]);
    expect(await piecesText(page, "guest-pass-card")).toHaveLength(1);
    await page.close();
  });

  it("says on Google's own sign-in page what the site is asking for", async () => {
    const page = await openShopPage(GOOGLE_CONSENT);
    expect(await piecesText(page, "guest-pass-second-look")).toEqual([
      "ledger.example is asking Google for name, email address, profile picture and your contacts.×",
    ]);
    expect(await reportOf(page)).toMatchObject({ secondLookFor: "ledger.example" });
    await page.close();
  });

  it("stays quiet on a blog's share links", async () => {
    const page = await openShopPage(`${BLOG}/rye-bread`);
    expect(await piecesText(page, "guest-pass-sign-in")).toEqual([]);
    expect(await piecesText(page, "guest-pass-card")).toEqual([]);
    expect(await reportOf(page)).toMatchObject({ signInButtons: 0, wall: "none" });
    await page.close();
  });

  it("hides the card when asked", async () => {
    const page = await openShopPage(`${SHOP}/account/login?return=checkout`);
    await clickOwnButton(page, "×");
    await expect.poll(() => piecesText(page, "guest-pass-card")).toEqual([]);
    await page.close();
  });

  it("unticks the store's sign-up boxes, leaves terms alone, and Undo ticks one again", async () => {
    const page = await openShopPage(`${SHOP}/checkouts/cn/abc`);
    expect(await ticked(page, ["marketing", "sms", "save", "billing", "terms"])).toEqual([
      false,
      false,
      false,
      true,
      true,
    ]);
    expect(await piecesText(page, "guest-pass-note")).toEqual([
      "Unticked by Guest Pass.Undo",
      "Unticked by Guest Pass.Undo",
      "Unticked by Guest Pass.Undo",
    ]);
    expect(await piecesText(page, "guest-pass-tag")).toEqual([]);
    await clickOwnButton(page, "Undo", 0);
    await expect.poll(() => page.isChecked("#marketing")).toBe(true);
    await expect.poll(() => piecesText(page, "guest-pass-note")).toContain("Ticked again.");
    await expect
      .poll(() => reportOf(page))
      .toMatchObject({ skippableFields: 1, untickedBoxes: 2, wall: "none" });
    await page.close();
  });

  it("tags the personal fields a checkout doesn't require", async () => {
    const page = await openShopPage(`${SHOP}/checkout/`);
    expect(await piecesText(page, "guest-pass-tag")).toHaveLength(4);
    const taggedLabels = await page.evaluate(() =>
      [...document.querySelectorAll("guest-pass-tag")].map((tag) =>
        tag.parentElement?.getAttribute("for"),
      ),
    );
    expect(taggedLabels).toEqual([
      "billing_phone",
      "billing_birthday",
      "billing_gender",
      "order_heard",
    ]);
    expect(await page.isChecked("#createaccount")).toBe(false);
    await page.close();
  });

  it("shows a hidden card again when an app moves to another page without loading", async () => {
    const page = await openShopPage(`${SHOP}/account/login?return=checkout`);
    await clickOwnButton(page, "×");
    await expect.poll(() => piecesText(page, "guest-pass-card")).toEqual([]);
    await page.evaluate(() => {
      history.pushState({}, "", "/checkout/sign-in-again");
      document.body.append(document.createElement("p"));
    });
    await expect.poll(() => piecesText(page, "guest-pass-card")).toHaveLength(1);
    await page.close();
  });

  it("keeps its spacing on a site whose styles reset every margin, on a narrow page", async () => {
    const page = await openShopPage(`${SHOP}/account/login?return=checkout`);
    await page.setViewportSize({ width: 340, height: 700 });
    await page.addStyleTag({ content: "main > *, main > * + * { margin: 0; display: inline; }" });
    const { gap, height } = await page.evaluate(() => {
      const card = document.querySelector("guest-pass-card");
      const box = card?.getBoundingClientRect();
      const next = card?.nextElementSibling?.getBoundingClientRect();
      return { gap: (next?.top ?? 0) - (box?.bottom ?? 0), height: box?.height ?? 0 };
    });
    expect(gap).toBeGreaterThanOrEqual(12);
    expect(height).toBeLessThan(120);
    await page.close();
  });

  it("reads a page that never stays still, and puts its card above the columns", async () => {
    const page = await openShopPage(`${SHOP}/checkout/sign-in`);
    await expect
      .poll(() => piecesText(page, "guest-pass-card"), { timeout: 4000 })
      .toEqual(["Guest checkout is available.Continue as guest×"]);
    expect(
      await page.evaluate(() => document.querySelector("guest-pass-card")?.nextElementSibling?.id),
    ).toBe("columns");
    expect(await reportOf(page)).toMatchObject({ signInButtons: 1 });
    await page.close();
  });

  it("never tags a field whose star the shop's styles draw, and tags beside a field whose label is off screen", async () => {
    const page = await openShopPage(`${SHOP}/checkout/details`);
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll("guest-pass-tag")].map(
          (tag) => tag.previousElementSibling?.id,
        ),
      ),
    ).toEqual(["birthday"]);
    await page.close();
  });

  it("keeps the shopper's own tick when the shop draws its boxes afresh", async () => {
    const page = await openShopPage(`${SHOP}/checkout/details`);
    expect(await ticked(page, ["news", "texts"])).toEqual([false, false]);
    await page.locator("label", { hasText: "Email me offers" }).click();
    await clickOwnButton(page, "Undo");
    expect(await ticked(page, ["news", "texts"])).toEqual([true, true]);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("texts");
    await page.locator("#redraw").click();
    await page.waitForTimeout(700);
    expect(await ticked(page, ["news", "texts"])).toEqual([true, true]);
    expect(await piecesText(page, "guest-pass-note")).toEqual([]);
    await page.close();
  });

  it("leaves a box that keeps you out ticked, and your own tick on a form sent back", async () => {
    const page = await openShopPage(`${SHOP}/checkout/your-details`);
    const offers = page.locator("#offers");
    await expect.poll(() => offers.isChecked()).toBe(false);
    expect(await page.locator("#no-account").isChecked()).toBe(true);
    await offers.check();
    await page.fill("#email", "someone@shop.example");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.waitForURL(/email=/);
    await page.waitForTimeout(1500);
    expect(await offers.isChecked()).toBe(true);
    await page.close();
  });

  it("leaves a search filter and the shopper's saved choices ticked", async () => {
    const page = await openShopPage(`${SHOP}/shop/search`);
    expect(await ticked(page, ["filter", "chosen"])).toEqual([true, true]);
    await page.close();
  });

  it("reads a German sign-in kept in a web component that starts late, its shadow root closed", async () => {
    const page = await openShopPage(`${SHOP}/kasse`);
    await expect.poll(() => piecesText(page, "guest-pass-card"), { timeout: 5000 }).toHaveLength(1);
    expect(await piecesText(page, "guest-pass-sign-in")).toHaveLength(1);
    expect(await piecesText(page, "guest-pass-note")).toHaveLength(1);
    expect(await reportOf(page)).toMatchObject({
      wall: "guest-put-first",
      signInButtons: 1,
      untickedBoxes: 1,
    });
    await clickOwnButton(page, "Continue as guest");
    await expect.poll(() => page.title()).toBe("guest");
    await page.close();
  });

  it("reads a sign-in form kept in a frame from another site, but not in a frame the size of an ad", async () => {
    const page = await openShopPage(`${SHOP}/checkout/framed`);
    await expect.poll(() => reportOf(page)).toMatchObject({ wall: "guest-put-first" });
    const cards = await Promise.all(
      page.frames().map((frame) => frame.locator("guest-pass-card").count()),
    );
    expect(cards.sort()).toEqual([0, 0, 1]);
    await worker.evaluate(() =>
      chrome.storage.local.set({ guestPassSettings: { offSites: ["shop.example"] } }),
    );
    await expect.poll(() => reportOf(page)).toMatchObject({ isOff: true });
    await expect.poll(() => page.frameLocator("#login").locator("guest-pass-card").count()).toBe(0);
    await worker.evaluate(() => chrome.storage.local.clear());
    await expect.poll(() => reportOf(page)).toMatchObject({ wall: "guest-put-first" });
    await page.evaluate(() => document.getElementById("login")?.remove());
    await expect.poll(() => reportOf(page)).toMatchObject({ wall: "none" });
    await page.close();
  });

  it("takes everything away, and ticks the boxes again, when switched off for the site", async () => {
    const page = await openShopPage(`${SHOP}/checkouts/cn/abc`);
    await worker.evaluate(async () => {
      await chrome.storage.local.set({
        guestPassSettings: {
          isOn: true,
          offSites: ["shop.example"],
          tagFields: true,
          untickBoxes: true,
        },
      });
    });
    await expect.poll(() => piecesText(page, "guest-pass-note")).toEqual([]);
    expect(await ticked(page, ["marketing", "sms", "save"])).toEqual([true, true, true]);
    expect(await reportOf(page)).toMatchObject({ isOff: true });
    await worker.evaluate(() => chrome.storage.local.clear());
    await page.close();
  });

  it("switches each part on and off from the popup", async () => {
    const popup = await context.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    await expect
      .poll(() => popup.locator("#page-line").textContent())
      .toBe("Guest Pass works on web pages.");
    await popup.locator("#tags-switch").click();
    await expect
      .poll(() => popup.locator("#tags-switch").getAttribute("aria-checked"))
      .toBe("false");
    await popup.locator("#main-switch").click();
    await expect.poll(() => popup.locator("#boxes-switch").isDisabled()).toBe(true);
    const stored = await worker.evaluate(() => chrome.storage.local.get("guestPassSettings"));
    expect(stored).toEqual({
      guestPassSettings: {
        isOn: false,
        offSites: [],
        tagFields: false,
        untickBoxes: true,
        showSignInScope: true,
      },
    });
    await worker.evaluate(() => chrome.storage.local.clear());
    await popup.close();
  });

  it("has no accessibility violations axe can find in the pieces it draws on pages", async () => {
    const page = await context.newPage();
    await page.goto(`${SHOP}/pieces`);
    await page.addScriptTag({ content: await piecesScript() });
    await page.evaluate(AXE_SOURCE);
    expect(await axeViolations(page)).toEqual([]);
    // The check only means something if axe really looked inside the pieces.
    const buttons = await page.locator("guest-pass-card button, guest-pass-note button").count();
    expect(buttons).toBe(3);
    await page.close();
  });

  for (const pageName of ["popup", "welcome", "privacy"] as const) {
    it(`has no accessibility violations axe can find on the ${pageName} page, light and dark`, async () => {
      for (const colorScheme of ["light", "dark"] as const) {
        const page = await context.newPage();
        await page.emulateMedia({ colorScheme });
        await page.goto(`chrome-extension://${extensionId}/${pageName}.html`);
        await page.waitForTimeout(200);
        await page.evaluate(AXE_SOURCE);
        const violations = await axeViolations(page);
        expect(violations, `${pageName} (${colorScheme}): ${violations.join("; ")}`).toEqual([]);
        await page.close();
      }
    });
  }
});
