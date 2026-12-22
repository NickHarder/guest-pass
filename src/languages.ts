/**
 * The words Guest Pass knows in German, French, Spanish, Italian, Dutch, Portuguese, Polish,
 * Swedish and Danish; English is in `words.ts`. The wording is what stores' own software says
 * (Spree, Solidus, django-oscar, OpenCart, Auth0 and Clerk ship these translations).
 *
 * Every pattern is matched against text after `normalizeWords`, so it is lower case with accents
 * taken off: "Als Gast bestellen", "en tant qu'invite", "jako gosc", "som gaest". A page is read
 * with every language at once, because a page's `lang` is often missing or wrong.
 */

/** One language's words, each a piece of a regular expression without groups that capture. */
interface LanguageWords {
  /** What a person does as a guest: order, continue, pay. */
  readonly guestVerbs: string;
  /** "As a guest". */
  readonly asGuest: string;
  /** "Without an account", "without registering". */
  readonly withoutAccount: string;
  /** Names for guest checkout, as a control's whole words. */
  readonly guestCheckout: string;
  /** Words that make a control about guest orders rather than a way in: track, help, returns. */
  readonly aboutGuests: string;
  /** "Skip", "Not now", as a control's whole words. */
  readonly skip: string;
  /** Words on a control that signs you in or makes an account. */
  readonly signIn: string;
  /** "Continue with …": what comes before a provider's name on a sign-in button. */
  readonly beforeProvider: string;
  /** "with … sign in": before and after a provider's name, where the verb comes last. */
  readonly aroundProvider?: readonly [string, string];
  /** Words in a checkbox's label that create an account, keep your details or sign you up. */
  readonly signUpBox: string;
  /** Words in a checkbox's label that mean the box must be left alone. */
  readonly protectedBox: string;
  /** "Not", "no", "unsubscribe": a ticked box with one of these keeps you out of something. */
  readonly optOut: string;
  /** "Subscribe", as the start of a newsletter form's own button. */
  readonly subscribe: string;
  /** Words that agree to something. */
  readonly agreement: string;
  /** "To receive": what is agreed to is being sent messages. */
  readonly wantsMessages: string;
  readonly phone: string;
  readonly birthday: string;
  readonly gender: string;
  readonly title: string;
  readonly heard: string;
  /** Words that make a phone-like field something else: an email address, a country. */
  readonly notPersonal: string;
  readonly optional: string;
  readonly required: string;
  readonly allFieldsRequired: string;
  /** A button that keeps choices you already made. */
  readonly saveChoices: string;
}

