use rusqlite::{Connection, OptionalExtension};
use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Emitter, Manager};

pub const DB_URL: &str = "https://bdlit.sayed.app/laws.sqlite.gz";

/// `meta` key holding the ETag of the file the local database came from.
pub const ETAG_KEY: &str = "source_etag";

const CHECK_INTERVAL_SECS: u64 = 24 * 60 * 60;

#[derive(Clone, Serialize)]
pub struct UpdateToast {
    pub title: String,
    pub message: String,
    pub action: String,
}

pub fn read_meta(db_path: &Path, key: &str) -> Result<Option<String>, String> {
    let conn = Connection::open(db_path).map_err(|e| format!("DB error: {}", e))?;
    conn.query_row("SELECT value FROM meta WHERE key = ?1", [key], |row| {
        row.get(0)
    })
    .optional()
    .map_err(|e| format!("DB error: {}", e))
}

fn write_meta(db_path: &Path, key: &str, value: &str) -> Result<(), String> {
    let conn = Connection::open(db_path).map_err(|e| format!("DB error: {}", e))?;
    conn.execute(
        "INSERT OR REPLACE INTO meta (key, value) VALUES (?1, ?2)",
        [key, value],
    )
    .map_err(|e| format!("DB error: {}", e))?;
    Ok(())
}

pub fn header(response: &reqwest::Response, name: &str) -> Option<String> {
    let value = response.headers().get(name)?.to_str().ok()?;
    Some(value.to_string())
}

/// Databases from version 0.1 have no stored ETag, so they always count as outdated.
fn is_outdated(local: Option<&str>, remote: Option<&str>) -> bool {
    remote.is_none() || local != remote
}

fn db_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Path error: {}", e))?;
    Ok(dir.join("laws.sqlite"))
}

fn now_secs() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs()
}

/// Ask the server whether its database differs from the local one.
/// Returns the size of the new file in bytes, or None when up to date.
// shortcut: the ETag changes with every upload, even if no law changed; compare a content hash once the tools repo publishes one
async fn newer_database(db_path: &Path) -> Result<Option<u64>, String> {
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(30))
        .build()
        .map_err(|e| e.to_string())?;
    let response = client
        .head(DB_URL)
        .send()
        .await
        .and_then(|r| r.error_for_status())
        .map_err(|e| format!("Could not check for updates: {}", e))?;

    let remote = header(&response, "etag");
    let size = header(&response, "content-length")
        .and_then(|s| s.parse().ok())
        .unwrap_or(0);

    let local = read_meta(db_path, ETAG_KEY)?;
    write_meta(db_path, "last_checked_at", &now_secs().to_string())?;
    Ok(is_outdated(local.as_deref(), remote.as_deref()).then_some(size))
}

/// Runs at startup, at most once a day. Shows a message only if there is a newer database.
#[tauri::command]
pub async fn check_for_update(app: AppHandle) -> Result<(), String> {
    let db_path = db_path(&app)?;
    if !db_path.exists() {
        return Ok(());
    }

    let last_checked = read_meta(&db_path, "last_checked_at")?
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(0);
    if now_secs().saturating_sub(last_checked) < CHECK_INTERVAL_SECS {
        return Ok(());
    }

    if let Some(size) = newer_database(&db_path).await? {
        let _ = app.emit(
            "update-toast",
            UpdateToast {
                title: "Database Update".into(),
                message: format!(
                    "An updated database is available ({} MB). Go to Settings to update.",
                    size / (1024 * 1024)
                ),
                action: "update_available".into(),
            },
        );
    }
    Ok(())
}

/// The button in Settings. Returns "up_to_date" or "updated".
#[tauri::command]
pub async fn perform_update(app: AppHandle) -> Result<String, String> {
    let db_path = db_path(&app)?;
    if db_path.exists() && newer_database(&db_path).await?.is_none() {
        return Ok("up_to_date".into());
    }
    crate::download::download_laws(app).await?;
    Ok("updated".into())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_a_matching_etag_is_up_to_date() {
        assert!(!is_outdated(Some("\"a\""), Some("\"a\"")));
        assert!(is_outdated(Some("\"a\""), Some("\"b\"")));
        assert!(is_outdated(None, Some("\"a\""))); // database from version 0.1
        assert!(is_outdated(Some("\"a\""), None)); // server sent no ETag
    }

    #[test]
    fn meta_values_are_stored_and_replaced() {
        let path = std::env::temp_dir().join(format!("bdlaws-meta-{}.sqlite", std::process::id()));
        Connection::open(&path)
            .unwrap()
            .execute_batch("CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT)")
            .unwrap();
        assert_eq!(read_meta(&path, ETAG_KEY).unwrap(), None);
        write_meta(&path, ETAG_KEY, "one").unwrap();
        write_meta(&path, ETAG_KEY, "two").unwrap();
        assert_eq!(read_meta(&path, ETAG_KEY).unwrap().as_deref(), Some("two"));
        std::fs::remove_file(&path).unwrap();
    }
}
