/**
 * The words Guest Pass reads a sign-in wall or a checkout by. Every list and pattern is lower case,
 * with spaces collapsed, and is matched against a control's or a label's text after `normalizeWords`. English only for now;
 * another language is another set of these lists.
 */

/** What a person does as a guest or without an account. */
const GUEST_VERBS =
  "continue|proceed|check[ -]?out|order|shop|buy|pay|purchase|browse|use|enter|join|explore|play|read|view|watch|listen|book|reserve|donate|give|try|start|go on|log ?in|sign in";

/** Ways a control offers to take you on without an account, at checkout or anywhere. */
const GUEST_PATTERNS: readonly RegExp[] = [
  new RegExp(`\\b(?:${GUEST_VERBS})(?: \\w+){0,3} as (?:a |an )?(?:guest|visitor)\\b`),
  new RegExp(
    `\\b(?:${GUEST_VERBS})(?: \\w+){0,3} without (?:an |any |(?:creating|making|having|opening) an? )?(?:account|sign(?:ing)?[ -]?(?:in|up)|log(?:ging)?[ -]?in|regist(?:ering|ration))\\b`,
  ),
  /\bguest check[ -]?out\b/,
  /\bskip (?:the )?(?:sign[ -]?(?:in|up)|log[ -]?in|registration)\b/,
  /^(?:i'm|i am) a guest$/,
];

/** Words that make a control about guest checkout rather than a way into it: help, order lookup. */
const ABOUT_GUESTS =
  /\b(?:how|why|what|can|can't|cannot|is|are|does|about|learn|help|faqs?|policy|track|tracking|status|find|look ?up|returns?|past|previous)\b/;

/** Whether a control's normalized words take you on without an account. */
export function isGuestWords(words: string): boolean {
  return GUEST_PATTERNS.some((pattern) => pattern.test(words)) && !ABOUT_GUESTS.test(words);
}

/** Whether a control's normalized words put something off, which on a sign-in wall skips it. */
export function isSkipWords(words: string): boolean {
  return /^(?:skip|skip for now|skip this step|not now|maybe later)$/.test(words);
}

/** A quick look at a control's words as shown, before the slower reading of them. */
export function mayBeAboutSigningIn(shownWords: string): boolean {
  return /guest|visitor|account|sign|log|regist|skip|not now|later|join|member|continue/i.test(
    shownWords,
  );
}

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
  "save this card",
  "email me",
  "text me",
  "text alerts",
  "rewards program",
  "loyalty program",
  "hear about",
  "weekly email",
  "receive emails",
  "receive texts",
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
  "i have read",
  "i've read",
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
  "a copy",
  "receipt",
  "confirmation",
  "my order",
  "order updates",
  "order status",
  "delivery",
  "shipping updates",
  "tracking",
  "reminder",
  "reminders",
  "security",
];

/** Words that agree to something, protected unless what they agree to is being sent messages. */
export const AGREEMENT_PHRASES: readonly string[] = ["i agree", "i accept", "i confirm", "consent"];

/** "I agree to receive marketing emails": a sign-up, though it says "I agree". */
export const WANTS_MESSAGES_PATTERN = /\bto (?:receive|receiving|get|be sent|be contacted)\b/;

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
    .replace(/[\u2192\u203a\u00bb>]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether normalized text contains any phrase of a list, at word boundaries. */
export function containsPhrase(normalizedText: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => {
    let start = normalizedText.indexOf(phrase);
    while (start >= 0) {
      const before = normalizedText[start - 1];
      const after = normalizedText[start + phrase.length];
      if (!isWordCharacter(before) && !isWordCharacter(after)) return true;
      start = normalizedText.indexOf(phrase, start + 1);
    }
    return false;
  });
}

/** Whether a character is a letter or digit, so a phrase doesn't match inside a longer word. */
function isWordCharacter(character: string | undefined): boolean {
  return character !== undefined && /[a-z0-9]/.test(character);
}
