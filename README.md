# Laws of Bangladesh — Offline-First Bangladeshi Law Reference

A cross-platform desktop app for browsing, searching, and AI-powered Q&A over all ~1,600 Bangladeshi laws — fully offline after first download.

## Architecture

- **Tauri v2** (Rust backend + React frontend)
- **SQLite + FTS5** for offline full-text search
- **RAG-grounded AI search** (BYOK — your API key, stored locally via Stronghold)
- **Windows MSIX + NSIS** packaging for Microsoft Store distribution

## Current Status

| Phase | Status |
|-------|--------|
| Phase 0 — Scaffold | ✅ Complete — Tauri v2 with React + TypeScript + Tailwind CSS v4 |
| Phase 1 — Data inspection | ✅ Complete — Format documented in [docs/data-format.md](docs/data-format.md) |
| Phase 2 — Download command | ⬜ Not started |
| Phase 3 — Parser | ⬜ Not started |
| Phase 4 — Browse UI | ⬜ Not started |
| Phase 5 — Offline search | ⬜ Not started |
| Phase 6 — Update mechanism | ⬜ Not started |
| Phase 7 — BYOK + AI search | ⬜ Not started |
| Phase 8 — Polish & packaging | ⬜ Not started |

See [INSTRUCTIONS.md](INSTRUCTIONS.md) for the full build plan and [AGENTS.md](AGENTS.md) for development workflow.

## Development

### Prerequisites
- Rust + `rustup target add x86_64-pc-windows-msvc`
- Node.js 20+
- Windows SDK (for MSIX builds)

### Commands

```powershell
npm install
npm run tauri:dev      # Dev mode (hot reload)
npm run tauri:build    # Release build (NSIS exe)
npm run msix:build:multi  # MSIX bundle for Store
```

### Project Structure

```
src/              # React frontend (TypeScript + Tailwind)
  main.tsx        # React entry point
  App.tsx         # Root component
  styles.css      # Tailwind imports
  fonts.css       # Bengali font declarations
  assets/fonts/   # Bengali TTF files
src-tauri/        # Rust backend
  src/
    main.rs       # Binary entry
    lib.rs        # Tauri builder + commands
  Cargo.toml      # Rust dependencies
docs/             # Documentation
raw_export/       # Downloaded llms-full.txt (69 MB)
```

### Product Identity (Microsoft Store)

- App ID: `app.sayed.laws` on every platform except the Microsoft Store package, whose ID cannot change after publishing
- Store Package/Identity/Name: `abusayed.dev.BDLaws`
- Publisher: `CN=8EA73F0A-0DC1-449F-A896-493A34649C49`
- Publisher Display Name: `abusayed.dev`
- Store URL: https://apps.microsoft.com/detail/9PN0C9GTFFCK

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

[MIT](LICENSE) for the code; see [NOTICE.md](NOTICE.md) for fonts and logos. The law content is from [laws.sayed.app](https://laws.sayed.app)