/** The languages besides English, by their two-letter codes. */
export const LANGUAGES: Readonly<Record<string, LanguageWords>> = {
  de: {
    guestVerbs:
      "weiter\\w*|bestell\\w*|kauf\\w*|einkauf\\w*|fortfahren|fortsetzen|zur kasse|kasse|(?:be)?zahl\\w*|checkout|auschecken|buchen|spenden|lesen",
    asGuest: "als (?:gast|besucher)",
    withoutAccount:
      "ohne (?:(?:ein |eigenes )?(?:kunden|benutzer)?-?konto|account|registrierung|anmeldung|login|(?:sich )?(?:zu registrieren|anzumelden))",
    guestCheckout: "gast-?(?:bestellung|zugang|kauf|checkout|kasse)",
    aboutGuests:
      "wie|warum|was|hilfe|verfolgen|sendungsverfolgung|status|suchen|finden|retoure\\w*|rucksendung\\w*|stornieren|fragen",
    skip: "uberspringen|jetzt nicht|nicht jetzt|spater|vielleicht spater|schritt uberspringen",
    signIn:
      "anmelden|einloggen|registrieren|(?:kunden|benutzer)?konto (?:erstellen|anlegen|eroffnen)|neukunde",
    beforeProvider:
      "(?:weiter|fortfahren|anmelden|anmeldung|einloggen|registrieren|verbinden) (?:mit|uber|via)(?: (?:ihrem|deinem|einem))?",
    aroundProvider: [
      "(?:mit|uber|via|bei)(?: (?:ihrem|deinem|einem))?",
      "(?:anmelden|einloggen|registrieren|fortfahren|weiter|weitermachen)",
    ],
    signUpBox:
      "newsletter|angebote|werbung|neuigkeiten|(?:kunden|benutzer)?konto (?:erstellen|anlegen|eroffnen)|(?:daten|informationen|angaben|karte) (?:fur .{0,40})?speichern|nachsten? (?:einkauf|mal|bestellung)|per (?:e-?mail|sms) informier\\w*",
    protectedBox:
      "agb|geschaftsbedingungen|bedingungen|datenschutz\\w*|widerruf\\w*|gelesen|jahre|volljahrig|adresse|rechnung\\w*|liefer\\w*|versand\\w*|geschenk\\w*|versicherung|garantie|bestatigung|sicherheit|erinner\\w*|kopie|sendung",
    optOut: "nicht|keine?[nrms]?|abmelden|abbestellen|widerspreche|verzichte",
    subscribe: "abonnieren|(?:zum |fur den )?newsletter anmelden",
    agreement:
      "ich stimme|stimme|einverstanden|einwillig\\w*|akzeptier\\w*|bestatig\\w*|zustimm\\w*",
    wantsMessages:
      "erhalten|zusenden|zugesendet|zugeschickt|bekommen|informiert werden|kontaktiert",
    phone: "telefon(?:nummer)?|handy(?:nummer)?|mobil(?:nummer|telefon)?|rufnummer",
    birthday: "geburts(?:datum|tag)",
    gender: "geschlecht",
    title: "anrede",
    heard: "wie (?:haben sie|hast du) .{0,30}(?:erfahren|gehort|gefunden|aufmerksam)",
    notPersonal: "benutzername|land|vorwahl",
    optional: "freiwillig\\w*|nicht erforderlich|kein pflichtfeld",
    required: "erforderlich|pflichtfeld\\w*|pflichtangabe\\w*",
    allFieldsRequired: "alle felder (?:sind |mussen )?(?:pflicht\\w*|erforderlich|ausgefullt)",
    saveChoices: "(?!.*(?:weiter|bestell|zahl)).*(?:speichern|aktualisieren|ubernehmen|anwenden)$",
  },
  fr: {
    guestVerbs:
      "continu\\w*|command\\w*|pass\\w*|pay\\w*|paiement|achet\\w*|achats?|finaliser|poursuiv\\w*|valider|caisse|reserver|donner|lire",
    asGuest: "(?:en tant qu'|en tant que |comme |en mode |en )(?:un )?(?:invitee?|visiteu(?:r|se))",
    withoutAccount:
      "sans (?:(?:creer|ouvrir|avoir) (?:de |un )?compte|(?:creation de )?compte|inscription|enregistrement|connexion|identification|(?:m'|s'|vous |me |se )(?:inscrire|connecter|identifier|enregistrer))",
    guestCheckout:
      "(?:commande|achat|paiement) (?:invite|express sans compte)|mode invite|validation (?:des )?invites?",
    aboutGuests:
      "comment|pourquoi|aide|suiv(?:re|i)|statut|retrouver|chercher|retours?|annuler|questions?",
    skip: "passer|ignorer|passer cette etape|plus tard|pas maintenant|peut-etre plus tard",
    signIn:
      "se connecter|connectez-vous|me connecter|connexion|s'identifier|identifiez-vous|m'identifier|s'inscrire|inscrivez-vous|m'inscrire|inscription|(?:creer|creez) (?:un|mon|votre) compte|nouveau client",
    beforeProvider:
      "(?:se connecter|connectez-vous|me connecter|connexion|s'identifier|identifiez-vous|m'identifier|continuer|poursuivre|s'inscrire|inscrivez-vous|m'inscrire|inscription) (?:avec|via|a l'aide de|par)(?: (?:votre|mon|un))?(?: compte)?",
    signUpBox:
      "newsletters?|lettre d'information|offres?|promotions?|nouveautes|publicites?|bons plans|(?:creer|creez) (?:un|mon|votre) compte|(?:enregistrer|sauvegarder|memoriser|conserver) (?:mes|ces|vos|ma|cette) (?:informations?|coordonnees|donnees|carte)|prochaine? (?:commande|achat|fois)",
    protectedBox:
      "conditions|cgv|cgu|confidentialite|politique|lu|ans|majeure?|adresse|facturation|livraison|expedition|cadeau|assurance|garantie|confirmation|recu|facture|securite|rappels?|copie|suivi",
    optOut:
      "ne (?:pas|plus|souhaite|veux|desire|m'|me)|pas|aucune?|desabonner|desinscrire|refuse|m'oppose",
    subscribe: "(?:s'|je m')abonner?|m'abonner|abonnez-vous",
    agreement: "j'accepte|accepte|j'autorise|je confirme|je consens|consentement|d'accord",
    wantsMessages: "recevoir|etre (?:informee?|contactee?|tenue?)",
    phone: "(?:numero de )?telephone|(?:numero de )?portable|mobile",
    birthday: "date de naissance|anniversaire",
    gender: "sexe|genre",
    title: "civilite",
    heard: "comment .{0,30}(?:connus?|entendu parler|decouverts?|trouves?)",
    notPersonal: "courriel|identifiant|pays|indicatif",
    optional: "facultati(?:f|ve|fs|ves)|optionn?el(?:le)?s?|non obligatoire|non requis",
    required: "obligatoires?|requise?s?",
    allFieldsRequired: "tous les champs sont (?:obligatoires|requis)",
    saveChoices:
      "(?:enregistrer|sauvegarder|mettre a jour|appliquer|actualiser)\\b(?!.*(?:continuer|payer|command|suivant))",
  },
  es: {
    guestVerbs:
      "continu\\w*|compr\\w*|pag\\w*|pedido|pedir|finalizar|tramitar|seguir|realizar|proceder|comprobacion|checkout|reservar|donar|leer|entrar|acceder",
    asGuest: "como (?:un |una )?(?:invitad[oa]|visitante)",
    withoutAccount:
      "sin (?:(?:una |crear (?:una )?|tener (?:una )?|abrir (?:una )?)?cuenta|registr\\w+|iniciar sesion|identificar\\w+)",
    guestCheckout: "(?:compra|pago|pedido|checkout) (?:como |de )?invitados?",
    aboutGuests:
      "como puedo|por que|ayuda|seguimiento|rastrear|estado|buscar|encontrar|devoluci\\w+|cancelar|preguntas",
    skip: "omitir|saltar|omitir por ahora|omitir este paso|ahora no|mas tarde|quizas mas tarde",
    signIn:
      "(?:iniciar|inicia|inicie) sesion|identificarse|identificate|registrarse|registrate|registrarme|registrar|acceder|crear (?:una |mi )?(?:nueva )?cuenta|crea tu cuenta|nuevo cliente",
    beforeProvider:
      "(?:(?:iniciar|inicia|inicie|inicio de) sesion|iniciar|continuar|continua|registrarse|registrate|registrarme|acceder|accede|entrar|entra|ingresar|ingresa|identificate|conectar|conectarse|unirse) (?:con|mediante|a traves de|usando|via)(?: (?:tu|su|mi|una|la))?(?: cuenta(?: de)?)?",
    signUpBox:
      "newsletter|boletin(?:es)?|ofertas|promociones|novedades|publicidad|descuentos|crear (?:una |mi )?cuenta|(?:guardar|recordar) (?:mis|mi|estos|esta|la) (?:datos|informacion|tarjeta)|proxima (?:compra|vez)",
    protectedBox:
      "terminos|condiciones|privacidad|politica|leido|anos|mayor de edad|direccion|facturacion|envio|entrega|regalo|seguro|garantia|confirmacion|recibo|factura|seguridad|recordatorios?|copia|seguimiento",
    optOut:
      "no (?:deseo|quiero|me|crear|recibir|enviar|enviarme|gracias|acepto|suscrib\\w*)|nunca|ningun[oa]?|darme de baja|dar de baja|cancelar|rechazo",
    subscribe: "suscrib\\w+",
    agreement: "acepto|estoy de acuerdo|de acuerdo|autorizo|confirmo|consiento|consentimiento",
    wantsMessages: "recibir|ser (?:informad[oa]|contactad[oa])|que me envien",
    phone: "(?:numero de )?telefono|movil|celular",
    birthday: "fecha de nacimiento|cumpleanos",
    gender: "sexo|genero",
    title: "tratamiento",
    heard:
      "como (?:nos|has|supo|supiste|oiste).{0,30}(?:conoci\\w+|encontr\\w+|nosotros|hablar)|como nos conoci\\w+",
    notPersonal: "correo|usuario|pais|prefijo",
    optional: "opcional(?:es)?|no obligatorio|no es obligatorio",
    required: "obligatori[oa]s?|requerid[oa]s?",
    allFieldsRequired: "todos los campos son (?:obligatorios|requeridos)",
    saveChoices:
      "(?:guardar|actualizar|aplicar)\\b(?!.*(?:continuar|pagar|comprar|pedido|siguiente))",
  },
  it: {
    guestVerbs:
      "continu\\w*|proced\\w*|acquist\\w*|ordin\\w*|pag\\w*|checkout|prosegui\\w*|compra\\w*|cassa|complet\\w*|conclud\\w*|prenota|dona|leggi|accedi|entra",
    asGuest: "come (?:un |utente )?(?:ospite|visitatore)",
    withoutAccount:
      "senza (?:(?:un |creare (?:un )?|avere (?:un )?)?account|registra\\w+|(?:effettuare (?:il )?)?(?:l')?(?:accesso|login)|accedere|iscri\\w+)",
    guestCheckout: "(?:check-?out|acquisto|ordine) (?:come )?ospite",
    aboutGuests:
      "come posso|perche|aiuto|assistenza|traccia\\w*|stato|cerca|trova|resi|reso|annulla\\w*|domande",
    skip: "salta|salta per ora|salta questo passaggio|non ora|piu tardi|magari piu tardi|ignora",
    signIn:
      "accedi|accesso|entra|registrati|registra|registrazione|iscriviti|crea(?:re)? (?:un |il tuo )?(?:nuovo )?account|nuovo cliente",
    beforeProvider:
      "(?:accedi|accesso|continua|registrati|iscriviti|entra|prosegui|connettiti|login) (?:con|tramite|via|usando)(?: (?:il tuo|un))?(?: account)?",
    signUpBox:
      "newsletter|offerte|promozioni|novita|pubblicita|sconti|crea(?:re)? (?:un |il mio )?account|(?:salva|ricorda|memorizza) (?:i miei|le mie|questi|la mia|questa|i) (?:dati|informazioni|carta)|prossim[oa] (?:acquisto|volta|ordine)",
    protectedBox:
      "termini|condizioni|privacy|informativa|letto|anni|maggiorenne|indirizzo|fatturazione|spedizione|consegna|regalo|assicurazione|garanzia|conferma|ricevuta|fattura|sicurezza|promemoria|copia|tracciamento",
    optOut: "non|nessun[oa]?|disiscriv\\w+|annulla\\w*|rifiuto",
    subscribe: "iscriviti(?: alla newsletter)?|abbonati",
    agreement: "accetto|acconsento|sono d'accordo|autorizzo|confermo|consenso",
    wantsMessages: "ricevere|essere (?:informat[oa]|contattat[oa])",
    phone: "(?:numero di )?telefono|cellulare",
    birthday: "data di nascita|compleanno",
    gender: "sesso|genere",
    title: "titolo",
    heard: "come (?:ci )?(?:hai|ha|avete) .{0,20}(?:conosciut\\w+|trovat\\w+|sentito)",
    notPersonal: "utente|paese|prefisso|nazione",
    optional: "facoltativ[oaie]|opzional[ei]|non obbligatori[oa]",
    required: "obbligatori[oaie]?|richiest[oaie]",
    allFieldsRequired: "tutti i campi sono (?:obbligatori|richiesti)",
    saveChoices: "(?:salva|aggiorna|applica)\\b(?!.*(?:continua|paga|ordin|prosegui))",
  },
  nl: {
    guestVerbs:
      "doorgaan|ga door|verder\\w*|ga verder|bestel\\w*|afrekenen|reken af|kopen|koop|betal\\w*|winkel\\w*|checkout|reserveren|doneren|lezen",
    asGuest: "als (?:een )?(?:gast|bezoeker)",
    withoutAccount:
      "zonder (?:(?:een )?(?:account|registratie|profiel)|(?:te )?(?:registreren|registeren)|(?:in te loggen|inloggen|aan te melden)|account aan te maken)",
    guestCheckout: "gast(?:bestelling|account| uitchecken| afrekenen)",
    aboutGuests: "hoe|waarom|hulp|volg\\w*|status|zoek\\w*|vind\\w*|retour\\w*|annuleren|vragen",
    skip: "overslaan|sla over|deze stap overslaan|nu niet|niet nu|later|misschien later",
    signIn:
      "inloggen|log in|aanmelden|meld je aan|registreren|registreer|account (?:aanmaken|maken)|maak (?:een |je )?(?:nieuwe? )?account(?: aan)?|nieuwe klant",
    beforeProvider:
      "(?:inloggen|log in|aanmelden|meld je aan|doorgaan|ga door|verder|verdergaan|ga verder|registreren|registreer|inschrijven|verbinden) (?:met|via)(?: (?:je|uw|een))?",
    aroundProvider: [
      "(?:met|via)(?: (?:je|uw|een))?",
      "(?:inloggen|aanmelden|doorgaan|verdergaan|verder|registreren)",
    ],
    signUpBox:
      "nieuwsbrief|aanbiedingen|acties|promoties|reclame|kortingen|account (?:aanmaken|maken)|maak (?:een |mijn )?account aan|(?:gegevens|kaart|informatie) (?:.{0,30})?(?:opslaan|bewaren|onthouden)|volgende (?:keer|bestelling|aankoop)",
    protectedBox:
      "voorwaarden|privacy\\w*|gelezen|jaar|adres|factu\\w*|bezorg\\w*|lever\\w*|verzend\\w*|cadeau\\w*|verzekering|garantie|bevestiging|bon|beveiliging|herinnering\\w*|kopie|volgen",
    optOut: "niet|geen|nooit|afmelden|uitschrijven",
    subscribe: "abonneren|abonneer(?: je)?",
    agreement: "ik ga akkoord|akkoord|ik accepteer|ik bevestig|toestemming",
    wantsMessages: "ontvangen|(?:geinformeerd|gecontacteerd) worden|op de hoogte",
    phone: "telefoon(?:nummer)?|mobiel(?:e)?(?: ?nummer)?|gsm(?:-?nummer)?",
    birthday: "geboorte(?:datum|dag)|verjaardag",
    gender: "geslacht",
    title: "aanhef",
    heard: "hoe (?:heb|heeft|ken|kent) .{0,30}(?:gevonden|gehoord|ons)",
    notPersonal: "gebruikersnaam|land|landcode",
    optional: "optioneel|niet verplicht|niet vereist",
    required: "verplichte?|vereist",
    allFieldsRequired: "alle velden zijn (?:verplicht|vereist)",
    saveChoices: "(?!.*(?:verder|bestel|betal|doorgaan)).*(?:opslaan|bijwerken|toepassen)$",
  },
  pt: {
    guestVerbs:
      "continu\\w*|compra\\w*|finaliza\\w*|pag\\w*|prossegui\\w*|conclui\\w*|checkout|seguir|avancar|encomenda\\w*|pedido|reservar|doar|ler|entrar",
    asGuest: "como (?:um |uma )?(?:convidad[oa]|visitante|usuario nao registrado)",
    withoutAccount:
      "sem (?:(?:uma |criar (?:uma )?|ter (?:uma )?)?conta|cadastr\\w*|regist\\w+|(?:me|se) (?:cadastrar|registrar|registar)|login|(?:fazer|iniciar) (?:login|sessao))",
    guestCheckout: "(?:compra|pedido|checkout) (?:como |de )?(?:convidado|visitante)",
    aboutGuests:
      "como posso|por que|porque|ajuda|rastrear|acompanhar|status|estado|buscar|encontrar|devoluc\\w+|cancelar|perguntas",
    skip: "pular|saltar|ignorar|pular por enquanto|pular esta etapa|agora nao|mais tarde|talvez mais tarde",
    signIn:
      "entrar|(?:iniciar|inicie) sessao|(?:fazer|faca) login|acessar|cadastrar-se|cadastre-se|registrar-se|registar-se|registar|inscrever-se|criar (?:uma |minha )?(?:nova )?conta|crie sua conta|novo cliente",
    beforeProvider:
      "(?:entrar|entre|continuar|continue|(?:iniciar|inicie|inicia) sessao|(?:fazer|faca) login|login|cadastrar-se|cadastre-se|cadastrar|registar-se|registrar-se|registe-se|registre-se|inscrever-se|inscreva-se|acessar|aceder|conectar) (?:com|via|usando|atraves d[oae])(?: (?:sua|a sua|uma|a|o))?(?: conta(?: d[oa]| de)?)?",
    signUpBox:
      "newsletter|boletim|ofertas|promocoes|novidades|publicidade|descontos|criar (?:uma |minha )?conta|(?:salvar|guardar|lembrar) (?:meus|minhas|os meus|as minhas|estes|estas|este|meu) (?:dados|informacoes|cartao)|proxima (?:compra|vez)",
    protectedBox:
      "termos|condicoes|privacidade|politica|li|anos|maior de idade|endereco|morada|faturamento|faturacao|cobranca|entrega|envio|presente|seguro|garantia|confirmacao|recibo|fatura|seguranca|lembretes?|copia|rastreamento",
    optOut: "nao|nunca|nenhuma?|descadastrar|cancelar|recuso",
    subscribe: "assinar|subscrever|inscrever(?:-se)?",
    agreement: "aceito|concordo|estou de acordo|autorizo|confirmo|consinto|consentimento",
    wantsMessages: "receber|ser (?:informad[oa]|contactad[oa]|contatad[oa])",
    phone: "(?:numero de )?telefone|celular|telemovel",
    birthday: "data de nascimento|aniversario",
    gender: "sexo|genero",
    title: "tratamento",
    heard: "como (?:nos )?(?:conheceu|encontrou|ouviu|soube|ficou sabendo)",
    notPersonal: "correio|usuario|utilizador|pais|ddi|indicativo",
    optional: "opcional|opcionais|facultativ[oa]|nao obrigatorio",
    required: "obrigatori[oa]s?|requerid[oa]s?",
    allFieldsRequired: "todos os campos sao (?:de preenchimento )?obrigatorios",
    saveChoices:
      "(?:salvar|guardar|atualizar|aplicar|gravar)\\b(?!.*(?:continuar|pagar|comprar|finalizar|seguinte))",
  },
  pl: {
    guestVerbs:
      "kontynuuj|zamow\\w*|zamawiam|kup\\w*|kupuj\\w*|zloz\\w*|zlozenie|przejdz|zaplac|dalej|zakup\\w*|zrealizuj|zarezerwuj|czytaj|do kasy",
    asGuest: "jako gosc",
    withoutAccount:
      "bez (?:rejestracji|rejestrowania(?: sie)?|(?:zakladania |tworzenia )?konta|logowania(?: sie)?)",
    guestCheckout: "zakupy? (?:jako gosc|bez rejestracji)|zamowienie gosci(?:a)?",
    aboutGuests: "jak|dlaczego|pomoc|sledz\\w*|status|szukaj|znajdz|zwrot\\w*|anuluj|pytania",
    skip: "pomin|pomin ten krok|nie teraz|pozniej|moze pozniej",
    signIn:
      "zaloguj(?: sie)?|logowanie|zarejestruj(?: sie)?|rejestracja|(?:utworz|zaloz|stworz) (?:nowe )?konto|nowy klient",
    beforeProvider:
      "(?:zaloguj(?: sie)?|kontynuuj|zarejestruj(?: sie)?|logowanie|dolacz|polacz) (?:z|przez|za pomoca|poprzez|uzywajac|przy uzyciu)(?: (?:swojego )?konta)?",
    signUpBox:
      "newslettera?|ofert\\w*|promocj\\w*|nowosci\\w*|reklam\\w*|rabat\\w*|(?:utworz|zaloz|zalozyc|stworz) (?:nowe )?konto|(?:zapisz|zapamietaj) (?:moje |te )?(?:dane|informacje|karte)|nastepn\\w+ (?:zakup\\w*|razem)",
    protectedBox:
      "regulamin\\w*|warunk\\w+|prywatnosci|przeczytal\\w*|zapoznal\\w*|lat|pelnoletni\\w*|adres\\w*|faktur\\w*|dostaw\\w*|wysylk\\w*|prezent\\w*|ubezpieczeni\\w*|gwarancj\\w*|potwierdzeni\\w*|paragon|bezpieczenstw\\w*|przypomnieni\\w*|kopi\\w*|sledzeni\\w*",
    optOut: "nie|rezygnuj\\w*|wypisz|zadn\\w+",
    subscribe: "subskrybuj|zapisz sie(?: do newslettera)?",
    agreement: "akceptuje|zgadzam sie|wyrazam zgode|zgoda|potwierdzam",
    wantsMessages: "otrzymywa\\w*|przesylanie|informowan\\w*",
    phone: "(?:numer |nr )?telefonu?|komork\\w*|telefon komorkowy",
    birthday: "data urodzenia|urodziny",
    gender: "plec",
    title: "tytul|zwrot grzecznosciowy",
    heard: "(?:skad|jak) .{0,30}(?:dowiedzial\\w*|wiesz|nas znal\\w*|o nas)",
    notPersonal: "uzytkownika|kraj|kierunkowy",
    optional: "opcjonaln\\w+|nieobowiazkow\\w+|niewymagan\\w+",
    required: "wymagan\\w+|obowiazkow\\w+",
    allFieldsRequired: "wszystkie pola sa (?:wymagane|obowiazkowe)",
    saveChoices: "(?:zapisz|aktualizuj|zastosuj)\\b(?!.*(?:dalej|zaplac|zamow))",
  },
  sv: {
    guestVerbs:
      "fortsatt|handla|ga|betala|kop\\w*|bestall\\w*|checka ut|kassan?|slutfor|boka|lasa?",
    asGuest: "som (?:en )?(?:gast|besokare)",
    withoutAccount:
      "utan (?:(?:att )?(?:skapa |ha |oppna )?(?:ett )?konto|(?:att )?(?:registrer\\w+|logga in|bli medlem)|inloggning)",
    guestCheckout: "gast(?:kassa|kop)",
    aboutGuests:
      "hur|varfor|hjalp|spara (?:order|paket)|status|sok|hitta|retur\\w*|avbestall\\w*|fragor",
    skip: "hoppa over|hoppa over detta steg|inte nu|senare|kanske senare",
    signIn:
      "logga in|registrera(?: dig)?|skapa (?:ett |nytt )?konto|skaffa konto|bli medlem|ny kund",
    beforeProvider:
      "(?:logga in|fortsatt|registrera dig|registrera|anslut|ga vidare) (?:med|via)(?: ditt)?",
    signUpBox:
      "nyhetsbrev|erbjudanden|kampanjer|nyheter|reklam|rabatter|skapa (?:ett )?konto|spara (?:mina|min|dessa|mitt) (?:uppgifter|information|kort)|nasta (?:kop|gang)",
    protectedBox:
      "villkor\\w*|integritets\\w*|personuppgift\\w*|last|ar gammal|fyllt|adress\\w*|faktura\\w*|leverans\\w*|frakt\\w*|present\\w*|forsakring|garanti|bekraftelse|kvitto|sakerhet|paminnelse\\w*|kopia|sparning",
    optOut: "inte|inga|inget|aldrig|avregistrera|avsta\\w*",
    subscribe: "prenumerera",
    agreement: "jag godkanner|jag accepterar|jag samtycker|samtycke|jag bekraftar|godkanner",
    wantsMessages: "ta emot|fa (?:information|nyhetsbrev\\w*|erbjudanden)|bli kontaktad",
    phone: "telefon(?:nummer)?|mobil(?:nummer|telefon)?",
    birthday: "fodelsedatum|fodelsedag",
    gender: "kon",
    title: "titel",
    heard: "hur (?:hittade|horde|fick) .{0,30}(?:oss|talas|veta)",
    notPersonal: "anvandarnamn|land|landskod",
    optional: "valfri(?:tt)?|frivillig(?:t)?|inte obligatorisk(?:t)?",
    required: "obligatorisk(?:t|a)?|kravs",
    allFieldsRequired: "alla falt (?:ar obligatoriska|maste fyllas|kravs)",
    saveChoices: "(?:spara|uppdatera|tillampa)\\b(?!.*(?:fortsatt|betala|bestall))",
  },
  da: {
    guestVerbs:
      "fortsaet|handl\\w*|ga til|betal\\w*|kob\\w*|bestil\\w*|kassen|checkout|gennemfor|videre|book|laes",
    asGuest: "som (?:en )?(?:gaest|besogende)",
    withoutAccount:
      "uden (?:(?:at )?(?:oprette |have )?(?:en )?(?:konto|profil|bruger)|(?:at )?(?:registrer\\w+|logge ind)|login)",
    guestCheckout: "gaeste(?:kob|checkout|ordre)",
    aboutGuests: "hvordan|hvorfor|hjaelp|spor\\w*|status|sog|find|retur\\w*|annuller\\w*|sporgsmal",
    skip: "spring over|spring dette trin over|ikke nu|senere|maske senere",
    signIn:
      "log ind|tilmeld(?: dig)?|registrer(?: dig)?|opret (?:en )?(?:ny )?(?:konto|profil|bruger)|opret dig|bliv medlem|ny kunde",
    beforeProvider:
      "(?:log ind|fortsaet|tilmeld dig|tilmeld|registrer dig|registrer|opret dig|opret konto|forbind) (?:med|via)(?: din)?",
    signUpBox:
      "nyhedsbrev\\w*|tilbud|kampagner|nyheder|reklamer?|rabatter|opret (?:en )?(?:konto|profil)|(?:gem|husk) (?:mine|min|disse|mit) (?:oplysninger|kort)|naeste (?:kob|gang)",
    protectedBox:
      "betingelser\\w*|vilkar\\w*|privatlivs\\w*|persondata\\w*|laest|ar gammel|fyldt|adresse\\w*|faktura\\w*|levering\\w*|fragt|gave\\w*|forsikring|garanti|bekraeftelse|kvittering|sikkerhed|paminde\\w*|kopi|sporing",
    optOut: "ikke|ingen|intet|aldrig|afmeld\\w*|framel\\w*",
    subscribe: "abonner|tilmeld(?: nyhedsbrev)?",
    agreement: "jeg accepterer|jeg godkender|jeg samtykker|samtykke|jeg bekraefter|accepterer",
    wantsMessages: "modtage|blive kontaktet|fa (?:tilsendt|nyheder|tilbud)",
    phone: "telefon(?:nummer)?|mobil(?:nummer|telefon)?",
    birthday: "fodselsda(?:to|g)",
    gender: "kon",
    title: "titel",
    heard: "hvor(?:dan)? (?:horte|fandt|har) .{0,30}(?:os|om)",
    notPersonal: "brugernavn|land|landekode",
    optional: "valgfrit?|frivillig(?:t)?|ikke pakraevet",
    required: "pakraevet|obligatorisk(?:e)?|skal udfyldes",
    allFieldsRequired: "alle felter (?:er obligatoriske|er pakraevede|skal udfyldes)",
    saveChoices: "(?:gem|opdater|anvend)\\b(?!.*(?:fortsaet|betal|bestil))",
  },
};

