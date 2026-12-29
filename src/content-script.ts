/**
 * The content script, on every https page and in the frames of one big enough to hold a form (and on any other page the person asks it to check from
 * the popup). It reads the page (`checkout-page.ts`, `sign-in-buttons.ts`), then:
 *
 * - above a sign-in wall whose guest option is hidden lower down, draws the guest card, whose
 *   button presses the site's own guest control;
 * - above "Sign in with…" buttons, draws a panel that says what each one shares;
 * - on a provider's own sign-in page, draws a bar that says what the site is asking for;
 * - beside personal fields the store doesn't require, draws an Optional tag;
 * - unticks sign-up boxes the store ticked, with a note and Undo under each.
 *
 * Checkouts draw in steps, so it watches the page and reads it again after each change. It tells
 * the service worker what it did, for the toolbar badge, and answers the popup. It reads nothing
 * you type, keeps nothing about the page, and sends nothing anywhere.
 */
import {
  boxWords,
  firstFieldOfGuestForm,
  isLikelyOwnTick,
  readSignInWall,
  readSignUpBoxes,
  readSkippableFields,
  type SkippableField,
  type WallReading,
} from "./checkout-page.ts";
import { BUYING_WORDS, CHECKOUT_ADDRESS_WORDS } from "./languages.ts";
import { bearingOnReading } from "./page-changes.ts";
import { OWN_ELEMENT_ATTRIBUTE } from "./page-layout.ts";
import { type PageRoot, readPageRoots } from "./page-roots.ts";
import {
  makeGuestCard,
  makeOptionalTag,
  makeSecondLookBar,
  makeSignInPanel,
  makeUntickNote,
} from "./page-view.ts";
import {
  EMPTY_REPORT,
  type GuestPassMessage,
  isGuestPassMessage,
  type PageReport,
  withFrameReports,
} from "./report.ts";
import { isOnForSite, SETTINGS_KEY, type Settings, settingsFrom } from "./settings.ts";
import { readSignInButtons, type SignInButtons } from "./sign-in-buttons.ts";
import { mostPrivate, PROVIDER_NAMES, readConsentAddress, sharingFor } from "./sign-in-scope.ts";
import { normalizeWords } from "./words.ts";

/** How long the page must be still before it is read again. */
const SETTLE_MILLISECONDS = 250;

/** A page that never stays still is read again after this long anyway. */
const LONGEST_WAIT_MILLISECONDS = 1500;

/** The same, when nothing that changed is likely to matter. */
const LONGEST_UNSURE_WAIT_MILLISECONDS = 5000;

/** After a read, wait at least this many times as long as it took, so a heavy page stays quick. */
const REST_FACTOR = 40;

/** The flag that keeps a second copy of the script (from "Check this page") from running. */
const LOADED_FLAG = "__guestPassLoaded";

/** A frame smaller than this, in pixels, holds an ad, a button or nothing, not a sign-in form. */
const SMALLEST_FRAME = { width: 240, height: 160 } as const;

/** Whether this copy of the script is in a frame, not the page itself. */
const isInFrame = window !== window.top;

/** When to look again for web components that weren't running yet, in milliseconds. */
const LATE_COMPONENT_LOOKS = [1500, 5000] as const;

/** One box Guest Pass unticked, and its note. */
interface UntickedBox {
  readonly box: HTMLInputElement;
  readonly note: HTMLElement;
}

/** Everything the script has drawn or changed on this page. */
const drawn = {
  card: null as HTMLElement | null,
  cardFor: null as HTMLElement | null,
  cardHidden: false,
  tags: new Map<HTMLElement, HTMLElement>(),
  untickedBoxes: [] as UntickedBox[],
  panel: null as HTMLElement | null,
  panelKey: "",
  panelHidden: false,
  bar: null as HTMLElement | null,
  barHidden: false,
};

/** Words in an address that mean a checkout, so the guest option is called guest checkout. */
const CHECKOUT_ADDRESS = new RegExp(
  `check-?out|chkout|\\b(?:cart|basket|bag|orders?|${CHECKOUT_ADDRESS_WORDS})\\b`,
  "i",
);

/** Words on a guest control that mean buying something. */
const BUYING_CONTROL = new RegExp(`check ?out|order|buy|pay|shop|\\b(?:${BUYING_WORDS})`);

/** Whether this page is a checkout: by its address, or by its guest control's words. */
function isCheckoutPage(guestControl: HTMLElement | null): boolean {
  if (CHECKOUT_ADDRESS.test(`${location.pathname}${location.search}`)) return true;
  return BUYING_CONTROL.test(normalizeWords(guestControl?.textContent ?? ""));
}

