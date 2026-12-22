/**
 * Make Guest Pass's promo videos into `store/`, to the family's plainer plan: one story a
 * first-time viewer can follow with the sound off, one thing moving at a time, and every scene on
 * screen long enough to read (`readingSeconds`).
 *
 * - `promo-trailer.mp4`: 30 seconds, 1920x1080, with music (`tools/promo-music.ts`, in G major),
 *   for the listing's YouTube video. You press Check out; the shop wants an account; the blade cuts
 *   the form away and Guest Pass's card lands; you press it and go on. Then the end card.
 * - `promo-video.mp4`: 15 seconds, 1280x720, with music, for X and LinkedIn: the form, the card,
 *   the press, the end card, in fewer words.
 * - `promo-short.mp4`: the same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok.
 *
 * The form and the card are of the real, built extension on a made-up shop
 * (`tools/promo-video-shots.ts`); the shop's bag and the page after it are drawn here.
 * Run after `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves two stills of every scene of every cut and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import {
  cornerIconHtml,
  cornerIconShown,
  easings,
  endCardAnimations,
  endCardHtml,
  type FamilyBrand,
  type Filming,
  familyStageCss,
  film,
  flownIn,
  pointerPath,
  pointerPresses,
  pointerSvg,
  readingSeconds,
  type StageAnimation,
  shownPlainly,
  stageSize,
  stills,
  subtractAnimations,
  subtractStrokeHtml,
  uprightStageSize,
} from "./promo-stage.ts";
import { type PictureBox, takeVideoShots, type VideoShots } from "./promo-video-shots.ts";
import { familyFontFaceCss } from "./store-frames.ts";

/** The repository's root, one folder above this tool, and where the videos go. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** Where `--stills` asks the stills to go, if it does. */
const STILLS_ARGUMENT_INDEX = process.argv.indexOf("--stills");
const STILLS_FOLDER =
  STILLS_ARGUMENT_INDEX >= 0 ? process.argv[STILLS_ARGUMENT_INDEX + 1] : undefined;

/** Guest Pass's olive and chartreuse (`src/icons/icon.svg`), and the made-up shop's purple. */
const ACCENT_COLOR = "#4e5d12";
const BRIGHT_ACCENT_COLOR = "#c9dc6a";
const SHOP_COLOR = "#3a2e5c";
const SHOP_PRESSED_COLOR = "#241b3d";

/** A PNG or SVG as a data address, for an `<img>`. */
function dataAddressOf(bytes: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

/** A PNG's height as a share of its width, from its header. */
function heightPerWidth(png: Buffer): number {
  return png.readUInt32BE(20) / png.readUInt32BE(16);
}

const BRAND: FamilyBrand = {
  name: "Guest Pass",
  iconAddress: dataAddressOf(
    readFileSync(join(REPOSITORY_ROOT, "src/icons/icon.svg")),
    "image/svg+xml",
  ),
  deepAccent: ACCENT_COLOR,
  brightAccent: BRIGHT_ACCENT_COLOR,
  tagline: "Skip the account. Or see what it takes.",
  detail: "Finds guest checkout when shops hide it.",
};

/** The scenes, in order; the 15-second cuts leave out the first. */
const SCENE_NAMES = ["buy", "wall", "find", "skip"] as const;
type SceneName = (typeof SCENE_NAMES)[number];

/** One scene of a cut. */
interface Scene {
  readonly startSeconds: number;
  readonly endSeconds: number;
  readonly caption: string;
  /** The words in the picture that a viewer would try to read. */
  readonly wordsInPicture: string;
}

/** A cut of the video: its scenes, its size and its file. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: 30 | 15;
  readonly upright: boolean;
  readonly scale: number;
  readonly scenes: Partial<Record<SceneName, Scene>>;
  /** When the blade cuts the form away, and when the pointer presses the card's button. */
  readonly bladeSeconds: number;
  readonly pressSeconds: number;
}

/** The end card's length in every cut. */
const END_CARD_SECONDS = 5;

const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 30,
  upright: false,
  scale: 1.5,
  scenes: {
    buy: {
      startSeconds: 0,
      endSeconds: 4.5,
      caption: "You just want to buy it.",
      wordsInPicture: "Check out",
    },
    wall: {
      startSeconds: 4.5,
      endSeconds: 11.6,
      caption: "But the shop wants an account.",
      wordsInPicture: "Email Password Create account Continue as guest",
    },
    find: {
      startSeconds: 11.6,
      endSeconds: 18.4,
      caption: "Guest Pass finds the guest button.",
      wordsInPicture: "Guest checkout is available. Continue as guest",
    },
    skip: {
      startSeconds: 18.4,
      endSeconds: 25,
      caption: "No account needed.",
      wordsInPicture: "Where should we send it?",
    },
  },
  bladeSeconds: 12.7,
  pressSeconds: 20.1,
};

