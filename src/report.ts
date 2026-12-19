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
}

/** A report for a page Guest Pass hasn't changed. */
export const EMPTY_REPORT: PageReport = {
  isOff: false,
  wall: "none",
  skippableFields: 0,
  untickedBoxes: 0,
};

/** "1 field" or "2 fields". */
function counted(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** The popup's one line about this page. */
export function reportLine(report: PageReport): string {
  if (report.isOff) return "Off on this site.";
  if (report.wall === "no-guest-found") {
    return "This store asks you to sign in. No guest option was found on this page.";
  }
  const parts: string[] = [];
  if (report.wall === "guest-put-first") parts.push("Guest checkout put first.");
  if (report.wall === "guest-already-first") parts.push("Guest checkout is already first.");
  if (report.skippableFields > 0) {
    parts.push(`${counted(report.skippableFields, "field", "fields")} you can skip.`);
  }
  if (report.untickedBoxes > 0) {
    parts.push(`${counted(report.untickedBoxes, "sign-up box", "sign-up boxes")} unticked.`);
  }
  return parts.length > 0 ? parts.join(" ") : "Nothing to do on this page.";
}

/** The toolbar badge: how many things Guest Pass changed on the page, or nothing. */
export function badgeText(report: PageReport): string {
  if (report.isOff) return "";
  const changes =
    (report.wall === "guest-put-first" ? 1 : 0) + report.skippableFields + report.untickedBoxes;
  return changes > 0 ? String(changes) : "";
}

/** Messages between the content script, the service worker and the popup. */
export type GuestPassMessage =
  | { readonly type: "guest-pass/report"; readonly report: PageReport }
  | { readonly type: "guest-pass/get-report" }
  | { readonly type: "guest-pass/settings-changed" };
