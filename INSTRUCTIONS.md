# Laws of BD — Offline-First Tauri App — Instructions

## 0. What we're building

A desktop app (Tauri) that:

1. On first launch, downloads `https://laws.sayed.app/llms-full.txt` (a single large text export of all 56 volumes / ~1600+ Bangladeshi acts, Bengali + English) with a **visible progress UI**.
2. Parses it into a structured **SQLite** database (volumes → acts → sections), stored locally on disk.
3. Lets the user **browse and full-text search offline** using the SQLite FTS5 plugin — no network required after the first download.
4. Offers an **"Update database"** action that re-checks the source and refreshes local data without re-downloading/re-parsing everything unnecessarily.
5. Offers **AI-powered search / Q&A (BYOK)**: the user pastes their own API key (OpenAI / Anthropic / Google / OpenAI-compatible endpoint), the key is **stored locally only** (OS keychain via Stronghold, never sent anywhere but the chosen provider), and questions are answered using **local law text as grounding context** (RAG), not the model's own memory.

Source data: `laws.sayed.app` (also see `/llms.txt` for the page index and `/laws` for the volume index). Because `llms-full.txt` is very large, **do not assume its exact internal delimiter format** — Step 1 of Phase 2 is to actually download it and inspect it before writing the parser. Do not hand-wave this.

---

## 1. Tech stack decisions

| Concern | Choice | Why |
|---|---|---|
| Shell | **Tauri v2** | small binary, Rust backend, good SQLite plugin story |
| Frontend | **React + TypeScript + Vite + Tailwind** | fast to build, huge ecosystem, easy virtualization for long lists |
| Local DB | **SQLite** via `tauri-plugin-sql` (sqlx under the hood) + **FTS5** virtual table | native offline full-text search, no server |
| Secret storage (API key) | **`tauri-plugin-stronghold`** (encrypted vault) — fallback to OS keychain crate (`keyring`) exposed as a custom Rust command if Stronghold feels heavy | never store the key in plaintext, never in localStorage/JS memory longer than necessary |
| HTTP downloads | Rust backend via `reqwest` (through a Tauri command), **not** `fetch()` in the frontend — lets us stream to disk, report byte-level progress, and survive large payloads | frontend fetch would buffer the whole file in JS memory |
| AI calls | Rust backend command that calls the user's chosen provider's REST API directly with their key, or the JS-side `fetch` if using Tauri's HTTP allowlist — either way, key never leaves the local machine except to the provider's own endpoint | BYOK privacy requirement |
| Packaging | `tauri build` for Windows/macOS/Linux | cross-platform desktop |

If you (the person building this) already have a preferred frontend framework (Svelte/Vue) or already started a repo, tell the agent — the plan below assumes React but the architecture (Rust commands + SQLite + Stronghold) doesn't change.

---

## 2. High-level architecture

```
┌─────────────────────────────────────────────────────────┐
│ Frontend (React)                                          │
│  - First-launch download screen (progress bar, %, MB/MB)  │
│  - Browse: Volumes → Acts → Sections (tree / list)         │
│  - Offline search bar (FTS5, instant-as-you-type)          │
│  - AI Search tab: BYOK key entry, provider picker, chat UI  │
│  - Settings: "Update database", "Re-download", key mgmt    │
└───────────────┬─────────────────────────────────────────┘
                │ Tauri invoke() commands
┌───────────────▼─────────────────────────────────────────┐
│ Rust backend (src-tauri)                                  │
│  - download::fetch_llms_full(progress_channel)             │
│  - parser::parse_into_sqlite(path)                          │
│  - db::search_fts(query) / db::get_act(id) / ...            │
│  - update::check_for_update() (ETag / Last-Modified / hash)  │
│  - secrets::{save_key, get_key, delete_key} (Stronghold)     │
│  - ai::ask(provider, model, api_key, context_chunks, question)│
└───────────────┬─────────────────────────────────────────┘
                │
        ┌───────▼────────┐        ┌─────────────────────┐
        │ app_data_dir/    │        │ laws.sayed.app        │
        │  laws.sqlite     │◄──────►│  /llms-full.txt        │
        │  stronghold.vault│        │  /llms.txt (index)      │
        └──────────────────┘        └─────────────────────┘
```

