/**
 * The parts of a page a reader has to look through one by one: the document, and the shadow root
 * of every web component in it. A selector or `closest` never crosses from one to the next.
 */
import { OWN_ELEMENT_ATTRIBUTE } from "./page-layout.ts";

/** A document, or a web component's own tree. */
export type PageRoot = Document | ShadowRoot;

/** A web component's shadow root, a closed one too where Chrome lets a content script see it. */
function shadowRootOf(element: HTMLElement): ShadowRoot | null {
  if (typeof chrome !== "undefined" && chrome.dom?.openOrClosedShadowRoot) {
    return chrome.dom.openOrClosedShadowRoot(element);
  }
  return element.shadowRoot;
}

/** Every element with a hyphen in its name, by a path the browser follows without help from script. */
function hyphenatedIn(document: Document): HTMLElement[] {
  const found = document.evaluate(
    "//*[contains(name(), '-')]",
    document,
    null,
    XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
  );
  return Array.from(
    { length: found.snapshotLength },
    (_, index) => found.snapshotItem(index) as HTMLElement,
  );
}

/**
 * The web components directly in a root: only a custom element's name has a hyphen in it. A whole
 * document can hold tens of thousands of elements, so it is searched the quick way, which doesn't
 * work inside a shadow root.
 */
export function webComponentsIn(root: PageRoot | Element): HTMLElement[] {
  const hyphenated =
    root instanceof Document && "evaluate" in root
      ? hyphenatedIn(root)
      : [...root.querySelectorAll<HTMLElement>("*")].filter((element) =>
          element.localName.includes("-"),
        );
  return hyphenated.filter((element) => !element.hasAttribute(OWN_ELEMENT_ATTRIBUTE));
}

/** The document and every shadow root in it, outermost first; never Guest Pass's own. */
export function readPageRoots(document: Document): PageRoot[] {
  const roots: PageRoot[] = [document];
  for (const root of roots) {
    for (const component of webComponentsIn(root)) {
      const shadow = shadowRootOf(component);
      if (shadow) roots.push(shadow);
    }
  }
  return roots;
}
