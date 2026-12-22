// @vitest-environment happy-dom
/**
 * The nine languages besides English: the wording of stores' own software and of providers'
 * buttons must be read, and the near misses that would draw or untick something wrongly must not.
 */
import { describe, expect, it } from "vitest";

import {
  personalFieldKind,
  readSignInWall,
  readSignUpBoxes,
  readSkippableFields,
  storeSaysOptional,
  storeSaysRequired,
} from "../src/checkout-page.ts";
import { readSignInButtons } from "../src/sign-in-buttons.ts";
import {
  isGuestWords,
  isSignInWords,
  isSignUpBoxWords,
  isSkipWords,
  mayBeAboutSigningIn,
  normalizeWords,
} from "../src/words.ts";

/** Put a piece of a made-up page into the test's document. */
function loadMain(html: string): Document {
  document.documentElement.innerHTML = `<body><main>${html}</main></body>`;
  return document;
}

describe("guest options", () => {
  it.each([
    ["de", "Als Gast bestellen"],
    ["de", "Weiter als Gast Einkaufen"],
    ["de", "Ohne Registrierung bestellen"],
    ["de", "Ich bin ein Neukunde und möchte als Gast bestellen"],
    ["de", "Weiter ohne Kundenkonto"],
    ["de", "Gastbestellung"],
    ["fr", "Passer la commande en tant qu’invité"],
    ["fr", "Commande en tant qu'invité"],
    ["fr", "Continuer sans créer de compte"],
    ["fr", "Je suis nouveau client et je veux payer en tant qu'invité"],
    ["es", "Pago como invitado"],
    ["es", "Continuar como visitante"],
    ["es", "Soy un cliente nuevo y quiero comprar sin registrarme"],
    ["es", "Comprar sin cuenta"],
    ["it", "Checkout come Ospite"],
    ["it", "Continua senza registrazione"],
    ["it", "Sono un nuovo cliente e voglio andare alla cassa come ospite"],
    ["nl", "Afrekenen als gast"],
    ["nl", "Verder zonder account"],
    ["nl", "Ik ben een nieuwe gebruiker en ik wil als gast afrekenen"],
    ["pt", "Comprar como Visitante"],
    ["pt", "Finalizar compra sem cadastro"],
    ["pt", "Continuar como convidado"],
    ["pl", "Kontynuuj jako gość"],
    ["pl", "Złożenie zamówienia jako gość"],
    ["pl", "Zakupy bez rejestracji"],
    ["sv", "Fortsätt som gäst"],
    ["sv", "Gå till kassan som gäst"],
    ["sv", "Handla utan att skapa konto"],
    ["da", "Gå til kassen som gæst"],
    ["da", "Fortsæt uden konto"],
    ["da", "Jeg er ny kunde og ønsker at betale som gæst"],
  ])("knows a guest option in %s: %s", (_language, shown) => {
    expect(mayBeAboutSigningIn(shown)).toBe(true);
    expect(isGuestWords(normalizeWords(shown))).toBe(true);
  });

  it.each([
    ["de", "Bestellung als Gast verfolgen"],
    ["de", "Wie kann ich als Gast bestellen?"],
    ["de", "Ohne Zustimmung fortfahren"],
    ["de", "Kauf auf Rechnung"],
    ["fr", "Continuer sans accepter"],
    ["fr", "Suivre une commande passée en tant qu'invité"],
    ["fr", "Comment commander sans compte ?"],
    ["es", "Continuar sin aceptar"],
    ["es", "Seguimiento de pedido como invitado"],
    ["it", "Continua senza accettare"],
    ["it", "Traccia un ordine come ospite"],
    ["nl", "Doorgaan zonder accepteren"],
    ["nl", "Volg je bestelling als gast"],
    ["pt", "Continuar sem aceitar"],
    ["pl", "Kontynuuj bez akceptacji"],
    ["pl", "Status zamówienia jako gość"],
    ["sv", "Fortsätt utan att acceptera"],
    ["da", "Fortsæt uden at acceptere"],
    ["da", "Find ordre købt som gæst"],
  ])("leaves alone in %s: %s", (_language, shown) => {
    expect(isGuestWords(normalizeWords(shown))).toBe(false);
  });

  it.each(["Überspringen", "Plus tard", "Ahora no", "Salta", "Niet nu", "Agora não", "Pomiń"])(
    "knows %s as a skip",
    (shown) => {
      expect(mayBeAboutSigningIn(shown)).toBe(true);
      expect(isSkipWords(normalizeWords(shown))).toBe(true);
    },
  );

  it.each([
    "Anmelden",
    "Einloggen",
    "Konto erstellen",
    "Se connecter",
    "S’inscrire",
    "Créer un compte",
    "Iniciar sesión",
    "Crear una nueva cuenta",
    "Accedi",
    "Registrati",
    "Inloggen",
    "Aanmelden",
    "Iniciar sessão",
    "Cadastre-se",
    "Zaloguj się",
    "Utwórz nowe konto",
    "Logga in",
    "Skapa nytt konto",
    "Log ind",
    "Opret en ny konto",
  ])("knows %s as signing in", (shown) => {
    expect(mayBeAboutSigningIn(shown)).toBe(true);
    expect(isSignInWords(normalizeWords(shown))).toBe(true);
  });

  it("reads a German wall whose guest link is at the bottom, and a French guest radio button", () => {
    const german = readSignInWall(
      loadMain(`<div id="wall"><h1>Zur Kasse</h1><form id="login"><input type="email"><input type="password">
        <button>Anmelden</button></form><a href="/neu">Konto erstellen</a><a id="guest" href="/gast">Als Gast bestellen</a></div>`),
    );
    expect(german.kind === "wall" && german.guestControl.id).toBe("guest");
    expect(german.kind === "wall" && german.guestAlreadyFirst).toBe(false);
    const french = readSignInWall(
      loadMain(`<form><input type="password"><input type="radio" id="register"><label for="register">Créer un compte</label>
        <input type="radio" id="guest"><label for="guest">Commande en tant qu'invité</label></form>`),
    );
    expect(french.kind === "wall" && french.guestControl.id).toBe("guest");
  });
});