---

## 3. Data model (SQLite)

Exact granularity depends on what Phase 2's inspection reveals, but the target schema is:

```sql
CREATE TABLE meta (
  key TEXT PRIMARY KEY,
  value TEXT
); -- e.g. 'source_etag', 'source_last_modified', 'schema_version', 'last_synced_at'

CREATE TABLE volumes (
  id INTEGER PRIMARY KEY,
  number INTEGER NOT NULL,
  title TEXT NOT NULL,
  period_text TEXT,
  description TEXT
);

CREATE TABLE acts (
  id INTEGER PRIMARY KEY,
  volume_id INTEGER REFERENCES volumes(id),
  slug TEXT UNIQUE,         -- e.g. "act-11" from the source URL
  title TEXT NOT NULL,
  year INTEGER,
  act_number TEXT,
  language TEXT,            -- 'bn' | 'en' | 'mixed'
  source_url TEXT,
  raw_text TEXT             -- full act text, kept for AI context assembly
);

CREATE TABLE sections (
  id INTEGER PRIMARY KEY,
  act_id INTEGER REFERENCES acts(id),
  section_number TEXT,      -- "3", "3A", "Schedule 1", etc. (nullable if unstructured)
  heading TEXT,
  body TEXT NOT NULL,
  ordinal INTEGER            -- position within the act, for ordering
);

-- Full text search
CREATE VIRTUAL TABLE sections_fts USING fts5(
  heading, body, content='sections', content_rowid='id'
);
CREATE VIRTUAL TABLE acts_fts USING fts5(
  title, content='acts', content_rowid='id'
);
```

Notes:
- Keep `acts.raw_text` even after splitting into `sections` — it's the simplest, most robust context to feed the AI (whole-act context beats fragile section boundaries when the parser is uncertain).
- If Phase 2 inspection shows the export doesn't cleanly split into sections for many acts, that's fine — ship acts-level granularity first, refine to sections later. Don't let section-parsing perfection block the MVP.
- Add triggers to keep the FTS tables in sync on insert (`INSERT INTO sections_fts(rowid, heading, body) VALUES (new.id, new.heading, new.body)`), since bulk-loading is a one-time batch step anyway — simplest to just populate FTS tables directly after the batch insert rather than via triggers.

---

## 4. First-launch download flow

1. App boots → check `app_data_dir/laws.sqlite` exists and has `meta.schema_version` matching the current app version.
2. If missing/stale → show a **blocking, friendly first-run screen**:
   - "Downloading Bangladesh Law Database…"
   - Progress bar driven by a Tauri event (`download-progress`) emitting `{ downloaded_bytes, total_bytes }` from the Rust side as the streamed download proceeds (use `reqwest`'s streaming body + `Content-Length` header for total; handle the case where the server doesn't send `Content-Length` by showing an indeterminate spinner + MB downloaded instead of a determinate bar).
   - Then a second phase: "Processing laws into local database… (parsing X of Y acts)" — parsing should also emit progress events, since 1600+ acts is enough that a silent freeze would look broken.
   - On failure (no network, server error, disk full): show a clear error with a **Retry** button. Never crash to a blank screen.
3. Once done, write `meta.schema_version`, `meta.last_synced_at`, and whatever caching headers (`ETag`/`Last-Modified`) the server returned, then transition to the main app.
4. Store the raw downloaded `llms-full.txt` temporarily during parsing; once parsed into SQLite you can delete it or keep it as a `raw_export/` backup (recommend keeping the latest one — cheap insurance if the parser needs re-running after a bugfix, without re-downloading).

---

## 5. Update mechanism

