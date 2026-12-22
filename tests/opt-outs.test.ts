// @vitest-environment happy-dom
/**
 * The boxes and buttons Guest Pass must not get wrong: a ticked box that keeps you out of
 * something, a tick that is the shopper's own, a newsletter's own form, and a guest button that
 * would place the order.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  firstFieldOfGuestForm,
  isLikelyOwnTick,
  readSignInWall,
  readSignUpBoxes,
  readSkippableFields,
} from "../src/checkout-page.ts";
import { isGuestWords, isSignUpBoxWords, normalizeWords } from "../src/words.ts";

/** Put a piece of a made-up page into the test's document. */
function loadMain(html: string): Document {
  document.documentElement.innerHTML = `<body><main>${html}</main></body>`;
  return document;
}

/** The one element with this id. */
function byId(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`The test page has no #${id}.`);
  return element;
}

/** Whether a label's words are a sign-up Guest Pass unticks. */
const isUnticked = (label: string) => isSignUpBoxWords(normalizeWords(label));

afterEach(() => {
  vi.restoreAllMocks();
  history.replaceState(null, "", "/");
});

describe("boxes that keep you out", () => {
  it.each([
    "Do not create a customer account.",
    "Don't send me offers",
    "Please do not email me about special deals",
    "I do not wish to receive marketing emails",
    "I'd rather not get the newsletter",
    "No thanks, no newsletter for me",
    "Unsubscribe me from marketing emails",
    "Opt out of promotional emails",
    "Newsletter. I don't want to receive it.",
    "Kein Kundenkonto anlegen.",
    "Ich möchte keine Angebote erhalten",
    "Newsletter nicht abonnieren",
    "Je ne souhaite pas recevoir la newsletter",
    "Ne pas créer un compte",
    "No deseo recibir ofertas",
    "Non desidero ricevere la newsletter",
    "Ik wil geen nieuwsbrief ontvangen",
    "Não quero receber ofertas",
    "Nie chcę otrzymywać newslettera",
    "Jag vill inte ha nyhetsbrev",
    "Jeg vil ikke modtage nyhedsbrev",
  ])("leaves %s ticked", (label) => {
    expect(isUnticked(label)).toBe(false);
  });

  it.each([
    "Create a customer account.",
    "Open a free store account",
    "Email me offers. You can unsubscribe at any time.",
    "Sign up for our newsletter (you may opt out whenever you like)",
    "Don't miss our special offers",
    "Yes, please! Send me the newsletter. We do not share your address.",
    "Untick this box if you do not want to receive offers",
    "Send me deals and we never share my email",
    "Keine Angebote mehr verpassen: Newsletter abonnieren",
    "Ja, ich möchte den Newsletter erhalten! (Abmeldung jederzeit möglich, keine Kosten.)",
    "Ne manquez pas nos offres",
    "Quero receber ofertas no meu e-mail",
    "Mis geen aanbiedingen",
  ])("unticks %s", (label) => {
    expect(isUnticked(label)).toBe(true);
  });

  it.each([
    "Email me my tickets",
    "Text me when my package ships",
    "Send me an SMS when my parcel arrives",
    "Email me the invoice",
    "Text me updates about my appointment",
    "Email me when it is back in stock",
  ])("leaves %s ticked, because you need it", (label) => {
    expect(isUnticked(label)).toBe(false);
  });

  it("reads a label's lines apart, as PrestaShop writes its newsletter box", () => {
    const page = loadMain(`<form><input type="email"><label><input type="checkbox" checked>
      Sign up for our newsletter<br><em>You may unsubscribe at any moment.</em></label></form>`);
    expect(readSignUpBoxes(page)).toHaveLength(1);
  });

  it("reads the words of a drawn box from its second label, past the empty one", () => {
    const page = loadMain(`<form><input type="email"><input type="checkbox" id="news" checked>
      <label for="news"></label><label for="news">Subscribe to our newsletter</label></form>`);
    expect(readSignUpBoxes(page).map((box) => box.id)).toEqual(["news"]);
  });
});