describe("sign-in buttons", () => {
  it.each([
    ["Mit Google anmelden", "google"],
    ["Über Google anmelden", "google"],
    ["Weiter mit Apple", "apple"],
    ["Mit deinem Facebook-Konto anmelden", "facebook"],
    ["Registrieren mit Google", "google"],
    ["Se connecter avec Google", "google"],
    ["Continuer avec Apple", "apple"],
    ["S’inscrire avec Facebook", "facebook"],
    ["Iniciar sesión con Google", "google"],
    ["Continuar con Apple", "apple"],
    ["Accedi con Google", "google"],
    ["Continua con Facebook", "facebook"],
    ["Doorgaan met Google", "google"],
    ["Met Apple inloggen", "apple"],
    ["Ga verder met Facebook", "facebook"],
    ["Fazer login com o Google", "google"],
    ["Continuar com a Apple", "apple"],
    ["Zaloguj się przez Google", "google"],
    ["Kontynuuj z Apple", "apple"],
    ["Logga in med Google", "google"],
    ["Fortsätt med Apple", "apple"],
    ["Log ind med Google", "google"],
    ["Fortsæt med Facebook", "facebook"],
  ])("reads %s", (shown, provider) => {
    const found = readSignInButtons(loadMain(`<button>${shown}</button>`));
    expect(found?.buttons.map((button) => button.sharing.provider)).toEqual([provider]);
  });

  it.each([
    "Mit Google Pay bezahlen",
    "Weiter mit Apple Music",
    "Bei Google Play herunterladen",
    "Payer avec Google Pay",
    "Partager avec Facebook",
    "Pagar con Apple Pay",
    "Udostępnij przez Facebook",
  ])("stays quiet on %s", (shown) => {
    expect(readSignInButtons(loadMain(`<button>${shown}</button>`))).toBeNull();
  });
});

