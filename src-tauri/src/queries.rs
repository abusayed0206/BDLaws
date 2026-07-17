use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

// ── Helper ─────────────────────────────────────────────────────────────────────

fn open_db(app: &AppHandle) -> Result<Connection, String> {
    let app_data_dir: PathBuf = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {}", e))?;
    let db_path = app_data_dir.join("laws.sqlite");
    if !db_path.exists() {
        return Err(
            "Database not found. Please download and process the law database first."
                .to_string(),
        );
    }
    Connection::open(&db_path).map_err(|e| format!("Failed to open database: {}", e))
}

// ── Serializable types ─────────────────────────────────────────────────────────

#[derive(Clone, Serialize)]
pub struct VolumeRow {
    pub id: i32,
    pub number: i32,
    pub title: String,
}

#[derive(Clone, Serialize)]
pub struct ActRow {
    pub id: i32,
    pub slug: String,
    pub title: String,
    pub year: Option<i32>,
    pub language: Option<String>,
    pub status: Option<String>,
    pub date_of_publication: Option<String>,
}

#[derive(Clone, Serialize)]
pub struct SectionRow {
    pub id: i32,
    pub section_number: Option<String>,
    pub heading: Option<String>,
    pub body: String,
    pub ordinal: i32,
}

#[derive(Clone, Serialize)]
pub struct ActDetail {
    pub id: i32,
    pub slug: String,
    pub title: String,
    pub year: Option<i32>,
    pub language: Option<String>,
    pub source_url: Option<String>,
    pub status: Option<String>,
    pub date_of_publication: Option<String>,
    pub act_number: Option<String>,
    pub volume_id: Option<i32>,
    pub volume_title: Option<String>,
    pub raw_text: Option<String>,
    pub sections: Vec<SectionRow>,
}

#[derive(Clone, Serialize)]
pub struct SearchResult {
    pub act_id: i32,
    pub act_title: String,
    pub section_id: Option<i32>,
    pub section_heading: Option<String>,
    pub snippet: String,
}

#[derive(Clone, Serialize)]
pub struct PaginatedActs {
    pub acts: Vec<ActRow>,
    pub total: i64,
}

// ── Commands ───────────────────────────────────────────────────────────────────

/// Returns `true` if `laws.sqlite` exists and has at least one volume row.
#[tauri::command]
pub fn check_db_ready(app: AppHandle) -> Result<bool, String> {
    let app_data_dir: PathBuf = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {}", e))?;
    let db_path = app_data_dir.join("laws.sqlite");

    if !db_path.exists() {
        return Ok(false);
    }

    let conn = Connection::open(&db_path)
        .map_err(|e| format!("Failed to open database: {}", e))?;

    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM volumes", [], |row| row.get(0))
        .map_err(|e| format!("Failed to query volumes: {}", e))?;

    Ok(count > 0)
}

/// List all volumes ordered by their number.
#[tauri::command]
pub fn list_volumes(app: AppHandle) -> Result<Vec<VolumeRow>, String> {
    let conn = open_db(&app)?;

    let mut stmt = conn
        .prepare("SELECT id, number, title FROM volumes ORDER BY number DESC")
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map([], |row| {
            Ok(VolumeRow {
                id: row.get(0)?,
                number: row.get(1)?,
                title: row.get(2)?,
            })
        })
        .map_err(|e| format!("Failed to query volumes: {}", e))?;

    let mut result = Vec::new();
    for row in rows {
        result.push(row.map_err(|e| format!("Failed to read row: {}", e))?);
    }

    Ok(result)
}

/// List all acts inside a volume, ordered by year then slug.
#[tauri::command]
pub fn list_acts(app: AppHandle, volume_id: i32) -> Result<Vec<ActRow>, String> {
    let conn = open_db(&app)?;

    let mut stmt = conn
        .prepare(
            "SELECT id, slug, title, year, language, status, date_of_publication FROM acts WHERE volume_id = ?1 ORDER BY year, slug",
        )
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map(params![volume_id], |row| {
            Ok(ActRow {
                id: row.get(0)?,
                slug: row.get(1)?,
                title: row.get(2)?,
                year: row.get(3)?,
                language: row.get(4)?,
                status: row.get(5)?,
                date_of_publication: row.get(6)?,
            })
        })
        .map_err(|e| format!("Failed to query acts: {}", e))?;

    let mut result = Vec::new();
    for row in rows {
        result.push(row.map_err(|e| format!("Failed to read row: {}", e))?);
    }

    Ok(result)
}

