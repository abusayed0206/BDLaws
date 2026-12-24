# Laws of Bangladesh (বাংলাদেশের আইন)

<a href="https://laws.sayed.app/app"><img src="docs/cover.png" alt="Laws of Bangladesh, বাংলাদেশের আইন"></a>

Search and read more than 1,600 laws of Bangladesh in Bangla and English, without internet. Free, with no ads, no account and no tracking.

- **Read online:** [laws.sayed.app](https://laws.sayed.app)
- **Privacy policy:** [laws.sayed.app/privacy](https://laws.sayed.app/privacy)
- **Author:** Abu Sayed, [sayed.app](https://sayed.app)
- **Help:** [hello@sayed.app](mailto:hello@sayed.app)

## Get the app

| Device | Download |
|---|---|
| <img src="docs/icons/windows.svg" width="18" alt=""> Windows 10 and 11 | <a href="https://apps.microsoft.com/detail/9PN0C9GTFFCK"><img src="https://get.microsoft.com/images/en-us%20dark.svg" width="150" alt="Get it from Microsoft"></a><br>or the [installer (`.exe`)](https://github.com/lawsofbangladesh/apps/releases/latest) |
| <img src="docs/icons/android.svg" width="18" alt=""> Android 7 and later | [APK](https://github.com/lawsofbangladesh/apps/releases/latest) |
| <img src="docs/icons/linux.svg" width="18" alt=""> Linux | [`.deb`, `.rpm` or `.AppImage`](https://github.com/lawsofbangladesh/apps/releases/latest) |
| <img src="docs/icons/apple.svg" width="18" alt=""> macOS | [`.dmg` for Apple Silicon or Intel](https://github.com/lawsofbangladesh/apps/releases/latest) |
| <img src="docs/icons/google-play.svg" width="18" alt=""> Google Play | Coming soon |
| <img src="docs/icons/f-droid.svg" width="18" alt=""> F-Droid | Coming soon |

## Features

- Full-text search in Bangla and English that opens the law at the section found
- Browse by volume or year, with a table of contents in every law
- Light and dark themes, six Bangla fonts, three text sizes
- Open a law in ChatGPT, Claude or Perplexity, or connect an AI assistant to all of them (MCP)

## Development

Tauri 2 (Rust) with React, TypeScript and Tailwind. You need Node.js 22, Rust, and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your system.

```sh
npm ci
npm run tauri:dev
```

| Folder | Content |
|---|---|
| `src/` | Interface |
| `src-tauri/` | Download, update and search code |
| `qa/` | Tests that use the finished app on each platform |
| `fastlane/`, `docs/listings/`, `docs/fdroid/` | Store texts and checklists |

App ID: `app.sayed.laws`. The Microsoft Store package keeps its first ID, `abusayed.dev.BDLaws`, because a published ID cannot change.

## Releasing

1. Set the same version in `package.json`, `package-lock.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`, and the matching `versionCode` in `src-tauri/tauri.android.conf.json` (1.2.3 is 1002003). `node scripts/check-version.mjs` checks them.
2. Optional: run the **Release** workflow by hand. It builds and tries every package without publishing.
3. Push a tag such as `v0.2.0`. The workflow publishes one GitHub Release:

| Platform | Files |
|---|---|
| Windows x64 | NSIS installer, `.msixbundle` for the Store |
| Linux x64 and arm64 | `.deb`, `.rpm`, `.AppImage` |
| macOS | one `.dmg` for Apple Silicon, one for Intel |
| Android | signed `.apk`, `.aab` for Google Play |

4. Upload the `.msixbundle` in Partner Center (see `docs/listings/microsoft-store.md`) and the `.aab` in Play Console (see `docs/listings/google-play.md`). For F-Droid, see `docs/listings/f-droid.md`.

### Android signing

The workflow needs three repository secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD` and `ANDROID_KEY_ALIAS`. Without them a tagged release stops.

Use one key everywhere. In Play App Signing, choose to provide your own app signing key **before the first open test or production release**. Otherwise Google creates a different key, and people cannot switch between the Play version and the APK without uninstalling. Keep an offline backup of the key: it cannot be replaced for people who installed the APK.

### Opening the macOS app

The app is not notarized by Apple. Try to open it once, then go to **System Settings > Privacy & Security** and choose **Open Anyway**.

## Source Data

The app downloads a ready-made SQLite database from `https://bdlit.sayed.app/laws.sqlite.gz` (about 42 MB, 195 MB unpacked). It is built weekly from the official [Bangladesh Legal Database](http://bdlaws.minlaw.gov.bd/). Once a day the app checks whether the file has changed and offers the update; it never downloads one by itself.

This app is independent and not affiliated with the Government of Bangladesh.

## License

[MIT](LICENSE) for the code; see [NOTICE.md](NOTICE.md) for the fonts. The law content is from [laws.sayed.app](https://laws.sayed.app)
