/**
 * The pictures the store images are built from, taken from the real, built extension in Chromium
 * on the made-up shop in `store/` (Larkspur Goods, no real store's name or look): the sign-in wall
 * with Guest Pass, the checkout form with its tags and unticked boxes, a made-up news site's
 * sign-in wall with the panel that says what each sign-in shares (The Fenwick Courier), and the
 * popup reporting on it. `promo-video-shots.ts` takes the videos' pictures in the same browser.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { type BrowserContext, chromium, type Page, type Worker } from "playwright";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** The made-up shop's addresses: a sign-in wall and a checkout, as Guest Pass would meet them. */
export const SHOP_SIGN_IN_ADDRESS = "https://larkspur.example/account/login?return=checkout";
export const SHOP_CHECKOUT_ADDRESS = "https://larkspur.example/checkouts/guest";

/** The made-up news site's article, behind a sign-in wall with "Continue with" buttons. */
export const NEWS_ADDRESS = "https://fenwickcourier.example/2026/river-towns";

/** A node as the DevTools protocol describes it. */
interface DomNode {
  readonly backendNodeId: number;
  readonly nodeName: string;
  readonly children?: DomNode[];
  readonly shadowRoots?: DomNode[];
}

/**
 * The box of the first of Guest Pass's elements with this name, through its closed shadow root;
 * or, given a second name, of the first of those inside it.
 */
export async function ownElementBox(
  context: BrowserContext,
  page: Page,
  tagName: string,
  innerTagName?: string,
): Promise<{ x: number; y: number; width: number; height: number }> {
  const session = await context.newCDPSession(page);
  try {
    const { root } = (await session.send("DOM.getDocument", { depth: -1, pierce: true })) as {
      root: DomNode;
    };
    const firstIn = (node: DomNode | undefined, name: string): DomNode | undefined => {
      if (!node || node.nodeName === name.toUpperCase()) return node;
      for (const child of [...(node.children ?? []), ...(node.shadowRoots ?? [])]) {
        const match = firstIn(child, name);
        if (match) return match;
      }
      return undefined;
    };
    const outer = firstIn(root, tagName);
    const found = innerTagName ? firstIn(outer, innerTagName) : outer;
    if (!found) throw new Error(`no ${tagName} on the page`);
    const { model } = (await session.send("DOM.getBoxModel", {
      backendNodeId: found.backendNodeId,
    })) as { model: { border: number[] } };
    const [x1 = 0, y1 = 0, , , x3 = 0, y3 = 0] = model.border;
    return { x: x1, y: y1, width: x3 - x1, height: y3 - y1 };
  } finally {
    await session.detach();
  }
}

/** Every picture the store images and videos use. */
export interface Shots {
  /** The whole sign-in page with the card, 1060x700. */
  readonly signInWithCard: Buffer;
  /** The card alone, a little of the page around it. */
  readonly card: Buffer;
  /** The checkout form with Guest Pass. */
  readonly formAfter: Buffer;
  /** The news site's sign-in wall with the guest card and the sign-in panel, 1060x860. */
  readonly news: Buffer;
  /** Where the panel and the buttons under it sit in `news`, in CSS pixels. */
  readonly panelInNews: { x: number; y: number; width: number; height: number };
  /** The top of the popup open on the news site: its two main switches and this page's line. */
  readonly popupTop: Buffer;
}

/** A browser with the built extension in it, on made-up pages only. */
export interface DemoBrowser {
  readonly context: BrowserContext;
  readonly worker: Worker;
  /** Turn Guest Pass off or on for one made-up site. */
  readonly setSiteOff: (site: string, isOff: boolean) => Promise<void>;
}

/**
 * Open Chromium with the built extension, answering only the made-up pages' addresses.
 *
 * @param pageFiles - Each address, and the file in `store/` it shows.
 */
