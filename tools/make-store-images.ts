/**
 * Draw the Chrome Web Store images into `store/images/` from the real, built extension, in the
 * family's shared frames (`tools/store-frames.ts`, the same file in every extension of the family)
 * and in the brand guide's order: (1) the effect, the card over a made-up shop's sign-in wall;
 * (2) what each sign-in shares, on a made-up news site's wall; (3) the checkout form with its tags and unticked
 * boxes; (4) control, the top of the popup on the news site; (5) privacy, the closing line over four short facts. Then the
 * 440x280 small promo tile and the 1400x560 marquee tile. The shop and the news site are made up (`store/demo-*.html`).
 *
 * Run after `npm run build`: `node tools/make-store-images.ts` (needs Playwright's Chromium).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { takeShots } from "./promo-shots.ts";
import {
  cardPicture,
  croppedPicture,
  type FamilyMember,
  familyClosingLine,
  familyFontFaceCss,
  marqueeTilePage,
  marqueeTileSizeInPixels,
  pictureAreaHeightInPixels,
  privacyFactsPicture,
  screenshotPage,
  screenshotSizeInPixels,
  smallTilePage,
  smallTileSizeInPixels,
} from "./store-frames.ts";

/** The repository's root, one folder above this tool. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");

/** Where the images go. */
const STORE_IMAGES_FOLDER = join(REPOSITORY_ROOT, "store", "images");

/** Guest Pass's deep accent, as in `src/icons/icon.svg`. */
export const ACCENT_COLOR = "#4e5d12";

/** A PNG as a data address. */
function dataAddressOf(png: Buffer): string {
  return `data:image/png;base64,${png.toString("base64")}`;
}

/** Draw one page of HTML at a size and return it as a PNG, once its pinned font has loaded. */
async function drawImage(
  page: Page,
  size: { width: number; height: number },
  pageHtml: string,
): Promise<Buffer> {
  await page.setViewportSize(size);
  await page.setContent(pageHtml);
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot();
}

/** Write one image into `store/images/`. */
function writeStoreImage(fileName: string, image: Buffer): void {
  writeFileSync(join(STORE_IMAGES_FOLDER, fileName), image);
  console.log(`store/images/${fileName}`);
}

/** Guest Pass as the family's frames need it. */
export function guestPassMember(): FamilyMember {
  const iconSvg = readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg"), "utf8");
  return {
    name: "Guest Pass",
    deepAccent: ACCENT_COLOR,
    iconDataUrl: `data:image/svg+xml;base64,${Buffer.from(iconSvg).toString("base64")}`,
  };
}

/** Draw every store image. */
async function main(): Promise<void> {
  mkdirSync(STORE_IMAGES_FOLDER, { recursive: true });
  const shots = await takeShots();
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const guestPass = guestPassMember();
  const fontFaceCss = familyFontFaceCss(REPOSITORY_ROOT);
  const screenshot = (headline: string, subline: string | null, pictureHtml: string) =>
    drawImage(
      page,
      screenshotSizeInPixels,
      screenshotPage(fontFaceCss, headline, subline, pictureHtml),
    );
  const area = pictureAreaHeightInPixels.withSubline;
  try {
    writeStoreImage(
      "screenshot-1-effect.png",
      await screenshot(
        "Check out as a guest, first.",
        "Guest Pass finds the option a store hides and puts it on top.",
        croppedPicture(
          dataAddressOf(shots.signInWithCard),
          1060,
          { x: 272, y: 80, width: 516, height: 340 },
          1.5,
        ),
      ),
    );
    writeStoreImage(
      "screenshot-2-sign-in.png",
      await screenshot(
        "See what each sign-in shares.",
        "Before you click, on any site. Extras in bold.",
        croppedPicture(
          dataAddressOf(shots.news),
          1060,
          shots.panelInNews,
          area / shots.panelInNews.height,
        ),
      ),
    );
    writeStoreImage(
      "screenshot-3-form.png",
      await screenshot(
        "Skip what the store doesn’t need.",
        "Optional fields tagged. Sign-up boxes unticked, with Undo.",
        croppedPicture(
          dataAddressOf(shots.formAfter),
          586,
          { x: 13, y: 326, width: 560, height: 218 },
          1.9,
        ),
      ),
    );
    writeStoreImage(
      "screenshot-4-control.png",
      await screenshot(
        "On or off, site by site.",
        "And see what it did on the page you’re on.",
        cardPicture(dataAddressOf(shots.popupTop), 860, area),
      ),
    );
    writeStoreImage(
      "screenshot-5-privacy.png",
      await screenshot(
        familyClosingLine,
        null,
        privacyFactsPicture(guestPass, [
          "Keeps nothing it reads.",
          "Never reads what you type.",
          "Never fills in or sends a form.",
          "No account. No tracking.",
        ]),
      ),
    );
    writeStoreImage(
      "promo-tile-440x280.png",
      await drawImage(page, smallTileSizeInPixels, smallTilePage(fontFaceCss, guestPass)),
    );
    writeStoreImage(
      "marquee-tile-1400x560.png",
      await drawImage(
        page,
        marqueeTileSizeInPixels,
        marqueeTilePage(fontFaceCss, guestPass, cardPicture(dataAddressOf(shots.card), 700, 460)),
      ),
    );
  } finally {
    await browser.close();
  }
}

if (import.meta.main) await main();
