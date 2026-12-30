# Privacy Policy — Guest Pass

**Last updated:** December 2026

**Nothing leaves your browser.** Guest Pass runs entirely locally in Chrome to surface guest checkout options, explain what third-party "Sign in with…" buttons share, mark optional checkout fields, and untick pre-checked marketing or account-creation checkboxes.

## Data Collection, Analytics, and Accounts

- **No accounts:** Guest Pass does not require or support user accounts.
- **No analytics or telemetry:** Guest Pass collects zero usage analytics, crash reports, or tracking metrics.
- **No network requests or data sharing:** Guest Pass makes zero network requests, operates no remote server, and never transmits, shares, or sells your personal data or browsing activity to the developer or any third party.

## Permissions and What Guest Pass Reads

- **HTTPS pages and frames (`https://*/*`):** Because sign-in walls and OAuth buttons can appear on any site, Guest Pass runs on HTTPS pages and frames while excluding `.gov`, `.mil`, Google Docs, common webmail providers, and payment processor frames (`js.stripe.com`, `hooks.stripe.com`, `braintreegateway.com`, `adyen.com`).
- On visited pages, it inspects buttons, links, field labels, checkboxes, and the page URL locally to find guest options, OAuth scope parameters, optional fields, and pre-checked sign-up boxes.
- It observes checkbox clicks so it never overrides a choice you made, and checks whether an email field is non-empty when a form re-renders (without reading what you typed). It never reads form input text and never fills in or submits forms.
- **`activeTab` and `scripting`:** Used only when you click **"Check this page"** in the popup so Guest Pass can inspect a tab that was already open before the extension was installed.
- Everything read from a page is discarded as soon as you leave the page.

## Local Storage (`chrome.storage`)

Guest Pass uses `chrome.storage.local` strictly in your browser (never synced off-device) to save only your settings:

- Master on/off switch
- Per-site opt-out list (sites where you turned Guest Pass off)
- Feature toggles (sign-in scope panel, optional-field tags, and sign-up checkbox unticking)

Nothing about the pages you visit or the forms you fill out is ever stored.

## Deleting Your Data

Uninstalling Guest Pass from Chrome permanently deletes all locally stored settings.

## Contact

If you have privacy questions or want to report an issue, email **me@nickharder.dev** or open an issue at <https://github.com/NickHarder/guest-pass/issues>.
