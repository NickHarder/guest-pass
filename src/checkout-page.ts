/**
 * Reads a checkout, cart or sign-in page: the sign-in wall and its guest option, the personal
 * fields a store doesn't require, and the sign-up boxes the store ticked. Reads only; drawing is
 * `page-view.ts`'s job. Works on any store, because it reads words and form markup rather than one
 * store's layout.
 */
import {
  containsPhrase,
  GUEST_PHRASES,
  normalizeWords,
  PERSONAL_FIELD_SIGNS,
  type PersonalFieldKind,
  PROTECTED_BOX_PHRASES,
  SIGN_IN_PHRASES,
  SIGN_UP_BOX_PHRASES,
} from "./words.ts";

/** The attribute on every element Guest Pass adds, so its own work is never read as the page's. */
export const OWN_ELEMENT_ATTRIBUTE = "data-guest-pass";

/** Longer than this, a control's text is a paragraph, not a button's words. */
const CONTROL_TEXT_MAX_CHARACTERS = 80;

/** What a sign-in wall on the page looks like. */
export interface SignInWall {
  /** The store's own guest control: a button, link, or radio button. */
  readonly guestControl: HTMLElement;
  /** The first sign-in option on the page: a password field, or a sign-in or create-account control. */
  readonly firstSignInOption: HTMLElement;
  /** Whether the guest option already comes before every sign-in option. */
  readonly guestAlreadyFirst: boolean;
  /** The element the guest card goes directly before. */
  readonly cardAnchor: HTMLElement;
}

/** What the page says about signing in. */
export type WallReading =
  | { readonly kind: "none" }
  | { readonly kind: "wall-without-guest" }
  | ({ readonly kind: "wall" } & SignInWall);

/** A personal field the store doesn't require. */
export interface SkippableField {
  readonly field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  readonly kind: PersonalFieldKind;
  /** Where the tag goes: the field's visible label, or the field itself when it has none. */
  readonly tagAnchor: HTMLElement;
  /** Whether the tag goes inside the label (after its words) or after the field. */
  readonly tagPlace: "in-label" | "after-field";
  /** Whether the store's own label already says "optional", so no tag is needed. */
  readonly storeSaysOptionalVisibly: boolean;
}

/** Whether an element, or one of its ancestors, is hidden from the shopper. */
export function isHidden(element: Element): boolean {
  if (element.closest(`[hidden], [aria-hidden="true"], [inert]`)) return true;
  if (element instanceof HTMLInputElement && element.type === "hidden") return true;
  const view = element.ownerDocument.defaultView;
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = view?.getComputedStyle(node);
    if (style && (style.display === "none" || style.visibility === "hidden")) return true;
  }
  return false;
}

/** Whether an element is Guest Pass's own, or inside it. */
export function isOwnElement(element: Element): boolean {
  return element.closest(`[${OWN_ELEMENT_ATTRIBUTE}]`) !== null;
}

/** Whether an element is in the page's header, navigation or footer, where sign-in links live on every page. */
export function isInPageChrome(element: Element): boolean {
  return (
    element.closest(
      `header, nav, footer, [role="banner"], [role="navigation"], [role="contentinfo"]`,
    ) !== null
  );
}

/** The words a control shows or is named by. */
export function controlWords(control: Element): string {
  if (control instanceof HTMLInputElement) {
    if (control.type === "radio" || control.type === "checkbox") return fieldLabelText(control);
    return control.value || control.getAttribute("aria-label") || "";
  }
  return control.getAttribute("aria-label") || control.textContent || "";
}

/**
 * Every visible control on the page that a shopper can press and whose words match one of the
 * phrase lists, Guest Pass's own left out. Words are checked before anything is measured, so a long
 * page costs little.
 */
