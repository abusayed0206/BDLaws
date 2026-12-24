use flate2::read::GzDecoder;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::path::PathBuf;
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::AsyncWriteExt;

/// Payload emitted on each chunk so the frontend can update a progress
/// bar (or show an indeterminate spinner when `total_bytes` is `None`).
#[derive(Clone, Serialize, Deserialize)]
pub struct DownloadProgress {
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
}

/// Download the pre-built SQLite database (`laws.sqlite.gz`) from R2,
/// decompress it, verify it, and atomically replace the live database.
///
/// Steps:
/// 1. Download `https://bdlit.sayed.app/laws.sqlite.gz` to
///    `<app_data_dir>/raw_export/laws.sqlite.gz` with progress events
/// 2. Compute SHA-256 of the downloaded .gz
/// 3. Decompress to `<app_data_dir>/laws.sqlite.new` via flate2 GzDecoder
/// 4. Verify the new DB has at least 100 acts
/// 5. Store `source_sha256` and `last_synced_at` in the new DB's meta table
/// 6. Atomically rename `laws.sqlite.new` → `laws.sqlite`
/// 7. Clean up the temporary .gz file
#[tauri::command]
pub async fn download_laws(app: AppHandle) -> Result<String, String> {
    // -----------------------------------------------------------------
    // 1. Resolve paths and create directories
    // -----------------------------------------------------------------
    let app_data_dir: PathBuf = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {}", e))?;

    let raw_dir = app_data_dir.join("raw_export");
    tokio::fs::create_dir_all(&raw_dir)
        .await
        .map_err(|e| format!("Failed to create raw_export directory: {}", e))?;

    let gz_path = raw_dir.join("laws.sqlite.gz");
    let new_db_path = app_data_dir.join("laws.sqlite.new");
    let live_db_path = app_data_dir.join("laws.sqlite");

    // -----------------------------------------------------------------
    // 2. Build a reqwest client with a reasonable timeout (5 minutes)
    // -----------------------------------------------------------------
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(300))
        .build()
        .map_err(|e| format!("Failed to create HTTP client: {}", e))?;

    // -----------------------------------------------------------------
    // 3. Perform the GET request
    // -----------------------------------------------------------------
    // The CDN keeps files for days. An address per version is always current and still cached.
    let head = client.head(crate::updater::DB_URL).send().await.ok();
    let version = head
        .and_then(|response| crate::updater::header(&response, "etag"))
        .unwrap_or_default();
    let url = format!("{}?v={}", crate::updater::DB_URL, version.trim_matches('"'));
    let mut response = client.get(url).send().await.map_err(|e| {
        if e.is_timeout() {
            "Download timed out after 5 minutes".to_string()
        } else if e.is_connect() {
            format!("Failed to connect to server: {}", e)
        } else {
            format!("Network error during download: {}", e)
        }
    })?;

    // -----------------------------------------------------------------
    // 4. Check for HTTP-level errors
    // -----------------------------------------------------------------
    let status = response.status();
    if !status.is_success() {
        let status_code = status.as_u16();
        let reason = status.canonical_reason().unwrap_or("Unknown");
        return Err(format!("Server returned HTTP {} ({})", status_code, reason));
    }

    // -----------------------------------------------------------------
    // 5. Determine total file size (if the server provides it)
    // -----------------------------------------------------------------
    let total_bytes: Option<u64> = response.content_length().filter(|&len| len > 0);
    let etag = crate::updater::header(&response, "etag").unwrap_or_default();

    // -----------------------------------------------------------------
    // 6. Stream response body to disk, emitting progress after each chunk
    // -----------------------------------------------------------------
    {
        let mut file = tokio::fs::File::create(&gz_path)
            .await
            .map_err(|e| format!("Failed to create .gz file: {}", e))?;

        let mut downloaded_bytes: u64 = 0;

        loop {
            let chunk = response
                .chunk()
                .await
                .map_err(|e| format!("Error reading download stream: {}", e))?;

            match chunk {
                None => break,
                Some(data) => {
                    let len = data.len() as u64;
                    file.write_all(&data)
                        .await
                        .map_err(|e| format!("Failed to write to disk (disk full?): {}", e))?;

                    downloaded_bytes += len;

                    let _ = app.emit(
                        "download-progress",
                        DownloadProgress {
                            downloaded_bytes,
                            total_bytes,
                        },
                    );
                }
            }
        }

        file.flush()
            .await
            .map_err(|e| format!("Failed to flush .gz file: {}", e))?;
    } // file dropped

    // -----------------------------------------------------------------
    // 7. Compute SHA-256 of the downloaded .gz file
    // -----------------------------------------------------------------
    let hash = {
        let mut gz_file = std::fs::File::open(&gz_path)
            .map_err(|e| format!("Failed to open .gz for hashing: {}", e))?;
        let mut hasher = Sha256::new();
        std::io::copy(&mut gz_file, &mut hasher)
            .map_err(|e| format!("SHA-256 computation failed: {}", e))?;
        format!("{:x}", hasher.finalize())
    };

    // -----------------------------------------------------------------
    // 8. Decompress .gz → laws.sqlite.new
    // -----------------------------------------------------------------
    {
        let gz_file = std::fs::File::open(&gz_path)
            .map_err(|e| format!("Failed to open .gz for decompression: {}", e))?;
        let mut decoder = GzDecoder::new(gz_file);
        let mut db_file = std::fs::File::create(&new_db_path)
            .map_err(|e| format!("Failed to create new database file: {}", e))?;
        std::io::copy(&mut decoder, &mut db_file)
            .map_err(|e| format!("Decompression failed: {}", e))?;
    }

    // -----------------------------------------------------------------
    // 9. Verify and store metadata in the new database
    // -----------------------------------------------------------------
    {
        let conn = rusqlite::Connection::open(&new_db_path)
            .map_err(|e| format!("Failed to open new database: {}", e))?;

        // Verify at least 100 acts
        let act_count: i64 = conn
            .query_row("SELECT COUNT(*) FROM acts", [], |row| row.get(0))
            .map_err(|e| format!("Verification query failed: {}", e))?;

        if act_count < 100 {
            let _ = std::fs::remove_file(&new_db_path);
            let _ = std::fs::remove_file(&gz_path);
            return Err(format!(
                "Verification failed: new database has only {} acts (expected 100+). \
                 Download aborted to prevent data loss.",
                act_count
            ));
        }

        // Store SHA-256 of the source .gz
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('source_sha256', ?1)",
            rusqlite::params![hash],
        )
        .map_err(|e| format!("Failed to store source hash: {}", e))?;

        // Lets the update check tell whether the server has a different file
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES (?1, ?2)",
            rusqlite::params![crate::updater::ETAG_KEY, etag],
        )
        .map_err(|e| format!("Failed to store ETag: {}", e))?;

        // Store last_synced_at timestamp
        let now_secs = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap_or_default()
            .as_secs()
            .to_string();
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('last_synced_at', ?1)",
            rusqlite::params![now_secs],
        )
        .map_err(|e| format!("Failed to store last_synced_at: {}", e))?;
    } // connection closed

    // -----------------------------------------------------------------
    // 10. Atomic rename: new DB replaces live DB
    // -----------------------------------------------------------------
    std::fs::rename(&new_db_path, &live_db_path)
        .map_err(|e| format!("Failed to replace database: {}", e))?;

    // -----------------------------------------------------------------
    // 11. Clean up the downloaded .gz
    // -----------------------------------------------------------------
    let _ = std::fs::remove_file(&gz_path);

    Ok("Database downloaded and installed successfully.".to_string())
}

#[tauri::command]
pub async fn export_database(app: tauri::AppHandle) -> Result<String, String> {
    use std::path::PathBuf;

    let app_data_dir: PathBuf = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data directory: {}", e))?;

    let live_db_path = app_data_dir.join("laws.sqlite");

    if !live_db_path.exists() {
        return Err("Database does not exist yet. Please wait for initial download.".to_string());
    }

    let download_dir = app
        .path()
        .download_dir()
        .map_err(|e| format!("Failed to resolve downloads directory: {}", e))?;

    let dest_path = download_dir.join("BDLaws_Export.sqlite");

    std::fs::copy(&live_db_path, &dest_path)
        .map_err(|e| format!("Failed to copy database: {}", e))?;

    Ok(format!("Database exported successfully to {:?}", dest_path))
}