/**
 * Boxes already seen, by name and words, so a box is only ever unticked the first time Guest Pass
 * sees it. Kept by name because a checkout often draws its boxes afresh, which would otherwise undo
 * the shopper's own tick.
 */
const seenBoxes = new Set<string>();

/** What a box is known by when the page draws it again. */
function boxKey(box: HTMLInputElement): string {
  return `${box.name || box.id} ${boxWords(box)}`;
}

let settings: Settings | null = null;
let report: PageReport = EMPTY_REPORT;
let settleTimer: ReturnType<typeof setTimeout> | undefined;

/** The latest the changes not yet read are left waiting, and the soonest the page may be read again. */
let readBy = Number.POSITIVE_INFINITY;
let restUntil = 0;

/** The page's path at the last read, to notice an app moving to another page without loading. */
let lastPath = location.pathname;

/** Press the store's guest control as the shopper would. */
function pressGuestControl(guestControl: HTMLElement): void {
  if (guestControl instanceof HTMLInputElement && guestControl.type === "radio") {
    if (!guestControl.checked) guestControl.click();
    const form = guestControl.form ?? guestControl.closest("form");
    const continueButton = form?.querySelector<HTMLElement>(
      `button[type="submit"], input[type="submit"], button:not([type])`,
    );
    const target = continueButton ?? guestControl;
    target.scrollIntoView({ block: "center" });
    target.focus();
    return;
  }
  const firstField = firstFieldOfGuestForm(guestControl);
  const target = firstField ?? guestControl;
  target.scrollIntoView({ block: "center" });
  target.focus();
  if (!firstField) guestControl.click();
}

/** The next sibling that is the page's own, past anything Guest Pass drew. */
function nextPageSibling(element: Element): Element | null {
  let next = element.nextElementSibling;
  while (next?.hasAttribute(OWN_ELEMENT_ATTRIBUTE)) next = next.nextElementSibling;
  return next;
}

/** Read the sign-in wall in whichever part of the page has one, a guest option above all. */
function readWallIn(roots: readonly PageRoot[]): WallReading {
  let found: WallReading = { kind: "none" };
  for (const root of roots) {
    const reading = readSignInWall(root);
    if (reading.kind === "wall") return reading;
    if (reading.kind === "wall-without-guest") found = reading;
  }
  return found;
}

/** Draw, move or remove the guest card. */
function updateGuestCard(roots: readonly PageRoot[]): {
  wall: PageReport["wall"];
  onCheckout: boolean;
} {
  const wall = readWallIn(roots);
  const onCheckout = isCheckoutPage(wall.kind === "wall" ? wall.guestControl : null);
  if (wall.kind !== "wall" || wall.guestAlreadyFirst || drawn.cardHidden) {
    removeGuestCard();
    if (wall.kind === "wall-without-guest") return { wall: "no-guest-found", onCheckout };
    if (wall.kind === "wall") {
      return { wall: drawn.cardHidden ? "none" : "guest-already-first", onCheckout };
    }
    return { wall: "none", onCheckout };
  }
  if (drawn.card?.isConnected && nextPageSibling(drawn.card) === wall.cardAnchor) {
    drawn.cardFor = wall.guestControl;
    return { wall: "guest-put-first", onCheckout };
  }
  removeGuestCard();
  const card = makeGuestCard(
    document,
    {
      onContinue: () => {
        if (drawn.cardFor) pressGuestControl(drawn.cardFor);
        scheduleRead();
      },
      onHide: () => {
        drawn.cardHidden = true;
        removeGuestCard();
        wall.firstSignInOption.focus?.();
      },
    },
    onCheckout,
  );
  wall.cardAnchor.before(card);
  drawn.card = card;
  drawn.cardFor = wall.guestControl;
  return { wall: "guest-put-first", onCheckout };
}

/** Draw, move or remove the panel above "Sign in with…" buttons; return what it explained. */
function updateSignInPanel(
  isWanted: boolean,
  roots: readonly PageRoot[],
): { count: number; least: string | null } {
  let found: SignInButtons | null = null;
  if (isWanted && !drawn.panelHidden) {
    for (const root of roots) found ??= readSignInButtons(root);
  }
  if (!found) {
    removeSignInPanel();
    return { count: 0, least: null };
  }
  const sharings = found.buttons.map((button) => button.sharing);
  const least = mostPrivate(sharings);
  const key = JSON.stringify([sharings, least]);
  const result = { count: sharings.length, least: least ? PROVIDER_NAMES[least] : null };
  if (
    drawn.panel?.isConnected &&
    drawn.panelKey === key &&
    nextPageSibling(drawn.panel) === found.panelAnchor
  ) {
    return result;
  }
  removeSignInPanel();
  const firstControl = found.buttons[0]?.control;
  const panel = makeSignInPanel(document, sharings, least, () => {
    drawn.panelHidden = true;
    removeSignInPanel();
    firstControl?.focus?.();
    scheduleRead();
  });
  found.panelAnchor.before(panel);
  drawn.panel = panel;
  drawn.panelKey = key;
  return result;
}

