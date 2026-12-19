// @vitest-environment happy-dom
/**
 * The page readers against made-up pages in the markup of a large retailer's sign-in wall, an
 * overlay on a cart page, a Magento-style guest radio button, a Shopify-style and a
 * WooCommerce-style checkout, and the pages where Guest Pass must stay quiet.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  isSignUpBox,
  readSignInWall,
  readSkippableFields,
  readTickedSignUpBoxes,
} from "../src/checkout-page.ts";

/** Put a made-up page from `tests/pages/` into the test's document. */
function loadPage(fileName: string): Document {
  const html = readFileSync(join(import.meta.dirname, "pages", fileName), "utf8");
  document.documentElement.innerHTML = html.replace(/^<!doctype html>\s*/i, "");
  return document;
}

describe("readSignInWall", () => {
  it("finds a guest link hidden under the sign-in form and the create-account button", () => {
    const reading = readSignInWall(loadPage("retailer-sign-in.html"));
    expect(reading.kind).toBe("wall");
    if (reading.kind !== "wall") return;
    expect(reading.guestControl.id).toBe("guest");
    expect(reading.guestAlreadyFirst).toBe(false);
    expect(reading.firstSignInOption.id).toBe("password");
    expect(reading.cardAnchor.id).toBe("sign-in");
  });

  it("ignores the sign-in link in the page's header", () => {
    const reading = readSignInWall(loadPage("retailer-sign-in.html"));
    if (reading.kind !== "wall") throw new Error("expected a wall");
    expect(reading.firstSignInOption.closest("header")).toBeNull();
  });

  it("finds a guest button at the foot of a sign-in overlay, under Register and continue", () => {
    const reading = readSignInWall(loadPage("overlay-sign-in.html"));
    if (reading.kind !== "wall") throw new Error("expected a wall");
    expect(reading.guestControl.id).toBe("guest");
    expect(reading.firstSignInOption.textContent).toBe("Register and continue");
    expect(reading.guestAlreadyFirst).toBe(false);
  });

  it("finds a guest radio button beside a login form", () => {
    const reading = readSignInWall(loadPage("magento-radio.html"));
    if (reading.kind !== "wall") throw new Error("expected a wall");
    expect(reading.guestControl.id).toBe("method-guest");
    expect(reading.cardAnchor.className).toBe("col-left");
  });

  it("says when guest checkout is already first", () => {
    const reading = readSignInWall(loadPage("guest-first.html"));
    if (reading.kind !== "wall") throw new Error("expected a wall");
    expect(reading.guestAlreadyFirst).toBe(true);
  });

  it("says when a sign-in wall has no guest option", () => {
    expect(readSignInWall(loadPage("no-guest.html")).kind).toBe("wall-without-guest");
  });

  it("finds no wall on a checkout with only a returning-customer link", () => {
    expect(readSignInWall(loadPage("woo-checkout.html")).kind).toBe("none");
  });

  it("finds no wall on a checkout form", () => {
    expect(readSignInWall(loadPage("shopify-checkout.html")).kind).toBe("none");
  });

  it("ignores a guest option that is hidden", () => {
    const page = loadPage("retailer-sign-in.html");
    page.getElementById("guest")?.closest("p")?.setAttribute("hidden", "");
    expect(readSignInWall(page).kind).toBe("wall-without-guest");
  });
});

describe("readSkippableFields", () => {
  it("finds the phone, birthday, gender and how-did-you-hear fields a form doesn't mark required", () => {
    const fields = readSkippableFields(loadPage("woo-checkout.html"));
    expect(fields.map((field) => [field.field.id, field.kind])).toEqual([
      ["billing_phone", "phone"],
      ["billing_birthday", "birthday"],
      ["billing_gender", "gender"],
      ["order_heard", "heard"],
    ]);
    expect(fields.every((field) => field.tagPlace === "in-label")).toBe(true);
    expect(fields.some((field) => field.storeSaysOptionalVisibly)).toBe(false);
  });

  it("counts a phone field the store labels optional, without needing a tag", () => {
    const fields = readSkippableFields(loadPage("shopify-checkout.html"));
    expect(fields).toHaveLength(1);
    expect(fields[0]?.kind).toBe("phone");
    expect(fields[0]?.storeSaysOptionalVisibly).toBe(true);
  });

  it("says nothing when the form doesn't mark its required fields", () => {
    expect(readSkippableFields(loadPage("unmarked-form.html"))).toEqual([]);
  });

  it("never tags a field the store marks required", () => {
    const page = loadPage("woo-checkout.html");
    page.getElementById("billing_phone")?.setAttribute("required", "");
    const ids = readSkippableFields(page).map((field) => field.field.id);
    expect(ids).not.toContain("billing_phone");
  });
});

describe("sign-up boxes", () => {
  it("finds the ticked email, text, save-details and create-account boxes", () => {
    expect(readTickedSignUpBoxes(loadPage("shopify-checkout.html")).map((box) => box.id)).toEqual([
      "marketing",
      "sms",
      "save",
    ]);
    expect(readTickedSignUpBoxes(loadPage("woo-checkout.html")).map((box) => box.id)).toEqual([
      "createaccount",
    ]);
  });

  it("leaves billing-address and terms boxes alone, even when they mention offers", () => {
    const page = loadPage("shopify-checkout.html");
    for (const id of ["billing", "terms"]) {
      const box = page.getElementById(id);
      if (!(box instanceof HTMLInputElement)) throw new Error(`no #${id}`);
      expect(isSignUpBox(box)).toBe(false);
    }
  });

  it("ignores unticked boxes", () => {
    const page = loadPage("shopify-checkout.html");
    for (const box of page.querySelectorAll<HTMLInputElement>(`input[type="checkbox"]`)) {
      box.checked = false;
    }
    expect(readTickedSignUpBoxes(page)).toEqual([]);
  });
});
