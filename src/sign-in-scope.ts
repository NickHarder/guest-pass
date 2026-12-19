/**
 * What a "Sign in with…" button shares, in plain words. Pure: no `chrome`, no DOM.
 *
 * When a site's button is a plain link to the provider, the link names the scopes the site asks
 * for, and Guest Pass reads them. When the button is drawn by the provider's own script, the scopes
 * are out of sight until you click, so Guest Pass says what that provider always shares, as "at
 * least". The basic sets come from each provider's own help pages, listed in docs/store/listing.md.
 */

/** The sign-in providers Guest Pass knows. */
export type Provider = "google" | "apple" | "facebook" | "microsoft" | "github" | "linkedin" | "x";

/** Each provider's name as people know it. */
export const PROVIDER_NAMES: Readonly<Record<Provider, string>> = {
  google: "Google",
  apple: "Apple",
  facebook: "Facebook",
  microsoft: "Microsoft",
  github: "GitHub",
  linkedin: "LinkedIn",
  x: "X",
};

/** One thing a sign-in shares. */
export interface SharedItem {
  /** Plain words: "email address", "your Google Drive files". */
  readonly words: string;
  /** Whether it goes beyond the provider's basic profile, so it is shown in bold. */
  readonly isExtra: boolean;
}

/** What one sign-in button shares. */
export interface Sharing {
  readonly provider: Provider;
  readonly items: readonly SharedItem[];
  /** Whether the list is the provider's basic set because the site's scopes couldn't be read. */
  readonly isAtLeast: boolean;
  /** A note worth knowing, such as Apple letting you hide your email. */
  readonly note: string | null;
}

/** What each provider always shares when you sign in with it. */
const BASIC_ITEMS: Readonly<Record<Provider, readonly string[]>> = {
  google: ["name", "email address", "profile picture"],
  apple: ["name", "email address"],
  facebook: ["name", "profile picture"],
  microsoft: ["name", "email address"],
  github: ["public profile"],
  linkedin: ["name", "email address", "profile picture"],
  x: ["public profile"],
};

/** Notes shown under a provider's row. */
const NOTES: Readonly<Partial<Record<Provider, string>>> = {
  apple: "Apple lets you hide your email address.",
};

/**
 * Scopes in plain words, per provider. A scope that maps to `null` adds nothing a person would
 * notice (such as `openid`). A scope that maps to basic words isn't an extra.
 */
const SCOPE_WORDS: Readonly<Record<Provider, Readonly<Record<string, string | null>>>> = {
  google: {
    openid: null,
    email: "email address",
    profile: "name and profile picture",
    "userinfo.email": "email address",
    "userinfo.profile": "name and profile picture",
    contacts: "your contacts",
    "contacts.readonly": "your contacts",
    "contacts.other.readonly": "people you've emailed",
    "user.birthday.read": "birthday",
    "user.gender.read": "gender",
    "user.phonenumbers.read": "phone number",
    "user.addresses.read": "home address",
    calendar: "your calendar, with changes",
    "calendar.readonly": "your calendar",
    "calendar.events": "your calendar events, with changes",
    drive: "all your Google Drive files, with changes",
    "drive.readonly": "all your Google Drive files",
    "drive.file": "files you open with this site",
    "gmail.readonly": "your Gmail messages",
    "gmail.send": "sending email as you",
    "gmail.modify": "your Gmail messages, with changes",
    "youtube.readonly": "your YouTube account",
    "photoslibrary.readonly": "your Google Photos",
  },
  apple: {
    name: "name",
    email: "email address",
  },
  facebook: {
    public_profile: "name and profile picture",
    email: "email address",
    user_friends: "friends who use this site",
    user_birthday: "birthday",
    user_age_range: "age range",
    user_gender: "gender",
    user_location: "current city",
    user_hometown: "hometown",
    user_photos: "your photos",
    user_videos: "your videos",
    user_posts: "your posts",
    user_likes: "Pages you've liked",
    user_link: "profile link",
  },
  microsoft: {
    openid: null,
    profile: "name",
    email: "email address",
    offline_access: "staying signed in to your account",
    "user.read": "name and email address",
    "contacts.read": "your contacts",
    "calendars.read": "your calendar",
    "calendars.readwrite": "your calendar, with changes",
    "mail.read": "your email",
    "mail.send": "sending email as you",
    "files.read": "your OneDrive files",
    "files.read.all": "all files you can open",
    "files.readwrite": "your OneDrive files, with changes",
  },
  github: {
    "read:user": "profile",
    "user:email": "email addresses",
    user: "profile, with changes",
    repo: "all your repositories, private ones too",
    public_repo: "your public repositories, with changes",
    gist: "your gists",
    "read:org": "your organizations",
    notifications: "your notifications",
    workflow: "your workflows",
  },
  linkedin: {
    openid: null,
    profile: "name and profile picture",
    email: "email address",
    r_liteprofile: "name and profile picture",
    r_emailaddress: "email address",
    r_basicprofile: "name, headline and profile picture",
    w_member_social: "posting as you",
  },
  x: {
    "users.read": "public profile",
    "tweet.read": "posts you can see",
    "tweet.write": "posting as you",
    "follows.read": "who you follow",
    "follows.write": "following people as you",
    "like.read": "posts you've liked",
    "dm.read": "your direct messages",
    "dm.write": "sending direct messages as you",
    "offline.access": "staying signed in to your account",
  },
};

