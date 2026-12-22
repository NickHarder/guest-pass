// @vitest-environment happy-dom
/** Which changes to a page are worth reading it again for. */
import { describe, expect, it } from "vitest";

import { type Bearing, bearingOnReading } from "../src/page-changes.ts";

/** Make a change to a made-up page and say what the watcher makes of it. */
async function bearingAfter(
  html: string,
  change: (byId: (id: string) => HTMLElement) => void,
): Promise<Bearing> {
  document.body.innerHTML = html;
  const seen: MutationRecord[] = [];
  const watcher = new MutationObserver((records) => seen.push(...records));
  watcher.observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeOldValue: true,
  });
  change((id) => document.getElementById(id) as HTMLElement);
  seen.push(...watcher.takeRecords());
  await new Promise((resolve) => setTimeout(resolve));
  watcher.disconnect();
  expect(seen.length).toBeGreaterThan(0);
  return bearingOnReading(seen);
}

const PAGE = `<main><div id="wall" style="display:none;left:1px"><a href="/guest">Continue as guest</a></div></main>
  <aside><p id="clock">10</p></aside><form><p id="hint">Phone</p><input id="phone"></form>`;

describe("bearingOnReading", () => {
  it("ignores movement, fading and a clock's text", async () => {
    expect(
      await bearingAfter(PAGE, (byId) => {
        byId("wall").setAttribute("style", "display:none;left:2px;opacity:.5");
      }),
    ).toBe("none");
    expect(
      await bearingAfter(PAGE, (byId) => {
        byId("clock").textContent = "9";
      }),
    ).toBe("none");
    expect(await bearingAfter(PAGE, (byId) => byId("clock").classList.add("tick"))).toBe("none");
  });

  it("reads again when a wall is shown, a form's words change or a control arrives", async () => {
    expect(
      await bearingAfter(PAGE, (byId) => {
        byId("wall").setAttribute("style", "display:block;left:1px");
      }),
    ).toBe("sure");
    expect(
      await bearingAfter(PAGE, (byId) => {
        byId("hint").textContent = "Phone (required)";
      }),
    ).toBe("sure");
    expect(
      await bearingAfter(PAGE, (byId) => byId("clock").append(document.createElement("button"))),
    ).toBe("sure");
    expect(
      await bearingAfter(PAGE, (byId) =>
        byId("clock").append(document.createElement("shop-login")),
      ),
    ).toBe("sure");
    expect(await bearingAfter(PAGE, (byId) => byId("wall").remove())).toBe("sure");
  });

  it("is unsure about a class beside a control, which can show or hide it", async () => {
    expect(
      await bearingAfter(`<div><i id="toggle"></i><a href="/guest">Guest</a></div>`, (byId) =>
        byId("toggle").classList.add("open"),
      ),
    ).toBe("maybe");
  });

  it("ignores what Guest Pass draws", async () => {
    expect(
      await bearingAfter(PAGE, (byId) => {
        const card = document.createElement("guest-pass-card");
        card.setAttribute("data-guest-pass", "");
        byId("wall").before(card);
      }),
    ).toBe("none");
  });
});
