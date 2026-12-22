/**
 * What Guest Pass draws on a page: the guest card above a sign-in wall, the panel above "Sign in
 * with…" buttons, the bar on a provider's sign-in page, the Optional tag beside a field's label,
 * and the note under a box it unticked. Each is its own element with a
 * closed shadow root, so the store's styles can't reach in and Guest Pass's can't reach out. Every
 * element is built by hand, its words set as text, never as HTML (stores may enforce Trusted Types).
 *
 * Light only: each piece carries its own cream or white ground, so it reads on any page.
 */
import { OWN_ELEMENT_ATTRIBUTE } from "./page-layout.ts";
import { PROVIDER_NAMES, type Provider, type Sharing } from "./sign-in-scope.ts";

/** The custom element names of Guest Pass's pieces. */
export const CARD_TAG = "guest-pass-card";
export const TAG_TAG = "guest-pass-tag";
export const NOTE_TAG = "guest-pass-note";
export const PANEL_TAG = "guest-pass-sign-in";
export const BAR_TAG = "guest-pass-second-look";

/** Guest Pass's colours: the family's cream and ink, olive for its accent. */
const TOKENS = `--ground:#f5f1e8;--ink:#1f2430;--muted:#666a76;--hairline:#e4ded1;--accent:#4e5d12;--on-accent:#ffffff;--bright:#c9dc6a;`;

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

/** The sign-in panel's look. */
const PANEL_STYLE = `
:host { all: initial; display: block; margin: 0 0 14px; }
.panel {
  ${TOKENS}
  box-sizing: border-box; position: relative; padding: 12px 44px 12px 14px;
  background: var(--ground); color: var(--ink); text-align: left;
  border: 1px solid var(--hairline); border-left: 3px solid var(--accent); border-radius: 6px;
  font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
}
.title { display: flex; align-items: center; gap: 8px; margin: 0 0 6px; font-weight: 600; font-size: 14px; }
.title svg { flex: none; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
li { margin: 0; }
.provider { font-weight: 600; }
strong { font-weight: 700; }
.least {
  display: inline-block; margin-left: 6px; padding: 0 7px; border-radius: 999px;
  background: var(--accent); color: var(--on-accent); font-weight: 600; font-size: 11px; line-height: 18px;
  white-space: nowrap;
}
.note { color: var(--muted); }
.hide {
  position: absolute; top: 6px; right: 6px; width: 32px; height: 32px; padding: 0; border: 0;
  border-radius: 999px; background: transparent; color: var(--muted); font: 20px/1 system-ui, sans-serif;
  cursor: pointer;
}
.hide:hover { color: var(--ink); background: var(--hairline); }
button:focus-visible { outline: 3px solid var(--ink); outline-offset: 2px; }
`;

