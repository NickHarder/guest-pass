/**
 * The words Guest Pass reads a sign-in wall or a checkout by. Every list is lower case, with spaces collapsed, and
 * is matched against a control's or a label's text after `normalizeWords`. English only for now;
 * another language is another set of these lists.
 */

/** Words on a button, link or radio button that take you on without an account, at checkout or anywhere. */
export const GUEST_PHRASES: readonly string[] = [
  "continue as guest",
  "continue as a guest",
  "continue as guest user",
  "checkout as guest",
  "checkout as a guest",
  "check out as guest",
  "check out as a guest",
  "guest checkout",
  "guest check out",
  "guest check-out",
  "continue to guest checkout",
  "proceed as guest",
  "proceed as a guest",
  "proceed to guest checkout",
  "buy as guest",
  "buy as a guest",
  "shop as guest",
  "shop as a guest",
  "order as guest",
  "order as a guest",
  "pay as guest",
  "pay as a guest",
  "continue without an account",
  "continue without account",
  "check out without an account",
  "checkout without an account",
  "checkout without account",
  "check out without account",
  "continue without signing in",
  "continue without sign in",
  "continue without logging in",
  "skip sign in",
  "skip sign-in",
  "skip login",
  "skip log in",
  "i'm a guest",
  "i am a guest",
  "browse as guest",
  "browse as a guest",
  "browse without an account",
  "use without an account",
  "use as guest",
  "use as a guest",
  "continue as visitor",
  "continue as a visitor",
  "continue without signing up",
  "join as guest",
  "join as a guest",
  "enter as guest",
  "explore as guest",
  "skip for now",
];

/** Words on a control that signs you in or makes an account. */
export const SIGN_IN_PHRASES: readonly string[] = [
  "sign in",
  "sign-in",
  "signin",
  "log in",
  "log-in",
  "login",
  "create account",
  "create an account",
  "create my account",
  "register",
  "register and continue",
  "sign up",
  "join now",
  "become a member",
  ...["google", "apple", "facebook", "microsoft", "github", "linkedin", "x", "twitter"].flatMap(
    (provider) => [`continue with ${provider}`, `join with ${provider}`],
  ),
];

/** Words in a checkbox's label that create an account, keep your details or sign you up. */
export const SIGN_UP_BOX_PHRASES: readonly string[] = [
  "create an account",
  "create account",
  "create my account",
  "save my information",
  "save my info",
  "save my details",
  "save this information",
  "save my email",
  "for faster checkout",
  "for a faster checkout",
  "for next time",
  "email me",
  "text me",
  "sign me up",
  "subscribe",
  "newsletter",
  "news and offers",
  "news & offers",
  "offers",
  "promotions",
  "promotional",
  "marketing",
  "keep me updated",
  "keep me posted",
  "keep me informed",
  "send me",
  "sms",
  "text messages",
  "special deals",
  "exclusive",
  "updates",
];

/** Words in a checkbox's label that mean Guest Pass must leave the box alone, whatever else it says. */
export const PROTECTED_BOX_PHRASES: readonly string[] = [
  "terms",
  "privacy policy",
  "conditions",
  "i agree",
  "i accept",
  "i have read",
  "i've read",
  "i confirm",
  "years old",
  "years of age",
  "18+",
  "21+",
  "same as",
  "billing address",
  "shipping address",
  "use this address",
  "gift",
  "signature",
  "insurance",
  "protection",
];

/** The personal fields Guest Pass tags when a store doesn't require them. */
export type PersonalFieldKind = "phone" | "birthday" | "gender" | "title" | "heard";

/**
 * How each personal field is recognised: by its `autocomplete` token, by its name or id, or by
 * its label's words.
 */
export const PERSONAL_FIELD_SIGNS: Readonly<
  Record<
    PersonalFieldKind,
    {
      readonly autocomplete: readonly string[];
      readonly nameOrId: RegExp;
      readonly label: RegExp;
    }
  >
> = {
  phone: {
    autocomplete: ["tel", "tel-national", "tel-local", "tel-country-code"],
    nameOrId: /(phone|mobile|telephone|(^|[_\-[\].])tel($|[_\-[\].]))/i,
    label: /\b(phone|mobile|telephone|cell)\b/i,
  },
  birthday: {
    autocomplete: ["bday", "bday-day", "bday-month", "bday-year"],
    nameOrId: /(birth|bday|dob)/i,
    label: /\b(birthday|birth ?date|date of birth|dob)\b/i,
  },
  gender: {
    autocomplete: ["sex"],
    nameOrId: /(gender|(^|[_\-[\].])sex($|[_\-[\].]))/i,
    label: /^\s*(gender|sex)\b/i,
  },
  title: {
    autocomplete: ["honorific-prefix"],
    nameOrId: /(salutation|honorific|(^|[_\-[\].])prefix($|[_\-[\].]))/i,
    label: /^\s*(title|salutation)\s*[*:]?\s*(\(optional\))?\s*$/i,
  },
  heard: {
    autocomplete: [],
    nameOrId: /(hear_?about|heard_?about|referral_?source|how_?did_?you)/i,
    label: /how did you (hear|find)/i,
  },
};

/**
 * Lower-case a piece of text and collapse its spaces, quotes and arrows so phrase lists match
 * however a store styles its words ("Continue as Guest →", "CHECKOUT  AS GUEST").
 */
export function normalizeWords(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u2192\u203a\u00bb>›→]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether normalized text contains any phrase of a list, at word boundaries. */
export function containsPhrase(normalizedText: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => {
    const start = normalizedText.indexOf(phrase);
    if (start < 0) return false;
    const before = normalizedText[start - 1];
    const after = normalizedText[start + phrase.length];
    return !isWordCharacter(before) && !isWordCharacter(after);
  });
}

/** Whether a character is a letter or digit, so a phrase doesn't match inside a longer word. */
function isWordCharacter(character: string | undefined): boolean {
  return character !== undefined && /[a-z0-9]/.test(character);
}
