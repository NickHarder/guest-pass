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
  | { readonly type: "guest-pass/get-report" }
  | { readonly type: "guest-pass/settings-changed" };