/** One kind of word in every language besides English, as one alternation. */
export function inEveryLanguage(kind: Exclude<keyof LanguageWords, "aroundProvider">): string {
  return Object.values(LANGUAGES)
    .map((words) => words[kind])
    .join("|");
}

/** "Mit Google anmelden": every language's words around a provider, given the provider's pattern. */
export function aroundProviderPhrases(providerName: string): string[] {
  return Object.values(LANGUAGES).flatMap(({ aroundProvider }) =>
    aroundProvider
      ? [`${aroundProvider[0]} (?:${providerName})(?:[ -](?:konto|account))? ${aroundProvider[1]}`]
      : [],
  );
}

/** Addresses of a checkout or a cart, as stores in these languages name them. */
export const CHECKOUT_ADDRESS_WORDS =
  "kasse|warenkorb|bestell(?:ung|en)|panier|commande|caisse|paiement|carrito|cesta|pedido|carrello|cassa|ordine|winkelwagen|winkelmand|afrekenen|bestelling|carrinho|sacola|encomenda|koszyk|zamowienie|kassa|kassan|varukorg|kurv|indkobskurv";

/** Words on a guest control that mean buying, so its card talks about guest checkout. */
export const BUYING_WORDS =
  "bestell|kauf|kasse|zahl|command|achat|achet|payer|paiement|caisse|compr|pagar|pago|pedido|acquist|ordin|cassa|afrekenen|koop|kopen|betal|encomend|zamow|zakup|kup|zaplac|kassa|handla|handl|kop|kob";

/** Addresses of a page of your own settings. */
export const OWN_CHOICES_ADDRESS_WORDS =
  "einstellungen|benachrichtigungen|mein-konto|parametres|mon-compte|ajustes|configuracion|mi-cuenta|impostazioni|instellingen|configuracoes|definicoes|ustawienia|installningar|indstillinger";