export async function openDemoBrowser(
  pageFiles: Readonly<Record<string, string>>,
): Promise<DemoBrowser> {
  const extensionFolder = join(REPOSITORY_ROOT, "dist");
  const context = await chromium.launchPersistentContext(
    mkdtempSync(join(tmpdir(), "guest-pass-profile-")),
    {
      channel: "chromium",
      viewport: { width: 1060, height: 700 },
      deviceScaleFactor: 2,
      colorScheme: "light",
      args: [
        `--disable-extensions-except=${extensionFolder}`,
        `--load-extension=${extensionFolder}`,
      ],
    },
  );
  await context.route("**/*", (route) => {
    const fileName = pageFiles[route.request().url()];
    if (fileName !== undefined) {
      const body = readFileSync(join(REPOSITORY_ROOT, "store", fileName), "utf8");
      return route.fulfill({ contentType: "text/html", body });
    }
    return route.request().url().startsWith("chrome-extension://")
      ? route.continue()
      : route.abort();
  });
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent("serviceworker"));
  await new Promise((resolve) => setTimeout(resolve, 1000));
  for (const page of context.pages()) if (page.url().includes("welcome")) await page.close();
  const setSiteOff = (site: string, isOff: boolean): Promise<void> =>
    worker.evaluate(
      async (offSites) => {
        await chrome.storage.local.set({
          guestPassSettings: { isOn: true, offSites, tagFields: true, untickBoxes: true },
        });
      },
      isOff ? [site] : [],
    );
  return { context, worker, setSiteOff };
}

/** Take the pictures, each at twice its CSS pixels. */
export async function takeShots(): Promise<Shots> {
  const { context, worker } = await openDemoBrowser({
    [SHOP_SIGN_IN_ADDRESS]: "demo-sign-in.html",
    [NEWS_ADDRESS]: "demo-news.html",
    [SHOP_CHECKOUT_ADDRESS]: "demo-checkout.html",
  });
  try {
    const extensionId = new URL(worker.url()).host;
    const page = await context.newPage();
    await page.goto(SHOP_SIGN_IN_ADDRESS);
    await page.waitForTimeout(800);
    const signInWithCard = await page.screenshot();
    const cardBox = await ownElementBox(context, page, "guest-pass-card");
    const card = await page.screenshot({
      clip: {
        x: cardBox.x - 30,
        y: cardBox.y - 82,
        width: cardBox.width + 60,
        height: cardBox.height + 176,
      },
    });

    await page.goto(SHOP_CHECKOUT_ADDRESS);
    await page.waitForTimeout(900);
    const formAfter = await page.locator("main").screenshot();

    await page.setViewportSize({ width: 1060, height: 860 });
    await page.goto(NEWS_ADDRESS);
    await page.waitForTimeout(900);
    await page.evaluate(() => window.scrollTo(0, 0));
    const news = await page.screenshot();
    const panelBox = await ownElementBox(context, page, "guest-pass-sign-in");
    const buttonsBox = await page.locator("#social-row").boundingBox();
    if (!buttonsBox) throw new Error("the news site's sign-in buttons didn't draw");
    const panelInNews = {
      x: panelBox.x - 20,
      y: panelBox.y - 14,
      width: panelBox.width + 40,
      height: buttonsBox.y + buttonsBox.height - panelBox.y + 30,
    };
    // The popup, opened on the news site: it asks that tab's own content script what it did.
    const checkoutTabId = await worker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      return tab?.id ?? -1;
    });
    const popupPage = await context.newPage();
    await popupPage.addInitScript((tabId) => {
      const realQuery = chrome.tabs.query.bind(chrome.tabs);
      chrome.tabs.query = (async () => {
        const tab = await chrome.tabs.get(tabId);
        return [{ ...tab, url: "https://fenwickcourier.example/2026/river-towns" }];
      }) as unknown as typeof realQuery;
    }, checkoutTabId);
    await popupPage.setViewportSize({ width: 640, height: 840 });
    await popupPage.goto(`chrome-extension://${extensionId}/popup.html`);
    // Shown at up to three times its size, so it is drawn at twice, then taken at twice that.
    await popupPage.addStyleTag({ content: "html { zoom: 2; }" });
    await popupPage.waitForTimeout(800);
    const topBox = await popupPage.locator("main").boundingBox();
    const partsBox = await popupPage.locator("main section").nth(2).boundingBox();
    if (!topBox || !partsBox) throw new Error("the popup didn't draw");
    const popupTop = await popupPage.screenshot({
      clip: { ...topBox, height: partsBox.y - topBox.y },
    });
    return {
      signInWithCard,
      card,
      formAfter,
      news,
      panelInNews,
      popupTop,
    };
  } finally {
    await context.close();
  }
}
