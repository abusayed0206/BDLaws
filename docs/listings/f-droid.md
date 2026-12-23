# F-Droid submission

Recipe: `docs/fdroid/app.sayed.laws.yml`. Texts and images: `fastlane/metadata/android`.

- [x] Licence file and `NOTICE.md`
- [ ] Decide about BCC Purno. Its [licence](https://purno.app/font) allows use in apps but forbids redistributing the font. F-Droid may refuse it, and the font file in this public repository may already be a redistribution. Either get written permission from the Bangladesh Computer Council or remove the font.
- [ ] Run the **F-Droid** workflow by hand. Both builds must be identical, so that F-Droid can publish the APK signed with our key. This cannot be switched on after the first submission.
- [ ] After moving the repository to the organization, change its address in the recipe
- [ ] Release the version tag, then open a merge request in `fdroid/fdroiddata`
