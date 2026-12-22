# Guest Pass

A Chrome extension that helps you get past sign-in walls without making an account, on any site.
When a store, a news site or an app asks you to sign in, it finds the site's own guest option and
puts it at the top. Above "Sign in with Google", "Continue with Apple" and the rest, it shows what
each one shares, before you click. On a form, it marks the personal fields the site doesn't require
and unticks the sign-up boxes it ticked for you. Nothing leaves your browser.

Part of the same family as No Sale, Plainlink, Plot Armor, Stand-In, Same Size and Pen Name: one
quiet change to the page, made in your browser. Its colour is olive `#4e5d12`, with chartreuse
`#c9dc6a`.

## What it does

- **Guest first.** On a sign-in wall whose guest option sits below the sign-in or create-account
  options, a card above the wall: "Guest checkout is available." with **Continue as guest** on a
  checkout, "You can go on without an account." with **Continue without an account** anywhere
  else. The button presses the site's own guest control. Where guest is already first, it stays
  quiet.
- **What sign-in shares.** Above a row of "Sign in with…" buttons (Google, Apple, Facebook,
  Microsoft, GitHub, LinkedIn, X), a panel: what each shares, read from the scopes in the button's
  link when it is a plain link, else the provider's basic set marked "at least" (Apple, which can
  only share a name and an email address, "at most"). Anything beyond the basic profile is in bold;
  the one that clearly shares the least is marked, never one known only as "at least". On the provider's
  own sign-in page, a bar across the top says what the site is asking for (`src/sign-in-scope.ts`).
- **Fields you can skip.** An **Optional** tag beside phone, birthday, gender, title and "how did
  you hear about us" fields that the store says are optional, or that a form marking its required
  fields leaves unmarked. A star drawn by the store's styles, a "required" class or an error on the
  field counts as required. When it can't tell, it says nothing.
- **Sign-up boxes unticked.** Boxes the store ticked that create an account, save your details or
  sign you up for email or texts, unticked when Guest Pass first sees them, with "Unticked by Guest
  Pass." and **Undo** under each. Only on a form that signs you up or checks you out, never a
  search filter or a settings page. Terms, billing-address and age boxes are never touched, nor any
  box you clicked yourself, even when the store draws it afresh or sends the form back. A box that
  keeps you out of something ("Don't create an account", "I don't want offers") stays ticked, and
  so do a newsletter's own boxes on the newsletter's own form.
- **The popup.** A main switch, a switch for this site, one line about this page ("3 sign-in buttons
  explained: Apple shares the least."), **Check this page** for pages it hasn't read, and switches
  for the sign-in panel, the tags and the unticking.

It reads pages in English, German, French, Spanish, Italian, Dutch, Portuguese, Polish, Swedish and
Danish; what it says is in English.

It never fills in, submits or presses anything on its own, reads nothing you type, keeps only its
switches, and makes no network requests.

## Where it runs

Every https page (`src/manifest.json`) and the frames in it big enough to hold a form, since sign-in walls and "Sign in with" buttons turn up on
any site. It reads words first and measures only the few controls that match, so a long page costs
little, and on a page with nothing to help with it draws nothing. **Check this page** in the popup
reads a tab opened before Guest Pass was installed, through `activeTab`.

## Build and try it

```bash
npm ci
npm run build       # dist/: load it at chrome://extensions with Developer mode, "Load unpacked"
npm run typecheck && npm run lint && npm test
npm run e2e         # build, then the extension in Chromium on the made-up pages in tests/pages/
npm run package     # guest-pass-<version>.zip for the Chrome Web Store
node tools/make-icons.ts   # redraw the PNG icons from src/icons/*.svg
```

## Layout

| Path | What it is |
|---|---|
| `src/words.ts` | The words it reads a checkout by: guest options, sign-in options, sign-up boxes, boxes to leave alone, personal fields. |
| `src/languages.ts` | The same words in nine more languages, taken from the translations stores' own software ships. |
| `src/checkout-page.ts` | Reads a page: the sign-in wall and its guest option, the fields a store doesn't require, the ticked sign-up boxes. |
| `src/sign-in-scope.ts` | What each provider's sign-in shares, scopes in plain words, and reading a provider's sign-in address. |
| `src/sign-in-buttons.ts` | Finds the "Sign in with…" buttons on a page. |
| `src/page-layout.ts` | What is on screen, which part of the page it is in, and where a full-width piece fits. |
| `src/page-roots.ts` | The document and the web components in it, each read on its own. |
| `src/page-changes.ts` | Which changes to a page are worth reading it again for. |
| `src/page-view.ts` | Draws the card, the sign-in panel, the second-look bar, the tag and the untick note, each in a closed shadow root. |
| `src/content-script.ts` | Reads, draws, unticks, watches the page for changes and answers the popup. |
| `src/report.ts` | What it did on a page, the popup's line about it and the toolbar badge. |
| `src/settings.ts` | The switches, kept in `chrome.storage.local`. |
| `src/popup.*`, `src/welcome.html`, `src/privacy.html` | The family's popup, welcome page and privacy page. |
| `tests/pages/` | Made-up pages in the markup of common checkouts and sign-in pages, never a real site's look or content. |
| `docs/store/listing.md` | The Chrome Web Store listing. |
| `store/`, `tools/make-store-images.ts`, `tools/make-promo-videos.ts` | The made-up shop, the store images and the promo videos, in the family's shared frames and stage. |

## Not built yet

- Dismissing "Sign in with Shop" and other one-tap login pop-ups.
- A reviewed list of stores that require an account, shipped as a signed file.
- Languages beyond the ten it reads, and its own words in anything but English.