/** The 15-second cuts, in as few words as tell the story. */
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 15,
  upright: false,
  scale: 1,
  scenes: {
    wall: {
      startSeconds: 0,
      endSeconds: 3.5,
      caption: "Shops want an account.",
      wordsInPicture: "Create account",
    },
    find: {
      startSeconds: 3.5,
      endSeconds: 7.7,
      caption: "Guest Pass finds guest checkout.",
      wordsInPicture: "Continue as guest",
    },
    skip: {
      startSeconds: 7.7,
      endSeconds: 10,
      caption: "No account needed.",
      wordsInPicture: "",
    },
  },
  bladeSeconds: 4.1,
  pressSeconds: 9,
};
const UPRIGHT_CUT: Cut = {
  ...SHORT_CUT,
  fileName: "promo-short.mp4",
  upright: true,
  scale: 1.5,
};

/** Fail when a scene is over before a first-time viewer could read it. */
function requireTimeToRead(cut: Cut): void {
  for (const scene of Object.values(cut.scenes)) {
    const words = `${scene.caption} ${scene.wordsInPicture}`.split(/\s+/).filter(Boolean);
    const seconds = scene.endSeconds - scene.startSeconds;
    if (seconds + 0.001 < readingSeconds(words.length)) {
      throw new Error(
        `${cut.fileName}: "${scene.caption}" is on for ${seconds.toFixed(1)} s, not ${readingSeconds(words.length)} s`,
      );
    }
  }
}

/** The music: G major from the blade on, E minor before it. */
function musicPlanOf(cut: Cut): MusicPlan {
  return {
    totalSeconds: cut.totalSeconds,
    problemSeconds: 0,
    fixSeconds: Math.ceil((cut.bladeSeconds + 0.6) / beatSeconds) * beatSeconds,
    closeSeconds: cut.totalSeconds - END_CARD_SECONDS,
    subtractSeconds: cut.bladeSeconds,
    problemChords: [
      [64, 67, 71],
      [60, 64, 67],
      [64, 67, 71],
      [59, 63, 66],
    ],
    grooveChords: [
      [67, 71, 74],
      [62, 66, 69],
      [64, 67, 71],
      [60, 64, 67],
    ],
    closingChord: [67, 71, 74],
  };
}