/// Get full act details (including all sections) by act id.
#[tauri::command]
pub fn get_act(app: AppHandle, act_id: i32) -> Result<ActDetail, String> {
    let conn = open_db(&app)?;

    // Query the act row
    let act = conn
        .query_row(
            "SELECT a.id, a.slug, a.title, a.year, a.language, a.raw_text, a.status, a.date_of_publication, a.act_number, v.id as volume_id, v.title as volume_title 
             FROM acts a 
             LEFT JOIN volumes v ON a.volume_id = v.id 
             WHERE a.id = ?1",
            params![act_id],
            |row| {
                Ok(ActDetail {
                    id: row.get(0)?,
                    slug: row.get(1)?,
                    title: row.get(2)?,
                    year: row.get(3)?,
                    language: row.get(4)?,
                    source_url: None,  // not in pre-built DB schema
                    raw_text: row.get(5)?,
                    status: row.get(6)?,
                    date_of_publication: row.get(7)?,
                    act_number: row.get(8)?,
                    volume_id: row.get(9)?,
                    volume_title: row.get(10)?,
                    sections: Vec::new(), // filled below
                })
            },
        )
        .map_err(|e| format!("Failed to query act: {}", e))?;

    // Query the sections for this act
    let mut stmt = conn
        .prepare(
            "SELECT id, section_number, heading, body, ordinal FROM sections WHERE act_id = ?1 ORDER BY ordinal",
        )
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map(params![act_id], |row| {
            Ok(SectionRow {
                id: row.get(0)?,
                section_number: row.get(1)?,
                heading: row.get(2)?,
                body: row.get(3)?,
                ordinal: row.get(4)?,
            })
        })
        .map_err(|e| format!("Failed to query sections: {}", e))?;

    let mut sections = Vec::new();
    for row in rows {
        sections.push(row.map_err(|e| format!("Failed to read row: {}", e))?);
    }

    Ok(ActDetail { sections, ..act })
}

/// Full-text search across sections using FTS5.
///
/// Returns up to 50 results ranked by BM25 relevance, with highlighted snippets.
/// Optionally filter by `volume_id` and/or `language`.
#[tauri::command]
pub fn search(
    app: AppHandle,
    query: String,
    volume_id: Option<i32>,
    language: Option<String>,
) -> Result<Vec<SearchResult>, String> {
    if query.trim().is_empty() {
        return Ok(Vec::new());
    }

    let conn = open_db(&app)?;

    // Wrap user input in double quotes so FTS5 treats it as a phrase search.
    // If the input already contains quotes, pass it through as-is (the user
    // likely knows FTS5 syntax).
    let fts_query = if query.contains('"') {
        query
    } else {
        format!("\"{}\"", query)
    };

    let sql = "
        SELECT
            a.id              AS act_id,
            a.title           AS act_title,
            s.id              AS section_id,
            s.heading         AS section_heading,
            snippet(sections_fts, 1, '<mark>', '</mark>', '...', 40) AS snippet
        FROM sections_fts
        JOIN sections s  ON sections_fts.rowid = s.id
        JOIN acts a      ON s.act_id = a.id
        WHERE sections_fts MATCH ?1
          AND (?2 IS NULL OR a.volume_id = ?2)
          AND (?3 IS NULL OR a.language = ?3)
        ORDER BY rank
        LIMIT 50
    ";

    let mut stmt = conn
        .prepare(sql)
        .map_err(|e| format!("Failed to prepare search statement: {}", e))?;

    let rows = stmt
        .query_map(params![fts_query, volume_id, language], |row| {
            Ok(SearchResult {
                act_id: row.get(0)?,
                act_title: row.get(1)?,
                section_id: row.get(2)?,
                section_heading: row.get(3)?,
                snippet: row.get(4)?,
            })
        })
        .map_err(|e| format!("Failed to execute search: {}", e))?;

    let mut results = Vec::new();
    for row in rows {
        results.push(row.map_err(|e| format!("Failed to read search result: {}", e))?);
    }

    Ok(results)
}

