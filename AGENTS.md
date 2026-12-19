# Guest Pass: instructions for coding agents

Read `README.md` first. Before a commit: `npm run typecheck && npm run lint && npm test`, and
`npm run e2e` when anything under `src/` changes.

- Strict TypeScript, Biome, `.ts` suffixes on relative imports. Names say what the thing is; a doc
  comment on every module, class, function and exported constant.
- Test first under `tests/` with vitest, against a made-up page in `tests/pages/` in the markup of
  the checkout it covers. Never weaken a test to make it pass.
- A wrong mark is worse than none: when a reader can't tell, it says nothing. Never tag a field the
  store marks required; never untick a terms, billing or age box, or a box the shopper clicked.
- Never fill in, submit or press anything the shopper didn't press. The card's button presses the
  store's own control, and only when the shopper presses it.
- The page is hostile: build DOM by hand, never with HTML strings (Trusted Types), and draw only in
  closed shadow roots on elements marked `data-guest-pass`.
- Nothing leaves the browser: no `fetch`, no remote code, no analytics. A new permission or a new
  address pattern needs the owner's say and a line in `docs/store/listing.md`.
- Wording follows the family's brand guide: "your browser", one-line popup instructions, no
  exclamation marks, no "AI", "powerful", "seamless", "simply", "dark pattern" or "scam".
- Conventional Commits. Work on a branch and open a pull request; never push to `main`.
