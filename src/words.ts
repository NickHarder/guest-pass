/**
 * The words Guest Pass reads a sign-in wall or a checkout by: English here, nine more languages in
 * `languages.ts`. Every list and pattern is lower case without accents, with spaces collapsed, and
 * is matched against a control's or a label's text after `normalizeWords`.
 */
import { inEveryLanguage, LANGUAGES } from "./languages.ts";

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
  ...Object.values(LANGUAGES).flatMap(({ guestVerbs, asGuest, withoutAccount, guestCheckout }) => {
    const freely = `(?:${asGuest}|${withoutAccount})`;
    return [
      new RegExp(`\\b(?:${guestVerbs})(?: \\S+){0,3} ${freely}(?!\\w)`),
      new RegExp(`\\b${freely}(?: \\S+){0,3} (?:${guestVerbs})(?!\\w)`),
      new RegExp(`^(?:${guestCheckout})$`),
    ];
  }),
];

/** Words that make a control about guest checkout rather than a way into it: help, order lookup. */
const ABOUT_GUESTS =
  /\b(?:how|why|what|can|can't|cannot|is|are|does|enable|disable|allow|about|learn|help|faqs?|policy|track|tracking|status|find|look ?up|returns?|past|previous)\b/;

/** The same in the other languages, whose words can mean something else in English. */
const ABOUT_GUESTS_ELSEWHERE = new RegExp(`\\b(?:${inEveryLanguage("aboutGuests")})(?!\\w)`);

/** Whether a control's normalized words take you on without an account. */
export function isGuestWords(words: string): boolean {
  return (
    GUEST_PATTERNS.some((pattern) => pattern.test(words)) &&
    !ABOUT_GUESTS.test(words) &&
    !ABOUT_GUESTS_ELSEWHERE.test(words)
  );
}

/** "Guest" on its own, which counts on a radio button or a tab. */
const ONLY_GUEST = new RegExp(
  `^(?:(?:as )?(?:a )?guest|gast|invite|invitado|ospite|convidado|visitante|gosc|gaest|${inEveryLanguage("asGuest")})$`,
);

/** Whether a choice's normalized words are just "Guest" or "As a guest". */
export function isOnlyGuestWords(words: string): boolean {
  return ONLY_GUEST.test(words);
}

/** A skip in any language, as a control's whole words. */
const SKIP_WORDS = new RegExp(
  `^(?:skip|skip for now|skip this step|not now|maybe later|${inEveryLanguage("skip")})$`,
);

/** Whether a control's normalized words put something off, which on a sign-in wall skips it. */
export function isSkipWords(words: string): boolean {
  return SKIP_WORDS.test(words);
}

/** The beginnings of every word that matters on a sign-in wall, as shown, accents and all. */
const SIGN_IN_HINT = new RegExp(
  [
    "guest|visit|account|sign|log|regist|skip|not now|later|join|member|continue",
    "gast|g[äæ]st|go[śs][ćc]|invit|ospite|convidad|besucher|bezoeker|bes[öø]g|bes[öø]k",
    "konto|kont[aą]|compte|cuenta|conta|profil|kunde|client",
    "anmeld|aanmeld|meld je|tilmeld|connect|connex|identifi|inscri|iscri|sesi[óo]n|sess[ãa]o",
    "acced|access|acess|entra|cadastr|rejestr|opret|weiter|contin|kontyn|forts|doorgaan|verder",
    "[üu]berspring|jetzt|sp[äa]ter|passer|ignor|plus tard|maintenant|omitir|salta|ahora|tarde|tardi|non ora|oversla|niet|pular|agora|pomi[ńn]|teraz|p[óo][źz]niej|hoppa|senar|spring over|ikke|sener",
  ].join("|"),
  "i",
);

/** A quick look at a control's words as shown, before the slower reading of them. */
export function mayBeAboutSigningIn(shownWords: string): boolean {
  return SIGN_IN_HINT.test(shownWords);
}

/** Words that sign you in or make an account, in the other languages. */
const SIGN_IN_ELSEWHERE = new RegExp(
  `(?:^|[^\\w'-])(?:${inEveryLanguage("signIn")}|${inEveryLanguage("beforeProvider")})(?![\\w'-])`,
);

/** Whether a control's normalized words sign you in or make an account. */
export function isSignInWords(words: string): boolean {
  return containsPhrase(words, SIGN_IN_PHRASES) || SIGN_IN_ELSEWHERE.test(words);
}

/** Whether a sign-in control's normalized words say whom you sign in with. */
export function namesWhomYouSignInWith(words: string): boolean {
  return / (?:with|mit|uber|avec|via|con|tramite|met|com|przez|za pomoca|z|med) /.test(words);
}

/** Words on a control that signs you in or makes an account. */
const SIGN_IN_PHRASES: readonly string[] = [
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
const SIGN_UP_BOX_PHRASES: readonly string[] = [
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

/** "Create an account", "Create a customer account", "Create your free store account". */
const CREATE_ACCOUNT_PATTERN =
  /\b(?:create|open|register(?: for)?|set up) (?:an? |my |your )?(?:\w+ ){0,2}account\b/;

/**
 * "Don't create an account", "I do not want offers", "Unsubscribe": ticked, these keep you out of
 * something, so unticking one would sign you up. "We do not share it" is only a promise.
 */
const OPT_OUT_PATTERN =
  /(?<!\b(?:we|we'll|and|that|which) )\b(?:(?:do|does|would|will) not|don't|dont|wouldn't|won't|never|no longer|rather not|prefer not|opt me out|no,? thanks|continue without)\b|^(?:please )?(?:unsubscribe|opt[ -]out|no|stop|without|decline)\b/;
const OPT_OUT_ELSEWHERE = new RegExp(`\\b(?:${inEveryLanguage("optOut")})(?!\\w)`);

/** "Don't miss our offers", "Verpassen Sie keine Angebote": not a refusal, though it has a "not". */
const MISS_OUT_PATTERN =
  /\b(?:miss|verpass\w*|rate[rz]|manque[rz]|(?:te )?pierdas|perder\w*|perca|mis|missen|przegap\w*|missa|glip)\b/;

/** "Untick if you don't want offers": ticked, it signs you up, whatever follows. */
const ASKS_TO_UNTICK =
  /\b(?:untick|uncheck|unselect|deselect|decochez|desmarque|abwahlen|deseleziona\w*|odznacz|avmarkera)\b|hakchen entfernen|vink .{0,20}\buit\b|fjern markeringen/;

/** Fewer words than this are "Yes, please!" or a heading, not what a label has to say. */
const SENTENCE_WORDS_MINIMUM = 3;

/** What a label says first; "You can unsubscribe at any time" comes after and changes nothing. */
function firstSentence(words: string): string {
  const sentences = words.split(/[.!?;(\u2013\u2014]/).map((sentence) => sentence.trim());
  return (
    sentences.find((sentence) => sentence.split(" ").length >= SENTENCE_WORDS_MINIMUM) ?? words
  );
}

/** Whether a checkbox's normalized words say that ticking it keeps you out of something. */
function isOptOutWords(words: string): boolean {
  const first = firstSentence(words);
  if (ASKS_TO_UNTICK.test(words) || MISS_OUT_PATTERN.test(first)) return false;
  return OPT_OUT_PATTERN.test(first) || OPT_OUT_ELSEWHERE.test(first);
}

/** Words in a checkbox's label that mean Guest Pass must leave the box alone, whatever else it says. */
const PROTECTED_BOX_PHRASES: readonly string[] = [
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
  "ticket",
  "tickets",
  "package",
  "parcel",
  "pickup",
  "pick up",
  "invoice",
  "refund",
  "appointment",
  "reservation",
  "my booking",
  "prescription",
  "back in stock",
];

/** Words that agree to something, protected unless what they agree to is being sent messages. */
const AGREEMENT_PHRASES: readonly string[] = ["i agree", "i accept", "i confirm", "consent"];

/** "I agree to receive marketing emails": a sign-up, though it says "I agree". */
const WANTS_MESSAGES_PATTERN = /\bto (?:receive|receiving|get|be sent|be contacted)\b/;

/** The same kinds of words in a checkbox's label, in the other languages. */
const SIGN_UP_BOX_ELSEWHERE = new RegExp(`\\b(?:${inEveryLanguage("signUpBox")})(?!\\w)`);
const PROTECTED_BOX_ELSEWHERE = new RegExp(`\\b(?:${inEveryLanguage("protectedBox")})(?!\\w)`);
const AGREEMENT_ELSEWHERE = new RegExp(`\\b(?:${inEveryLanguage("agreement")})(?!\\w)`);
const WANTS_MESSAGES_ELSEWHERE = new RegExp(`\\b(?:${inEveryLanguage("wantsMessages")})(?!\\w)`);

/** Whether a checkbox's normalized words sign you up, and aren't ones Guest Pass must leave alone. */
export function isSignUpBoxWords(words: string): boolean {
  if (containsPhrase(words, PROTECTED_BOX_PHRASES) || PROTECTED_BOX_ELSEWHERE.test(words)) {
    return false;
  }
  if (isOptOutWords(words)) return false;
  const agrees = containsPhrase(words, AGREEMENT_PHRASES) || AGREEMENT_ELSEWHERE.test(words);
  const wantsMessages = WANTS_MESSAGES_PATTERN.test(words) || WANTS_MESSAGES_ELSEWHERE.test(words);
  if (agrees && !wantsMessages) return false;
  return (
    containsPhrase(words, SIGN_UP_BOX_PHRASES) ||
    CREATE_ACCOUNT_PATTERN.test(words) ||
    SIGN_UP_BOX_ELSEWHERE.test(words)
  );
}

/** "Subscribe", "Sign up for our newsletter": a form that is itself the newsletter's. */
const SUBSCRIBE_WORDS = new RegExp(
  `^(?:subscribe|(?:sign (?:me )?up|join|register) (?:for|to) .*(?:newsletter|updates|emails?|mailing list)|join (?:the|our) (?:mailing )?list|${inEveryLanguage("subscribe")})(?!\\w)`,
);

/** Whether a button's normalized words send for a newsletter, which is then what you came for. */
export function isSubscribeWords(words: string): boolean {
  return SUBSCRIBE_WORDS.test(words);
}

/** Mail from others, which nobody signs up to a newsletter for. */
const FROM_OTHERS_WORDS =
  /\b(?:partners?|partnern|partnerow|third[ -]part(?:y|ies)|partenaires?|socios|terceros|terz[ei]|derden|parceiros|terceiros)\b/;

/** Whether a box's normalized words are about mail from somebody else. */
export function isFromOthersWords(words: string): boolean {
  return FROM_OTHERS_WORDS.test(words);
}

/** Words that say a field may be left empty, and words that say it may not. */
const OPTIONAL_WORDS = new RegExp(`\\b(?:optional|${inEveryLanguage("optional")})(?!\\w)`);
const REQUIRED_WORDS = new RegExp(`\\b(?:required|${inEveryLanguage("required")})(?!\\w)`);
const ALL_REQUIRED_WORDS = new RegExp(
  `\\b(?:all (?:the )?fields (?:are )?(?:required|mandatory)|${inEveryLanguage("allFieldsRequired")})`,
);

/** Whether text beside a field says it is optional. */
export function saysOptional(text: string): boolean {
  return OPTIONAL_WORDS.test(normalizeWords(text));
}

/** Whether text beside a field says it is required. */
export function saysRequired(text: string): boolean {
  return REQUIRED_WORDS.test(normalizeWords(text));
}

/** Whether a form's text says every field is required. */
export function saysAllRequired(text: string): boolean {
  return ALL_REQUIRED_WORDS.test(normalizeWords(text));
}

/** "Save", "Update", in any language: a button that keeps choices you already made. */
const SAVE_CHOICES_WORDS = new RegExp(
  `^(?:(?:save|update|apply)\\b(?!.*\\b(?:continue|pay|order|next)\\b)|${inEveryLanguage("saveChoices")})`,
);

/** Whether a button's normalized words keep choices you made, rather than sign you up or buy. */
export function isSaveChoicesWords(words: string): boolean {
  return SAVE_CHOICES_WORDS.test(words);
}

/** Words that make a phone-like field something else: how you sign in, or a country. */
const NOT_PERSONAL_WORDS = new RegExp(
  `e-?mail|user ?name|country|dial|\\b(?:${inEveryLanguage("notPersonal")})(?!\\w)`,
);

/** Whether a label's normalized words are for signing in or a dialling code, not a personal field. */
export function isNotPersonalWords(words: string): boolean {
  return NOT_PERSONAL_WORDS.test(words);
}

/** The personal fields Guest Pass tags when a store doesn't require them. */
export type PersonalFieldKind = "phone" | "birthday" | "gender" | "title" | "heard";

/**
 * How each personal field is recognised: by its `autocomplete` token, by its name or id, or by
 * its label's normalized words.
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
    label: new RegExp(`\\b(?:phone|mobile|telephone|cell|${inEveryLanguage("phone")})(?!\\w)`),
  },
  birthday: {
    autocomplete: ["bday", "bday-day", "bday-month", "bday-year"],
    nameOrId: /(birth|bday|dob)/i,
    label: new RegExp(
      `\\b(?:birthday|birth ?date|date of birth|dob|${inEveryLanguage("birthday")})(?!\\w)`,
    ),
  },
  gender: {
    autocomplete: ["sex"],
    nameOrId: /(gender|(^|[_\-[\].])sex($|[_\-[\].]))/i,
    label: new RegExp(`^(?:gender|sex|${inEveryLanguage("gender")})(?!\\w)`),
  },
  title: {
    autocomplete: ["honorific-prefix"],
    nameOrId: /(salutation|honorific|(^|[_\-[\].])prefix($|[_\-[\].]))/i,
    label: new RegExp(`^(?:title|salutation|${inEveryLanguage("title")}) ?[*:]? ?(?:\\(\\w+\\))?$`),
  },
  heard: {
    autocomplete: [],
    nameOrId: /(hear_?about|heard_?about|referral_?source|how_?did_?you)/i,
    label: new RegExp(`how did you (?:hear|find)|${inEveryLanguage("heard")}`),
  },
};

/** Letters that aren't a plain letter with an accent, and what they are written as without them. */
const PLAIN_LETTERS: Readonly<Record<string, string>> = {
  "\u0142": "l",
  "\u00f8": "o",
  "\u00e6": "ae",
  "\u0153": "oe",
  "\u00df": "ss",
};

/** Take the accents off lower-case text; text without any is returned as it is. */
function withoutAccents(text: string): string {
  if (!/[^ -~\s]/.test(text)) return text;
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\u0142\u00f8\u00e6\u0153\u00df]/g, (letter) => PLAIN_LETTERS[letter] ?? letter);
}

/**
 * Lower-case a piece of text, take off its accents and collapse its spaces, quotes and arrows so
 * phrase lists match however a store styles its words ("Continue as Guest →", "CHECKOUT  AS GUEST").
 */
export function normalizeWords(text: string): string {
  return withoutAccents(text.toLowerCase())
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
