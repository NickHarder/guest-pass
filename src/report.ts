/**
 * What Guest Pass did on a page, as the content script tells the popup and the toolbar badge, and
 * the one line the popup says about it. Pure: no `chrome`, no DOM.
 */

/** What Guest Pass found and changed on one page. */
export interface PageReport {
  /** Whether it is off on this site (or everywhere), so it read nothing. */
  readonly isOff: boolean;
  /** What it found about signing in. */
  readonly wall: "none" | "guest-put-first" | "guest-already-first" | "no-guest-found";
  /** Personal fields the store doesn't require. */
  readonly skippableFields: number;
  /** Sign-up boxes it unticked that are still unticked. */
  readonly untickedBoxes: number;
  /** Whether the page is a checkout, so the guest option is called guest checkout. */
  readonly onCheckout: boolean;
  /** "Sign in with…" buttons explained on the page. */
  readonly signInButtons: number;
  /** The provider that shares the least, by name, when one clearly does. */
  readonly mostPrivate: string | null;
  /** The site a provider's sign-in page is asking for, when this is one; else null. */
  readonly secondLookFor: string | null;
}

/** A report for a page Guest Pass hasn't changed. */
export const EMPTY_REPORT: PageReport = {
  isOff: false,
  wall: "none",
  skippableFields: 0,
  untickedBoxes: 0,
  onCheckout: false,
  signInButtons: 0,
  mostPrivate: null,
  secondLookFor: null,
};

/** What a wall reading says about the page, the most telling first. */
const WALLS_BY_WEIGHT: readonly PageReport["wall"][] = [
  "guest-put-first",
  "guest-already-first",
  "no-guest-found",
  "none",
];

/** One report for a page and the frames in it, such as a sign-in form kept in a frame. */
export function withFrameReports(own: PageReport, frames: Iterable<PageReport>): PageReport {
  if (own.isOff) return own;
  const reports = [own, ...frames].filter((report) => !report.isOff);
  const sum = (count: (report: PageReport) => number) =>
    reports.reduce((total, report) => total + count(report), 0);
  const withButtons = reports.filter((report) => report.signInButtons > 0);
  return {
    isOff: false,
    wall: WALLS_BY_WEIGHT.find((wall) => reports.some((report) => report.wall === wall)) ?? "none",
    skippableFields: sum((report) => report.skippableFields),
    untickedBoxes: sum((report) => report.untickedBoxes),
    onCheckout: reports.some((report) => report.onCheckout),
    signInButtons: sum((report) => report.signInButtons),
    mostPrivate: withButtons.length === 1 ? (withButtons[0]?.mostPrivate ?? null) : null,
    secondLookFor: own.secondLookFor,
  };
}

/** "1 field" or "2 fields". */
function counted(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The popup's one line about this page. */
export function reportLine(report: PageReport): string {
  if (report.isOff) return "Off on this site.";
  if (report.secondLookFor !== null) {
    return report.secondLookFor
      ? `What ${report.secondLookFor} asks for is shown at the top of the page.`
      : "What this sign-in asks for is shown at the top of the page.";
  }
  const parts: string[] = [];
  const guest = report.onCheckout ? "Guest checkout" : "Guest option";
  if (report.wall === "guest-put-first") parts.push(`${guest} put first.`);
  if (report.wall === "guest-already-first") parts.push(`${guest} is already first.`);
  if (report.signInButtons > 0) {
    const buttons = counted(report.signInButtons, "sign-in button", "sign-in buttons");
    parts.push(
      report.mostPrivate
        ? `${buttons} explained: ${report.mostPrivate} shares the least.`
        : `${buttons} explained.`,
    );
  }
  if (report.skippableFields > 0) {
    parts.push(`${counted(report.skippableFields, "field", "fields")} you can skip.`);
  }
  if (report.untickedBoxes > 0) {
    parts.push(`${counted(report.untickedBoxes, "sign-up box", "sign-up boxes")} unticked.`);
  }
  if (report.wall === "no-guest-found") {
    parts.push("This site asks you to sign in. No guest option was found on this page.");
  }
  return parts.length > 0 ? parts.join(" ") : "Nothing to do on this page.";
}

/** The toolbar badge: how many things Guest Pass changed on the page, or nothing. */
export function badgeText(report: PageReport): string {
  if (report.isOff) return "";
  const changes =
    (report.wall === "guest-put-first" ? 1 : 0) +
    report.signInButtons +
    report.skippableFields +
    report.untickedBoxes;
  return changes > 0 ? String(changes) : "";
}

/** Messages between the content script, the service worker and the popup. */
export type GuestPassMessage =
  | { readonly type: "guest-pass/report"; readonly report: PageReport }
  | {
      readonly type: "guest-pass/frame-report";
      readonly frameId: number;
      readonly report: PageReport;
    }
  /** From a page that has just started listening, passed on to its frames: say it again. */
  | { readonly type: "guest-pass/ask-frames" }
  | { readonly type: "guest-pass/get-report" };

/** Valid wall reading values on a `PageReport`. */
const VALID_WALLS: ReadonlySet<string> = new Set(WALLS_BY_WEIGHT);

/** Whether a value is a non-null plain object whose fields can be checked. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Whether a value is a non-negative finite integer count. */
function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Whether a value is a string or null. */
function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

/** Whether an unknown runtime value is a valid `PageReport`. */
export function isPageReport(value: unknown): value is PageReport {
  if (!isRecord(value)) return false;
  return (
    typeof value.isOff === "boolean" &&
    typeof value.wall === "string" &&
    VALID_WALLS.has(value.wall) &&
    isNonNegativeInteger(value.skippableFields) &&
    isNonNegativeInteger(value.untickedBoxes) &&
    typeof value.onCheckout === "boolean" &&
    isNonNegativeInteger(value.signInButtons) &&
    isNullableString(value.mostPrivate) &&
    isNullableString(value.secondLookFor)
  );
}

/** Whether an unknown runtime value is a valid `GuestPassMessage`. */
export function isGuestPassMessage(value: unknown): value is GuestPassMessage {
  if (!isRecord(value) || typeof value.type !== "string") return false;
  switch (value.type) {
    case "guest-pass/ask-frames":
    case "guest-pass/get-report":
      return true;
    case "guest-pass/report":
      return isPageReport(value.report);
    case "guest-pass/frame-report":
      return isNonNegativeInteger(value.frameId) && isPageReport(value.report);
    default:
      return false;
  }
}
