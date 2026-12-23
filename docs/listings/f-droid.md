# F-Droid submission

Recipe: `docs/fdroid/app.sayed.laws.yml`. Texts and images: `fastlane/metadata/android`.

- [x] Licence file and `NOTICE.md`
- [ ] BCC Purno is free to use, but F-Droid also asks for a written free licence. Find the Bangladesh Computer Council page that states the terms and add its link to `NOTICE.md`. Until then the recipe carries the label "NonFreeAssets".
- [ ] Run the **F-Droid** workflow by hand. Both builds must be identical, so that F-Droid can publish the APK signed with our key. This cannot be switched on after the first submission.
- [ ] After moving the repository to the organization, change its address in the recipe
- [ ] Release the version tag, then open a merge request in `fdroid/fdroiddata`
