/**
 * Finds the "Sign in with…" buttons on a page and what each one shares. Reads only; drawing the
 * panel is `page-view.ts`'s job. A button is known by its words ("Continue with Google"), by a
 * link to a provider's sign-in address, or by Google's own button frame.
 */
import { isHidden, isInPageChrome, isOwnElement } from "./checkout-page.ts";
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

/** "Continue with Google", "Sign up using GitHub", "Log in via Facebook". */
const BUTTON_PATTERN =
  /^(?:sign in|sign-in|signin|sign up|sign-up|log in|log-in|login|continue|connect|register|join)\s+(?:with|using|via|through)\s+(.+?)(?:\s+account)?$/;

/** Longer than this, a control's words are not a sign-in button's. */
const BUTTON_TEXT_MAX_CHARACTERS = 40;

/** A site's own link to its sign-in with a provider: `/auth/google`, `/login/github`. */
const SITE_AUTH_LINK =
  /\/(?:auth|oauth2?|login|signin|sign-in|connect|social|users\/auth)\/(google(?:-oauth2|_oauth2)?|apple|facebook|microsoft|azure(?:ad)?|github|linkedin(?:-openid)?|twitter|x)(?:[/?#]|$)/i;

/** Which provider a set of words names, if any. */
function providerNamed(words: string): Provider | null {
  return PROVIDER_WORDS.find(([, name]) => name === words)?.[0] ?? null;
}

/** The words a button shows or is named by, including a logo's alt text. */
function buttonWords(control: HTMLElement): string {
  const named = control.getAttribute("aria-label") || control.getAttribute("title") || "";
  if (named) return normalizeWords(named);
  const text = normalizeWords(control.textContent ?? "");
  if (text) return text;
  const logo = control.querySelector("img[alt], svg[aria-label]");
  return normalizeWords(logo?.getAttribute("alt") ?? logo?.getAttribute("aria-label") ?? "");
}

/** The provider and scopes a control points to, if it is a sign-in button. */
function readControl(control: HTMLElement): Reading | null {
  const href = control instanceof HTMLAnchorElement ? control.href : "";
  if (href) {
    const consent = readConsentAddress(href);
    if (consent) return { provider: consent.provider, scopes: consent.scopes };
    const siteLink = SITE_AUTH_LINK.exec(new URL(href, "https://example.invalid").pathname);
    const named = siteLink?.[1] ? providerOfLinkName(siteLink[1]) : null;
    if (named) return { provider: named, scopes: null };
  }
  const words = buttonWords(control);
  if (!words || words.length > BUTTON_TEXT_MAX_CHARACTERS) return null;
  const sentence = BUTTON_PATTERN.exec(words);
  const provider = sentence?.[1] ? providerNamed(sentence[1]) : null;
  if (provider) return { provider, scopes: null };
  const nameOnly = providerNamed(words.replace(/\s+logo$/, ""));
  const linksAway = href !== "" && !SITE_AUTH_LINK.test(href);
  if (nameOnly && !linksAway) return { provider: nameOnly, scopes: null, isNameOnly: true };
  return null;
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

/** The nearest element that holds both. */
function commonAncestor(first: Element, second: Element): Element {
  let ancestor: Element | null = first;
  while (ancestor && !ancestor.contains(second)) ancestor = ancestor.parentElement;
  return ancestor ?? first.ownerDocument.body;
}

/** The child of `ancestor` that holds `descendant` (or is it). */
function childHolding(ancestor: Element, descendant: Element): HTMLElement {
  let node: Element = descendant;
  while (node.parentElement && node.parentElement !== ancestor) node = node.parentElement;
  return node as HTMLElement;
}

/** Elements the panel never goes inside a row in place of. */
const NOT_A_ROW = new Set(["BODY", "MAIN", "FORM", "ARTICLE", "SECTION", "DIALOG"]);

/**
 * Whether an element is just the row of sign-in buttons (no more than a couple of other children),
 * so the panel goes above the whole row rather than inside it.
 */
function isButtonRow(element: Element, buttonCount: number, root: Document): boolean {
  if (element === root.body || NOT_A_ROW.has(element.tagName)) return false;
  if (element.getAttribute("role") === "dialog") return false;
  return element.children.length <= buttonCount + 1;
}

/** Read the sign-in buttons on a page, one per provider, in page order; null when there are none. */
export function readSignInButtons(root: Document): SignInButtons | null {
  const found = new Map<Provider, SignInButton>();
  const nameOnly: { control: HTMLElement; provider: Provider }[] = [];
  const candidates = root.querySelectorAll<HTMLElement>(
    `a[href], button, [role="button"], [role="link"], input[type="submit"], input[type="button"], iframe[src]`,
  );
  for (const control of candidates) {
    let reading: Reading | null;
    if (control instanceof HTMLIFrameElement) {
      reading = isGoogleButtonFrame(control) ? { provider: "google", scopes: null } : null;
    } else if (control instanceof HTMLInputElement) {
      const sentence = BUTTON_PATTERN.exec(normalizeWords(control.value));
      const provider = sentence?.[1] ? providerNamed(sentence[1]) : null;
      reading = provider ? { provider, scopes: null } : null;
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
    if (existing && (existing.sharing.isAtLeast === false || reading.scopes === null)) continue;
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
  const buttons = [...found.values()].sort((a, b) =>
    a.control.compareDocumentPosition(b.control) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
  const first = buttons[0];
  if (!first) return null;
  const last = buttons[buttons.length - 1] ?? first;
  const shared = buttons.length > 1 ? commonAncestor(first.control, last.control) : first.control;
  const panelAnchor = isButtonRow(shared, buttons.length, root)
    ? (shared as HTMLElement)
    : childHolding(shared, first.control);
  return { buttons, panelAnchor };
}

/**
 * Buttons that only name a provider ("Google", a logo's alt text) count when two or more sit in
 * the same row, as on an icon-only sign-in row; one alone is too likely a share or follow link.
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
    if (neighbours.length === 0) continue;
    found.set(provider, { control, sharing: sharingFor(provider, null) });
  }
}