describe("forms where a tick is what you came for", () => {
  const newsletter = `<form><input type="email">
    <label><input type="checkbox" id="weekly" checked> Weekly offers</label>
    <label><input type="checkbox" id="partners" checked> Offers from our partners</label>`;

  it("leaves a newsletter's own boxes ticked, but not its partners'", () => {
    const page = loadMain(`${newsletter}<button>Subscribe</button></form>`);
    expect(readSignUpBoxes(page).map((box) => box.id)).toEqual(["partners"]);
  });

  it("still unticks both on a form that makes an account", () => {
    const page = loadMain(`${newsletter}<input type="password"><button>Subscribe</button></form>`);
    expect(readSignUpBoxes(page)).toHaveLength(2);
  });

  it("reads Save as making the account on a registration page, and as your choices elsewhere", () => {
    const form = `<form><input type="email"><input type="password">
      <label><input type="checkbox" checked> Receive offers</label><button>Save</button></form>`;
    history.replaceState(null, "", "/en/registration");
    expect(readSignUpBoxes(loadMain(form))).toHaveLength(1);
    history.replaceState(null, "", "/en/identity");
    expect(readSignUpBoxes(loadMain(form))).toHaveLength(0);
  });
});

describe("a tick that is the shopper's own", () => {
  /** A form with an email address already in it, or not, and a ticked box. */
  const formWith = (email: string) =>
    loadMain(`<form><input type="email" value="${email}">
      <label><input type="checkbox" id="box" checked> Send me offers</label></form>`);
  const box = () => byId("box") as HTMLInputElement;

  /** Say which page the shopper came from. */
  const cameFrom = (address: string) =>
    vi.spyOn(document, "referrer", "get").mockReturnValue(address);

  it("is one on a form the store sent back filled in", () => {
    formWith("a@shop.example");
    cameFrom(`${location.origin}${location.pathname}`);
    expect(isLikelyOwnTick(box())).toBe(true);
  });

  it("isn't one on the next step of a checkout at the same address, or a first visit", () => {
    formWith("");
    cameFrom(`${location.origin}${location.pathname}`);
    expect(isLikelyOwnTick(box())).toBe(false);
    formWith("a@shop.example");
    cameFrom("https://search.example/");
    expect(isLikelyOwnTick(box())).toBe(false);
  });

  it("is one when Chrome put it back after going back to the page", () => {
    loadMain(`<form><input type="email"><label><input type="checkbox" id="box"> Offers</label>`);
    box().checked = true;
    vi.spyOn(performance, "getEntriesByType").mockReturnValue([
      { type: "back_forward" } as unknown as PerformanceEntry,
    ]);
    expect(isLikelyOwnTick(box())).toBe(true);
  });
});

describe("guest options", () => {
  it("goes to the form, not its button, when the guest button sends a whole form", () => {
    loadMain(`<form><input id="email" type="email"><input name="street"><input name="city">
      <button id="order">Place order as guest</button></form>
      <form><input type="email"><button id="go">Continue as guest</button></form>
      <a id="link" href="/guest">Continue as guest</a>`);
    expect(firstFieldOfGuestForm(byId("order"))?.id).toBe("email");
    expect(firstFieldOfGuestForm(byId("go"))).toBeNull();
    expect(firstFieldOfGuestForm(byId("link"))).toBeNull();
  });

  it("doesn't call putting off a new password going on without an account", () => {
    const wall = (field: string) =>
      readSignInWall(
        loadMain(`<form>${field}<input type="password"><button>Save</button></form>
          <button>Not now</button>`),
      ).kind;
    expect(wall("")).toBe("wall-without-guest");
    expect(wall(`<input type="email">`)).toBe("wall");
  });

  it.each(["Gast uitchecken", "Zamówienie gościa", "Pago de invitados", "Check-out ospite"])(
    "knows %s",
    (shown) => {
      expect(isGuestWords(normalizeWords(shown))).toBe(true);
    },
  );
});

describe("Optional tags", () => {
  it("adds none where the store says Optional on the field's other side", () => {
    const birthday = (after: string) =>
      readSkippableFields(
        loadMain(`<form><input required aria-label="Name"><input required aria-label="Email">
          <div><label for="b">Birthdate</label><div><input id="b" name="birthday"></div>${after}</div></form>`),
      )[0]?.storeSaysOptionalVisibly;
    expect(birthday("<div>Optional</div>")).toBe(true);
    expect(birthday("")).toBe(false);
  });
});