/** Take the sign-in panel off the page. */
function removeSignInPanel(): void {
  drawn.panel?.remove();
  drawn.panel = null;
  drawn.panelKey = "";
}

/**
 * On a provider's own sign-in page, draw the bar that says what the site is asking for. Returns
 * the site's name ("" when unknown), or null when this isn't such a page.
 */
function updateSecondLook(isWanted: boolean): string | null {
  const request = readConsentAddress(location.href);
  if (isInFrame) return null;
  if (!request || !isWanted || drawn.barHidden || !document.body) {
    removeSecondLook();
    return request && isWanted && !drawn.barHidden ? (request.site ?? "") : null;
  }
  if (!drawn.bar?.isConnected) {
    const bar = makeSecondLookBar(
      document,
      sharingFor(request.provider, request.scopes),
      request.site,
      () => {
        drawn.barHidden = true;
        removeSecondLook();
        scheduleRead();
      },
    );
    document.body.prepend(bar);
    drawn.bar = bar;
  }
  return request.site ?? "";
}

/** Take the second-look bar off the page. */
function removeSecondLook(): void {
  drawn.bar?.remove();
  drawn.bar = null;
}

/** Take the guest card off the page. */
function removeGuestCard(): void {
  drawn.card?.remove();
  drawn.card = null;
  drawn.cardFor = null;
}

/** Draw the Optional tags for the fields found, and take away tags whose field is gone. */
function updateOptionalTags(fields: readonly SkippableField[]): void {
  const wanted = new Set<HTMLElement>();
  for (const skippable of fields) {
    if (skippable.storeSaysOptionalVisibly) continue;
    wanted.add(skippable.tagAnchor);
    const existing = drawn.tags.get(skippable.tagAnchor);
    if (existing?.isConnected) continue;
    const tag = makeOptionalTag(document);
    if (skippable.tagPlace === "in-label") skippable.tagAnchor.append(tag);
    else skippable.tagAnchor.after(tag);
    drawn.tags.set(skippable.tagAnchor, tag);
  }
  for (const [anchor, tag] of drawn.tags) {
    if (!wanted.has(anchor)) {
      tag.remove();
      drawn.tags.delete(anchor);
    }
  }
}

/** Untick a box the way a click would, so the store's own code hears it. */
function setBoxTicked(box: HTMLInputElement, ticked: boolean): boolean {
  if (box.checked !== ticked) box.click();
  if (box.checked !== ticked) {
    box.checked = ticked;
    box.dispatchEvent(new Event("input", { bubbles: true }));
    box.dispatchEvent(new Event("change", { bubbles: true }));
  }
  return box.checked === ticked;
}

/** Where a box's note goes: after its label when the label wraps it, else after the box. */
function noteAnchorOf(box: HTMLInputElement): Element {
  const wrappingLabel = box.closest("label");
  if (wrappingLabel) return wrappingLabel;
  const forLabel = box.labels?.[0];
  if (forLabel && box.parentElement?.contains(forLabel)) return box.parentElement;
  return forLabel ?? box;
}

/** Untick the sign-up boxes Guest Pass sees for the first time, ticked by the store. */
function untickNewSignUpBoxes(roots: readonly PageRoot[]): void {
  for (const box of roots.flatMap(readSignUpBoxes)) {
    const key = boxKey(box);
    if (seenBoxes.has(key)) continue;
    seenBoxes.add(key);
    if (!box.checked || isLikelyOwnTick(box) || !setBoxTicked(box, false)) continue;
    const entry: UntickedBox = {
      box,
      note: makeUntickNote(document, {
        onUndo: () => {
          const ticked = setBoxTicked(box, true);
          if (ticked) {
            drawn.untickedBoxes = drawn.untickedBoxes.filter((other) => other !== entry);
            box.focus();
          }
          scheduleRead();
          return ticked;
        },
      }),
    };
    noteAnchorOf(box).after(entry.note);
    drawn.untickedBoxes.push(entry);
  }
}

