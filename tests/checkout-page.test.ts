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
  readSignUpBoxes,
  readSkippableFields,
} from "../src/checkout-page.ts";

/** Put a made-up page from `tests/pages/` into the test's document. */
function loadPage(fileName: string): Document {
  const html = readFileSync(join(import.meta.dirname, "pages", fileName), "utf8");
  document.documentElement.innerHTML = html.replace(/^<!doctype html>\s*/i, "");
  return document;
}

/** The ids of the ticked sign-up boxes on a page. */
function tickedSignUpBoxIds(page: Document): string[] {
  return readSignUpBoxes(page)
    .filter((box) => box.checked)
    .map((box) => box.id);
}

/** Put a piece of a made-up page into the test's document. */
function loadMain(html: string): Document {
  document.documentElement.innerHTML = `<body><main>${html}</main></body>`;
  return document;
}

/** A sign-in form, for walls that need one. */
const SIGN_IN_FORM = `<form id="login"><input type="email"><input id="pw" type="password"><button>Sign in</button></form>`;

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

  it("needs no card once the guest choice is made, as OpenCart's register form offers it", () => {
    const form = (checked: string) =>
      readSignInWall(
        loadMain(`<form><input type="radio" name="account" id="register"><label for="register">Register Account</label>
          <input type="radio" name="account" id="guest" ${checked}><label for="guest">Guest Checkout</label></form>`),
      );
    expect(form("")).toMatchObject({ kind: "wall", guestAlreadyFirst: false });
    expect(form("checked")).toMatchObject({ kind: "wall", guestAlreadyFirst: true });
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

  it("knows the many ways a site words its guest option", () => {
    for (const words of [
      "Check out now as a guest",
      "Checkout without registering",
      "Continue without creating an account",
      "Order without an account",
      "No thanks, continue as guest",
      "Sign in as guest",
      "Skip login",
      "Book as guest",
      "Watch without an account",
    ]) {
      const reading = readSignInWall(
        loadMain(`${SIGN_IN_FORM}<button id="guest">${words}</button>`),
      );
      expect(reading.kind, words).toBe("wall");
    }
  });

  it("doesn't take help pages, order lookups or Guest Posts for a guest option", () => {
    for (const words of [
      "How do I check out as a guest?",
      "Track a guest checkout order",
      "About guest checkout",
      "Guest",
      "Guest posts",
    ]) {
      const reading = readSignInWall(loadMain(`${SIGN_IN_FORM}<a href="/help">${words}</a>`));
      expect(reading.kind, words).toBe("wall-without-guest");
    }
  });

  it("takes Skip for now as a way past a sign-in, not past a newsletter or a tour", () => {
    const skip = `<button id="skip">Skip for now</button>`;
    expect(readSignInWall(loadMain(`${SIGN_IN_FORM}${skip}`)).kind).toBe("wall");
    expect(readSignInWall(loadMain(`<button>Sign up for tips</button>${skip}`)).kind).toBe("none");
  });

  it("doesn't pair a guest option on the page with a sign-in in an overlay", () => {
    const page = loadMain(
      `<div role="dialog">${SIGN_IN_FORM}</div><button>Continue as guest</button>`,
    );
    expect(readSignInWall(page).kind).toBe("none");
  });

  it("reads a sign-in overlay kept inside the page's header", () => {
    document.documentElement.innerHTML = `<body><header><a href="/login">Log in</a>
      <div role="dialog">${SIGN_IN_FORM}<button id="guest">Continue as guest</button></div></header></body>`;
    const reading = readSignInWall(document);
    if (reading.kind !== "wall") throw new Error("expected a wall");
    expect(reading.firstSignInOption.id).toBe("pw");
  });

  it("puts the card above a row of columns, not inside it", () => {
    const page = loadMain(
      `<div id="columns" style="display:flex"><div>${SIGN_IN_FORM}</div><div><button>Continue as guest</button></div></div>`,
    );
    const reading = readSignInWall(page);
    if (reading.kind !== "wall") throw new Error("expected a wall");
    expect(reading.cardAnchor.id).toBe("columns");
  });

  it("ignores a guest option that can't be pressed", () => {
    const page = loadMain(`${SIGN_IN_FORM}<button disabled>Continue as guest</button>`);
    expect(readSignInWall(page).kind).toBe("wall-without-guest");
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

describe("fields that are required without saying so in markup", () => {
  /** A form that marks two fields required, then the row under test. */
  const formWith = (row: string, before = "") =>
    loadMain(`<form>${before}<p><label for="a">Name *</label><input id="a"></p>
      <p><label for="b">Address *</label><input id="b"></p>${row}</form>`);
  /** The ids tagged in such a form. */
  const taggedIn = (row: string, before = "") =>
    readSkippableFields(formWith(row, before)).map((field) => field.field.id);

  it("tags a plain unmarked phone field, the case the others are compared with", () => {
    expect(taggedIn(`<p><label for="p">Phone</label><input id="p"></p>`)).toEqual(["p"]);
  });

  it("says nothing when a class, a star beside the label or an error says required", () => {
    for (const row of [
      `<p class="form-row validate-required"><label for="p">Phone</label><input id="p"></p>`,
      `<p><label for="p" class="required">Phone</label><input id="p"></p>`,
      `<p><label for="p">Phone</label><span>*</span><input id="p"></p>`,
      `<p><label for="p">Phone</label><input id="p" aria-invalid="true"></p>`,
      `<p><label for="p">Phone</label><input id="p" aria-describedby="e"><i id="e">Phone is required</i></p>`,
    ]) {
      expect(taggedIn(row), row).toEqual([]);
    }
  });

  it("says nothing when the form says all fields are required", () => {
    const row = `<p><label for="p">Phone</label><input id="p"></p>`;
    expect(taggedIn(row, "<p>All fields are required.</p>")).toEqual([]);
  });

  it("leaves alone a sign-in name, a dialling code, and a title that is a headline", () => {
    for (const row of [
      `<p><label for="p">Email or mobile number</label><input id="p"></p>`,
      `<p><label for="p">Country code</label><select id="p" name="phone_code"></select></p>`,
      `<p><label for="p">Title</label><input id="p"></p>`,
    ]) {
      expect(taggedIn(row), row).toEqual([]);
    }
    expect(taggedIn(`<p><label for="p">Title</label><select id="p"></select></p>`)).toEqual(["p"]);
  });

  it("believes the required attribute over the word optional", () => {
    expect(
      taggedIn(`<p><label for="p">Phone (optional)</label><input id="p" required></p>`),
    ).toEqual([]);
  });
});

describe("sign-up boxes", () => {
  it("knows a rewards program, text alerts and a saved card, and leaves order texts", () => {
    const words = [
      "Join our rewards program",
      "Sign up for text alerts",
      "Save this card for future purchases",
      "I want to receive SMS notifications for my order",
    ];
    const boxes = words.map(
      (label, index) => `<label><input type="checkbox" id="box${index}" checked> ${label}</label>`,
    );
    const page = loadMain(`<form><input type="email">${boxes.join("")}</form>`);
    expect(tickedSignUpBoxIds(page)).toEqual(["box0", "box1", "box2"]);
  });

  it("leaves alone a search filter, a settings page and a contact form's copy", () => {
    const offers = `<label><input type="checkbox" id="x" checked> Special offers</label>`;
    expect(tickedSignUpBoxIds(loadMain(`<form>${offers}</form>`))).toEqual([]);
    expect(
      tickedSignUpBoxIds(
        loadMain(`<form><input type="email">${offers}<button>Save changes</button></form>`),
      ),
    ).toEqual([]);
    for (const words of ["Send me a copy of this message", "Text me delivery updates"]) {
      expect(
        tickedSignUpBoxIds(
          loadMain(
            `<form><input type="email"><label><input type="checkbox" checked> ${words}</label></form>`,
          ),
        ),
        words,
      ).toEqual([]);
    }
  });

  it("finds a box that agrees to receive marketing, and leaves one that agrees to terms", () => {
    const boxes = `<label><input type="checkbox" id="yes" checked> I agree to receive marketing emails</label>
      <label><input type="checkbox" id="no" checked> I agree to the terms and to receive offers</label>`;
    expect(tickedSignUpBoxIds(loadMain(`<form><input type="email">${boxes}</form>`))).toEqual([
      "yes",
    ]);
  });

  it("finds the ticked email, text, save-details and create-account boxes", () => {
    expect(tickedSignUpBoxIds(loadPage("shopify-checkout.html"))).toEqual([
      "marketing",
      "sms",
      "save",
    ]);
    expect(tickedSignUpBoxIds(loadPage("woo-checkout.html"))).toEqual(["createaccount"]);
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
    expect(tickedSignUpBoxIds(page)).toEqual([]);
  });
});