/** Words that are part of the basic set, so they are never shown as extras. */
const BASIC_WORDS = new Set([
  "name",
  "email address",
  "profile picture",
  "name and profile picture",
  "name and email address",
  "public profile",
  "profile",
]);

/** A scope's short name: the part after the last slash of a URL scope, lower case. */
function shortScope(scope: string): string {
  const trimmed = scope.trim();
  const afterSlash = trimmed.includes("/") ? (trimmed.split("/").pop() ?? trimmed) : trimmed;
  return afterSlash.replace(/^auth\./, "").toLowerCase();
}

/**
 * What a sign-in shares, from the scopes a site asks for. With no scopes (or none readable), it is
 * the provider's basic set, marked "at least".
 */
export function sharingFor(provider: Provider, scopes: readonly string[] | null): Sharing {
  const note = NOTES[provider] ?? null;
  if (scopes === null) {
    return {
      provider,
      items: BASIC_ITEMS[provider].map((words) => ({ words, isExtra: false })),
      isAtLeast: true,
      note,
    };
  }
  const words: SharedItem[] = [];
  const seen = new Set<string>();
  const add = (text: string, isExtra: boolean) => {
    if (seen.has(text)) return;
    seen.add(text);
    words.push({ words: text, isExtra });
  };
  for (const basic of provider === "github" || provider === "x" ? BASIC_ITEMS[provider] : []) {
    add(basic, false);
  }
  for (const scope of scopes) {
    const short = shortScope(scope);
    if (!short) continue;
    const known = SCOPE_WORDS[provider][short];
    if (known === null) continue;
    if (known === undefined) {
      add(`"${short}"`, true);
      continue;
    }
    for (const part of splitBasic(known)) add(part, !BASIC_WORDS.has(part));
  }
  if (words.length === 0) return sharingFor(provider, null);
  return { provider, items: inReadingOrder(words), isAtLeast: false, note };
}

/** The order the basic items read in; everything else follows, extras last. */
const READING_ORDER = ["public profile", "name", "email address", "profile picture"];

/** Put the basic items first, in the usual order, then the rest as they came, extras last. */
function inReadingOrder(items: readonly SharedItem[]): SharedItem[] {
  const rank = (item: SharedItem) => {
    const basic = READING_ORDER.indexOf(item.words);
    if (basic >= 0) return basic;
    return item.isExtra ? READING_ORDER.length + 1 : READING_ORDER.length;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

/** "name and profile picture" counts as two basic items, so the list reads evenly. */
function splitBasic(words: string): string[] {
  if (words === "name and profile picture") return ["name", "profile picture"];
  if (words === "name and email address") return ["name", "email address"];
  return [words];
}

/** The hosts and paths where a provider asks you to approve a sign-in. */
const CONSENT_PAGES: ReadonlyArray<readonly [Provider, RegExp, RegExp]> = [
  ["google", /^accounts\.google\.com$/, /^\/(o\/oauth2|signin\/oauth)/],
  ["facebook", /(^|\.)facebook\.com$/, /\/dialog\/oauth/],
  ["apple", /^appleid\.apple\.com$/, /^\/auth\/authorize/],
  ["microsoft", /^login\.(microsoftonline\.com|live\.com)$/, /oauth2|authorize/],
  ["github", /^github\.com$/, /^\/login\/oauth\/authorize/],
  ["linkedin", /(^|\.)linkedin\.com$/, /^\/oauth\/v2\/authorization/],
  ["x", /^(twitter\.com|x\.com)$/, /^\/i\/oauth2\/authorize/],
];

/** A provider's sign-in address, read. */
export interface ConsentRequest {
  readonly provider: Provider;
  /** The scopes asked for, or null when the address names none. */
  readonly scopes: readonly string[] | null;
  /** The site that asked, from where the provider sends you back, without `www.`. */
  readonly site: string | null;
}

/** Read a provider's sign-in address, or null when the address isn't one. */
export function readConsentAddress(address: string): ConsentRequest | null {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  const match = CONSENT_PAGES.find(
    ([, hostPattern, pathPattern]) => hostPattern.test(host) && pathPattern.test(url.pathname),
  );
  if (!match) return null;
  const provider = match[0];
  const scopeText = url.searchParams.get("scope");
  const scopes = scopeText ? scopeText.split(/[\s,+]+/).filter(Boolean) : null;
  let site: string | null = null;
  const back = url.searchParams.get("redirect_uri") ?? url.searchParams.get("redirect_url");
  if (back) {
    try {
      site = new URL(back).hostname.toLowerCase().replace(/^www\./, "");
    } catch {
      site = null;
    }
  }
  return { provider, scopes, site };
}

/** How much a sign-in shares, for ranking: each item counts, an extra twice; hiding email helps. */
function sharingWeight(sharing: Sharing): number {
  const items = sharing.items.reduce((total, item) => total + (item.isExtra ? 2 : 1), 0);
  return items - (sharing.provider === "apple" ? 0.5 : 0);
}

/**
 * The provider that shares the least, when there are two or more buttons and one clearly shares
 * less than the rest; otherwise null.
 */
export function mostPrivate(sharings: readonly Sharing[]): Provider | null {
  if (sharings.length < 2) return null;
  const sorted = [...sharings].sort((a, b) => sharingWeight(a) - sharingWeight(b));
  const [first, second] = sorted;
  if (!first || !second || sharingWeight(first) === sharingWeight(second)) return null;
  return first.provider;
}

/** "name, email address and profile picture". */
export function listWords(words: readonly string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}
