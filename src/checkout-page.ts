/**
 * Reads a checkout, cart or sign-in page: the sign-in wall and its guest option, the personal
 * fields a store doesn't require, and the sign-up boxes the store ticked. Reads only; drawing is
 * `page-view.ts`'s job. Works on any store, because it reads words and form markup rather than one
 * store's layout.
 */
import { OWN_CHOICES_ADDRESS_WORDS } from "./languages.ts";
import {
  anchorWithRoom,
  childHolding,
  comesBefore,
  commonAncestor,
  dialogOf,
  isHidden,
  isInPageChrome,
  isOwnElement,
  spacedText,
} from "./page-layout.ts";
import type { PageRoot } from "./page-roots.ts";
import {
  isFromOthersWords,
  isGuestWords,
  isNotPersonalWords,
  isOnlyGuestWords,
  isSaveChoicesWords,
  isSignInWords,
  isSignUpBoxWords,
  isSkipWords,
  isSubscribeWords,
  mayBeAboutSigningIn,
  namesWhomYouSignInWith,
  normalizeWords,
  PERSONAL_FIELD_SIGNS,
  type PersonalFieldKind,
  saysAllRequired,
  saysOptional,
  saysRequired,
} from "./words.ts";

/** Longer than this, a control's text is a paragraph, not a button's words. */
const CONTROL_TEXT_MAX_CHARACTERS = 80;

