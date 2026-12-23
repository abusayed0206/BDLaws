# Plan for version 0.2

Rule: no full build or test run until every item under "App" and "Listings" is done. No release or submission until the owner asks for it.

## App
- [x] 1. About page, all versions: no photo, no long description. Name, one short non-academic line, sayed.app, the app's GitHub repository and the laws website.
- [x] 2. Phone bar: Home in the middle, the other buttons rearranged around it.
- [x] 3. Settings, all versions: how to connect an AI assistant (MCP), with buttons to copy.
- [x] 4. "Ask AI" menu: the real logos of ChatGPT, Claude and Perplexity.
- [x] 5. App ID `app.sayed.laws` everywhere except the Microsoft Store package, which must stay `abusayed.dev.BDLaws`.
- [x] 5a. New interface: lists like a printed index, a table of contents in every law, search results that open at the right section, text sizes, readable colours in both themes.
- [x] 5b. Author site sayed.app and help address hello@sayed.app everywhere. No em dashes.

## Website (laws.sayed.app)
- [x] 6. Links to every version of the app. Ready in lawsofbangladesh/laws#10; merge when 0.2 is released. Google Play and F-Droid links go in once those stores have published the app.
- [x] 7. MCP / connector instructions (same pull request).
- [x] 8. Public privacy policy page (same pull request). It must be online before the Google Play submission.

## Listings: names, texts, screenshots
- [x] 9. Microsoft Store: texts in `docs/listings/microsoft-store.md`
- [x] 10. Google Play: texts in `fastlane/`, answers in `docs/listings/google-play.md`
- [x] 11. F-Droid: licence, notices, recipe and test workflow. Steps in `docs/listings/f-droid.md`

## Then
- [x] 12. Full test on GitHub (run 51449657102), WSL, Windows and the phone, 23 December 2026
- [ ] 13. New screenshots for the three stores and the Google Play feature graphic, from the finished app
- [ ] 14. Move the repository to `lawsofbangladesh/apps`, then check the signing secrets. All links already point there and do not work until the move.
- [ ] 15. Submit to the stores, only when asked
