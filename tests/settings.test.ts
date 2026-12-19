/** Reading and changing the stored settings. */
import { describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, isOnForSite, settingsFrom, siteOf, withSite } from "../src/settings.ts";

describe("settings", () => {
  it("starts with everything on, and survives junk in storage", () => {
    expect(settingsFrom(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(settingsFrom({ isOn: "yes", offSites: [1, "shop.example"], tagFields: false })).toEqual({
      isOn: true,
      offSites: ["shop.example"],
      tagFields: false,
      untickBoxes: true,
      showSignInScope: true,
    });
    expect(settingsFrom({ showSignInScope: false }).showSignInScope).toBe(false);
  });

  it("turns a site off and on again, by its name without www", () => {
    expect(siteOf("WWW.Shop.Example")).toBe("shop.example");
    const off = withSite(DEFAULT_SETTINGS, "www.shop.example", false);
    expect(isOnForSite(off, "shop.example")).toBe(false);
    expect(isOnForSite(off, "other.example")).toBe(true);
    expect(isOnForSite(withSite(off, "shop.example", true), "www.shop.example")).toBe(true);
  });

  it("is off everywhere when the main switch is off", () => {
    expect(isOnForSite({ ...DEFAULT_SETTINGS, isOn: false }, "shop.example")).toBe(false);
  });
});
