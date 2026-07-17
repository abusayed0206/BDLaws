use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

#[derive(Clone, Serialize)]
pub struct UpdateToast {
    pub title: String,
    pub message: String,
    pub action: String, // "update_available" | "update_complete" | "up_to_date" | "error"
}

const CHECK_INTERVAL_SECS: u64 = 14 * 24 * 60 * 60; // 2 weeks

/// Check if an update is needed and notify via toast event.
/// Called on app startup and can be triggered manually.
#[tauri::command]
pub async fn check_for_update(app: AppHandle, manual: bool) -> Result<(), String> {
    // 1. Check when last update was
    let app_data_dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Path error: {}", e))?;
    let db_path = app_data_dir.join("laws.sqlite");

    if !db_path.exists() {
        // No DB yet — first launch hasn't happened
        return Ok(());
    }

    let conn = rusqlite::Connection::open(&db_path)
        .map_err(|e| format!("DB error: {}", e))?;

    let last_checked: Option<String> = conn
        .query_row(
            "SELECT value FROM meta WHERE key = 'last_checked_at'",
            [],
            |row| row.get(0),
        )
        .ok();

    let last_checked_time = last_checked
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or(0);
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    // 2. Check if enough time has passed
    if !manual && (now - last_checked_time < CHECK_INTERVAL_SECS) {
        return Ok(());
    }

    // Update the last checked time
    let _ = conn.execute(
        "INSERT INTO meta (key, value) VALUES ('last_checked_at', ?1)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        [now.to_string()],
    );

    // 3. Check remote for update availability
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(120))
        .build()
        .map_err(|e| e.to_string())?;

    let response = client
        .head("https://bdlit.sayed.app/laws.sqlite.gz")
        .send()
        .await
        .map_err(|e| format!("HEAD request failed: {}", e))?;

    if !response.status().is_success() {
        return Err(format!("Remote server error: {}", response.status()));
    }

    let remote_size = response.content_length().unwrap_or(0);

    // Compare with stored hash/size
    let _stored_sha: Option<String> = conn
        .query_row(
            "SELECT value FROM meta WHERE key = 'source_sha256'",
            [],
            |row| row.get(0),
        )
        .ok();

    // If we can't determine if there's an update, notify user
    let _ = app.emit(
        "update-toast",
        UpdateToast {
            title: "Database Update".into(),
            message: if remote_size > 0 {
                format!(
                    "An updated database may be available ({} MB). Go to Settings to update.",
                    remote_size / (1024 * 1024)
                )
            } else {
                "Check Settings to update the law database.".into()
            },
            action: "update_available".into(),
        },
    );

    Ok(())
}

/// Manually trigger an update (reuses download_laws logic).
/// This just emits a toast telling the user to go to Settings.
#[tauri::command]
pub async fn notify_update_available(app: AppHandle) -> Result<(), String> {
    let _ = app.emit(
        "update-toast",
        UpdateToast {
            title: "Database Update Available".into(),
            message:
                "A newer version of the law database may be available. Go to Settings → Update to refresh."
                    .into(),
            action: "update_available".into(),
        },
    );
    Ok(())
}
