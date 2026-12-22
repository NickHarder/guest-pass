/**
 * Which changes to a page can change what Guest Pass reads. A page that animates or counts down
 * changes many times a second; nearly all of it moves something or rewrites plain text, and
 * reading the page again for that is wasted work.
 */
import { OWN_ELEMENT_ATTRIBUTE } from "./page-layout.ts";
import { webComponentsIn } from "./page-roots.ts";

/** What Guest Pass reads, or draws. */
const READ_SELECTOR = `a[href], button, input, select, textarea, label, iframe, [role="button"], [role="link"], [role="radio"], [role="tab"], [role="dialog"], [${OWN_ELEMENT_ATTRIBUTE}]`;

/** The same, and the styles that can show or hide it. */
const ADDED_SELECTOR = `${READ_SELECTOR}, style, link[rel~="stylesheet"]`;

/** Where words and marks are read: a control's own, a label's, and everything in a form. */
const READ_WITHIN = `a, button, label, form, dialog, [role="button"], [role="link"], [role="radio"], [role="tab"], [role="dialog"]`;

/** The inline styles that show, hide or lay out what is inside; moving and fading don't. */
const LAYOUT_STYLES =
  /(?:^|;)\s*(?:display|visibility|content-visibility|position|flex[\w-]*|grid[\w-]*)\s*:[^;]*/gi;

/** The part of a style attribute that matters to reading. */
function layoutStyles(style: string | null): string {
  return (style?.match(LAYOUT_STYLES) ?? []).join("");
}

/** Whether an attribute really changed, in a way that can matter. */
function isRealChange(record: MutationRecord, target: Element): boolean {
  const now = target.getAttribute(record.attributeName ?? "");
  if (now === record.oldValue) return false;
  return record.attributeName !== "style" || layoutStyles(now) !== layoutStyles(record.oldValue);
}

/** Whether an added or removed node holds anything Guest Pass reads. */
function holdsReadable(node: Node): boolean {
  if (!(node instanceof Element)) return false;
  if (node.matches(ADDED_SELECTOR) || node.localName.includes("-")) return true;
  return node.querySelector(ADDED_SELECTOR) !== null || webComponentsIn(node).length > 0;
}

/** Whether a node is one of Guest Pass's own pieces. */
function isOwnPiece(node: Node): boolean {
  return node instanceof Element && node.hasAttribute(OWN_ELEMENT_ATTRIBUTE);
}

/** How likely a change is to change what Guest Pass reads. */
export type Bearing = "none" | "maybe" | "sure";

/** How likely one change to the page is to change what Guest Pass reads on it. */
function bearingOf(record: MutationRecord): Bearing {
  const target = record.target;
  if (record.type === "attributes") {
    if (!(target instanceof Element) || !isRealChange(record, target)) return "none";
    if (target.closest(READ_WITHIN) || target.querySelector(READ_SELECTOR)) return "sure";
    // A class on one element can show the one beside it, as a menu button does.
    return target.parentElement?.querySelector(READ_SELECTOR) ? "maybe" : "none";
  }
  const nodes = [...record.addedNodes, ...record.removedNodes];
  if (nodes.length > 0 && nodes.every(isOwnPiece)) return "none";
  if (target instanceof Element && target.closest(READ_WITHIN)) return "sure";
  return nodes.some(holdsReadable) ? "sure" : "none";
}

/** How likely a batch of changes is to change what Guest Pass reads: as likely as its likeliest. */
export function bearingOnReading(records: readonly MutationRecord[]): Bearing {
  let likeliest: Bearing = "none";
  for (const record of records) {
    const bearing = bearingOf(record);
    if (bearing === "sure") return "sure";
    if (bearing === "maybe") likeliest = "maybe";
  }
  return likeliest;
}
