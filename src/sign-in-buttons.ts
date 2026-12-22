/**
 * Finds the "Sign in with…" buttons on a page and what each one shares. Reads only; drawing the
 * panel is `page-view.ts`'s job. A button is known by its words ("Continue with Google"), by a
 * link to a provider's sign-in address, or by Google's own button frame.
 */

import { aroundProviderPhrases, inEveryLanguage } from "./languages.ts";
import {
  anchorWithRoom,
  childHolding,
  comesBefore,
  commonAncestor,
  isHidden,
  isInPageChrome,
  isOwnElement,
} from "./page-layout.ts";
import type { PageRoot } from "./page-roots.ts";
import { type Provider, readConsentAddress, type Sharing, sharingFor } from "./sign-in-scope.ts";
import { normalizeWords } from "./words.ts";

/** One sign-in button and what it shares. */
export interface SignInButton {
  readonly control: HTMLElement;
  readonly sharing: Sharing;
}

/** Sign-in buttons found, and the element the panel goes directly before. */
export interface SignInButtons {
  readonly buttons: readonly SignInButton[];
  readonly panelAnchor: HTMLElement;
}

/** The words for each provider as a button says them. */
const PROVIDER_WORDS: ReadonlyArray<readonly [Provider, string]> = [
  ["google", "google"],
  ["apple", "apple"],
  ["apple", "apple id"],
  ["facebook", "facebook"],
  ["microsoft", "microsoft"],
  ["microsoft", "outlook"],
  ["github", "github"],
  ["linkedin", "linkedin"],
  ["x", "x"],
  ["x", "twitter"],
];

/** The providers' names as one pattern, the longest first. */
const PROVIDER_NAME = PROVIDER_WORDS.map(([, name]) => name)
  .sort((a, b) => b.length - a.length)
  .join("|");

/** "Continue with Google", "Log in via your Facebook account", "Mit Apple anmelden". */
const BUTTON_PHRASE = `(?:${[
  `(?:sign[ -]?(?:in|up)|log[ -]?(?:in|on)|continue|connect|register|join)\\s+(?:with|using|via|through)\\s+(?:your |my |an? )?(?:${PROVIDER_NAME})`,
  `(?:${inEveryLanguage("beforeProvider")}) (?:${PROVIDER_NAME})`,
  ...aroundProviderPhrases(PROVIDER_NAME),
].join("|")})`;

/**
 * A sign-in button's words: the phrase, maybe after the logo's name, and then nothing but the
 * phrase again (a second copy for screen readers), "account", or a note about a new window.
 * "Continue with Google Pay" and "Continue with Apple Music" are something else.
 */
const BUTTON_PATTERN = new RegExp(
  `^(?:(?:${PROVIDER_NAME})(?: logo| icon)? )*${BUTTON_PHRASE}(?:[ -](?:account|button|logo|icon|konto|compte))?(?: ${BUTTON_PHRASE})*(?:[ .,(-]+(?:opens?|formerly|new (?:tab|window))\\b.*)?\\.?$`,
);

/** "Google login", "Facebook sign-in". */
const NAME_FIRST_PATTERN = new RegExp(
  `^(${PROVIDER_NAME}) (?:log[ -]?in|sign[ -]?in|anmeldung|connexion|logowanie)$`,
);

/** The provider a sign-in button's words name. */
const NAMED_PROVIDER = new RegExp(`\\b(${PROVIDER_NAME})\\b`);

/** Longer than this, a control's words are not a sign-in button's. */
const BUTTON_TEXT_MAX_CHARACTERS = 90;

/** A quick look for a provider's name, before a control's words are read piece by piece. */
const PROVIDER_HINT = /google|apple|facebook|microsoft|outlook|github|linkedin|twitter|\bx\b/i;