/** Take away the note of a box the page has since removed or drawn afresh. */
function dropNotesOfGoneBoxes(): void {
  for (const { box, note } of drawn.untickedBoxes) if (!box.isConnected) note.remove();
  drawn.untickedBoxes = drawn.untickedBoxes.filter(({ box }) => box.isConnected);
}

/** Leave a box alone once the shopper has clicked it: it is their choice now, with no note. */
function leaveBoxToShopper(box: HTMLInputElement): void {
  seenBoxes.add(boxKey(box));
  const entry = drawn.untickedBoxes.find((unticked) => unticked.box === box);
  if (!entry) return;
  entry.note.remove();
  drawn.untickedBoxes = drawn.untickedBoxes.filter((other) => other !== entry);
  scheduleRead();
}

/** Take away everything Guest Pass drew, and tick again the boxes it unticked. */
function undoEverything(): void {
  removeGuestCard();
  removeSignInPanel();
  removeSecondLook();
  for (const tag of drawn.tags.values()) tag.remove();
  drawn.tags.clear();
  for (const { box, note } of drawn.untickedBoxes) {
    if (box.isConnected) setBoxTicked(box, true);
    note.remove();
  }
  drawn.untickedBoxes = [];
}

/** Read the page and update what is drawn, then tell the service worker. */
function readPage(): void {
  if (!settings) return;
  clearTimeout(settleTimer);
  readBy = Number.POSITIVE_INFINITY;
  if (!isStillInstalled()) {
    leavePage();
    return;
  }
  const startedAt = performance.now();
  drawAll(settings);
  const endedAt = performance.now();
  restUntil = endedAt + (endedAt - startedAt) * REST_FACTOR;
}

/** Whether this copy of the script still has its extension: not after an update or removal. */
function isStillInstalled(): boolean {
  return Boolean(chrome.runtime?.id);
}

/** Stop watching and take down what is drawn, when the extension was updated or removed. */
function leavePage(): void {
  pageWatcher.disconnect();
  removeGuestCard();
  removeSignInPanel();
  removeSecondLook();
  updateOptionalTags([]);
  for (const { note } of drawn.untickedBoxes) note.remove();
  drawn.untickedBoxes = [];
}

/** Read the page, draw what it calls for and say what was done. */
function drawAll(settings: Settings): void {
  if (location.pathname !== lastPath) {
    lastPath = location.pathname;
    drawn.cardHidden = false;
    drawn.panelHidden = false;
    drawn.barHidden = false;
  }
  if (!isOnForSite(settings, siteHostName())) {
    undoEverything();
    publish({ ...EMPTY_REPORT, isOff: true });
    return;
  }
  const roots = readPageRoots(document);
  watchRoots(roots);
  if (!roots.some((root) => root.querySelector("iframe"))) frameReports.clear();
  const secondLookFor = updateSecondLook(settings.showSignInScope);
  const { wall, onCheckout } = updateGuestCard(roots);
  const signIn = updateSignInPanel(settings.showSignInScope && secondLookFor === null, roots);
  const fields = settings.tagFields ? roots.flatMap(readSkippableFields) : [];
  updateOptionalTags(fields);
  if (settings.untickBoxes) untickNewSignUpBoxes(roots);
  dropNotesOfGoneBoxes();
  publish({
    isOff: false,
    wall,
    skippableFields: fields.length,
    untickedBoxes: drawn.untickedBoxes.length,
    onCheckout,
    signInButtons: signIn.count,
    mostPrivate: signIn.least,
    secondLookFor,
  });
}

/** The host name the person's choice for a site is kept under: the page's, in a frame too. */
function siteHostName(): string {
  const { ancestorOrigins } = location;
  const topOrigin = ancestorOrigins[ancestorOrigins.length - 1];
  return isInFrame && topOrigin?.includes("://") ? new URL(topOrigin).hostname : location.hostname;
}

/** What each frame of this page last said, by its number, and what the page itself found. */
const frameReports = new Map<number, PageReport>();
let ownReport: PageReport = EMPTY_REPORT;

/** Tell the service worker what changed, when something did. */
function publish(own: PageReport): void {
  ownReport = own;
  const next = withFrameReports(own, frameReports.values());
  const changed = JSON.stringify(next) !== JSON.stringify(report);
  report = next;
  if (changed) tellWorker({ type: "guest-pass/report", report });
}

/** Send the service worker a message; a worker that has gone away is no loss. */
function tellWorker(message: GuestPassMessage): void {
  chrome.runtime.sendMessage(message).catch(() => undefined);
}

/**
 * Read the page again once it has been still for a moment, or, on a page that never is, after the
 * longest wait; never sooner than the rest a heavy read earns.
 */
