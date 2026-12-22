/**
 * Make Guest Pass's promo videos into `store/`, to the family's promo plan: one idea, *Skip the
 * account. Or see what it takes.*, opened on the viewer's own problem, with the family's brand codes (the icon
 * in the corner from the first frame, the subtract blade that cuts the old thing in two, the shared
 * end card with "An extension by Nick Harder"):
 *
 * - `promo-trailer.mp4`: 30 seconds, 1920x1080, with music (`tools/promo-music.ts`, in G major),
 *   for the listing's YouTube video: a made-up shop's sign-in wall, the camera going in
 *   on its tiny guest link ("The guest option is hiding."); the blade, which cuts the wall in two
 *   and brings in the page with Guest Pass's card on top; the sourced number (24% of US shoppers
 *   left a cart over a forced account); the panel that says what each sign-in shares, on a made-up
 *   news site; the popup; the end card.
 * - `promo-video.mp4`: 15 seconds, 1280x720, with music, for X and LinkedIn: the wall, the cut,
 *   the end card.
 * - `promo-short.mp4`: the same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok.
 *
 * Every picture is of the real, built extension on the made-up shop (`tools/promo-shots.ts`).
 * Run after `npm run build`:
 *
 *     node tools/make-promo-videos.ts [--stills <directory>]
 *
 * --stills saves two stills of every scene of every cut and encodes nothing, to check the framing.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { beatSeconds, type MusicPlan, promoMusicWav } from "./promo-music.ts";
import { type Shots, takeShots } from "./promo-shots.ts";
import {
  cameraMovedIn,
  cornerIconHtml,
  cornerIconShown,
  endCardAnimations,
  endCardHtml,
  type FamilyBrand,
  type Filming,
  familyStageCss,
  film,
  flownIn,
  poppedIn,
  type StageAnimation,
  sceneShown,
  shownOnCut,
  slammedIn,
  stageSize,
  stills,
  subtractAnimations,
  subtractStrokeHtml,
  uprightStageSize,
} from "./promo-stage.ts";
import { familyFontFaceCss } from "./store-frames.ts";

/** The repository's root, one folder above this tool, and where the videos go. */
const REPOSITORY_ROOT = join(import.meta.dirname, "..");
const STORE_FOLDER = join(REPOSITORY_ROOT, "store");

/** Where `--stills` asks the stills to go, if it does. */
const STILLS_ARGUMENT_INDEX = process.argv.indexOf("--stills");
const STILLS_FOLDER =
  STILLS_ARGUMENT_INDEX >= 0 ? process.argv[STILLS_ARGUMENT_INDEX + 1] : undefined;

/** Guest Pass's olive and chartreuse (`src/icons/icon.svg`). */
const ACCENT_COLOR = "#4e5d12";
const BRIGHT_ACCENT_COLOR = "#c9dc6a";