/** A site's own link to its sign-in with a provider: `/auth/google`, `/login/github`. */
const SITE_AUTH_LINK =
  /\/(?:auth|oauth2?|login|signin|sign-in|connect|users\/auth)\/(google(?:-oauth2|_oauth2)?|apple|facebook|microsoft|azure(?:ad)?|github|linkedin(?:-openid)?|twitter|x)(?:[/?#]|$)/i;

/** Which provider a set of words names, if any. */
function providerNamed(words: string): Provider | null {
  return PROVIDER_WORDS.find(([, name]) => name === words)?.[0] ?? null;
}

/** The text under a node, each piece apart: a button's logo title and its words don't run together. */
function spacedText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? "";
  if (/^(?:style|script|noscript)$/i.test(node.nodeName)) return "";
  return [...node.childNodes].map(spacedText).join(" ");
}

/** Every way a button names itself, normalized: its label, the words it shows, its logo. */
function buttonNames(control: HTMLElement): string[] {
  const logo = control.querySelector("img[alt], svg[aria-label]");
  const text = control.textContent ?? "";
  return [
    control.getAttribute("aria-label"),
    control instanceof HTMLInputElement ? control.value : null,
    PROVIDER_HINT.test(text) ? spacedText(control) : null,
    control.getAttribute("title"),
    logo?.getAttribute("alt") ?? logo?.getAttribute("aria-label"),
  ]
    .filter((name): name is string => Boolean(name) && PROVIDER_HINT.test(name ?? ""))
    .map(normalizeWords)
    .filter((name) => name.length <= BUTTON_TEXT_MAX_CHARACTERS);
}

/** "Connect with us on Facebook": words that follow a page as often as they sign you in. */
const FOLLOW_WORDS =
  /^(?:connect|join|verbinden|connectez-vous|conectar|conectarse|unirse|connettiti|dolacz|polacz|anslut|forbind)\b/;

/** The provider and scopes a control points to, if it is a sign-in button. */
function readControl(control: HTMLElement): Reading | null {
  const href = control instanceof HTMLAnchorElement ? control.href : "";
  const pathNamed = href ? SITE_AUTH_LINK.exec(href.split(/[?#]/)[0] ?? "")?.[1] : undefined;
  if (href && PROVIDER_HINT.test(href)) {
    const consent = readConsentAddress(href);
    if (consent) return { provider: consent.provider, scopes: consent.scopes };
    const named = pathNamed ? providerOfLinkName(pathNamed) : null;
    if (named) return { provider: named, scopes: null };
  }
  const names = buttonNames(control);
  for (const name of names) {
    const isSignIn = BUTTON_PATTERN.test(name) || NAME_FIRST_PATTERN.test(name);
    const provider = isSignIn ? providerNamed(NAMED_PROVIDER.exec(name)?.[1] ?? "") : null;
    // "Connect with X" that opens the site's own page there is a follow link.
    if (provider) {
      return FOLLOW_WORDS.test(name) && leadsToProviderPage(control)
        ? null
        : { provider, scopes: null };
    }
  }
  if (href) return null;
  const nameOnly = names.map((name) => providerNamed(name.replace(/ (?:logo|icon)$/, "")));
  const provider = nameOnly.find((named) => named !== null);
  return provider ? { provider, scopes: null, isNameOnly: true } : null;
}

/** Whether a control is a link to a provider's site, such as a page to follow. */
function leadsToProviderPage(control: HTMLElement): boolean {
  return (
    control instanceof HTMLAnchorElement &&
    /(?:^|\.)(?:facebook|twitter|x|linkedin|github|google|apple|microsoft)\.com$/.test(
      control.hostname,
    )
  );
}

/** What a control says about signing in with a provider. */
interface Reading {
  readonly provider: Provider;
  readonly scopes: readonly string[] | null;
  /** The control only names the provider ("Google"), as icon-only rows do. */
  readonly isNameOnly?: boolean;
}

/** The provider a site's sign-in link names. */
function providerOfLinkName(name: string): Provider | null {
  const lower = name.toLowerCase();
  if (lower.startsWith("google")) return "google";
  if (lower.startsWith("azure")) return "microsoft";
  if (lower.startsWith("linkedin")) return "linkedin";
  if (lower === "twitter") return "x";
  return providerNamed(lower);
}

/** Google's own sign-in button, drawn in a frame from accounts.google.com. */
function isGoogleButtonFrame(frame: HTMLIFrameElement): boolean {
  try {
    const url = new URL(frame.src);
    return url.hostname === "accounts.google.com" && url.pathname.startsWith("/gsi/button");
  } catch {
    return false;
  }
}

/** Elements the panel never goes inside a row in place of. */
const NOT_A_ROW = new Set(["BODY", "MAIN", "FORM", "ARTICLE", "SECTION", "DIALOG"]);

/**
 * Whether an element is just the row of sign-in buttons (no more than a couple of other children),
 * so the panel goes above the whole row rather than inside it.
 */
function isButtonRow(element: Element, buttonCount: number): boolean {
  if (NOT_A_ROW.has(element.tagName)) return false;
  if (element.getAttribute("role") === "dialog") return false;
  return element.children.length <= buttonCount + 1;
}

/** Read the sign-in buttons on a page, one per provider, in page order; null when there are none. */
export function readSignInButtons(root: PageRoot): SignInButtons | null {
  const found = new Map<Provider, SignInButton>();
  const nameOnly: { control: HTMLElement; provider: Provider }[] = [];
  const candidates = root.querySelectorAll<HTMLElement>(
    `a[href], button, [role="button"], [role="link"], input[type="submit"], input[type="button"], iframe[src]`,
  );
  for (const control of candidates) {
    let reading: Reading | null;
    if (control instanceof HTMLIFrameElement) {
      reading = isGoogleButtonFrame(control) ? { provider: "google", scopes: null } : null;
    } else {
      reading = readControl(control);
    }
    if (!reading) continue;
    if (reading.isNameOnly) {
      nameOnly.push({ control, provider: reading.provider });
      continue;
    }
    if (isOwnElement(control) || isInPageChrome(control) || isHidden(control)) continue;
    const existing = found.get(reading.provider);
    if (existing && (existing.sharing.certainty === "exact" || reading.scopes === null)) continue;
    const isNested = [...found.values()].some(
      (button) => button.control.contains(control) || control.contains(button.control),
    );
    if (isNested && !existing) continue;
    found.set(reading.provider, {
      control: existing?.control ?? control,
      sharing: sharingFor(reading.provider, reading.scopes),
    });
  }
  addNameOnlyRow(nameOnly, found);
  const buttons = [...found.values()].sort((a, b) => (comesBefore(a.control, b.control) ? -1 : 1));
  const first = buttons[0];
  if (!first) return null;
  const last = buttons[buttons.length - 1] ?? first;
  const shared = buttons.length > 1 ? commonAncestor(first.control, last.control) : first.control;
  const panelAnchor = isButtonRow(shared, buttons.length)
    ? (shared as HTMLElement)
    : childHolding(shared, first.control);
  return { buttons, panelAnchor: anchorWithRoom(panelAnchor) };
}

/**
 * Buttons that only name a provider ("Google", a logo's alt text) count when two or more sit in
 * the same row, as on an icon-only sign-in row; one alone is too likely a share or follow link.
 * Nobody shares to Google or Apple, so a row without either also needs a sign-in form around it.
 */
function addNameOnlyRow(
  nameOnly: readonly { control: HTMLElement; provider: Provider }[],
  found: Map<Provider, SignInButton>,
): void {
  const visible = nameOnly.filter(
    ({ control }) => !isOwnElement(control) && !isInPageChrome(control) && !isHidden(control),
  );
  for (const { control, provider } of visible) {
    if (found.has(provider)) continue;
    const row = control.parentElement?.parentElement ?? control.parentElement;
    const neighbours = visible.filter(
      (other) => other.provider !== provider && row?.contains(other.control),
    );
    if (neighbours.length === 0 || !row) continue;
    const isSurelySignIn = [provider, ...neighbours.map((other) => other.provider)].some(
      (named) => named === "google" || named === "apple",
    );
    if (!isSurelySignIn && !isBesideSignInForm(row)) continue;
    found.set(provider, { control, sharing: sharingFor(provider, null) });
  }
}

/** How far up from a row of logos its sign-in form can be. */
const SIGN_IN_FORM_LEVELS = 4;

/** Whether a row of logos sits with a password field, rather than under an article. */
function isBesideSignInForm(row: Element): boolean {
  let around: Element | null = row;
  for (let level = 0; around && level <= SIGN_IN_FORM_LEVELS; level += 1) {
    if (around.querySelector(`input[type="password"]`)) return true;
    around = around.parentElement;
  }
  return false;
}
