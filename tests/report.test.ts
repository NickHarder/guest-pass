/** The popup's line about a page, the toolbar badge, message guards and manifest exclusions. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  badgeText,
  EMPTY_REPORT,
  isGuestPassMessage,
  isPageReport,
  reportLine,
  withFrameReports,
} from "../src/report.ts";

describe("reportLine", () => {
  it("says what Guest Pass did, in one line", () => {
    expect(
      reportLine({
        ...EMPTY_REPORT,
        wall: "guest-put-first",
        onCheckout: true,
        skippableFields: 2,
        untickedBoxes: 1,
      }),
    ).toBe("Guest checkout put first. 2 fields you can skip. 1 sign-up box unticked.");
  });

  it("says plainly when no guest option was found, never that the store has none", () => {
    expect(reportLine({ ...EMPTY_REPORT, wall: "no-guest-found" })).toBe(
      "This site asks you to sign in. No guest option was found on this page.",
    );
  });

  it("says when there was nothing to do, and when it is off", () => {
    expect(reportLine(EMPTY_REPORT)).toBe("Nothing to do on this page.");
    expect(reportLine({ ...EMPTY_REPORT, isOff: true })).toBe("Off on this site.");
    expect(reportLine({ ...EMPTY_REPORT, wall: "guest-already-first", onCheckout: true })).toBe(
      "Guest checkout is already first.",
    );
  });

  it("calls it a guest option away from a checkout", () => {
    expect(reportLine({ ...EMPTY_REPORT, wall: "guest-put-first" })).toBe(
      "Guest option put first.",
    );
  });

  it("counts the sign-in buttons explained, and names the one that shares the least", () => {
    expect(reportLine({ ...EMPTY_REPORT, signInButtons: 3, mostPrivate: "Apple" })).toBe(
      "3 sign-in buttons explained: Apple shares the least.",
    );
    expect(reportLine({ ...EMPTY_REPORT, signInButtons: 1 })).toBe("1 sign-in button explained.");
  });

  it("points to the bar on a provider's sign-in page", () => {
    expect(reportLine({ ...EMPTY_REPORT, secondLookFor: "larkspur.example" })).toBe(
      "What larkspur.example asks for is shown at the top of the page.",
    );
  });
});

describe("badgeText", () => {
  it("counts the changes, and is empty when there were none or Guest Pass is off", () => {
    expect(badgeText({ ...EMPTY_REPORT, wall: "guest-put-first", untickedBoxes: 2 })).toBe("3");
    expect(badgeText({ ...EMPTY_REPORT, signInButtons: 2 })).toBe("2");
    expect(badgeText(EMPTY_REPORT)).toBe("");
    expect(badgeText({ ...EMPTY_REPORT, isOff: true, skippableFields: 3 })).toBe("");
  });
});

describe("withFrameReports", () => {
  it("counts a sign-in form kept in a frame as the page's own", () => {
    const frame = {
      ...EMPTY_REPORT,
      wall: "guest-put-first" as const,
      signInButtons: 2,
      mostPrivate: "Apple",
    };
    const whole = withFrameReports({ ...EMPTY_REPORT, skippableFields: 1 }, [EMPTY_REPORT, frame]);
    expect(whole.wall).toBe("guest-put-first");
    expect(whole.mostPrivate).toBe("Apple");
    expect(badgeText(whole)).toBe("4");
  });

  it("names no least when two parts of the page have buttons, and stays off when off", () => {
    const buttons = { ...EMPTY_REPORT, signInButtons: 2, mostPrivate: "Apple" };
    expect(withFrameReports(buttons, [buttons]).mostPrivate).toBeNull();
    const off = { ...EMPTY_REPORT, isOff: true };
    expect(withFrameReports(off, [buttons])).toEqual(off);
  });
});

describe("isPageReport", () => {
  it("accepts a complete PageReport", () => {
    expect(isPageReport(EMPTY_REPORT)).toBe(true);
    expect(
      isPageReport({
        isOff: true,
        wall: "guest-put-first",
        skippableFields: 2,
        untickedBoxes: 1,
        onCheckout: true,
        signInButtons: 3,
        mostPrivate: "Apple",
        secondLookFor: "shop.example",
      }),
    ).toBe(true);
  });

  it("rejects malformed reports", () => {
    expect(isPageReport(null)).toBe(false);
    expect(isPageReport([])).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, isOff: "no" })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, onCheckout: 1 })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, wall: "unknown-wall" })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, skippableFields: -1 })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, skippableFields: 1.5 })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, untickedBoxes: Number.NaN })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, signInButtons: Number.POSITIVE_INFINITY })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, mostPrivate: 42 })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, mostPrivate: undefined })).toBe(false);
    expect(isPageReport({ ...EMPTY_REPORT, secondLookFor: true })).toBe(false);
  });
});

describe("isGuestPassMessage", () => {
  it("accepts every valid GuestPassMessage variant", () => {
    expect(isGuestPassMessage({ type: "guest-pass/ask-frames" })).toBe(true);
    expect(isGuestPassMessage({ type: "guest-pass/get-report" })).toBe(true);
    expect(isGuestPassMessage({ type: "guest-pass/report", report: EMPTY_REPORT })).toBe(true);
    expect(
      isGuestPassMessage({
        type: "guest-pass/frame-report",
        frameId: 3,
        report: {
          ...EMPTY_REPORT,
          wall: "guest-already-first",
          signInButtons: 2,
          mostPrivate: "Apple",
        },
      }),
    ).toBe(true);
  });

  it("rejects null, primitives, unknown types and malformed payloads", () => {
    for (const invalid of [
      null,
      undefined,
      true,
      42,
      "guest-pass/ask-frames",
      [],
      {},
      { type: "guest-pass/unknown" },
      { type: 123 },
      { type: "guest-pass/report" },
      { type: "guest-pass/report", report: null },
      { type: "guest-pass/report", report: { ...EMPTY_REPORT, skippableFields: -1 } },
      { type: "guest-pass/report", report: { ...EMPTY_REPORT, untickedBoxes: 0.5 } },
      { type: "guest-pass/report", report: { ...EMPTY_REPORT, wall: "bad" } },
      { type: "guest-pass/report", report: { ...EMPTY_REPORT, mostPrivate: 123 } },
      { type: "guest-pass/report", report: { ...EMPTY_REPORT, secondLookFor: 456 } },
      { type: "guest-pass/frame-report", frameId: -1, report: EMPTY_REPORT },
      { type: "guest-pass/frame-report", frameId: 1.5, report: EMPTY_REPORT },
      { type: "guest-pass/frame-report", frameId: "1", report: EMPTY_REPORT },
      { type: "guest-pass/frame-report", frameId: 1, report: { ...EMPTY_REPORT, wall: "bad" } },
    ]) {
      expect(isGuestPassMessage(invalid)).toBe(false);
    }
  });
});

describe("manifest content script exclusions", () => {
  /** Minimal shape of `src/manifest.json` checked by this test. */
  interface ExtensionManifest {
    readonly permissions: readonly string[];
    readonly content_scripts: readonly {
      readonly exclude_matches?: readonly string[];
    }[];
  }

  /** Read the source extension manifest from disk. */
  function readManifest(): ExtensionManifest {
    const manifestPath = join(import.meta.dirname, "..", "src", "manifest.json");
    return JSON.parse(readFileSync(manifestPath, "utf8")) as ExtensionManifest;
  }

  it("excludes sensitive non-shop origins without excluding OAuth identity providers", () => {
    const manifest = readManifest();
    const excludeMatches = manifest.content_scripts[0]?.exclude_matches ?? [];
    for (const pattern of [
      "https://*.gov/*",
      "https://*.mil/*",
      "https://docs.google.com/*",
      "https://mail.google.com/*",
      "https://mail.proton.me/*",
      "https://mail.yahoo.com/*",
      "https://outlook.live.com/*",
      "https://outlook.office.com/*",
      "https://outlook.office365.com/*",
      "https://js.stripe.com/*",
      "https://hooks.stripe.com/*",
      "https://*.braintreegateway.com/*",
      "https://*.adyen.com/*",
    ]) {
      expect(excludeMatches).toContain(pattern);
    }
    for (const identityHost of ["accounts.google.com", "appleid.apple.com", "login.live.com"]) {
      expect(excludeMatches.some((pattern) => pattern.includes(identityHost))).toBe(false);
    }
    expect(manifest.permissions).toContain("activeTab");
    expect(manifest.permissions).toContain("scripting");
  });
});