/** A PNG or SVG as a data address, for an `<img>`. */
function dataAddressOf(bytes: Buffer, mimeType: string): string {
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

/** A PNG's size in CSS pixels: half its size in device pixels, from its header. */
function cssSizeOf(png: Buffer): { width: number; height: number } {
  return { width: png.readUInt32BE(16) / 2, height: png.readUInt32BE(20) / 2 };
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
  detail: "On sign-in pages in ten languages.",
};

/** The scenes, in order; a cut plays some of them. */
const SCENE_NAMES = ["wall", "swap", "number", "signin", "control", "close"] as const;
type SceneName = (typeof SCENE_NAMES)[number];

/** A cut of the video: when each scene starts and ends, its stage, its size and its file. */
interface Cut {
  readonly fileName: string;
  readonly totalSeconds: number;
  readonly upright: boolean;
  readonly scale: number;
  readonly sceneSeconds: Partial<Record<SceneName, readonly [number, number]>>;
}

/** The trailer: the plan's beat sheet. */
const TRAILER_CUT: Cut = {
  fileName: "promo-trailer.mp4",
  totalSeconds: 30,
  upright: false,
  scale: 1.5,
  sceneSeconds: {
    wall: [0, 5.5],
    swap: [5.5, 12],
    number: [12, 16],
    signin: [16, 21.5],
    control: [21.5, 25],
    close: [25, 30],
  },
};

/** The 15-second cuts: the wall, the swap, the end card. */
const SHORT_SCENES = { wall: [0, 4.3], swap: [4.3, 10], close: [10, 15] } as const;
const SHORT_CUT: Cut = {
  fileName: "promo-video.mp4",
  totalSeconds: 15,
  upright: false,
  scale: 1,
  sceneSeconds: SHORT_SCENES,
};
const UPRIGHT_CUT: Cut = {
  fileName: "promo-short.mp4",
  totalSeconds: 15,
  upright: true,
  scale: 1.5,
  sceneSeconds: SHORT_SCENES,
};

/** The swap scene's moments, in seconds from its start in the trailer. */
const SWAP_MOMENTS = { subtract: 0.6, after: 1.2, sub: 2.6 } as const;

/** How long `flownIn` and `slammedIn` take to land, in seconds (`tools/promo-stage.ts`). */
const FLY_IN_SECONDS = 0.5;
const SLAM_SECONDS = 0.15;

/** The music: G major, its parts on the trailer's cuts; E minor under the wall. */
function musicPlanOf(cut: Cut): MusicPlan {
  const swap = cut.sceneSeconds.swap ?? [0, 0];
  const close = cut.sceneSeconds.close ?? [cut.totalSeconds, cut.totalSeconds];
  const trailerSwap = TRAILER_CUT.sceneSeconds.swap ?? [0, 7];
  const pace = (swap[1] - swap[0]) / (trailerSwap[1] - trailerSwap[0]);
  const subtractAt = swap[0] + SWAP_MOMENTS.subtract * pace;
  return {
    totalSeconds: cut.totalSeconds,
    problemSeconds: 0,
    fixSeconds: Math.ceil((subtractAt + 0.6) / beatSeconds) * beatSeconds,
    closeSeconds: close[0],
    subtractSeconds: subtractAt,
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

/** Where things sit on a stage, wide or upright. */
interface Layout {
  readonly width: number;
  readonly height: number;
  /** The words: a column on the left of the wide stage, a band at the top of the upright one. */
  readonly words: { left: number; top: number; width: number; captionHeight: number };
  /** The box a picture is fitted into, and centred in. */
  readonly picture: { left: number; top: number; width: number; height: number };
  /** Whether the words are centred above the picture, not in a column beside it. */
  readonly centred: boolean;
  readonly upright: boolean;
}

const WIDE_LAYOUT: Layout = {
  width: stageSize.width,
  height: stageSize.height,
  words: { left: 80, top: 190, width: 500, captionHeight: 130 },
  picture: { left: 610, top: 80, width: 610, height: 580 },
  centred: false,
  upright: false,
};
/** The wall and the popup: the picture as large as the stage allows, so its words can be read. */
const LARGE_PICTURE_LAYOUT: Layout = {
  ...WIDE_LAYOUT,
  picture: { left: 590, top: 24, width: 650, height: 662 },
};
/** The sign-in scene: its words above, so the panel's own words are as large as they can be. */
const PANEL_LAYOUT: Layout = {
  ...WIDE_LAYOUT,
  words: { left: 140, top: 56, width: 1000, captionHeight: 66 },
  picture: { left: 190, top: 216, width: 900, height: 440 },
  centred: true,
};
const UPRIGHT_LAYOUT: Layout = {
  width: uprightStageSize.width,
  height: uprightStageSize.height,
  words: { left: 40, top: 150, width: 640, captionHeight: 122 },
  picture: { left: 40, top: 450, width: 640, height: 730 },
  centred: true,
  upright: true,
};

/** Where a picture sits: as large as its box allows, in the middle of it. */
function picturePlace(
  layout: Layout,
  png: Buffer,
): { left: number; top: number; width: number; height: number; scale: number } {
  const box = layout.picture;
  const size = cssSizeOf(png);
  const scale = Math.min(box.height / size.height, box.width / size.width);
  const width = size.width * scale;
  const height = size.height * scale;
  return {
    left: box.left + (box.width - width) / 2,
    top: box.top + (box.height - height) / 2,
    width,
    height,
    scale,
  };
}

/**
 * One picture on the stage, as a framed card. What is in the frame can be moved in on by the
 * camera, as `#<id>-camera`, with anything drawn over the picture.
 */
function pictureHtml(
  id: string,
  png: Buffer,
  layout: Layout,
  extraStyle = "",
  overPicture = "",
): string {
  const place = picturePlace(layout, png);
  return `<div class="at window" id="${id}" style="left:${place.left}px;top:${place.top}px;width:${place.width}px;height:${place.height}px;background:#fff;${extraStyle}"><div id="${id}-camera" style="position:absolute;inset:0"><img alt="" src="${dataAddressOf(png, "image/png")}" style="display:block;width:100%;height:100%">${overPicture}</div></div>`;
}

/** The words of a scene: a caption, maybe a second caption in its place, and a line under them. */
function wordsHtml(
  layout: Layout,
  prefix: string,
  caption: string,
  sub: string,
  secondCaption?: string,
): string {
  const { left, top, width } = layout.words;
  const align = layout.centred ? "text-align:center;" : "";
  const second =
    secondCaption === undefined
      ? ""
      : `<div class="caption pop" id="${prefix}-caption-2" style="position:absolute;left:0;top:0;width:100%;padding:0;${align}">${secondCaption}</div>`;
  return `<div class="at" style="left:${left}px;top:${top}px;width:${width}px;${align}">
    <div style="position:relative;min-height:${layout.words.captionHeight}px">
      <div class="caption pop" id="${prefix}-caption" style="padding:0;${align}">${caption}</div>${second}
    </div>
    <div class="sub pop" id="${prefix}-sub" style="padding:0;margin-top:${layout.centred ? 18 : 28}px;${align}">${sub}</div>
  </div>`;
}

/** The ring that finds the store's own guest link at the foot of the wall, drawn on its picture. */
function guestRingHtml(shots: Shots, layout: Layout): string {
  const { scale } = picturePlace(layout, shots.wallBefore);
  const link = shots.guestLinkInWall;
  const pad = 6;
  return `<div class="pop" id="wall-ring" style="position:absolute;left:${(link.x - pad) * scale}px;top:${(link.y - pad) * scale}px;width:${(link.width + pad * 2) * scale}px;height:${(link.height + pad * 2) * scale}px;box-sizing:border-box;border:2.5px solid ${ACCENT_COLOR};border-radius:999px;box-shadow:0 0 0 2px ${BRIGHT_ACCENT_COLOR}"></div>`;
}

/**
 * How far the camera goes in on the foot of the wall, where the guest link is: until the line
 * under the sign-in form is at the top. Every word below it is in the middle, so none is cut.
 */
function wallCameraScale(shots: Shots): number {
  const { height } = cssSizeOf(shots.wallBefore);
  return height / (height - shots.dividerInWall - 4);
}

/** The stage for a layout: every scene, the corner icon. */
function stageHtmlOf(shots: Shots, layout: Layout): string {
  const largeLayout = layout.upright ? layout : LARGE_PICTURE_LAYOUT;
  const wallPlace = picturePlace(largeLayout, shots.wallBefore);
  const strokeBox = {
    left: wallPlace.left - 20,
    top: wallPlace.top + wallPlace.height * 0.3,
    width: wallPlace.width + 40,
    height: wallPlace.height * 0.4,
  };
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  ${familyFontFaceCss(REPOSITORY_ROOT)}
  ${familyStageCss(layout.width, layout.height)}
  .number { font-size: 200px; font-weight: 800; letter-spacing: -0.05em; line-height: 1; color: ${ACCENT_COLOR}; }
</style></head><body>
  ${cornerIconHtml(BRAND)}

  <div class="scene" id="wall">
    ${wordsHtml(largeLayout, "wall", "Just want to buy it?", "47% of stores don’t put guest checkout first.", "The guest option is hiding.")}
    ${pictureHtml("wall-picture", shots.wallBefore, largeLayout, "", guestRingHtml(shots, largeLayout))}
  </div>

  ${
    layout.upright
      ? ""
      : `<div class="scene" id="number">
    <div class="at centered" style="top:150px">
      <div class="number pop" id="number-figure">24%</div>
      <div class="caption pop" id="number-caption" style="margin-top:18px;padding:0 140px">of US shoppers left a cart because a store wanted an account.</div>
      <div class="sub pop" id="number-sub" style="margin-top:26px">Baymard Institute, survey of 4,384 US adults, 2022</div>
    </div>
  </div>`
  }

  <div class="scene" id="swap">
    ${pictureHtml("swap-before", shots.wallBefore, largeLayout)}
    ${pictureHtml("swap-after", shots.card, layout, "opacity:0")}
    ${subtractStrokeHtml("swap-stroke", BRAND, strokeBox)}
    ${wordsHtml(layout, "swap", "Check out. Skip the account.", "Guest Pass puts the store’s own guest option on top.")}
  </div>

  ${
    layout.upright
      ? ""
      : `<div class="scene" id="signin">
    ${wordsHtml(PANEL_LAYOUT, "signin", 'See what each <span style="white-space:nowrap">sign-in</span> shares.', "Before you click. Extras in bold.")}
    ${pictureHtml("signin-picture", shots.signInPanel, PANEL_LAYOUT)}
  </div>

  <div class="scene" id="control">
    ${wordsHtml(layout, "control", "On or off, site by site.", "Turn off any part you don’t want.")}
    ${pictureHtml("control-picture", shots.popupSwitches, largeLayout)}
  </div>`
  }

  ${endCardHtml(BRAND, layout.upright)}

  <div class="at" style="left:0;right:0;bottom:0;height:10px;background:${ACCENT_COLOR};z-index:20"></div>
</body></html>`;
}

/** Shows an element at once from one time and hides it at once at another. */
function shownUntil(selector: string, startSeconds: number, endSeconds: number): StageAnimation {
  return {
    selector,
    keyframes: [
      ...(startSeconds > 0 ? [{ at: startSeconds - 0.001, opacity: 0 }] : []),
      { at: startSeconds, opacity: 1 },
      { at: endSeconds - 0.001, opacity: 1 },
      { at: endSeconds, opacity: 0 },
    ],
  };
}

/** Every animation of a cut. A scene's moments are seconds from its start in the trailer. */
function animationsOf(cut: Cut, shots: Shots): StageAnimation[] {
  const animations: StageAnimation[] = [];
  const closeStart = cut.sceneSeconds.close?.[0] ?? cut.totalSeconds;
  animations.push(cornerIconShown(closeStart));
  for (const sceneName of SCENE_NAMES) {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) continue;
    const [startSeconds, endSeconds] = sceneTimes;
    const trailerTimes = TRAILER_CUT.sceneSeconds[sceneName] ?? sceneTimes;
    const pace = (endSeconds - startSeconds) / (trailerTimes[1] - trailerTimes[0]);
    const at = (trailerOffsetSeconds: number): number => startSeconds + trailerOffsetSeconds * pace;
    animations.push(sceneShown(`#${sceneName}`, startSeconds, endSeconds, cut.totalSeconds));
    if (sceneName === "wall") {
      // The question, then the camera goes in on the tiny link, and the answer lands with it.
      const cameraStarts = startSeconds + 1.1;
      const foundAt = cameraStarts + 0.9;
      animations.push(shownUntil("#wall-caption", startSeconds, foundAt));
      animations.push(shownOnCut("#wall-picture", startSeconds));
      animations.push(
        cameraMovedIn(
          "#wall-picture-camera",
          cameraStarts,
          foundAt + 0.1,
          { x: 50, y: 100 },
          wallCameraScale(shots),
        ),
      );
      animations.push(slammedIn("#wall-caption-2", foundAt));
      animations.push(poppedIn("#wall-ring", foundAt + 0.2, "scale(1.6)"));
      animations.push(poppedIn("#wall-sub", foundAt + 0.9));
    }
    if (sceneName === "number") {
      animations.push(slammedIn("#number-figure", at(0.3)));
      animations.push(poppedIn("#number-caption", at(0.8)));
      animations.push(poppedIn("#number-sub", at(1.6)));
    }
    if (sceneName === "swap") {
      const subtractAt = at(SWAP_MOMENTS.subtract);
      animations.push(...subtractAnimations("swap-stroke", subtractAt, ["#swap-before"]));
      animations.push(flownIn("#swap-after", at(SWAP_MOMENTS.after)));
      const landsAt = at(SWAP_MOMENTS.after) + FLY_IN_SECONDS;
      animations.push(slammedIn("#swap-caption", landsAt - SLAM_SECONDS));
      animations.push(poppedIn("#swap-sub", at(SWAP_MOMENTS.sub)));
      // Then the camera goes in until Guest Pass's card fills the picture.
      const cameraStarts = at(SWAP_MOMENTS.sub) + 0.6;
      const card = { x: 50, y: 60 };
      animations.push(
        cameraMovedIn("#swap-after-camera", cameraStarts, cameraStarts + 1.4, card, 1.04),
      );
    }
    if (sceneName === "signin") {
      animations.push(shownOnCut("#signin-caption", startSeconds));
      animations.push(poppedIn("#signin-picture", at(0.4), "translateY(60px) scale(.94)"));
      animations.push(poppedIn("#signin-sub", at(1.5)));
      // In on the line in bold: what Facebook would hand over beyond a name and a picture.
      animations.push(
        cameraMovedIn("#signin-picture-camera", at(2.6), at(4.2), { x: 50, y: 40 }, 1.05),
      );
    }
    if (sceneName === "control") {
      animations.push(shownOnCut("#control-caption", startSeconds));
      animations.push(poppedIn("#control-picture", at(0.4), "translateY(60px) scale(.94)"));
      animations.push(poppedIn("#control-sub", at(1.3)));
    }
    if (sceneName === "close") {
      animations.push(...endCardAnimations(startSeconds, BRAND.detail !== null));
    }
  }
  return animations;
}

/** Save two stills of every scene of a cut. */
async function saveStills(cut: Cut, filming: Filming, stillsFolder: string): Promise<void> {
  mkdirSync(stillsFolder, { recursive: true });
  const moments = SCENE_NAMES.flatMap((sceneName) => {
    const sceneTimes = cut.sceneSeconds[sceneName];
    if (sceneTimes === undefined) return [];
    const [startSeconds, endSeconds] = sceneTimes;
    return [
      { name: `${sceneName}-a`, seconds: startSeconds + (endSeconds - startSeconds) * 0.3 },
      { name: `${sceneName}-b`, seconds: endSeconds - 0.3 },
    ];
  });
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

const shots = await takeShots();
for (const cut of [TRAILER_CUT, SHORT_CUT, UPRIGHT_CUT]) {
  const layout = cut.upright ? UPRIGHT_LAYOUT : WIDE_LAYOUT;
  const filming: Filming = {
    stageHtml: stageHtmlOf(shots, layout),
    animations: animationsOf(cut, shots),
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
