/**
 * Where things sit on a page: whether an element is on screen, which part of the page it belongs
 * to, and the place above it where a full-width piece fits. Shared by the page readers.
 */

/** The attribute on every element Guest Pass adds, so its own work is never read as the page's. */
export const OWN_ELEMENT_ATTRIBUTE = "data-guest-pass";

/** An overlay: what is inside it belongs together, and nothing outside it does. */
const DIALOG_SELECTOR = `dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"]`;

/** Whether an element, or one of its ancestors, is hidden from the shopper. */
export function isHidden(element: Element): boolean {
  if (element.closest(`[hidden], [aria-hidden="true"], [inert]`)) return true;
  if (element instanceof HTMLInputElement && element.type === "hidden") return true;
  return !element.checkVisibility({ visibilityProperty: true });
}

/** Whether an element is Guest Pass's own, or inside it. */
export function isOwnElement(element: Element): boolean {
  return element.closest(`[${OWN_ELEMENT_ATTRIBUTE}]`) !== null;
}

/** The overlay an element is in, if any. */
export function dialogOf(element: Element): Element | null {
  return element.closest(DIALOG_SELECTOR);
}

/**
 * Whether an element is in the page's header, navigation or footer, where sign-in links live on
 * every page. A sign-in overlay kept inside the header is not part of it.
 */
export function isInPageChrome(element: Element): boolean {
  const chrome = element.closest(
    `header, nav, footer, [role="banner"], [role="navigation"], [role="contentinfo"]`,
  );
  if (!chrome) return false;
  const dialog = dialogOf(element);
  return !(dialog && chrome.contains(dialog));
}

/** Whether `first` comes before `second` in the page. */
export function comesBefore(first: Node, second: Node): boolean {
  return (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
}

/** The nearest element that holds both. */
export function commonAncestor(first: Element, second: Element): Element {
  let ancestor: Element | null = first;
  while (ancestor && !ancestor.contains(second)) ancestor = ancestor.parentElement;
  return ancestor ?? first.ownerDocument.body;
}

/** The child of `ancestor` that holds `descendant` (or is it). */
export function childHolding(ancestor: Element, descendant: Element): HTMLElement {
  let node: Element = descendant;
  while (node.parentElement && node.parentElement !== ancestor) node = node.parentElement;
  return node as HTMLElement;
}

/** Elements that may only hold their own kind of child, or that are themselves a control. */
const NO_ROOM_INSIDE = new Set(["UL", "OL", "DL", "TABLE", "TBODY", "TR", "LABEL", "A", "BUTTON"]);

/** Whether an element lays its children out side by side, so a piece put among them is squeezed. */
function laysOutInColumns(element: Element): boolean {
  if (NO_ROOM_INSIDE.has(element.tagName)) return true;
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!style) return false;
  if (style.display.endsWith("flex")) return !style.flexDirection.startsWith("column");
  if (style.display.endsWith("grid")) return style.gridTemplateColumns.trim().includes(" ");
  return style.display.startsWith("table");
}

/**
 * The element a full-width piece goes directly before: `anchor`, or the nearest ancestor that isn't
 * one of several columns. Never leaves the overlay or the page's body.
 */
export function anchorWithRoom(anchor: HTMLElement): HTMLElement {
  let place: HTMLElement = anchor;
  for (;;) {
    const parent: HTMLElement | null = place.parentElement;
    if (!parent) return anchor;
    if (!laysOutInColumns(parent)) return place;
    if (parent.tagName === "BODY" || parent.matches(DIALOG_SELECTOR)) return anchor;
    place = parent;
  }
}