- Add a **"Check for updates" / "Update database"** button in Settings.
- Use conditional HTTP requests: send `If-None-Match` (ETag) or `If-Modified-Since` (Last-Modified) from `meta`. A `304 Not Modified` means nothing to do — tell the user "Already up to date".
- If the server doesn't support conditional requests cleanly, fall back to comparing a content hash (SHA-256) of the newly downloaded file against a stored hash of the last one — download-then-compare is simpler to get right than trusting headers, at the cost of always downloading the full file. Decide based on what Phase 2's inspection shows about server headers.
- On update: download to a temp file, parse into a **new** SQLite file (`laws.sqlite.new`), and only swap it in for the live `laws.sqlite` after the parse succeeds fully (atomic rename) — never let a failed/partial update corrupt the working database the user already has.
- Show the same progress UI as first-launch, just framed as "Updating…" instead of "Downloading…".
- Keep this manual (user-triggered) rather than automatic/background for an MVP — it's a legal-reference app, silently swapping data underneath an open session is riskier than mildly annoying the user with a manual button. Revisit automatic background checks later if desired.

---

## 6. Offline search

- Use `tauri-plugin-sql`'s SQLite driver from the frontend (or route through Rust commands if you'd rather keep all DB access server-side — recommended for consistency with the AI context-fetching step, which needs the same query logic).
- Search-as-you-type against `sections_fts` / `acts_fts` using FTS5 `MATCH`, debounced (~150–250ms) client-side.
- Rank with FTS5 `bm25()` and show highlighted snippets (`snippet()` FTS5 function) rather than full section bodies in the results list.
- Support basic filters: by volume, by year, by language (bn/en).
- Tapping a result opens the full act/section view with the matched section scrolled into view / highlighted.

---

## 7. AI search (BYOK)

