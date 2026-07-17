# BDLaws — Offline-First Bangladeshi Law Reference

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

- Package/Identity/Name: `abusayed.dev.BDLaws`
- Publisher: `CN=8EA73F0A-0DC1-449F-A896-493A34649C49`
- Publisher Display Name: `abusayed.dev`
- Store URL: https://apps.microsoft.com/detail/9PN0C9GTFFCK

## Source Data

The app downloads `https://laws.sayed.app/llms-full.txt` (~69 MB, 348k lines) containing all Bangladeshi acts from 1799 to 2026, in both Bengali and English.

## License

MIT (code) — the law content is from [laws.sayed.app](https://laws.sayed.app)
