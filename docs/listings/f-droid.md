# F-Droid submission

Recipe: `docs/fdroid/app.sayed.laws.yml`. Texts and images: `fastlane/metadata/android`.
Rules checked on 23 December 2026: [inclusion policy](https://f-droid.org/docs/Inclusion_Policy/), [reproducible builds](https://f-droid.org/docs/Reproducible_Builds/), [merge request checklist](https://gitlab.com/fdroid/fdroiddata/-/blob/master/.gitlab/merge_request_templates/Default.md).

## Name

- Store title: "Laws of Bangladesh: Offline" (at most 50 characters), from `title.txt`. Phone label: "Laws of BD".
- App ID: `app.sayed.laws`, from our own domain, as F-Droid advises. It can never change.
- Merge request title: "New app: Laws of Bangladesh".

## Labels F-Droid shows

- NonFreeAssets: BCC Purno. We use it inside the app, which its [licence](https://purno.app/font) allows. F-Droid asks that fonts may be redistributed, so a reviewer may ask about it.
- NonFreeNet: the optional ChatGPT, Claude and Perplexity buttons.
- TetheredNet: the laws come only from bdlit.sayed.app.

## Before submitting

- [x] Licence file and `NOTICE.md`
- [x] F-Droid workflow: both builds identical, and our signature fits them (run 51449657102, 23 December 2026). Without this, F-Droid signs with its own key, and that cannot be changed later.
- [ ] Phone screenshots in `images/phoneScreenshots` for `en-US` and `bn`
- [x] Move the repository to `lawsofbangladesh/apps`
- [ ] Release the tag, with the APK attached
- [ ] In the merge request, replace `commit: v0.2.0` with the full commit hash, and use LF line endings
- [ ] Development in public for six months. The repository was created on 16 July 2026 but opened only in December 2026. Name the exceptions in the merge request: the app already has users on the Microsoft Store, and the author maintains other apps.
- [ ] Open the merge request in `fdroid/fdroiddata` from a public fork and an unprotected branch, one app per request
