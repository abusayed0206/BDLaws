# Google Play listing

App ID `app.sayed.laws` (can never change after publishing). Texts and images are in `fastlane/metadata/android`.

| Field | Value |
|---|---|
| Category | Books & Reference |
| Contact email | hello@sayed.app |
| Website | https://laws.sayed.app |
| Privacy policy | https://laws.sayed.app/privacy |
| Price | Free |

## App content answers
- **Ads:** none
- **App access:** everything is available without a login
- **Government apps:** not made by or for a government. Name http://bdlaws.minlaw.gov.bd/ as the source of the information.
- **Data safety:** no data collected and none shared. The app only downloads the database file over HTTPS.
- **Target audience:** 13 and over. Not directed at children.
- **Content rating:** reference app; the law texts mention crimes, without pictures

## Images
- [x] Icon, 512 x 512
- [ ] Feature graphic, 1024 x 500
- [ ] Phone screenshots, 4 to 8, at least 1080 pixels wide, from the finished app

## Before the first open test or production release
- [ ] In Play App Signing, choose to provide your own key (`release.jks`). Later it is too late: Google creates another key, and people cannot switch between Play and the APK without uninstalling.
- [ ] Register the app and key for Android developer verification in Play Console
- [ ] Upload the `.aab` from the release run