/** A box on the stage, in its CSS pixels. */
interface StageBox {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** Where things sit on a stage, wide or upright. */
interface Layout {
  readonly width: number;
  readonly height: number;
  readonly captionTop: number;
  /** The box every picture is fitted into, and centred in. */
  readonly picture: StageBox;
}

const WIDE_LAYOUT: Layout = {
  ...stageSize,
  captionTop: 52,
  picture: { left: 140, top: 160, width: 1000, height: 520 },
};
const UPRIGHT_LAYOUT: Layout = {
  ...uprightStageSize,
  captionTop: 170,
  picture: { left: 40, top: 340, width: 640, height: 640 },
};

/** The largest box of a shape that fits a layout's picture area, in the middle of it. */
function placeOf(layout: Layout, shape: number): StageBox {
  const area = layout.picture;
  const width = Math.min(area.width, area.height / shape);
  const height = width * shape;
  return {
    left: area.left + (area.width - width) / 2,
    top: area.top + (area.height - height) / 2,
    width,
    height,
  };
}

/** A box as CSS. */
function boxCss({ left, top, width, height }: StageBox): string {
  return `left:${left}px;top:${top}px;width:${width}px;height:${height}px`;
}

/** The part of a picture shown, from its left edge, as shares of its width and height. */
interface Slice {
  readonly from: number;
  readonly to: number;
  readonly right: number;
}

/** How round the form's corners are on the stage, in pixels. */
const FORM_CORNER = 14;

const WHOLE: Slice = { from: 0, to: 1, right: 1 };

/** Where a slice of a picture sits on the stage. */
function sliceBox(layout: Layout, png: Buffer, slice: Slice): StageBox {
  return placeOf(layout, (heightPerWidth(png) * (slice.to - slice.from)) / slice.right);
}

/** A slice of a picture on the stage, as a framed card, with anything drawn over it. */
function pictureHtml(
  id: string,
  png: Buffer,
  layout: Layout,
  slice: Slice,
  cornerPixels: number,
  overPicture = "",
): string {
  const box = sliceBox(layout, png, slice);
  const fullWidth = box.width / slice.right;
  const fullHeight = fullWidth * heightPerWidth(png);
  return `<div class="at window" id="${id}" style="${boxCss(box)};border-radius:${cornerPixels}px;background:#fff">
    <img alt="" src="${dataAddressOf(png, "image/png")}" style="position:absolute;left:0;top:${-slice.from * fullHeight}px;width:${fullWidth}px">${overPicture}</div>`;
}

/** Where part of a picture is on the stage, when a slice of the picture is shown there. */
function partOnStage(layout: Layout, png: Buffer, slice: Slice, part: PictureBox): StageBox {
  const box = sliceBox(layout, png, slice);
  const fullWidth = box.width / slice.right;
  const fullHeight = fullWidth * heightPerWidth(png);
  return {
    left: box.left + part.left * fullWidth,
    top: box.top + (part.top - slice.from) * fullHeight,
    width: part.width * fullWidth,
    height: part.height * fullHeight,
  };
}

/** The line at the top of a scene. */
function captionHtml(layout: Layout, caption: string): string {
  return `<div class="at centered caption" style="top:${layout.captionTop}px">${caption}</div>`;
}

/** What is being bought: a mug, in the made-up shop's colours. */
const MUG_SVG = `<svg viewBox="0 0 120 100" aria-hidden="true" style="display:block;width:100%;height:100%">
  <path d="M84 34h12a16 16 0 0 1 0 34H84" fill="none" stroke="#c9785a" stroke-width="9"/>
  <path d="M22 20h64v52a16 16 0 0 1-16 16H38a16 16 0 0 1-16-16Z" fill="#dd8f70"/>
  <rect x="22" y="38" width="64" height="12" fill="#f5d9cb"/></svg>`;

/** The pointer, an element whose top left is its tip. */
function pointerHtml(id: string): string {
  return `<div class="pointer" id="${id}"><div id="${id}-press">${pointerSvg}</div></div>`;
}

/** The buy scene's button, on the stage. */
function buyButtonBox(layout: Layout): StageBox {
  const box = placeOf(layout, 0.9);
  return {
    left: box.left + 40,
    top: box.top + box.height - 140,
    width: box.width - 80,
    height: 100,
  };
}

/** What each cut shows of the form and the card: the short ones have no time for every word. */
function slicesOf(cut: Cut, shots: VideoShots): { form: Slice; card: Slice } {
  if (cut.scenes.buy) return { form: WHOLE, card: WHOLE };
  return {
    form: { from: 0, to: shots.guestLink.top - 0.02, right: 1 },
    card: {
      from: shots.cardButton.top - 0.1,
      to: 1,
      right: shots.cardButton.left * 2 + shots.cardButton.width,
    },
  };
}

/** The stage for a cut: its scenes, the corner icon, the end card. */
function stageHtmlOf(cut: Cut, shots: VideoShots, layout: Layout): string {
  const slices = slicesOf(cut, shots);
  const { buy, wall, find, skip } = cut.scenes;
  const formBox = sliceBox(layout, shots.form, slices.form);
  // The card's own corners, 6px of its 286, so none of the page behind them shows.
  const cardCorner = (sliceBox(layout, shots.card, slices.card).width / slices.card.right) * 0.021;
  const strokeBox = {
    left: formBox.left - 20,
    top: formBox.top + formBox.height * 0.3,
    width: formBox.width + 40,
    height: formBox.height * 0.4,
  };
  const buyBox = placeOf(layout, 0.9);
  const buttonBox = buyButtonBox(layout);
  const nextBox = placeOf(layout, 0.42);
  const { guestLink } = shots;
  // Hidden until its moment in the wall scene; in the next one it stays on until the blade comes.
  const ringHtml = (
    id: string,
    opacity: 0 | 1,
  ): string => `<div id="${id}" style="position:absolute;opacity:${opacity};left:${guestLink.left * 100 - 2.4}%;top:${guestLink.top * 100 - 2}%;
    width:${guestLink.width * 100 + 4.8}%;height:${guestLink.height * 100 + 4}%;border:4px solid ${ACCENT_COLOR};border-radius:999px;box-shadow:0 0 0 3px ${BRIGHT_ACCENT_COLOR}"></div>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  ${familyStageCss(layout.width, layout.height)}
  .pointer { position: absolute; left: 0; top: 0; opacity: 0; z-index: 10; }
  .pointer svg { display: block; width: 54px; height: 75px; filter: drop-shadow(0 3px 4px rgba(0,0,0,.35)); }
  .shop-button { border-radius: 12px; background: ${SHOP_COLOR}; color: #fff; font-size: 42px; font-weight: 700; display: grid; place-content: center; }
  .field { height: 72px; margin: 22px 48px 0; border: 3px solid #cfc9bc; border-radius: 10px; }
</style></head><body>
  ${cornerIconHtml(BRAND)}
  ${
    buy
      ? `<div class="scene" id="buy">${captionHtml(layout, buy.caption)}
    <div class="at window" style="${boxCss(buyBox)};background:#fff"></div>
    <div class="at" style="left:${buyBox.left + buyBox.width / 2 - 170}px;top:${buyBox.top + 34}px;width:340px;height:${buyBox.height - 210}px">${MUG_SVG}</div>
    <div class="at shop-button" id="buy-button" style="${boxCss(buttonBox)}">Check out</div>
    ${pointerHtml("buy-pointer")}</div>`
      : ""
  }
  ${wall ? `<div class="scene" id="wall">${captionHtml(layout, wall.caption)}${pictureHtml("wall-form", shots.form, layout, slices.form, FORM_CORNER, buy ? ringHtml("wall-ring", 0) : "")}</div>` : ""}
  ${
    find
      ? `<div class="scene" id="find">${captionHtml(layout, find.caption)}
    ${pictureHtml("find-form", shots.form, layout, slices.form, FORM_CORNER, buy ? ringHtml("find-ring", 1) : "")}
    ${pictureHtml("find-card", shots.card, layout, slices.card, cardCorner)}
    ${subtractStrokeHtml("find-stroke", BRAND, strokeBox)}</div>`
      : ""
  }
  ${
    skip
      ? `<div class="scene" id="skip">${captionHtml(layout, skip.caption)}
    <div id="skip-card">${pictureHtml("skip-resting", shots.card, layout, slices.card, cardCorner)}
    <div id="skip-pointed" style="opacity:0">${pictureHtml("skip-pointed-picture", shots.cardPointedAt, layout, slices.card, cardCorner)}</div>
    ${pointerHtml("skip-pointer")}</div>
    ${
      buy
        ? `<div class="at window" id="skip-next" style="${boxCss(nextBox)};background:#fff;opacity:0">
      <div style="display:flex;align-items:center;justify-content:center;gap:30px;margin:44px 0 40px;font-size:52px;font-weight:700"><div style="width:112px;height:94px">${MUG_SVG}</div>Where should we send it?</div>
      <div class="field"></div><div class="field"></div></div>`
        : ""
    }</div>`
      : ""
  }
  ${endCardHtml(BRAND, cut.upright)}
  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;
}

/** The pointer coming from the lower right to a button, and pressing it. */
function pointerTo(
  id: string,
  button: StageBox,
  layout: Layout,
  startSeconds: number,
  pressSeconds: number,
): StageAnimation[] {
  const target = { x: button.left + button.width * 0.62, y: button.top + button.height * 0.55 };
  const from = { x: Math.min(layout.width - 80, target.x + 380), y: target.y + 190 };
  return [
    pointerPath(`#${id}`, [
      { at: startSeconds, ...from, shown: true },
      { at: pressSeconds - 0.4, ...target, shown: true },
      { at: pressSeconds + 1, ...target, shown: true },
    ]),
    pointerPresses(`#${id}-press`, [pressSeconds]),
  ];
}