/** What a sign-in wall on the page looks like. */
export interface SignInWall {
  /** The store's own guest control: a button, link, or radio button. */
  readonly guestControl: HTMLElement;
  /** The first sign-in option on the page: a password field, or a sign-in or create-account control. */
  readonly firstSignInOption: HTMLElement;
  /** Whether the guest option already comes before every sign-in option, or is already chosen. */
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

/** The words a control shows or is named by. */
export function controlWords(control: Element): string {
  if (control instanceof HTMLInputElement) {
    if (control.type === "radio" || control.type === "checkbox") return fieldLabelText(control);
    return control.value || control.getAttribute("aria-label") || "";
  }
  return control.getAttribute("aria-label") || shownText(control);
}

/** An element's text, with a space where one piece ends: "newsletter<br>You may unsubscribe". */
function shownText(element: Element): string {
  return element.childElementCount > 0 ? spacedText(element) : (element.textContent ?? "");
}

/** Everything a shopper can press. */
const PRESSABLE_SELECTOR = [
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

/** What a control on a sign-in wall is for. */
type ControlPurpose = "guest" | "skip" | "sign-in";

/** What a control is for, by its words, or null when it is about something else. */
function controlPurpose(control: Element): ControlPurpose | null {
  const shown = controlWords(control);
  if (!mayBeAboutSigningIn(shown)) return null;
  const words = normalizeWords(shown);
  if (words.length > CONTROL_TEXT_MAX_CHARACTERS) return null;
  if (isGuestWords(words)) return "guest";
  if (isOnlyGuestWords(words)) {
    return control.matches(`input[type="radio"], [role="radio"], [role="tab"]`) ? "guest" : null;
  }
  if (isSkipWords(words)) return "skip";
  return isSignInWords(words) ? "sign-in" : null;
}

/** Whether a control is a radio button or tab already chosen. */
function isChosen(control: HTMLElement): boolean {
  if (control instanceof HTMLInputElement) return control.type === "radio" && control.checked;
  return control.getAttribute("aria-checked") === "true";
}

/** Whether a control signs you in with another provider ("Continue with Google"). */
function isProviderSignIn(control: Element): boolean {
  return namesWhomYouSignInWith(normalizeWords(controlWords(control)));
}

/** Whether a password is asked for together with a name or an email address. */
function asksWhoToo(passwordField: HTMLInputElement): boolean {
  const form = passwordField.form ?? dialogOf(passwordField) ?? passwordField.ownerDocument;
  return [
    ...form.querySelectorAll<HTMLInputElement>(
      `input:not([type]), input[type="text"], input[type="email"], input[type="tel"]`,
    ),
  ].some((field) => !isHidden(field));
}

/** From this many fields on, a guest button sends a form the shopper fills in first. */
const GUEST_FORM_FIELDS_MINIMUM = 3;

/**
 * The first field to fill in, when a guest control sends a whole form ("Place order as guest"
 * under an address): pressing that for the shopper could place the order.
 */
export function firstFieldOfGuestForm(guestControl: HTMLElement): HTMLElement | null {
  if (!guestControl.matches(SUBMIT_SELECTOR)) return null;
  const { form } = guestControl as HTMLButtonElement;
  const fields = [...(form?.querySelectorAll<FillableField>(FILLABLE_SELECTOR) ?? [])].filter(
    (field) => field.type !== "password" && isFillable(field),
  );
  return fields.length >= GUEST_FORM_FIELDS_MINIMUM ? (fields[0] ?? null) : null;
}

/**
 * Read whether the page is a sign-in wall and where its guest option is. Words are checked before
 * anything is measured, so a long page costs little.
 */
export function readSignInWall(root: PageRoot): WallReading {
  const guestControls: HTMLElement[] = [];
  const skipControls: HTMLElement[] = [];
  const signInControls: HTMLElement[] = [];
  for (const control of root.querySelectorAll<HTMLElement>(PRESSABLE_SELECTOR)) {
    const purpose = controlPurpose(control);
    if (!purpose || control.matches(":disabled")) continue;
    if (isOwnElement(control) || isInPageChrome(control) || isHidden(control)) continue;
    if (purpose === "guest") guestControls.push(control);
    else if (purpose === "skip") skipControls.push(control);
    else signInControls.push(control);
  }
  const passwordFields = [
    ...root.querySelectorAll<HTMLInputElement>(`input[type="password"]`),
  ].filter((field) => !isHidden(field) && !isOwnElement(field));
  if (passwordFields.length + signInControls.length === 0) return { kind: "none" };

  // "Skip for now" ends many things that aren't a sign-in, such as choosing a new password, so it
  // needs a password beside your name or email address, or a provider.
  const isSurelySignIn = passwordFields.some(asksWhoToo) || signInControls.some(isProviderSignIn);
  const guestControl = guestControls[0] ?? (isSurelySignIn ? skipControls[0] : undefined);
  if (!guestControl) {
    return passwordFields.length > 0 ? { kind: "wall-without-guest" } : { kind: "none" };
  }
  const guestDialog = dialogOf(guestControl);
  const [firstSignInOption] = [...passwordFields, ...signInControls]
    .filter((option) => dialogOf(option) === guestDialog)
    .sort((a, b) => (comesBefore(a, b) ? -1 : 1));
  if (!firstSignInOption) return { kind: "none" };
  const sharedAncestor = commonAncestor(guestControl, firstSignInOption);
  return {
    kind: "wall",
    guestControl,
    firstSignInOption,
    guestAlreadyFirst: isChosen(guestControl) || comesBefore(guestControl, firstSignInOption),
    cardAnchor: anchorWithRoom(childHolding(sharedAncestor, firstSignInOption)),
  };
}

/** The visible text that labels a field: its `<label>`, `aria-labelledby`, `aria-label`, then placeholder. */
export function fieldLabelText(field: Element): string {
  const label = fieldLabelElement(field);
  const labelText = label && shownText(label).trim();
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
  const root = field.getRootNode() as PageRoot;
  const labelledBy = field.getAttribute("aria-labelledby");
  if (labelledBy) {
    const first = labelledBy.split(/\s+/).find((id) => root.getElementById?.(id));
    const element = first ? root.getElementById(first) : null;
    if (element) return element;
  }
  // A drawn box often has two labels: an empty one for its picture, then its words.
  const labels = [...((field as HTMLInputElement).labels ?? [])];
  return labels.find((label) => label.textContent?.trim()) ?? labels[0] ?? field.closest("label");
}

/** Which personal field a field is, if any. */
export function personalFieldKind(field: Element): PersonalFieldKind | null {
  const autocompleteTokens = (field.getAttribute("autocomplete") ?? "").toLowerCase().split(/\s+/);
  const nameOrId = `${field.getAttribute("name") ?? ""} ${field.id}`;
  const label = normalizeWords(fieldLabelText(field));
  // "Email or mobile number" is how you sign in, and a dialling code goes with its phone number.
  if (isNotPersonalWords(label)) return null;
  if (/country|dial|prefix$|phone_?code/i.test(nameOrId.trim())) return null;
  const kinds = Object.entries(PERSONAL_FIELD_SIGNS) as [
    PersonalFieldKind,
    (typeof PERSONAL_FIELD_SIGNS)[PersonalFieldKind],
  ][];
  const byAutocomplete = kinds.find(([, signs]) =>
    signs.autocomplete.some((token) => autocompleteTokens.includes(token)),
  );
  if (byAutocomplete) return byAutocomplete[0];
  const byWords = kinds.find(
    ([, signs]) => signs.label.test(label) || signs.nameOrId.test(nameOrId),
  );
  // "Title" is Mr or Ms only as a list to pick from; as a text box it is a headline or a job.
  if (byWords?.[0] === "title" && !(field instanceof HTMLSelectElement)) return null;
  return byWords?.[0] ?? null;
}

/** The words around a field that may say it is required or optional. */
function fieldMarkingText(field: Element): string {
  const root = field.getRootNode() as PageRoot;
  const describedBy = (field.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .map((id) => (id ? root.getElementById?.(id)?.textContent : "") ?? "")
    .join(" ");
  return `${fieldLabelText(field)} ${field.getAttribute("placeholder") ?? ""} ${describedBy}`;
}

/** Whether the store's markup or label marks a field as required. */
export function storeSaysRequired(field: Element): boolean {
  if (field.hasAttribute("required")) return true;
  if (field.getAttribute("aria-required") === "true") return true;
  const label = fieldLabelText(field);
  return (label.includes("*") || saysRequired(label)) && !saysOptional(label);
}

/** A class name that marks a field's label or row as required. */
const REQUIRED_CLASS = /(^|\s)(?:[\w-]*[_-])?(?:required|mandatory)(?=\s|$)/i;
const NOT_REQUIRED_CLASS = /(?:not|non|un)[_-]?(?:required|mandatory)/i;

/** How far up from a field its own row can be. */
const FIELD_ROW_LEVELS = 3;

/**
 * Whether anything around one field hints that it is required, where its markup doesn't say so: a
 * star drawn by the store's styles or put beside the label, a class name, or an error on it.
 */
function mayBeRequired(field: Element): boolean {
  if (field.getAttribute("aria-invalid") === "true") return true;
  if (saysRequired(fieldMarkingText(field))) return true;
  const label = fieldLabelElement(field);
  const view = field.ownerDocument.defaultView;
  const marked: Element[] = label ? [label, ...label.children] : [];
  let row: Element | null = field.parentElement;
  for (let level = 0; row && level < FIELD_ROW_LEVELS; level += 1, row = row.parentElement) {
    if (row.querySelectorAll("input:not([type=hidden]), select, textarea").length > 1) break;
    marked.push(row);
    if (/\*/.test(row.textContent ?? "")) return true;
  }
  return marked.some((element) => {
    const classes = element.getAttribute("class") ?? "";
    if (REQUIRED_CLASS.test(classes) && !NOT_REQUIRED_CLASS.test(classes)) return true;
    return ["::before", "::after"].some((part) =>
      view?.getComputedStyle(element, part).content.includes("*"),
    );
  });
}

/** The words in a field's own row, where some stores put "Optional" on the field's far side. */
function rowText(field: Element): string {
  let text = "";
  let row: Element | null = field.parentElement;
  for (let level = 0; row && level < FIELD_ROW_LEVELS; level += 1, row = row.parentElement) {
    if (row.querySelectorAll("input:not([type=hidden]), select, textarea").length > 1) break;
    text = spacedText(row);
  }
  return text;
}

/** Whether the store says a field is optional. */
export function storeSaysOptional(field: Element): boolean {
  return saysOptional(fieldMarkingText(field));
}

/** A field a shopper fills in. */
type FillableField = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** Every field a shopper fills in. */
const FILLABLE_SELECTOR = `input:not(${[
  "hidden",
  "checkbox",
  "radio",
  "submit",
  "button",
  "image",
  "reset",
  "file",
  "search",
]
  .map((type) => `[type="${type}"]`)
  .join(", ")}), select, textarea`;

/** Whether a field is there to be filled in. */
function isFillable(field: FillableField): boolean {
  return !field.disabled && !isOwnElement(field) && !isHidden(field);
}

/** At least this many fields marked required, and the form is taken to mark all of them. */
const MARKED_REQUIRED_FIELDS_MINIMUM = 2;

/** Whether a form marks the fields it requires, so one it leaves unmarked can be skipped. */
function marksRequiredFields(container: ParentNode & Node): boolean {
  if (saysAllRequired(container.textContent ?? "")) return false;
  let marked = 0;
  for (const field of container.querySelectorAll<FillableField>(FILLABLE_SELECTOR)) {
    if (storeSaysRequired(field) && isFillable(field)) marked += 1;
    if (marked >= MARKED_REQUIRED_FIELDS_MINIMUM) return true;
  }
  return false;
}

/** Whether a label is on screen, not only there for screen readers. */
function isLabelOnScreen(label: HTMLElement): boolean {
  if (isHidden(label)) return false;
  const style = label.ownerDocument.defaultView?.getComputedStyle(label);
  const isClipped = style?.position === "absolute" && label.offsetWidth === 1;
  return !isClipped;
}

/** Find the personal fields the store doesn't require. */
export function readSkippableFields(root: PageRoot): SkippableField[] {
  const skippable: SkippableField[] = [];
  const labelsTagged = new Set<Element>();
  const formsRead = new Map<Node, boolean>();
  for (const field of root.querySelectorAll<FillableField>(FILLABLE_SELECTOR)) {
    const kind = personalFieldKind(field);
    if (!kind || storeSaysRequired(field) || !isFillable(field)) continue;
    if (!storeSaysOptional(field)) {
      const container = field.form ?? ("body" in root ? root.body : root);
      const marks = formsRead.get(container) ?? marksRequiredFields(container);
      formsRead.set(container, marks);
      if (!marks || mayBeRequired(field)) continue;
    }
    const label = fieldLabelElement(field);
    if (label && labelsTagged.has(label)) continue;
    if (label) labelsTagged.add(label);
    const visibleLabel = label && isLabelOnScreen(label) ? label : null;
    skippable.push({
      field,
      kind,
      tagAnchor: visibleLabel ?? field,
      tagPlace: visibleLabel ? "in-label" : "after-field",
      storeSaysOptionalVisibly:
        saysOptional(visibleLabel?.textContent ?? field.getAttribute("placeholder") ?? "") ||
        saysOptional(rowText(field)),
    });
  }
  return skippable;
}

/** The words that name a checkbox, normalized. */
export function boxWords(box: HTMLInputElement): string {
  return normalizeWords(fieldLabelText(box));
}

/** Whether a checkbox signs you up, by its words, and isn't one Guest Pass must leave alone. */
export function isSignUpBox(box: HTMLInputElement): boolean {
  const words = boxWords(box);
  return words !== "" && isSignUpBoxWords(words);
}

/** Addresses where a ticked box is your own saved choice, not the store's. */
const OWN_CHOICES_ADDRESS = new RegExp(
  `(?:^|[/#_.-])(?:settings?|preferences?|prefs|notifications?|subscriptions?|unsubscribe|profile|admin|dashboard|edit|manage|${OWN_CHOICES_ADDRESS_WORDS})(?=$|[/?#_.-])`,
  "i",
);

/** Addresses where an account is made, so "Save" makes it rather than keeping your choices. */
const SIGN_UP_ADDRESS =
  /regist|sign-?up|(?:create|new)-?(?:an-)?account|join|inscri|iscri|konto-(?:erstellen|anlegen)|creer|crear|cadastr|rejestr|opret/i;

/** The buttons that send a form. */
const SUBMIT_SELECTOR = `button:not([type="button"], [type="reset"]), input[type="submit"]`;

/**
 * Whether a box is on a form that signs you up or checks you out: one that asks for an email
 * address, a password, a phone number or a name, and isn't a page of your own settings. A search filter called
 * "Special offers" and a settings page's "Email me updates" are left alone.
 */
export function isOnSignUpForm(box: HTMLInputElement): boolean {
  const { pathname, hash } = box.ownerDocument.location;
  if (OWN_CHOICES_ADDRESS.test(`${pathname}${hash}`)) return false;
  const container = box.form ?? dialogOf(box) ?? box.closest("section, main") ?? null;
  if (!container) return false;
  const asksWhoYouAre = container.querySelector(
    `input[type="email"], input[type="password"], input[type="tel"], input[autocomplete*="email"], input[autocomplete*="name"], input[name*="email" i]`,
  );
  if (!asksWhoYouAre) return false;
  const buttonWords = [...container.querySelectorAll(SUBMIT_SELECTOR)].map((button) =>
    normalizeWords(controlWords(button)),
  );
  // On a newsletter's own form, the newsletter is what you came for; its partners' mail isn't.
  const isNewsletterForm =
    !container.querySelector(`input[type="password"]`) && buttonWords.some(isSubscribeWords);
  if (isNewsletterForm) return isFromOthersWords(boxWords(box));
  return SIGN_UP_ADDRESS.test(pathname) || !buttonWords.some(isSaveChoicesWords);
}

/**
 * Whether a tick found on a page is likely the shopper's own. A form sent back with a mistake in it
 * comes back filled in, and Chrome fills in again what you had chosen when you go back to a page.
 */
export function isLikelyOwnTick(box: HTMLInputElement): boolean {
  const { defaultView: view, location, referrer } = box.ownerDocument;
  const [arrival] = (view?.performance.getEntriesByType("navigation") ??
    []) as PerformanceNavigationTiming[];
  const cameAgain = arrival?.type === "back_forward" || arrival?.type === "reload";
  if (cameAgain && !box.defaultChecked) return true;
  if (!URL.canParse(referrer)) return false;
  const from = new URL(referrer);
  if (from.origin !== location.origin || from.pathname !== location.pathname) return false;
  // Whether the store filled the address in, never what it says.
  const filledIn = `:is([type="email"], [autocomplete*="email"], [name*="email" i])[value]:not([value=""])`;
  return Boolean(box.form?.querySelector(`input${filledIn}`));
}

/** Every sign-up box on screen, ticked or not. A box drawn by its label counts as on screen. */
export function readSignUpBoxes(root: PageRoot): HTMLInputElement[] {
  return [...root.querySelectorAll<HTMLInputElement>(`input[type="checkbox"]`)].filter((box) => {
    if (box.disabled || isOwnElement(box) || !isSignUpBox(box)) return false;
    const label = fieldLabelElement(box);
    if (isHidden(box) && (!label || isHidden(label))) return false;
    return isOnSignUpForm(box);
  });
}
