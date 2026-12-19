/**
 * What Guest Pass draws on a store's page: the guest card above a sign-in wall, the Optional tag
 * beside a field's label, and the note under a box it unticked. Each is its own element with a
 * closed shadow root, so the store's styles can't reach in and Guest Pass's can't reach out. Every
 * element is built by hand, its words set as text, never as HTML (stores may enforce Trusted Types).
 *
 * Light only: each piece carries its own cream or white ground, so it reads on any page.
 */
import { OWN_ELEMENT_ATTRIBUTE } from "./checkout-page.ts";

/** The custom element names of Guest Pass's pieces. */
export const CARD_TAG = "guest-pass-card";
export const TAG_TAG = "guest-pass-tag";
export const NOTE_TAG = "guest-pass-note";

/** Guest Pass's colours: the family's cream and ink, olive for its accent. */
const TOKENS = `--ground:#f5f1e8;--ink:#1f2430;--muted:#5f6370;--hairline:#e4ded1;--accent:#4e5d12;--on-accent:#ffffff;--bright:#c9dc6a;`;

/** The card's look. */
const CARD_STYLE = `
:host { all: initial; display: block; margin: 0 0 16px; }
.card {
  ${TOKENS}
  box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px;
  padding: 12px 14px; background: var(--ground); color: var(--ink);
  border: 1px solid var(--hairline); border-left: 3px solid var(--accent); border-radius: 6px;
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
}
.lead { display: flex; align-items: center; gap: 8px; flex: 1 1 12em; font-weight: 600; }
.lead svg { flex: none; }
button {
  font: inherit; cursor: pointer; border-radius: 999px; min-height: 36px;
}
.go {
  font-weight: 600; padding: 7px 16px; border: 1px solid var(--accent);
  background: var(--accent); color: var(--on-accent);
}
.go:hover { background: #3c480c; }
.hide {
  width: 32px; min-height: 32px; padding: 0; border: 0; background: transparent;
  color: var(--muted); font-size: 20px; line-height: 1;
}
.hide:hover { color: var(--ink); background: var(--hairline); }
button:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
`;

/** The tag's look. */
const TAG_STYLE = `
:host { all: initial; display: inline-block; vertical-align: middle; margin: 0 0 0 6px; }
.tag {
  ${TOKENS}
  display: inline-block; padding: 0 7px; border: 1px solid var(--accent); border-radius: 999px;
  background: #ffffff; color: var(--accent);
  font: 600 11px/16px system-ui, -apple-system, "Segoe UI", sans-serif; letter-spacing: 0.01em;
  white-space: nowrap;
}
`;

/** The untick note's look. */
const NOTE_STYLE = `
:host { all: initial; display: block; margin: 4px 0 8px; }
.note {
  ${TOKENS}
  display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px;
  font: 12px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink);
}
.note::before {
  content: ""; width: 8px; height: 8px; border-radius: 2px; background: var(--accent); flex: none;
}
button {
  font: inherit; cursor: pointer; padding: 2px 4px; border: 0; background: transparent;
  color: var(--accent); font-weight: 600; text-decoration: underline; text-underline-offset: 2px;
}
button:focus-visible { outline: 3px solid var(--ink); outline-offset: 1px; border-radius: 3px; }
`;

/** Make a host element with a closed shadow root holding a style and a body. */
function makeShadowHost(
  document: Document,
  tagName: string,
  styleText: string,
): { host: HTMLElement; shadow: ShadowRoot } {
  const host = document.createElement(tagName);
  host.setAttribute(OWN_ELEMENT_ATTRIBUTE, "");
  const shadow = host.attachShadow({ mode: "closed" });
  const style = document.createElement("style");
  style.textContent = styleText;
  shadow.append(style);
  return { host, shadow };
}

