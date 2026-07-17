use tauri::AppHandle;

/// Trigger a database update (same as download_laws).
#[tauri::command]
pub async fn perform_update(app: AppHandle) -> Result<String, String> {
    crate::download::download_laws(app).await
}