/** Every animation of a cut. */
function animationsOf(cut: Cut, shots: VideoShots, layout: Layout): StageAnimation[] {
  const { totalSeconds, bladeSeconds, pressSeconds } = cut;
  const closeSeconds = totalSeconds - END_CARD_SECONDS;
  const plainly = (selector: string, startSeconds: number, endSeconds: number): StageAnimation =>
    shownPlainly(selector, startSeconds, endSeconds, totalSeconds);
  const animations: StageAnimation[] = [
    cornerIconShown(closeSeconds),
    ...endCardAnimations(closeSeconds, true),
    plainly("#close", closeSeconds, totalSeconds),
  ];
  for (const name of SCENE_NAMES) {
    const scene = cut.scenes[name];
    if (scene) animations.push(plainly(`#${name}`, scene.startSeconds, scene.endSeconds));
  }
  if (cut.scenes.buy) {
    const pressedSeconds = 2.3;
    animations.push(
      ...pointerTo("buy-pointer", buyButtonBox(layout), layout, 0.4, pressedSeconds),
      {
        selector: "#buy-button",
        keyframes: [
          { at: pressedSeconds, backgroundColor: SHOP_COLOR },
          { at: pressedSeconds + 0.1, backgroundColor: SHOP_PRESSED_COLOR },
        ],
      },
    );
  } else {
    // The short cuts open on the form, so the form is what moves first.
    animations.push({
      selector: "#wall-form",
      keyframes: [
        { at: 0, transform: "translateY(70px)", easing: easings.settle },
        { at: 0.6, transform: "none" },
      ],
    });
  }
  const { wall, skip } = cut.scenes;
  if (wall && cut.scenes.buy) {
    // Once the form has been read, a ring shows how small the shop's own guest link is.
    const ringSeconds = wall.startSeconds + 3.8;
    animations.push({
      selector: "#wall-ring",
      keyframes: [
        { at: ringSeconds, opacity: 0, transform: "scale(1.5)", easing: easings.settle },
        { at: ringSeconds + 0.4, opacity: 1, transform: "none" },
      ],
    });
  }
  animations.push(
    ...subtractAnimations("find-stroke", bladeSeconds, ["#find-form"]),
    flownIn("#find-card", bladeSeconds + 0.7),
  );
  if (skip) {
    const { card } = slicesOf(cut, shots);
    const button = partOnStage(layout, shots.card, card, shots.cardButton);
    animations.push(
      ...pointerTo("skip-pointer", button, layout, skip.startSeconds + 0.1, pressSeconds),
      plainly("#skip-resting", 0, pressSeconds - 0.4),
      plainly("#skip-pointed", pressSeconds - 0.4, totalSeconds),
    );
    if (cut.scenes.buy) {
      const nextSeconds = pressSeconds + 0.5;
      animations.push(
        plainly("#skip-card", 0, nextSeconds),
        plainly("#skip-next", nextSeconds, totalSeconds),
      );
    }
  }
  return animations;
}