function scheduleRead(longestWait = LONGEST_WAIT_MILLISECONDS): void {
  const now = performance.now();
  readBy = Math.min(readBy, now + longestWait);
  const settledAt = Math.min(now + SETTLE_MILLISECONDS, readBy);
  clearTimeout(settleTimer);
  settleTimer = setTimeout(readPage, Math.max(settledAt, restUntil) - now);
}

/** Watches the page for changes that can matter to what is read, and aren't Guest Pass's own. */
const pageWatcher = new MutationObserver((records) => {
  const bearing = location.pathname === lastPath ? bearingOnReading(records) : "sure";
  if (bearing !== "none") {
    scheduleRead(bearing === "sure" ? LONGEST_WAIT_MILLISECONDS : LONGEST_UNSURE_WAIT_MILLISECONDS);
  }
});

/** The parts of the page already watched. */
const watchedRoots = new WeakSet<PageRoot>();

/** Watch each part of the page not watched yet; return whether there was one. */
function watchRoots(roots: readonly PageRoot[]): boolean {
  const unwatched = roots.filter((root) => !watchedRoots.has(root));
  for (const root of unwatched) {
    watchedRoots.add(root);
    pageWatcher.observe(root, WATCHED_CHANGES);
  }
  return unwatched.length > 0;
}

/** Read again if a web component has started since: starting one changes nothing on the page. */
function lookForLateComponents(): void {
  if (!isStillInstalled()) return;
  if (settings && isOnForSite(settings, siteHostName()) && watchRoots(readPageRoots(document))) {
    scheduleRead();
  }
}

/** The changes watched for: elements, and the attributes that show, hide or mark them. */
const WATCHED_CHANGES: MutationObserverInit = {
  childList: true,
  subtree: true,
  attributes: true,
  attributeOldValue: true,
  attributeFilter: [
    "hidden",
    "style",
    "class",
    "aria-hidden",
    "disabled",
    "open",
    "required",
    "aria-required",
    "aria-invalid",
  ],
};

/** Resolves once the frame is big enough to hold a form; at once for a page. */
function bigEnough(): Promise<void> {
  const isBig = () =>
    !isInFrame ||
    (window.innerWidth >= SMALLEST_FRAME.width && window.innerHeight >= SMALLEST_FRAME.height);
  if (isBig()) return Promise.resolve();
  return new Promise((resolve) => {
    const check = () => {
      if (!isBig()) return;
      window.removeEventListener("resize", check);
      resolve();
    };
    window.addEventListener("resize", check);
  });
}

/** Load the settings and start. */
async function start(): Promise<void> {
  await bigEnough();
  settings = settingsFrom((await chrome.storage.local.get(SETTINGS_KEY))[SETTINGS_KEY]);
  readPage();
  watchRoots([document]);
  for (const wait of LATE_COMPONENT_LOOKS) setTimeout(lookForLateComponents, wait);

  // A frame can finish before its page starts listening, so the page asks for what it missed.
  if (!isInFrame) tellWorker({ type: "guest-pass/ask-frames" });
  if (isInFrame) {
    window.addEventListener("pagehide", () => publish(EMPTY_REPORT));
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) readPage();
    });
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !(SETTINGS_KEY in changes)) return;
    settings = settingsFrom(changes[SETTINGS_KEY]?.newValue);
    readPage();
  });
}

/** The flag asks the copy that set it whether it still works: an update leaves a dead one behind. */
const flaggedWindow = window as unknown as Record<string, (() => boolean) | undefined>;
if (!flaggedWindow[LOADED_FLAG]?.()) {
  flaggedWindow[LOADED_FLAG] = isStillInstalled;
  for (const leftover of document.querySelectorAll(`[${OWN_ELEMENT_ATTRIBUTE}]`)) leftover.remove();
  document.addEventListener(
    "click",
    (event) => {
      if (!event.isTrusted) return;
      const target = event.composedPath()[0];
      const box =
        target instanceof HTMLInputElement
          ? target
          : target instanceof HTMLLabelElement
            ? target.control
            : null;
      if (box instanceof HTMLInputElement && box.type === "checkbox") {
        leaveBoxToShopper(box);
      }
    },
    true,
  );
  chrome.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id || !isGuestPassMessage(message)) return false;
    if (message.type === "guest-pass/get-report") {
      sendResponse(report);
    }
    if (message.type === "guest-pass/ask-frames" && isInFrame && report !== EMPTY_REPORT) {
      tellWorker({ type: "guest-pass/report", report });
    }
    if (message.type === "guest-pass/frame-report") {
      frameReports.set(message.frameId, message.report);
      publish(ownReport);
    }
    return false;
  });
  void start();
}
