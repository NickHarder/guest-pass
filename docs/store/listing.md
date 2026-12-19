# Guest Pass: Chrome Web Store listing

## Name

Guest Pass

## Summary (88 characters; the manifest's description)

Puts guest checkout first and marks the fields you can skip. Nothing leaves your browser.

## Description

Puts the store's guest checkout first, so you can buy without making an account.

- Finds the "Continue as guest" option a store hides under its sign-in form, and puts a button for it at the top.
- Tags the phone, birthday and similar fields a store doesn't require, so you can leave them blank.
- Unticks the boxes a store ticked for you that create an account, save your details or sign you up for emails and texts, with Undo beside each.
- Tells you when a store asks you to sign in and no guest option was found.
- Turns off for any site, or switch off the tags or the unticking on their own.

Almost half of stores don't make guest checkout the most prominent option, and 24% of US shoppers have left a cart only because an account was required (Baymard Institute). Guest Pass never fills in, submits or presses anything for you. It runs only on checkout, cart and sign-in pages, reads nothing you type, keeps only its switches and makes no network requests. Nothing leaves your browser.

## Category

Shopping.

## Single purpose

On checkout and sign-in pages, shows the shopper the store's guest checkout option and the fields
and sign-up boxes they don't have to fill in or accept.

## Permission justifications

- **Content script on checkout, cart and sign-in addresses** (`https://*/*checkout*`,
  `https://*/*cart*`, `https://*/*signin*`, `https://*/*login*` and similar): it runs only on pages
  whose address names a checkout, cart, basket, bag or sign-in page. Stores' addresses can be any
  domain, so the host part is `*`, and Chrome shows the all-sites warning; the path limits where it
  loads. It reads the page's buttons, labels and checkboxes there, and nothing the person types.
- **activeTab** and **scripting**: when the person presses "Check this page" in the popup, Guest
  Pass reads that one tab once, for a checkout at an address the patterns above miss.
- **storage**: keeps the switches and the sites the person turned it off on, in local storage.

## Remote code

No. Every script and word list is in the package.

## Data usage (privacy practices tab)

- Does not collect any of the listed data types. Pages are read in memory and never stored or
  transmitted.
- Certify: not sold to third parties; not used or transferred for purposes unrelated to the single
  purpose; not used for creditworthiness or lending.

## Privacy policy URL

https://nickharder.github.io/plot-armor-site/guest-pass/privacy.html (a copy of
`src/privacy.html`, to be placed in the plot-armor-site repository with a "Guest Pass" section on
`support.html`).

## Sources for the numbers

- 47% of sites fail to make guest checkout the most prominent option; 24% of US shoppers abandoned
  a cart in the past quarter only because of forced account creation:
  https://baymard.com/blog/make-guest-checkout-prominent
- 87% of sites require a phone number; 35% of people would never give their date of birth:
  https://baymard.com/blog/required-optional-form-fields

## Images and video

Made from the built extension on a made-up shop, Larkspur Goods (`store/demo-sign-in.html`,
`store/demo-checkout.html`, no real store's name or look), in the family's frames
(`tools/store-frames.ts`, shared with the other extensions), by `node tools/make-store-images.ts`
and `node tools/make-promo-videos.ts` after `npm run build`:

| File | What it shows |
|---|---|
| `store/images/screenshot-1-effect.png` | "Check out as a guest, first." The sign-in page with the card on top. |
| `store/images/screenshot-2-before-after.png` | "Skip the account." The sign-in page without and with Guest Pass. |
| `store/images/screenshot-3-form.png` | "Skip what the store doesn't need." Phone and birthday tagged Optional, the create-account box unticked. |
| `store/images/screenshot-4-control.png` | "On or off, site by site." The popup reporting on the checkout. |
| `store/images/screenshot-5-privacy.png` | "Nothing leaves your browser." The welcome page. |
| `store/images/promo-tile-440x280.png` | Small promo tile: icon and name, full bleed in olive. |
| `store/images/marquee-tile-1400x560.png` | Marquee tile, in olive: icon, name, "An extension by Nick Harder" and the sign-in page with the card. |
| `store/promo-trailer.mp4` | 40 seconds, 1920x1080, with music in G major: "Just want to buy it?", the guest link ringed at the foot of the page ("The guest option is hiding."), the sourced 24%, the blade cutting the page as the one with the card flies in ("Check out. Skip the account."), the form, the popup, the end card. |
| `store/promo-video.mp4` | 15 seconds, 1280x720, with music, for X and LinkedIn: the hidden link, the cut, the end card. |
| `store/promo-short.mp4` | The same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok. |

The captions are drafts for the owner's review.
