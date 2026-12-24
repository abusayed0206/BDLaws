# F-Droid submission

Recipe: `docs/fdroid/app.sayed.laws.yml`. Texts and images: `fastlane/metadata/android`.
Rules checked on 23 December 2026: [inclusion policy](https://f-droid.org/docs/Inclusion_Policy/), [reproducible builds](https://f-droid.org/docs/Reproducible_Builds/), [merge request checklist](https://gitlab.com/fdroid/fdroiddata/-/blob/master/.gitlab/merge_request_templates/Default.md).

## Name

- Store title: "Laws of Bangladesh: Offline" (at most 50 characters), from `title.txt`. Phone label: "Laws of BD".
- App ID: `app.sayed.laws`, from our own domain, as F-Droid advises. It can never change.
- Merge request title: "New app: Laws of Bangladesh".

## Labels F-Droid shows

- NonFreeAssets: BCC Purno. It is free to use, also in apps ([licence](https://purno.app/font)). F-Droid uses this label for every asset whose licence does not allow changes.
- NonFreeNet: the optional ChatGPT, Claude and Perplexity buttons.
- TetheredNet: the laws come only from bdlit.sayed.app.

## Before submitting

- [x] Licence file and `NOTICE.md`
- [x] F-Droid workflow: both builds identical, and our signature fits them (run 51449657102, 23 December 2026). Without this, F-Droid signs with its own key, and that cannot be changed later.
- [x] Phone screenshots in `images/phoneScreenshots` for `en-US` and `bn`
- [x] Move the repository to `lawsofbangladesh/apps`
- [ ] Release the tag, with the APK attached
- [ ] In the merge request, replace `commit: v0.2.0` with the full commit hash, and use LF line endings
- [ ] After the Quran app is accepted: open the merge request, and mention the history below
- [ ] Open the merge request in `fdroid/fdroiddata` from a public fork and an unprotected branch, one app per request

## History to mention in the merge request

F-Droid asks for six months of public development, or an exception such as proven users or other apps by the same author.

- Website and its public repository: since 15 July 2025, https://github.com/lawsofbangladesh/laws
- Windows app in the Microsoft Store: since 18 July 2026, https://apps.microsoft.com/detail/9PN0C9GTFFCK (six months on 18 January 2027)
- App source code: written since 16 July 2026, public since December 2026
