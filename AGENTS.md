# AGENTS.md

This file governs how any coding agent (Claude Code, or otherwise) should work in this repository.

## Before doing anything else

1. Read `INSTRUCTIONS.md` in full. It contains the architecture, data model, security requirements, and the phased build plan for this project. Do not skip it, do not skim it — it encodes decisions already made (Tauri + Rust backend for downloads/parsing/secrets, SQLite + FTS5 for offline search, Stronghold for BYOK key storage, RAG-grounded AI search) so you don't re-litigate them from scratch.
2. Read `README.md` if it exists. It reflects the *current* state of the project (what's actually built vs. planned) — it is the source of truth for "where are we right now", while `INSTRUCTIONS.md` is the source of truth for "what should this look like when done".
3. If `README.md` doesn't exist yet, create it, and keep it updated as you go (see "Keeping README.md current" below).
4. If the two files ever conflict on a design decision, `README.md`'s "Decisions / deviations" section (if present) wins, since it reflects choices actually made during implementation — but call this out explicitly rather than silently picking one.

## How to proceed

Work through `INSTRUCTIONS.md` section 10 ("Phased build plan") **in order, one phase at a time**:

- Do not jump ahead to AI search (Phase 7) before offline search (Phase 5) works, etc. Each phase builds on the last.
- **Phase 1 (data inspection) is mandatory and must happen before writing any parser code.** Do not guess the structure of `llms-full.txt`. Download it, look at it, write down what you find, then write the parser against the real format.
- Before starting a phase, state which phase you're starting and a one-line plan for it.
- After finishing a phase, verify it actually works (run it, don't just assume the code is correct) before moving to the next phase.
- If a phase reveals that an earlier assumption in `INSTRUCTIONS.md` was wrong (e.g. the text format doesn't support section-level splitting cleanly), don't silently work around it — update `INSTRUCTIONS.md` (or note the deviation in `README.md`) and proceed with the revised plan.
- If you get blocked on an open question from section 11 of `INSTRUCTIONS.md`, ask the person rather than guessing silently for anything that's expensive to reverse (e.g. choice of frontend framework, which AI providers to support). Reasonable, cheap-to-reverse defaults are fine to just pick and note.

## Non-negotiables (do not skip these even under time pressure)

- API keys (BYOK) are **never** written to `localStorage`, browser storage, plaintext files, logs, or any telemetry. They go through Stronghold/OS keychain only, as specified in `INSTRUCTIONS.md` §7.
- The AI search feature must ground answers in locally retrieved law text (RAG) and must show its sources. It must not silently answer from the model's own training data when local search finds nothing.
- Database updates (`INSTRUCTIONS.md` §5) must never leave the user with a corrupted/partial local database — parse into a new file, verify, then swap.
- The first-launch experience must always show visible progress or a clear error — never a silent freeze or blank screen.

## Keeping README.md current

`README.md` should always reflect reality, not aspiration. After each phase, update it with:
- What's implemented and working right now.
- How to run the project (dev + build commands).
- Any deviations from `INSTRUCTIONS.md` and why.
- What's left, in short form (can just point back to the relevant `INSTRUCTIONS.md` phases).

## Commit hygiene

- Commit at the end of each completed phase (or sub-step within a large phase) with a message that names the phase, e.g. `Phase 3: SQLite parser for llms-full.txt`.
- Don't bundle unrelated phases into one commit.