### Key storage
- Settings screen: paste API key + pick provider (OpenAI / Anthropic / Google / "Custom OpenAI-compatible URL").
- Save via a Rust command into **Stronghold** (or OS keyring), never into `localStorage`, never logged, never included in any telemetry (there shouldn't be any telemetry at all in this app).
- Provide a "Remove key" action that deletes it from the vault.
- The key is only ever read back into memory for the duration of an actual API call, made from the Rust side.

### RAG flow (grounding answers in local law text, not model memory)
1. User types a natural-language legal question.
2. Run the same FTS5 search locally to retrieve the top N (e.g. 5–10) most relevant sections/acts.
3. Assemble a context block from those results (title, section number, body — truncated to a sane token budget, e.g. ~6–8k characters, since Bengali text can be token-heavy).
4. Send one prompt to the chosen provider: system instructions telling the model to answer **only** based on the provided excerpts, cite which act/section each part of the answer comes from, and say clearly if the provided excerpts don't contain the answer — then the context block, then the user's question.
5. Stream the response back into the chat UI.
6. Always show which acts/sections were used as context (small "Sources" chips under the answer) so the user can verify against the primary text themselves — critical for a legal-reference tool.

### Provider abstraction
Keep a thin `ai::Provider` trait/interface in Rust (or a small adapter object in TS if you call fetch directly) so adding a new provider later is just implementing one function: `send(api_key, system_prompt, user_prompt, model) -> Stream<Token>`. Support at minimum:
- OpenAI-compatible chat completions endpoint (covers OpenAI, and many local/self-hosted options)
- Anthropic Messages API
- Google Gemini API

### Safety / correctness notes for this specific domain
- This is a **legal reference tool**, not legal advice. Add a small persistent disclaimer in the AI tab ("This is not legal advice; verify against the primary text.").
- Never let the AI answer from its own training data when local search returns nothing relevant — instruct it explicitly to say "I couldn't find this in the local law database" rather than guessing.

---

## 8. Security checklist

- [ ] API keys only in Stronghold/keychain, never in JS `localStorage`/`sessionStorage`, never logged to console/disk.
- [ ] Tauri's `allowlist`/capabilities config restricts network access to only the domains actually needed (`laws.sayed.app` for downloads, plus whichever AI provider domains the user has configured — consider making the AI provider domain allowlist dynamic based on the provider picked, or allow all HTTPS but document why).
- [ ] CSP set in `tauri.conf.json` to a reasonably strict policy (no remote script execution).
- [ ] Downloaded content is treated as data, not executed — no `eval`, no dynamic script injection from parsed text.
- [ ] SQLite file lives in the OS-appropriate app data dir (`tauri::api::path::app_data_dir`), not somewhere world-readable/shared.

---

## 9. Suggested project structure

```
laws-app/
├── src/                        # React frontend
│   ├── routes/
│   │   ├── FirstLaunch.tsx
│   │   ├── Browse.tsx
│   │   ├── Search.tsx
│   │   ├── AiSearch.tsx
│   │   └── Settings.tsx
│   ├── components/
│   ├── lib/
│   │   ├── tauri-commands.ts   # typed wrappers around invoke()
│   │   └── db.ts
│   └── App.tsx
├── src-tauri/
│   ├── src/
│   │   ├── main.rs
│   │   ├── download.rs
│   │   ├── parser.rs
│   │   ├── db.rs
│   │   ├── update.rs
│   │   ├── secrets.rs
│   │   └── ai.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
├── INSTRUCTIONS.md             # this file
├── AGENTS.md
└── README.md
```

---

## 10. Phased build plan

**Phase 0 — Scaffold**
- `npm create tauri-app` with React-TS template.
- Add `tauri-plugin-sql` (sqlite feature), `tauri-plugin-stronghold`, `reqwest`, `serde`/`serde_json` to `src-tauri/Cargo.toml`.
- Confirm `tauri dev` runs a blank window.

**Phase 1 — Data inspection (do this before writing the parser)**
- Download `llms-full.txt` to disk (curl/wget or a throwaway script — it's large, expect tens of MB+).
- Inspect: what separates one act from the next? Is there a consistent heading pattern (`# Title`, `## Volume N`, a repeated `---` or URL comment per entry)? Are sections/clauses marked at all, or is it prose per act? Is Bengali text UTF-8 as expected? Are there duplicate or malformed entries?
- Write down the actual format in a short `docs/data-format.md` note before proceeding — this determines whether section-level parsing is realistic for the MVP or whether Phase-1 should ship act-level only.

**Phase 2 — Download command**
- Rust command that streams the file to a temp path with progress events.
- Wire up the first-launch UI to show it.

**Phase 3 — Parser**
- Based on Phase 1's findings, write a Rust (or a Node/Python one-off invoked from Rust — but pure Rust keeps the binary self-contained) parser that walks the text and produces the `volumes` / `acts` / `sections` rows.
- Batch-insert into SQLite inside a single transaction for speed (1600+ acts row-by-row without a transaction will be painfully slow).
- Populate FTS tables after the batch insert.
- Emit progress events (e.g. every 50 acts parsed).

**Phase 4 — Browse UI**
- Volumes list → Acts list (virtualized, since some volumes have 60+ acts) → Act detail view showing the raw/structured text.

**Phase 5 — Offline search**
- FTS5 queries wired to a search bar with debounce, result snippets, filters.

**Phase 6 — Update mechanism**
- Conditional-request or hash-compare check, atomic swap of the SQLite file.

**Phase 7 — BYOK + AI search**
- Settings: key entry/storage/removal, provider picker.
- RAG pipeline: local search → context assembly → provider call → streamed answer with source citations.

**Phase 8 — Polish & packaging**
- Empty states, error states, dark mode, Bengali font rendering check, `tauri build` for target platforms.
- Basic smoke test: fresh install → first launch → search → AI search → update → restart, all still working.

---

## 11. Open questions to confirm with the person before/while building

- Preferred frontend framework, if not React (Svelte/Vue are equally fine with this architecture).
- Which AI providers to support at MVP — just OpenAI-compatible, or also Anthropic/Gemini from day one?
- Should the first-launch download be resumable if interrupted (nice-to-have, adds complexity via HTTP Range requests) or is "just retry from scratch" acceptable for v1?
- Bengali font/rendering — does the target OS reliably have a Bengali-capable font, or should one be bundled?