/** Make an element with a class and text. */
function makeElement<TagName extends keyof HTMLElementTagNameMap>(
  document: Document,
  tagName: TagName,
  className: string,
  text?: string,
): HTMLElementTagNameMap[TagName] {
  const element = document.createElement(tagName);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** Guest Pass's icon, small: the olive tile, the white ticket, the chartreuse stub. */
export function makeIcon(document: Document, sizePixels: number): SVGSVGElement {
  const namespace = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", "16 16 96 96");
  svg.setAttribute("width", String(sizePixels));
  svg.setAttribute("height", String(sizePixels));
  svg.setAttribute("aria-hidden", "true");
  for (const [tagName, attributes] of ICON_SHAPES) {
    const shape = document.createElementNS(namespace, tagName);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
    svg.append(shape);
  }
  return svg;
}

/** The icon's shapes, the same as `src/icons/icon.svg`. */
export const ICON_SHAPES: ReadonlyArray<readonly [string, Readonly<Record<string, string>>]> = [
  ["rect", { x: "16", y: "16", width: "96", height: "96", rx: "22", fill: "#4e5d12" }],
  [
    "path",
    {
      d: "M34 44 H74 V84 H34 V71 A7 7 0 0 0 34 57 Z",
      fill: "#ffffff",
    },
  ],
  [
    "path",
    {
      d: "M80 44 H94 V57 A7 7 0 0 0 94 71 V84 H80 Z",
      fill: "#c9dc6a",
    },
  ],
  ["rect", { x: "44", y: "56", width: "22", height: "6", rx: "3", fill: "#4e5d12" }],
  ["rect", { x: "44", y: "67", width: "14", height: "6", rx: "3", fill: "#4e5d12" }],
];

/** What the guest card does when its buttons are pressed. */
export interface CardActions {
  readonly onContinue: () => void;
  readonly onHide: () => void;
}

/** Make the guest card. */
export function makeGuestCard(document: Document, actions: CardActions): HTMLElement {
  const { host, shadow } = makeShadowHost(document, CARD_TAG, CARD_STYLE);
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", "Guest Pass");
  const card = makeElement(document, "div", "card");
  const lead = makeElement(document, "p", "lead");
  lead.style.margin = "0";
  lead.append(makeIcon(document, 20), document.createTextNode("Guest checkout is available."));
  const go = makeElement(document, "button", "go", "Continue as guest");
  go.type = "button";
  go.addEventListener("click", actions.onContinue);
  const hide = makeElement(document, "button", "hide", "\u00d7");
  hide.type = "button";
  hide.setAttribute("aria-label", "Hide this Guest Pass card");
  hide.addEventListener("click", actions.onHide);
  card.append(lead, go, hide);
  shadow.append(card);
  return host;
}

/** The words a screen reader hears for the Optional tag. */
export const TAG_SPOKEN_WORDS = "Optional. The store doesn't require it.";

/** Make the Optional tag. */
export function makeOptionalTag(document: Document): HTMLElement {
  const { host, shadow } = makeShadowHost(document, TAG_TAG, TAG_STYLE);
  const tag = makeElement(document, "span", "tag", "Optional");
  tag.title = TAG_SPOKEN_WORDS;
  const spoken = makeElement(document, "span", "spoken");
  spoken.textContent = ", the store doesn't require it";
  spoken.style.cssText =
    "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;";
  tag.append(spoken);
  shadow.append(tag);
  return host;
}

/** What the untick note does when Undo is pressed; it returns whether the box is ticked again. */
export interface NoteActions {
  readonly onUndo: () => boolean;
}

/** Make the note under a box Guest Pass unticked. */
export function makeUntickNote(document: Document, actions: NoteActions): HTMLElement {
  const { host, shadow } = makeShadowHost(document, NOTE_TAG, NOTE_STYLE);
  const note = makeElement(document, "p", "note");
  note.style.margin = "0";
  note.setAttribute("role", "status");
  note.setAttribute("aria-live", "polite");
  const words = makeElement(document, "span", "words", "Unticked by Guest Pass.");
  const undo = makeElement(document, "button", "undo", "Undo");
  undo.type = "button";
  undo.setAttribute("aria-label", "Undo: tick the box again");
  undo.addEventListener("click", () => {
    if (actions.onUndo()) {
      words.textContent = "Ticked again.";
      undo.remove();
    }
  });
  note.append(words, undo);
  shadow.append(note);
  return host;
}
