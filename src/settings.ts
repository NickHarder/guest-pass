/**
 * Guest Pass's settings, kept in `chrome.storage.local`: the main switch, the sites it is off on,
 * and the three parts that change the page. Read by the content script, written by the popup. It
 * keeps nothing else.
 */

/** The key the settings are kept under. */
export const SETTINGS_KEY = "guestPassSettings";

/** What the shopper chose. */
export interface Settings {
  /** Whether Guest Pass helps at all. */
  readonly isOn: boolean;
  /** Sites, by host name without `www.`, where it is off. */
  readonly offSites: readonly string[];
  /** Whether it tags personal fields the store doesn't require. */
  readonly tagFields: boolean;
  /** Whether it unticks the sign-up boxes a store ticked. */
  readonly untickBoxes: boolean;
  /** Whether it shows what each "Sign in with…" button shares. */
  readonly showSignInScope: boolean;
}

/** The settings a new install starts with: everything on. */
export const DEFAULT_SETTINGS: Settings = {
  isOn: true,
  offSites: [],
  tagFields: true,
  untickBoxes: true,
  showSignInScope: true,
};

/**
 * Read stored settings, falling back to the default for anything missing or malformed.
 *
 * @param storedValue - What storage holds under the settings key.
 */
export function settingsFrom(storedValue: unknown): Settings {
  if (typeof storedValue !== "object" || storedValue === null) return DEFAULT_SETTINGS;
  const stored = storedValue as Record<string, unknown>;
  return {
    isOn: stored.isOn !== false,
    offSites: Array.isArray(stored.offSites)
      ? stored.offSites.filter((site): site is string => typeof site === "string")
      : [],
    tagFields: stored.tagFields !== false,
    untickBoxes: stored.untickBoxes !== false,
    showSignInScope: stored.showSignInScope !== false,
  };
}

/** The site name Guest Pass keeps for a host: lower case, without a leading `www.`. */
export function siteOf(hostName: string): string {
  return hostName.toLowerCase().replace(/^www\./, "");
}

/** Whether Guest Pass should work on a site. */
export function isOnForSite(settings: Settings, hostName: string): boolean {
  return settings.isOn && !settings.offSites.includes(siteOf(hostName));
}

/** The settings with a site turned on or off. */
export function withSite(settings: Settings, hostName: string, turnOn: boolean): Settings {
  const site = siteOf(hostName);
  const others = settings.offSites.filter((offSite) => offSite !== site);
  return { ...settings, offSites: turnOn ? others : [...others, site] };
}