/** The second-look bar's look: across the top of a provider's sign-in page. */
const BAR_STYLE = `
:host { all: initial; display: block; position: relative; z-index: 2147483646; }
.bar {
  ${TOKENS}
  box-sizing: border-box; display: flex; align-items: flex-start; gap: 10px;
  padding: 10px 48px 10px 14px; background: var(--ground); color: var(--ink);
  border-bottom: 1px solid var(--hairline); border-top: 3px solid var(--accent);
  font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
}
.bar svg { flex: none; margin-top: 1px; }
p { margin: 0; }
strong { font-weight: 700; }
.note { color: var(--muted); }
.hide {
  position: absolute; top: 8px; right: 8px; width: 32px; height: 32px; padding: 0; border: 0;
  border-radius: 999px; background: transparent; color: var(--muted); font: 20px/1 system-ui, sans-serif;
  cursor: pointer;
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
  box-sizing: border-box; display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0 8px;
  max-width: 100%; padding: 2px 6px 2px 10px; background: var(--ground);
  border: 1px solid var(--hairline); border-radius: 6px;
  font: 12px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--ink);
}
.note::before {
  content: ""; width: 8px; height: 8px; border-radius: 2px; background: var(--accent); flex: none;
}
button {
  font: inherit; cursor: pointer; min-height: 24px; padding: 2px 4px; border: 0; background: transparent;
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

/** The guest card's words: on a checkout, guest checkout; anywhere else, no account. */
export function guestCardWords(onCheckout: boolean): { lead: string; button: string } {
  return onCheckout
    ? { lead: "Guest checkout is available.", button: "Continue as guest" }
    : { lead: "You can go on without an account.", button: "Continue without an account" };
}

/** Make the guest card. */
export function makeGuestCard(
  document: Document,
  actions: CardActions,
  onCheckout = true,
): HTMLElement {
  const words = guestCardWords(onCheckout);
  const { host, shadow } = makeShadowHost(document, CARD_TAG, CARD_STYLE);
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", "Guest Pass");
  const card = makeElement(document, "div", "card");
  const lead = makeElement(document, "p", "lead");
  lead.style.margin = "0";
  lead.append(makeIcon(document, 20), document.createTextNode(words.lead));
  const go = makeElement(document, "button", "go", words.button);
  go.type = "button";
  go.addEventListener("click", actions.onContinue);
  card.append(lead, go, makeHideButton(document, "Hide this Guest Pass card", actions.onHide));
  shadow.append(card);
  return host;
}

/** Make a hide button. */
function makeHideButton(document: Document, label: string, onHide: () => void): HTMLButtonElement {
  const hide = makeElement(document, "button", "hide", "\u00d7");
  hide.type = "button";
  hide.setAttribute("aria-label", label);
  hide.addEventListener("click", onHide);
  return hide;
}

/** Append a sign-in's shared items to an element, extras in bold, "and" before the last. */
function appendItems(document: Document, parent: HTMLElement, sharing: Sharing): void {
  if (sharing.certainty !== "exact") {
    parent.append(document.createTextNode(`${sharing.certainty.replace("-", " ")} `));
  }
  sharing.items.forEach((item, index) => {
    if (index > 0) {
      const joiner = index === sharing.items.length - 1 ? " and " : ", ";
      parent.append(document.createTextNode(joiner));
    }
    if (item.isExtra) parent.append(makeElement(document, "strong", "extra", item.words));
    else parent.append(document.createTextNode(item.words));
  });
  parent.append(document.createTextNode("."));
}

/** Make the panel that says what each "Sign in with…" button shares. */
export function makeSignInPanel(
  document: Document,
  sharings: readonly Sharing[],
  leastProvider: Provider | null,
  onHide: () => void,
): HTMLElement {
  const { host, shadow } = makeShadowHost(document, PANEL_TAG, PANEL_STYLE);
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", "Guest Pass: what sign-in shares");
  const panel = makeElement(document, "div", "panel");
  const title = makeElement(document, "p", "title");
  title.append(
    makeIcon(document, 18),
    document.createTextNode(
      sharings.length === 1 ? "What this sign-in shares" : "What each sign-in shares",
    ),
  );
  const list = makeElement(document, "ul", "list");
  for (const sharing of sharings) {
    const row = makeElement(document, "li", "row");
    row.append(makeElement(document, "span", "provider", PROVIDER_NAMES[sharing.provider]));
    row.append(document.createTextNode(": "));
    appendItems(document, row, sharing);
    if (sharing.provider === leastProvider) {
      row.append(makeElement(document, "span", "least", "Shares the least"));
    }
    if (sharing.note) {
      row.append(document.createTextNode(" "), makeElement(document, "span", "note", sharing.note));
    }
    list.append(row);
  }
  panel.append(title, list, makeHideButton(document, "Hide what sign-in shares", onHide));
  shadow.append(panel);
  return host;
}

/** Make the bar across the top of a provider's sign-in page. */
export function makeSecondLookBar(
  document: Document,
  sharing: Sharing,
  site: string | null,
  onHide: () => void,
): HTMLElement {
  const { host, shadow } = makeShadowHost(document, BAR_TAG, BAR_STYLE);
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", "Guest Pass: what this sign-in asks for");
  const bar = makeElement(document, "div", "bar");
  const words = makeElement(document, "p", "words");
  const asker = site ?? "This site";
  words.append(
    document.createTextNode(`${asker} is asking ${PROVIDER_NAMES[sharing.provider]} for `),
  );
  appendItems(document, words, sharing);
  if (sharing.note) {
    words.append(document.createTextNode(" "), makeElement(document, "span", "note", sharing.note));
  }
  bar.append(
    makeIcon(document, 20),
    words,
    makeHideButton(document, "Hide this Guest Pass bar", onHide),
  );
  shadow.append(bar);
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