describe("sign-up boxes", () => {
  it.each([
    "Newsletter abonnieren",
    "Ja, ich möchte Angebote per E-Mail erhalten",
    "Kundenkonto erstellen",
    "Meine Daten für den nächsten Einkauf speichern",
    "Je souhaite m'abonner à la newsletter Larkspur.",
    "Créer un compte",
    "J'accepte de recevoir des offres",
    "Quiero recibir ofertas y novedades",
    "Guardar mis datos para la próxima compra",
    "Desidero ricevere offerte e promozioni",
    "Ik wil de nieuwsbrief ontvangen",
    "Quero receber ofertas e novidades",
    "Chcę otrzymywać newsletter",
    "Ja, skicka mig nyhetsbrev",
    "Ja tak, jeg vil gerne modtage nyhedsbrevet",
  ])("knows %s", (shown) => {
    expect(isSignUpBoxWords(normalizeWords(shown))).toBe(true);
  });

  it.each([
    "Ich habe die AGB und die Datenschutzerklärung gelesen",
    "Rechnungsadresse entspricht Lieferadresse",
    "Ich stimme den Angeboten zu",
    "J'accepte les conditions générales de vente",
    "L'adresse de facturation est identique",
    "J'ai plus de 18 ans",
    "Acepto los términos y condiciones",
    "Usar la misma dirección de envío",
    "Accetto i termini e le condizioni",
    "Ik ga akkoord met de algemene voorwaarden",
    "Factuuradres is hetzelfde",
    "Aceito os termos de serviço",
    "Akceptuję regulamin",
    "Jag godkänner villkoren",
    "Jeg accepterer handelsbetingelserne",
    "Angemeldet bleiben",
  ])("leaves alone: %s", (shown) => {
    expect(isSignUpBoxWords(normalizeWords(shown))).toBe(false);
  });

  it("leaves a German settings page's own choices ticked", () => {
    const form = (button: string) =>
      loadMain(`<form><input type="email"><input type="checkbox" id="box" checked>
        <label for="box">Newsletter erhalten</label><button>${button}</button></form>`);
    expect(readSignUpBoxes(form("Einstellungen speichern"))).toHaveLength(0);
    expect(readSignUpBoxes(form("Weiter zur Zahlung"))).toHaveLength(1);
  });
});

describe("personal fields", () => {
  /** The kind of a field with this label. */
  const kindOf = (label: string, tag = "input") => {
    const field = loadMain(`<label for="f">${label}</label><${tag} id="f"></${tag}>`);
    return personalFieldKind(field.getElementById("f") as Element);
  };

  it.each([
    ["Telefonnummer", "phone"],
    ["Handy", "phone"],
    ["Numéro de téléphone", "phone"],
    ["Teléfono móvil", "phone"],
    ["Cellulare", "phone"],
    ["Telefoonnummer", "phone"],
    ["Telemóvel", "phone"],
    ["Numer telefonu", "phone"],
    ["Geburtsdatum", "birthday"],
    ["Date de naissance", "birthday"],
    ["Fecha de nacimiento", "birthday"],
    ["Data di nascita", "birthday"],
    ["Geboortedatum", "birthday"],
    ["Data urodzenia", "birthday"],
    ["Födelsedatum", "birthday"],
    ["Fødselsdato", "birthday"],
    ["Geschlecht", "gender"],
    ["Płeć", "gender"],
    ["Wie haben Sie von uns erfahren?", "heard"],
  ])("knows %s as %s", (label, kind) => {
    expect(kindOf(label)).toBe(kind);
  });

  it("knows a title only as a list, and leaves sign-in names and countries alone", () => {
    expect(kindOf("Anrede", "select")).toBe("title");
    expect(kindOf("Civilité", "select")).toBe("title");
    expect(kindOf("Titel")).toBeNull();
    expect(kindOf("E-Mail oder Telefonnummer")).toBeNull();
    expect(kindOf("Land")).toBeNull();
  });

  it.each([
    ["Telefon (Pflichtfeld)", true, false],
    ["Telefon (optional)", false, true],
    ["Téléphone (obligatoire)", true, false],
    ["Téléphone (facultatif)", false, true],
    ["Teléfono (no obligatorio)", false, true],
    ["Telefoon (niet verplicht)", false, true],
    ["Telefon (wymagane)", true, false],
    ["Telefon (nieobowiązkowe)", false, true],
    ["Telefon (krävs)", true, false],
    ["Telefon (valgfrit)", false, true],
  ])("reads the store's own word in %s", (label, isRequired, isOptional) => {
    const field = loadMain(`<label for="f">${label}</label><input id="f">`).getElementById(
      "f",
    ) as Element;
    expect(storeSaysRequired(field)).toBe(isRequired);
    expect(storeSaysOptional(field)).toBe(isOptional);
  });

  it("says nothing when a form says all its fields are required", () => {
    const form = (note: string) =>
      readSkippableFields(
        loadMain(`<form><p>${note}</p><label for="a">Name</label><input id="a" required>
          <label for="b">Ort</label><input id="b" required><label for="c">Telefon</label><input id="c"></form>`),
      ).length;
    expect(form("Lieferung")).toBe(1);
    expect(form("Alle Felder sind Pflichtfelder.")).toBe(0);
    expect(form("Tous les champs sont obligatoires.")).toBe(0);
  });
});