/// List all acts paginated, ordered by year descending then slug.
#[tauri::command]
pub fn list_all_acts(app: AppHandle, page: i32, per_page: i32) -> Result<PaginatedActs, String> {
    let conn = open_db(&app)?;
    let offset = (page - 1) * per_page;

    let total: i64 = conn
        .query_row("SELECT COUNT(*) FROM acts", [], |row| row.get(0))
        .map_err(|e| format!("Failed to count acts: {}", e))?;

    let mut stmt = conn
        .prepare(
            "SELECT id, slug, title, year, language, status, date_of_publication FROM acts ORDER BY year DESC, slug LIMIT ?1 OFFSET ?2",
        )
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map(params![per_page, offset], |row| {
            Ok(ActRow {
                id: row.get(0)?,
                slug: row.get(1)?,
                title: row.get(2)?,
                year: row.get(3)?,
                language: row.get(4)?,
                status: row.get(5)?,
                date_of_publication: row.get(6)?,
            })
        })
        .map_err(|e| format!("Failed to query acts: {}", e))?;

    let mut acts = Vec::new();
    for row in rows {
        acts.push(row.map_err(|e| format!("Failed to read row: {}", e))?);
    }

    Ok(PaginatedActs { acts, total })
}

/// List acts in a volume, paginated.
#[tauri::command]
pub fn list_acts_by_volume(
    app: AppHandle,
    volume_id: i32,
    page: i32,
    per_page: i32,
) -> Result<PaginatedActs, String> {
    let conn = open_db(&app)?;
    let offset = (page - 1) * per_page;

    let total: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM acts WHERE volume_id = ?1",
            params![volume_id],
            |row| row.get(0),
        )
        .map_err(|e| format!("Failed to count acts: {}", e))?;

    let mut stmt = conn
        .prepare(
            "SELECT id, slug, title, year, language, status, date_of_publication FROM acts WHERE volume_id = ?1 ORDER BY year DESC, slug LIMIT ?2 OFFSET ?3",
        )
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map(params![volume_id, per_page, offset], |row| {
            Ok(ActRow {
                id: row.get(0)?,
                slug: row.get(1)?,
                title: row.get(2)?,
                year: row.get(3)?,
                language: row.get(4)?,
                status: row.get(5)?,
                date_of_publication: row.get(6)?,
            })
        })
        .map_err(|e| format!("Failed to query acts: {}", e))?;

    let mut acts = Vec::new();
    for row in rows {
        acts.push(row.map_err(|e| format!("Failed to read row: {}", e))?);
    }

    Ok(PaginatedActs { acts, total })
}

/// List acts by year, paginated.
#[tauri::command]
pub fn list_acts_by_year(
    app: AppHandle,
    year: i32,
    page: i32,
    per_page: i32,
) -> Result<PaginatedActs, String> {
    let conn = open_db(&app)?;
    let offset = (page - 1) * per_page;

    let total: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM acts WHERE year = ?1",
            params![year],
            |row| row.get(0),
        )
        .map_err(|e| format!("Failed to count acts: {}", e))?;

    let mut stmt = conn
        .prepare(
            "SELECT id, slug, title, year, language, status, date_of_publication FROM acts WHERE year = ?1 ORDER BY slug LIMIT ?2 OFFSET ?3",
        )
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map(params![year, per_page, offset], |row| {
            Ok(ActRow {
                id: row.get(0)?,
                slug: row.get(1)?,
                title: row.get(2)?,
                year: row.get(3)?,
                language: row.get(4)?,
                status: row.get(5)?,
                date_of_publication: row.get(6)?,
            })
        })
        .map_err(|e| format!("Failed to query acts: {}", e))?;

    let mut acts = Vec::new();
    for row in rows {
        acts.push(row.map_err(|e| format!("Failed to read row: {}", e))?);
    }

    Ok(PaginatedActs { acts, total })
}

/// List all distinct years that have acts, ordered descending.
#[tauri::command]
pub fn list_years(app: AppHandle) -> Result<Vec<i32>, String> {
    let conn = open_db(&app)?;

    let mut stmt = conn
        .prepare("SELECT DISTINCT year FROM acts WHERE year IS NOT NULL ORDER BY year DESC")
        .map_err(|e| format!("Failed to prepare statement: {}", e))?;

    let rows = stmt
        .query_map([], |row| row.get::<_, i32>(0))
        .map_err(|e| format!("Failed to query years: {}", e))?;

    let mut years = Vec::new();
    for row in rows {
        years.push(row.map_err(|e| format!("Failed to read year: {}", e))?);
    }

    Ok(years)
}
