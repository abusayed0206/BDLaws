// Schema reference for the pre-built SQLite database.
// The DB is built externally by build_sqlite.py in the tools repo.
// These functions are kept for documentation and potential future use.

use rusqlite::{Connection, Result as SqlResult};
use std::path::Path;

#[allow(dead_code)]
const SCHEMA_VERSION: i64 = 1;

#[allow(dead_code)]
pub fn init_db(path: &Path) -> SqlResult<Connection> {
    let conn = Connection::open(path)?;
    conn.execute_batch("PRAGMA journal_mode=WAL;")?;
    conn.execute_batch("PRAGMA foreign_keys=ON;")?;
    conn.execute_batch(
        "
        CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS volumes (id INTEGER PRIMARY KEY, number INTEGER NOT NULL, title TEXT NOT NULL, period_text TEXT, description TEXT);
        CREATE TABLE IF NOT EXISTS acts (id INTEGER PRIMARY KEY, volume_id INTEGER REFERENCES volumes(id), slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, year INTEGER, act_number TEXT, language TEXT, source_url TEXT, status TEXT, date_of_publication TEXT, raw_text TEXT);
        CREATE TABLE IF NOT EXISTS sections (id INTEGER PRIMARY KEY, act_id INTEGER REFERENCES acts(id), section_number TEXT, heading TEXT, body TEXT NOT NULL, ordinal INTEGER);
        CREATE VIRTUAL TABLE IF NOT EXISTS sections_fts USING fts5(heading, body, content='sections', content_rowid='id');
        CREATE VIRTUAL TABLE IF NOT EXISTS acts_fts USING fts5(title, content='acts', content_rowid='id');
    ",
    )?;
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?1)",
        [SCHEMA_VERSION.to_string()],
    )?;
    Ok(conn)
}

#[allow(dead_code)]
pub fn populate_fts(conn: &Connection) -> SqlResult<()> {
    conn.execute(
        "INSERT INTO sections_fts(sections_fts) VALUES('rebuild')",
        [],
    )?;
    conn.execute("INSERT INTO acts_fts(acts_fts) VALUES('rebuild')", [])?;
    Ok(())
}