function pressableControls(
  root: ParentNode,
  phraseLists: readonly (readonly string[])[],
): HTMLElement[] {
  const selector = [
    "button",
    "a[href]",
    `[role="button"]`,
    `[role="link"]`,
    `[role="radio"]`,
    `[role="tab"]`,
    `input[type="submit"]`,
    `input[type="button"]`,
    `input[type="radio"]`,
  ].join(", ");
  return [...root.querySelectorAll<HTMLElement>(selector)].filter(
    (control) =>
      phraseLists.some((phrases) => controlMatches(control, phrases)) &&
      !isOwnElement(control) &&
      !isHidden(control),
  );
}

/** Whether a control's words are short enough to be a button's, and match a phrase list. */
function controlMatches(control: Element, phrases: readonly string[]): boolean {
  const words = normalizeWords(controlWords(control));
  return (
    words.length > 0 &&
    words.length <= CONTROL_TEXT_MAX_CHARACTERS &&
    containsPhrase(words, phrases)
  );
}

/** Whether `first` comes before `second` in the page. */
function comesBefore(first: Node, second: Node): boolean {
  return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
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

/** Read whether the page is a sign-in wall and where its guest option is. */
export function readSignInWall(root: Document): WallReading {
  const controls = pressableControls(root, [SIGN_IN_PHRASES, GUEST_PHRASES]);
  const passwordFields = [
    ...root.querySelectorAll<HTMLInputElement>(`input[type="password"]`),
  ].filter((field) => !isHidden(field) && !isOwnElement(field));
  const signInControls = controls.filter(
    (control) =>
      !isInPageChrome(control) &&
      controlMatches(control, SIGN_IN_PHRASES) &&
      !controlMatches(control, GUEST_PHRASES),
  );
  const signInOptions: HTMLElement[] = [...passwordFields, ...signInControls].sort((a, b) =>
    comesBefore(a, b) ? -1 : 1,
  );
  const firstSignInOption = signInOptions[0];
  if (!firstSignInOption) return { kind: "none" };

  const guestControl = controls.find(
    (control) => !isInPageChrome(control) && controlMatches(control, GUEST_PHRASES),
  );
  if (!guestControl) {
    return passwordFields.length > 0 ? { kind: "wall-without-guest" } : { kind: "none" };
  }
  const guestAlreadyFirst = comesBefore(guestControl, firstSignInOption);
  const sharedAncestor = commonAncestor(guestControl, firstSignInOption);
  const cardAnchor = childHolding(sharedAncestor, firstSignInOption);
  return { kind: "wall", guestControl, firstSignInOption, guestAlreadyFirst, cardAnchor };
}

/** The visible text that labels a field: its `<label>`, `aria-labelledby`, `aria-label`, then placeholder. */
export function fieldLabelText(field: Element): string {
  const label = fieldLabelElement(field);
  const labelText = label?.textContent?.trim();
  if (labelText) return labelText;
  return (
    field.getAttribute("aria-label") ||
    field.getAttribute("placeholder") ||
    field.getAttribute("title") ||
    ""
  );
}

/** The element that labels a field on screen, if there is one. */
export function fieldLabelElement(field: Element): HTMLElement | null {
  const document = field.ownerDocument;
  const labelledBy = field.getAttribute("aria-labelledby");
  if (labelledBy) {
    const first = labelledBy.split(/\s+/).find((id) => document.getElementById(id));
    const element = first ? document.getElementById(first) : null;
    if (element) return element;
  }
  if (field.id) {
    const forLabel = document.querySelector<HTMLLabelElement>(
      `label[for="${CSS.escape(field.id)}"]`,
    );
    if (forLabel) return forLabel;
  }
  return field.closest("label");
}

/** Which personal field a field is, if any. */
export function personalFieldKind(field: Element): PersonalFieldKind | null {
  const autocompleteTokens = (field.getAttribute("autocomplete") ?? "").toLowerCase().split(/\s+/);
  const nameOrId = `${field.getAttribute("name") ?? ""} ${field.id}`;
  const label = fieldLabelText(field);
  for (const [kind, signs] of Object.entries(PERSONAL_FIELD_SIGNS) as [
    PersonalFieldKind,
    (typeof PERSONAL_FIELD_SIGNS)[PersonalFieldKind],
  ][]) {
    if (signs.autocomplete.some((token) => autocompleteTokens.includes(token))) return kind;
  }
  for (const [kind, signs] of Object.entries(PERSONAL_FIELD_SIGNS) as [
    PersonalFieldKind,
    (typeof PERSONAL_FIELD_SIGNS)[PersonalFieldKind],
  ][]) {
    if (signs.label.test(label) || signs.nameOrId.test(nameOrId)) return kind;
  }
  return null;
}

/** The words around a field that may say it is required or optional. */
function fieldMarkingText(field: Element): string {
  const describedBy = (field.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .map((id) => (id ? field.ownerDocument.getElementById(id)?.textContent : "") ?? "")
    .join(" ");
  return `${fieldLabelText(field)} ${field.getAttribute("placeholder") ?? ""} ${describedBy}`;
}

/** Whether the store marks a field as required. */
export function storeSaysRequired(field: Element): boolean {
  if (field.hasAttribute("required")) return true;
  if (field.getAttribute("aria-required") === "true") return true;
  const label = fieldLabelText(field);
  return /\*|\brequired\b/i.test(label) && !/\boptional\b/i.test(label);
}

/** Whether the store says a field is optional. */
export function storeSaysOptional(field: Element): boolean {
  return /\boptional\b/i.test(fieldMarkingText(field));
}

/** Every field a shopper fills in, in a container. */
function fillableFields(
  container: ParentNode,
): (HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement)[] {
  return [
    ...container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      "input, select, textarea",
    ),
  ].filter((field) => {
    if (isOwnElement(field) || isHidden(field) || field.disabled) return false;
    if (field instanceof HTMLInputElement) {
      return ![
        "hidden",
        "checkbox",
        "radio",
        "submit",
        "button",
        "image",
        "reset",
        "file",
      ].includes(field.type);
    }
    return true;
  });
}

/** At least this many fields marked required, and the form is taken to mark all of them. */
const MARKED_REQUIRED_FIELDS_MINIMUM = 2;

/** Find the personal fields the store doesn't require. */
export function readSkippableFields(root: Document): SkippableField[] {
  const skippable: SkippableField[] = [];
  const labelsTagged = new Set<Element>();
  for (const field of fillableFields(root)) {
    const kind = personalFieldKind(field);
    if (!kind) continue;
    const container = field.closest("form") ?? root.body;
    const formMarksRequired =
      fillableFields(container).filter(storeSaysRequired).length >= MARKED_REQUIRED_FIELDS_MINIMUM;
    const optional = storeSaysOptional(field) || (!storeSaysRequired(field) && formMarksRequired);
    if (!optional) continue;
    const label = fieldLabelElement(field);
    if (label && labelsTagged.has(label)) continue;
    if (label) labelsTagged.add(label);
    const visibleLabel = label && !isHidden(label) ? label : null;
    skippable.push({
      field,
      kind,
      tagAnchor: visibleLabel ?? field,
      tagPlace: visibleLabel ? "in-label" : "after-field",
      storeSaysOptionalVisibly: /\boptional\b/i.test(
        visibleLabel?.textContent ?? field.getAttribute("placeholder") ?? "",
      ),
    });
  }
  return skippable;
}

/** Whether a checkbox signs you up, and isn't one Guest Pass must leave alone. */
export function isSignUpBox(box: HTMLInputElement): boolean {
  const words = normalizeWords(fieldLabelText(box));
  if (!words) return false;
  if (containsPhrase(words, PROTECTED_BOX_PHRASES)) return false;
  return containsPhrase(words, SIGN_UP_BOX_PHRASES);
}

/** Every visible, ticked sign-up box on the page. */
export function readTickedSignUpBoxes(root: Document): HTMLInputElement[] {
  return [...root.querySelectorAll<HTMLInputElement>(`input[type="checkbox"]`)].filter(
    (box) => box.checked && !box.disabled && !isOwnElement(box) && isSignUpBox(box),
  );
}