/** Save stills of every scene of a cut: near its start, in its middle and at its end. */
async function saveStills(cut: Cut, filming: Filming, stillsFolder: string): Promise<void> {
  mkdirSync(stillsFolder, { recursive: true });
  const moments = [
    ...Object.entries(cut.scenes).flatMap(([name, { startSeconds, endSeconds }]) => [
      { name: `${name}-a`, seconds: startSeconds + 0.3 },
      { name: `${name}-b`, seconds: (startSeconds + endSeconds) / 2 },
      { name: `${name}-c`, seconds: endSeconds - 0.2 },
    ]),
    { name: "close", seconds: cut.totalSeconds - 1 },
  ];
  const pictures = await stills(
    filming,
    moments.map((moment) => moment.seconds),
  );
  pictures.forEach((picture, pictureIndex) => {
    const moment = moments[pictureIndex];
    if (moment !== undefined) {
      writeFileSync(join(stillsFolder, `${cut.fileName}-${moment.name}.png`), picture);
    }
  });
}

/** The page's width for the form, and for the card, whose two lines fill a stage better than one. */
const FORM_PAGE_WIDTH = 480;
const CARD_PAGE_WIDTH = 330;

/** The pictures of a cut: the form at its width, the card at its own. */
async function shotsOf(cut: Cut): Promise<VideoShots> {
  const form = await takeVideoShots(FORM_PAGE_WIDTH, cut.scenes.buy !== undefined);
  const card = await takeVideoShots(CARD_PAGE_WIDTH, true);
  return { ...card, form: form.form, guestLink: form.guestLink };
}

for (const cut of [TRAILER_CUT, SHORT_CUT, UPRIGHT_CUT]) {
  requireTimeToRead(cut);
  const layout = cut.upright ? UPRIGHT_LAYOUT : WIDE_LAYOUT;
  const shots = await shotsOf(cut);
  const filming: Filming = {
    stageHtml: stageHtmlOf(cut, shots, layout),
    animations: animationsOf(cut, shots, layout),
    totalSeconds: cut.totalSeconds,
    framesPerSecond: 30,
    scale: cut.scale,
    outputPath: join(STORE_FOLDER, cut.fileName),
    ...(cut.upright ? { stage: uprightStageSize } : {}),
    ...(STILLS_FOLDER === undefined ? { musicWav: promoMusicWav(musicPlanOf(cut)) } : {}),
  };
  if (STILLS_FOLDER !== undefined) {
    await saveStills(cut, filming, STILLS_FOLDER);
    continue;
  }
  await film(filming);
  console.log(`store/${cut.fileName}`);
}
