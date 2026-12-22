# Guest Pass: Chrome Web Store listing

## Name

Guest Pass

## Summary (116 characters; the manifest's description)

Finds the guest option on sign-in walls and shows what each Sign in with button shares. Nothing leaves your browser.

## Description

Skip the account. Or see what it takes.

Guest Pass helps on any site that asks you to sign in: stores, news sites, apps, forums.

- Finds the "Continue as guest" or "Continue without an account" option a site hides under its sign-in form, and puts a button for it at the top.
- Shows what each "Sign in with Google", "Continue with Apple" or "Log in with Facebook" button shares before you click: your name, email address, profile picture, and in bold anything more, such as your birthday, contacts or files. Marks the one that shares the least.
- On Google's, Apple's or another provider's own sign-in page, says which site is asking and what for.
- Tags the phone, birthday and similar fields a store doesn't require, so you can leave them blank.
- Unticks the boxes a sign-up or checkout form ticked for you that create an account, save your details or sign you up for emails and texts, with Undo beside each.
- Tells you when a site asks you to sign in and no guest option was found.
- Reads pages in English, German, French, Spanish, Italian, Dutch, Portuguese, Polish, Swedish and Danish. What it says is in English.
- Turns off for any site, or switch off the sign-in panel, the tags or the unticking on their own.

Almost half of stores don't make guest checkout the most prominent option, and 24% of US shoppers have left a cart only because an account was required (Baymard Institute). Of the top 500 sites, 153 offer sign-in with Google, Facebook or another provider, and most don't show what it shares until you click (Carleton University). Guest Pass never fills in, submits or presses anything for you. It reads nothing you type, keeps only its switches and makes no network requests. Nothing leaves your browser.

## Category

Privacy & Security

## Single purpose

On pages that ask you to sign in or sign up, shows the site's no-account option, what each
"Sign in with" button shares, and the fields and sign-up boxes you don't have to fill in or accept.

## Permission justifications

- **Content script on all https pages** (`https://*/*`) and the frames in them: a sign-in wall, a "Sign in with" button
  or a provider's sign-in page can be on any site, at any address, so no shorter list of sites
  would do, and some sites keep their sign-in form in a frame from another address. It does nothing
  in a frame too small to hold a form. It reads the page's buttons, links, labels, checkboxes and address, and which
  checkboxes the person clicks, so it never unticks one they chose. It reads nothing the person
  types. When a store sends a form back, it checks that the person came from that same page and that
  the email box is filled in, not what is in it, to leave the person's own ticks alone. It reads the words of each control first
  and measures only the few that match, and draws nothing where there is nothing to help with.
- **activeTab** and **scripting**: when the person presses "Check this page" in the popup, Guest
  Pass reads that one tab once, for a tab opened before it was installed.
- **storage**: keeps the switches and the sites the person turned it off on, in local storage.

## Remote code

No. Every script and word list is in the package.

## Data usage (privacy practices tab)

Chrome asks for data handled only in the browser to be disclosed too
(https://developer.chrome.com/docs/webstore/program-policies/user-data-faq). None of it is sent
anywhere, and none of what is read is stored.

- Tick **Website content**: it reads the page's buttons, links, labels, checkboxes and address, in
  memory, to find the guest option, what each sign-in shares and what can be skipped.
- Tick **User activity**: it notices clicks on checkboxes, in memory, so it never unticks a box the
  person chose. It ignores other clicks, and never watches typing, scrolling or network traffic.
- Leave the rest unticked. **Web history** in particular: it keeps no list of pages visited, only
  the names of sites the person turned it off on, as a setting.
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
- 153 of the top 500 sites offer sign-in with a provider; only buttons that are plain links show
  their scopes before the click: Morkonda, Chiasson and van Oorschot, "Exploring Privacy
  Implications in OAuth Deployments", https://arxiv.org/abs/2209.04490
- Apple's sign-in can ask for a name and an email address and nothing else ("at most"):
  https://developer.apple.com/documentation/signinwithapplejs/clientconfigi/scope
- What Google shares by default (name, email address, profile picture):
  https://support.google.com/accounts/answer/12849458
- 87% of sites require a phone number; 35% of people would never give their date of birth:
  https://baymard.com/blog/required-optional-form-fields

## Images and video

Made from the built extension on a made-up shop, Larkspur Goods (`store/demo-sign-in.html`,
`store/demo-checkout.html`, and `store/demo-account-wall.html` for the videos), and a made-up news site, The Fenwick Courier (`store/demo-news.html`),
no real site's name or look, in the family's frames
(`tools/store-frames.ts`, shared with the other extensions), by `node tools/make-store-images.ts`
and `node tools/make-promo-videos.ts` after `npm run build`:

| File | What it shows |
|---|---|
| `store/images/screenshot-1-effect.png` | "Check out as a guest, first." The sign-in page with the card on top. |
| `store/images/screenshot-2-sign-in.png` | "See what each sign-in shares." The panel on the news site's sign-in wall: Google, Facebook with birthday and friends in bold, Apple marked "Shares the least". |
| `store/images/screenshot-3-form.png` | "Skip what the store doesn’t need." Phone and birthday tagged Optional, the create-account box unticked. |
| `store/images/screenshot-4-control.png` | "On or off, site by site." The top of the popup, reporting on the news site. |
| `store/images/screenshot-5-privacy.png` | "Nothing leaves your browser." The icon and four facts: keeps nothing it reads, never reads what you type, never fills in or sends a form, no account and no tracking. |
| `store/images/promo-tile-440x280.png` | Small promo tile: icon and name, full bleed in olive. |
| `store/images/marquee-tile-1400x560.png` | Marquee tile, in olive: icon, name, "An extension by Nick Harder" and the card on the sign-in page. |
| `store/promo-trailer.mp4` | 30 seconds, 1920x1080, with music in G major, one story: "You just want to buy it." (a mug and a Check out button), "But the shop wants an account." (its form, a ring round the tiny guest link), "Guest Pass finds the guest button." (the blade cuts the form away, the card lands), "No account needed." (the press, and the shop asks where to send it), the end card ("Finds guest checkout when shops hide it."). |
| `store/promo-video.mp4` | 15 seconds, 1280x720, with music, for X and LinkedIn: "Shops want an account.", "Guest Pass finds guest checkout.", "No account needed.", the end card. |
| `store/promo-short.mp4` | The same 15 seconds upright, 1080x1920, for Shorts, Reels and TikTok. |

The captions are drafts for the owner's review.
