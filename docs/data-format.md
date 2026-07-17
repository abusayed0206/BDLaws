# llms-full.txt Data Format

## Source
- URL: `https://laws.sayed.app/llms-full.txt`
- Size: ~69 MB (72,395,519 bytes)
- Lines: 348,013
- Encoding: UTF-8
- Content: Concatenation of all website MDX pages, in URL-path alphabetical order

## File Structure

The file is a flat concatenation of page exports with no file-level delimiter. Each page starts with `# [Title]\nSource: [URL]`.

### Sections (in order)

| Section | Lines | Description |
|---------|-------|-------------|
| Intro pages | 1–148 | `/contribute`, `/index` — about, contribute, legal disclaimer |
| Year listing pages | 150–3,528 | `/laws/1799` through `/laws/2026` — each page lists acts for one year in a markdown table |
| **Act detail pages** | 3,529–346,382 | `/laws/act-1` through `/laws/act-1629` — **1,567 individual act pages** |
| Master chronological index | 346,384–347,971 | `/list` — all acts in a 5-column table (Act Title, Volume, Year, Status, Checked) |
| Browse by years | 347,972–348,013 | `/years` — year grid for navigation |

**There are no `# Volume N` headings anywhere in the file.** Acts are organized by year in the listing pages, not by volume.

---

## Act Detail Page Format

Each act detail page has this structure:

```
# [Title of the Act]
Source: https://laws.sayed.app/laws/act-[N]

[Optional: 1–2 line description]

**Date of Publication:** \[ date ]

## Preamble
[Optional preamble text]

## Sections/Articles

### [Section heading]
[Section body — may contain Bengali and English text mixed]

### [Next section heading]
[Body...]

## Footnotes
[Optional footnotes with markdown reference-style formatting]
```

### Key Parsing Rules

#### Act Boundaries
- **Start delimiter:** `# [Title]\nSource: https://laws.sayed.app/laws/act-[N]`
- **End:** Next `# [Title]\nSource:` block, or end of act detail section (line 346,382)
- The act slug/number is extracted from the Source URL: `act-[NUMBER]`

#### Title
- The `# ` heading line contains the act title
- May start with a number prefix (e.g., `# 1The Districts Act, 1836` — the `1` is a superscript reference, not part of the title)
- Can be in English, Bengali, or mixed

#### Date of Publication
- Format: `**Date of Publication:** \[ day Month, year ]`
- The year can be extracted from this line for most acts

#### Sections
- Under `## Sections/Articles` heading
- Each section starts with `### [heading]` followed by body text
- Section body may contain Bengali text and inline markdown (bold, links, footnotes like `[1]`)
- Not all section headings are clean numbers — some are descriptive text only
- Some acts have no `## Sections/Articles` section (very short acts, or acts where the preamble IS the content)

#### Preamble
- Optional `## Preamble` section
- May be empty (just the heading line) or contain descriptive text

#### Footnotes
- Optional `## Footnotes` section
- Contains markdown reference-style footnotes with links to amending acts

#### Language Detection
- Bengali text uses Unicode range U+0980–U+09FF
- Detection heuristic: if >30% of characters fall in the Bengali range, classify as 'bn'; else 'en'
- Many acts have English titles with Bengali bodies, or mixed content

---

## Year Listing Pages

Before the act detail pages, year listing pages provide:

```
# Laws of [YEAR]
Source: https://laws.sayed.app/laws/[YEAR]

Laws published in [YEAR].

## Browse the laws of [YEAR]

| Act Title |
| --------- |
| [Act Name 1](/laws/act-X) |
| [Act Name 2](/laws/act-Y) |
```

These pages map act numbers to years. However, the same mapping also exists in the master chronological index.

---

## Master Chronological Index (lines 346,384–347,971)

This table provides the richest metadata:

| Column | Description |
|--------|-------------|
| Act Title | Linked title (`[Title](/laws/act-N)`) |
| Volume | Roman numeral (I through XXVII) — the Bangladesh Law Commission's volume number |
| Year | Publication year |
| Status | Not Verified / Active / Repealed / Amended |
| Checked | Yes / No / Partial |

**This table is the most reliable source for volume → act mapping and year → act mapping.** It contains every act in a single parseable table.

---

## Parser Strategy (Phase 3 Planning)

### Recommended Approach

1. **First pass — Parse master index** (lines 346,384–347,971):
   - Parse the pipe-delimited table rows
   - Extract: act number (from URL), title, volume (roman numeral), year, status
   - Store as `volumes` and `acts` with metadata
   - **This gives us the volume/year mapping for every act without needing to parse the year listing pages**

2. **Second pass — Parse act detail pages** (lines 3,529–346,382):
   - Split by regex: `^# .+\nSource: https://laws\.sayed\.app/laws/act-(\d+)$`
   - For each act:
     - Extract title (from `# ` line, stripping leading superscript numbers like `1`)
     - Extract date/publication year
     - Extract preamble, sections (`###` blocks), footnotes
     - Store `raw_text` (full act content) + individual `sections` rows

3. **Merge:** Join acts from both passes on act number to fill in volume and year metadata.

### Edge Cases
- Acts with no sections — store with `raw_text` only, zero section rows
- Acts with Bengali titles/bodies — handled, UTF-8 throughout
- Footnote references like `[1]`, `[2]` in section bodies — keep inline, don't try to resolve
- Duplicate acts (e.g., act-104 appears twice at lines 14,765 and 19,509) — deduplicate by act number, keeping first occurrence
- Some acts have `\[Repealed\]` in their title — store as-is, let the Status column handle this
