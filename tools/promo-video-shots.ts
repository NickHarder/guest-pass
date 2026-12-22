/**
 * The pictures in the promo videos, taken from the real, built extension on a made-up shop's
 * account form (`store/demo-account-wall.html`): the form without Guest Pass, and the card Guest
 * Pass draws above it, resting and with the pointer on its button.
 */
import type { Page } from "playwright";

import { openDemoBrowser, ownElementBox } from "./promo-shots.ts";

const SHOP = "larkspur.example";
const ACCOUNT_WALL_ADDRESS = `https://${SHOP}/checkout/account`;

/** Drawn at twice its size and taken at twice that, because the videos show it large. */
const ZOOM = 2;

/** A place in a picture, as shares of the picture's width and height. */
export interface PictureBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The pictures of the form at one width. */
export interface VideoShots {
  readonly form: Buffer;
  /** Where the shop's own guest link sits in `form`. */
  readonly guestLink: PictureBox;
  /** Guest Pass's card alone, and the same with the pointer on its button. */
  readonly card: Buffer;
  readonly cardPointedAt: Buffer;
  /** Where the card's button sits in `card`. */
  readonly cardButton: PictureBox;
}

type Box = { x: number; y: number; width: number; height: number };

/** One box inside another, as shares of the outer one. */
function boxWithin(inner: Box, outer: Box): PictureBox {
  return {
    left: (inner.x - outer.x) / outer.width,
    top: (inner.y - outer.y) / outer.height,
    width: inner.width / outer.width,
    height: inner.height / outer.height,
  };
}

/** The box of the one element a selector finds. */
async function boxOf(page: Page, selector: string): Promise<Box> {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`promo-video-shots: ${selector} didn't draw`);
  return box;
}

/**
 * Take the videos' pictures.
 *
 * @param widthInPixels - The page's width in CSS pixels: wide, the card is one line; narrow, two.
 * @param showsLabels - Whether the form's labels show; the 15-second cuts have no time for them.
 */
export async function takeVideoShots(
  widthInPixels: number,
  showsLabels: boolean,
): Promise<VideoShots> {
  const { context, setSiteOff } = await openDemoBrowser({
    [ACCOUNT_WALL_ADDRESS]: "demo-account-wall.html",
  });
  try {
    const page = await context.newPage();
    await page.setViewportSize({ width: widthInPixels * ZOOM, height: 560 * ZOOM });
    await setSiteOff(SHOP, true);
    await page.goto(ACCOUNT_WALL_ADDRESS);
    await page.addStyleTag({ content: `html { zoom: ${ZOOM}; }` });
    if (!showsLabels) {
      await page.evaluate(() => document.body.classList.add("no-labels"));
    }
    await page.waitForTimeout(500);
    const form = await page.locator("main").screenshot();
    const guestLink = boxWithin(await boxOf(page, "#guest"), await boxOf(page, "main"));

    await setSiteOff(SHOP, false);
    await page.waitForTimeout(1000);
    const cardBox = await ownElementBox(context, page, "guest-pass-card");
    const buttonBox = await ownElementBox(context, page, "guest-pass-card", "button");
    const card = await page.screenshot({ clip: cardBox });
    await page.mouse.move(buttonBox.x + buttonBox.width / 2, buttonBox.y + buttonBox.height / 2);
    await page.waitForTimeout(200);
    const cardPointedAt = await page.screenshot({ clip: cardBox });
    return { form, guestLink, card, cardPointedAt, cardButton: boxWithin(buttonBox, cardBox) };
  } finally {
    await context.close();
  }
}
