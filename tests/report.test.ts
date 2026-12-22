/** The popup's line about a page and the toolbar badge. */
import { describe, expect, it } from "vitest";

import { badgeText, EMPTY_REPORT, reportLine, withFrameReports } from "../src/report.ts";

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
