/**
 * Reads a checkout, cart or sign-in page: the sign-in wall and its guest option, the personal
 * fields a store doesn't require, and the sign-up boxes the store ticked. Reads only; drawing is
 * `page-view.ts`'s job. Works on any store, because it reads words and form markup rather than one
 * store's layout.
 */
import {
  anchorWithRoom,
  childHolding,
  comesBefore,
  commonAncestor,
  dialogOf,
  isHidden,
  isInPageChrome,
  isOwnElement,
} from "./page-layout.ts";
import {
  AGREEMENT_PHRASES,
  containsPhrase,
  isGuestWords,
  isSkipWords,
  mayBeAboutSigningIn,
  normalizeWords,
  PERSONAL_FIELD_SIGNS,
  type PersonalFieldKind,
  PROTECTED_BOX_PHRASES,
  SIGN_IN_PHRASES,
  SIGN_UP_BOX_PHRASES,
  WANTS_MESSAGES_PATTERN,
} from "./words.ts";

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

/** The words a control shows or is named by. */
export function controlWords(control: Element): string {
  if (control instanceof HTMLInputElement) {
    if (control.type === "radio" || control.type === "checkbox") return fieldLabelText(control);
    return control.value || control.getAttribute("aria-label") || "";
  }
  return control.getAttribute("aria-label") || control.textContent || "";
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
  if (/^(?:as )?(?:a )?guest$/.test(words)) {
    return control.matches(`input[type="radio"], [role="radio"], [role="tab"]`) ? "guest" : null;
  }
  if (isSkipWords(words)) return "skip";
  return containsPhrase(words, SIGN_IN_PHRASES) ? "sign-in" : null;
}

/** Whether a control signs you in with another provider ("Continue with Google"). */
function isProviderSignIn(control: Element): boolean {
  return / with /.test(normalizeWords(controlWords(control)));
}

/**
 * Read whether the page is a sign-in wall and where its guest option is. Words are checked before
 * anything is measured, so a long page costs little.
 */
export function readSignInWall(root: Document): WallReading {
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

  // "Skip for now" ends many things that aren't a sign-in, so it needs a password or a provider.
  const isSurelySignIn = passwordFields.length > 0 || signInControls.some(isProviderSignIn);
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
    guestAlreadyFirst: comesBefore(guestControl, firstSignInOption),
    cardAnchor: anchorWithRoom(childHolding(sharedAncestor, firstSignInOption)),
  };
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
  const labels = (field as HTMLInputElement).labels;
  return labels?.[0] ?? field.closest("label");
}

/** Which personal field a field is, if any. */
export function personalFieldKind(field: Element): PersonalFieldKind | null {
  const autocompleteTokens = (field.getAttribute("autocomplete") ?? "").toLowerCase().split(/\s+/);
  const nameOrId = `${field.getAttribute("name") ?? ""} ${field.id}`;
  const label = fieldLabelText(field);
  // "Email or mobile number" is how you sign in, and a dialling code goes with its phone number.
  if (/e-?mail|user ?name|country|dial/i.test(label)) return null;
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
  const describedBy = (field.getAttribute("aria-describedby") ?? "")
    .split(/\s+/)
    .map((id) => (id ? field.ownerDocument.getElementById(id)?.textContent : "") ?? "")
    .join(" ");
  return `${fieldLabelText(field)} ${field.getAttribute("placeholder") ?? ""} ${describedBy}`;
}

/** Whether the store's markup or label marks a field as required. */
export function storeSaysRequired(field: Element): boolean {
  if (field.hasAttribute("required")) return true;
  if (field.getAttribute("aria-required") === "true") return true;
  const label = fieldLabelText(field);
  return /\*|\brequired\b/i.test(label) && !/\boptional\b/i.test(label);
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
  if (/\brequired\b/i.test(fieldMarkingText(field))) return true;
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

/** Whether the store says a field is optional. */
export function storeSaysOptional(field: Element): boolean {
  return /\boptional\b/i.test(fieldMarkingText(field));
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
function marksRequiredFields(container: Element): boolean {
  if (/\ball (?:the )?fields (?:are )?(?:required|mandatory)/i.test(container.textContent ?? "")) {
    return false;
  }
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
export function readSkippableFields(root: Document): SkippableField[] {
  const skippable: SkippableField[] = [];
  const labelsTagged = new Set<Element>();
  const formsRead = new Map<Element, boolean>();
  for (const field of root.querySelectorAll<FillableField>(FILLABLE_SELECTOR)) {
    const kind = personalFieldKind(field);
    if (!kind || storeSaysRequired(field) || !isFillable(field)) continue;
    if (!storeSaysOptional(field)) {
      const container = field.form ?? root.body;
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
      storeSaysOptionalVisibly: /\boptional\b/i.test(
        visibleLabel?.textContent ?? field.getAttribute("placeholder") ?? "",
      ),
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
  if (!words || containsPhrase(words, PROTECTED_BOX_PHRASES)) return false;
  if (containsPhrase(words, AGREEMENT_PHRASES) && !WANTS_MESSAGES_PATTERN.test(words)) return false;
  return containsPhrase(words, SIGN_UP_BOX_PHRASES);
}

/** Addresses where a ticked box is your own saved choice, not the store's. */
const OWN_CHOICES_ADDRESS =
  /(?:^|[/#_.-])(?:settings?|preferences?|prefs|notifications?|subscriptions?|unsubscribe|profile|admin|dashboard|edit|manage)(?=$|[/?#_.-])/i;

/** The buttons that send a form. */
const SUBMIT_SELECTOR = `button:not([type="button"], [type="reset"]), input[type="submit"]`;

/** A button that keeps choices you already made, not one that signs you up or buys. */
const SAVE_CHOICES_WORDS = /^(?:save|update|apply)\b(?!.*\b(?:continue|pay|order|next)\b)/;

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
  return ![...container.querySelectorAll(SUBMIT_SELECTOR)].some((button) =>
    SAVE_CHOICES_WORDS.test(normalizeWords(controlWords(button))),
  );
}

/** Every sign-up box on screen, ticked or not. A box drawn by its label counts as on screen. */
export function readSignUpBoxes(root: Document): HTMLInputElement[] {
  return [...root.querySelectorAll<HTMLInputElement>(`input[type="checkbox"]`)].filter((box) => {
    if (box.disabled || isOwnElement(box) || !isSignUpBox(box)) return false;
    const label = fieldLabelElement(box);
    if (isHidden(box) && (!label || isHidden(label))) return false;
    return isOnSignUpForm(box);
  });
}
