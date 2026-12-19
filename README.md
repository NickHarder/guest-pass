# Guest Pass

A Chrome extension that helps you buy without making an account. When a checkout asks you to sign
in, it finds the store's own guest option and puts a **Continue as guest** button at the top. On
the form after that, it marks the personal fields the store doesn't require and unticks the sign-up
boxes the store ticked for you. Nothing leaves your browser.

Part of the same family as No Sale, Plainlink, Plot Armor, Stand-In, Same Size and Pen Name: one
quiet change to the page, made in your browser. Its colour is olive `#4e5d12`, with chartreuse
`#c9dc6a`.

## What it does

- **Guest first.** On a sign-in wall whose guest option sits below the sign-in or create-account
  options, a card above the wall: "Guest checkout is available." with a **Continue as guest**
  button that presses the store's own guest control. Where guest is already first, it stays quiet.
- **Fields you can skip.** An **Optional** tag beside phone, birthday, gender, title and "how did
  you hear about us" fields that the store says are optional, or that a form marking its required
  fields leaves unmarked. When it can't tell, it says nothing.
- **Sign-up boxes unticked.** Boxes the store ticked that create an account, save your details or
  sign you up for email or texts, unticked when Guest Pass first sees them, with "Unticked by Guest
  Pass." and **Undo** under each. Terms, billing-address and age boxes are never touched, nor any
  box you clicked yourself.
- **The popup.** A main switch, a switch for this site, one line about this page ("This store asks
  you to sign in. No guest option was found on this page." when that is so), **Check this page**
  for pages it wasn't asked to read, and switches for the tags and the unticking.

It never fills in, submits or presses anything on its own, reads nothing you type, keeps only its
switches, and makes no network requests.

## Where it runs

The content script is listed only for addresses whose path names a checkout, cart, basket, bag or
sign-in page (`src/manifest.json`). Anywhere else, **Check this page** in the popup reads the tab
once, through `activeTab`.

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
| `src/checkout-page.ts` | Reads a page: the sign-in wall and its guest option, the fields a store doesn't require, the ticked sign-up boxes. |
| `src/page-view.ts` | Draws the card, the tag and the untick note, each in a closed shadow root. |
| `src/content-script.ts` | Reads, draws, unticks, watches the page for changes and answers the popup. |
| `src/report.ts` | What it did on a page, the popup's line about it and the toolbar badge. |
| `src/settings.ts` | The switches, kept in `chrome.storage.local`. |
| `src/popup.*`, `src/welcome.html`, `src/privacy.html` | The family's popup, welcome page and privacy page. |
| `tests/pages/` | Made-up pages in the markup of common checkouts, never a real store's look or content. |
| `docs/store/listing.md` | The Chrome Web Store listing. |
| `store/`, `tools/make-store-images.ts`, `tools/make-promo-videos.ts` | The made-up shop, the store images and the promo videos, in the family's shared frames and stage. |

## Not built yet

- Dismissing "Sign in with Shop" and other one-tap login pop-ups.
- A reviewed list of stores that require an account, shipped as a signed file.
- Languages other than English.
